# Architecture Design: KMovie OTT Backend

## 1. High-Level Architectural Pattern
The backend adheres to **Clean Architecture / Layered Domain-Driven Design (DDD)** principles, separating HTTP routing, business domain logic, data access abstractions, and external infrastructure integrations.

```
+-------------------------------------------------------------------------------+
|                            PRESENTATION LAYER                                 |
|  - REST Controllers (Express/Fastify Router)                                  |
|  - Request Validation Middleware (Zod schemas)                                |
|  - Authentication & RBAC Guards (JWT, Role Checks)                            |
|  - Rate Limiters & Security Headers (Helmet, CORS)                            |
+---------------------------------------+---------------------------------------+
                                        |
                                        v
+-------------------------------------------------------------------------------+
|                            APPLICATION / SERVICE LAYER                        |
|  - AuthService         - MovieService           - PlaybackService             |
|  - TMDBService         - UploadService          - AnalyticsService            |
|  - PublishingService   - VideoProcessService    - AuditLogService             |
+-------------------+-------------------+-------------------+-------------------+
                    |                   |                   |
                    v                   v                   v
+-----------------------+   +-----------------------+   +-----------------------+
|     DOMAIN LAYER      |   |  INFRASTRUCTURE LAYER |   |  BACKGROUND WORKERS   |
|  - Entities & Enums   |   |  - Database (Postgres)|   |  - Video Transcoder   |
|  - Value Objects      |   |  - Storage Engine     |   |  - Upload Cleaner     |
|  - Domain Exceptions  |   |  - Redis Cache/Queue  |   |  - Scheduler Watcher  |
|  - Business Rules     |   |  - TMDB REST Client   |   |  - Telemetry Flusher  |
+-----------------------+   +-----------------------+   +-----------------------+
```

---

## 2. Module Responsibilities & Dependencies

| Module | Primary Responsibility | Upstream Consumers | Downstream Dependencies |
| :--- | :--- | :--- | :--- |
| **AuthModule** | Issues tokens, validates credentials, enforces RBAC, tracks active sessions | All Controllers | Postgres (Admin, User, Session), Crypto |
| **AuditModule** | Records immutable audit events on administrative mutations | Admin Services | Postgres (`admin_audit_logs`) |
| **TMDBModule** | Queries TMDB v3 API, parses credits/images, prevents duplicate imports | Movie Controller | TMDB HTTP Client, Storage Service |
| **MovieModule** | CRUD operations, catalog search, filters, state transitions | Admin & Mobile APIs | Postgres (`movies`, `genres`, `cast`) |
| **UploadModule** | Manages chunked upload sessions, generates upload tokens, verifies files | Admin Controller | Storage Provider, Postgres (`upload_jobs`) |
| **VideoProcessModule** | Runs FFmpeg encoding, generates HLS 360p-1080p, encrypts segments | Worker Queue | Storage Provider, Crypto, Postgres (`processing_jobs`) |
| **StorageModule** | Central abstraction over private cloud/local asset storage | Upload, Video, Movie | AWS S3 SDK / File System Adapter |
| **PublishingModule** | Handles status changes, scheduled publishing cron, cache invalidation | Admin API, Cron Worker| MovieModule, Redis Cache |
| **PlaybackModule** | Verifies entitlements, enforces concurrency, serves playlists & AES keys| Mobile Streaming Client | Redis (Sessions), Crypto, Storage |
| **AnalyticsModule** | Aggregates views, watch time, completion rates, system metrics | Admin Dashboard | Postgres (`playback_events`, `watch_history`) |

---

## 3. End-to-End Data Flow

### 3.1 Media Ingestion & Processing Flow
```mermaid
sequenceDiagram
    autonumber
    actor Admin as Admin Dashboard
    participant API as Backend API
    participant DB as PostgreSQL
    participant Storage as Private Object Storage
    participant Queue as Redis Job Queue
    participant Worker as Transcoding Worker (FFmpeg)

    Admin->>API: POST /api/v1/admin/uploads/initiate (fileSize, mimeType, movieId)
    API->>DB: Create UploadJob (PENDING)
    API-->>Admin: Return uploadId + Chunk upload instructions
    loop Chunk Upload
        Admin->>API: PUT /api/v1/admin/uploads/{uploadId}/chunks/{partNumber}
        API->>Storage: Store chunk to temporary staging
    end
    Admin->>API: POST /api/v1/admin/uploads/{uploadId}/complete
    API->>Storage: Assemble & verify file integrity (SHA-256)
    API->>DB: Update UploadJob (COMPLETED), Movie (PROCESSING)
    API->>Queue: Push VideoTranscodeJob (uploadId, movieId)
    Queue->>Worker: Consume VideoTranscodeJob
    Worker->>Storage: Stream raw master video
    Worker->>Worker: Probe media (ffprobe) & generate 4 ABR renditions (1080p, 720p, 480p, 360p)
    Worker->>Worker: Generate AES-128 key & encrypt HLS segments (.ts)
    Worker->>Storage: Upload encrypted segments & .m3u8 playlists
    Worker->>DB: Record VideoRenditions & ProcessingJob (COMPLETED)
    Worker->>DB: Update Movie status to READY
```

### 3.2 Secure Playback Authorization Flow
```mermaid
sequenceDiagram
    autonumber
    actor App as Android Streaming App
    participant API as Playback Controller
    participant Auth as Auth & Entitlement Guard
    participant SessionMgr as Playback Session Manager
    participant DB as PostgreSQL
    participant Delivery as Authenticated Media Delivery

    App->>API: POST /api/v1/playback/session (movieId, deviceId)
    API->>Auth: Validate user access token & subscription
    API->>SessionMgr: Check concurrent stream limit (max 2)
    alt Exceeded Concurrent Stream Limit
        SessionMgr-->>App: 409 Conflict: Max concurrent streams reached
    else Within Allowed Limits
        SessionMgr->>DB: Create PlaybackSession (ACTIVE, token, expiresAt)
        API-->>App: Return playbackSessionToken & dynamic Master Playlist URL
    end
    
    App->>Delivery: GET /api/v1/playback/stream/{token}/master.m3u8
    Delivery->>SessionMgr: Validate session token & IP
    Delivery-->>App: Master Playlist (with relative variant URIs)

    App->>Delivery: GET /api/v1/playback/stream/{token}/720p/index.m3u8
    Delivery-->>App: Variant Playlist with #EXT-X-KEY URI -> /api/v1/playback/keys/{keyId}?token=...

    App->>API: GET /api/v1/playback/keys/{keyId}?token={token}
    API->>SessionMgr: Validate session active & key access
    API-->>App: Return 16-byte raw AES-128 decryption key

    loop Playback Heartbeat
        App->>API: POST /api/v1/playback/heartbeat (token, currentPositionSeconds)
        API->>DB: Update PlaybackSession & WatchHistory
        API-->>App: 200 OK (Keep-Alive)
    end
```

---

## 4. Key Architectural Decisions (ADR)

### ADR-01: Encrypted HLS with Dynamic Key Delivery vs. Hardware DRM
- **Context**: The platform requires secure streaming preventing naive file downloads, with upgradeability to Widevine/FairPlay.
- **Decision**: Implement AES-128 envelope encryption for HLS segments where each rendition receives uniquely generated keys. Key endpoints require verified, active playback session tokens and enforce device concurrency.
- **Rationale**: Widevine Modular DRM requires third-party licensing (Widevine CWIP) and specialized cloud KMS integrations. AES-128 provides industry-standard initial broadcast security, zero playback lag on Android ExoPlayer, and the architecture cleanly abstracts key delivery so Widevine license servers can plug in without breaking API contracts.

### ADR-02: Private Storage with Authenticated Proxy/Pre-Signed URLs
- **Context**: Content piracy occurs when public S3/GCS bucket URLs or persistent CDN links are shared.
- **Decision**: All storage buckets are strictly private. All media access is brokered via the backend streaming controller or short-lived, IP/Session-bound signed URLs (TTL: 60s). Clients never see origin bucket details.

### ADR-03: Asynchronous Transcoding via Background Worker Queue
- **Context**: Video encoding requires heavy CPU/GPU computation and takes minutes for multi-gigabyte media.
- **Decision**: Web application threads immediately return 202 Accepted on upload completion. A background queue (BullMQ or in-memory reliable queue with persistent DB tracking) handles transcoding with automatic retries and progress updates.

