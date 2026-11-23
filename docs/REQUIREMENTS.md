# Requirements Specification: KMovie OTT Backend

## 1. Functional Requirements (FR)

### 1.1 Authentication & User Management
- **FR-AUTH-01 (Admin Roles)**: Support roles:
  - `SUPER_ADMIN`: Complete access, role assignment, system configuration, audit logs, billing.
  - `ADMIN`: User management, catalog management, publishing, reports, analytics.
  - `EDITOR`: Metadata curation, collections, subtitle/audio management, scheduling.
  - `UPLOADER`: Video upload initialization, file replacement, processing trigger only.
- **FR-AUTH-02 (User Auth)**: Subscriber registration with email validation, secure password hashing (Argon2id/Bcrypt, min 10 rounds), login returning short-lived JWT Access Token (15 mins) and rotating Refresh Token (7 days).
- **FR-AUTH-03 (Account Lifecycle)**: Account activation, suspension by admin, password reset via secure temporary tokens.
- **FR-AUTH-04 (Session Governance)**: Persistent session tracking per device; capability to force-revoke individual or all user sessions.
- **FR-AUTH-05 (Audit Trail)**: Every administrative mutation (create, update, delete, publish, role change) must generate an immutable audit log record containing admin ID, IP address, user-agent, action, entity type, entity ID, and payload delta.

### 1.2 TMDB Metadata Integration
- **FR-TMDB-01 (Search & Fetch)**: Query TMDB v3 API by query string or external TMDB ID (`movie/{id}?append_to_response=credits,keywords,release_dates`).
- **FR-TMDB-02 (Data Extraction)**: Ingest Title, Original Title, Plot Overview, Poster Path, Backdrop Path, Release Date, Runtime, Original Language, Genres, Directors, Lead Cast, IMDb ID, Content Ratings.
- **FR-TMDB-03 (Deduplication)**: Enforce unique constraint on external TMDB ID within the movie repository. Attempted re-imports must warn the administrator or update existing records idempotently.
- **FR-TMDB-04 (Asset Ingestion)**: Automatically pull TMDB backdrop and poster images, download them to internal private object storage, verify image integrity, and update local asset pointers.
- **FR-TMDB-05 (Attribution)**: Adhere strictly to TMDB API Terms of Use, providing TMDB attribution logos/strings without claiming TMDB endorsement.

### 1.3 Movie Catalog & Content Management
- **FR-CAT-01 (Attributes)**: Every movie record must contain:
  `id`, `external_id`, `title`, `original_title`, `overview`, `poster_asset_id`, `backdrop_asset_id`, `release_date`, `runtime_minutes`, `original_language`, `imdb_id`, `age_rating`, `is_featured`, `is_premium`, `status`, `scheduled_at`, `published_at`, `created_at`, `updated_at`.
- **FR-CAT-02 (State Transitions)**: State machine:
  `DRAFT` -> `UPLOADING` -> `PROCESSING` -> `READY` -> `SCHEDULED` -> `LIVE` -> `UNPUBLISHED` -> `ARCHIVED` -> `FAILED`.
- **FR-CAT-03 (Publishing Preconditions)**: A movie CANNOT transition to `SCHEDULED` or `LIVE` unless status is `READY` (meaning master video and renditions are processed and verified).
- **FR-CAT-04 (Filtering & Pagination)**: Admin and mobile list endpoints must support page/limit cursor pagination, search by title/director/actor, filter by genre, status, rating, premium flag, and release year.

### 1.4 Video Upload & Storage
- **FR-UPL-01 (Zero Storage Credential Leak)**: Client applications must NEVER receive raw cloud storage keys, master bucket names, or internal storage host endpoints.
- **FR-UPL-02 (Upload Authorization)**: Initiating upload requires creating an `UploadJob` record and issuing signed, time-bounded (max 60 min) upload URLs/tokens.
- **FR-UPL-03 (Multipart Chunks)**: Files > 50MB must support resumable chunked multipart upload (minimum part size 5MB, up to 10,000 parts).
- **FR-UPL-04 (File Validation)**: Upon upload completion, server verifies file magic bytes (`ftypmp42`, `isom`, `matroska`), audio/video stream availability, file size limits, and SHA-256 checksum.

### 1.5 Video Transcoding & Packaging
- **FR-VID-01 (Asynchronous Processing)**: Transcoding jobs execute in background worker queues; API requests are never blocked.
- **FR-VID-02 (Multi-Bitrate Renditions)**: Transcode master video into 4 standard HLS variants:
  - `1080p`: 1920x1080, 5000 kbps video, 192 kbps AAC audio
  - `720p`: 1280x720, 2800 kbps video, 128 kbps AAC audio
  - `480p`: 854x480, 1400 kbps video, 96 kbps AAC audio
  - `360p`: 640x360, 800 kbps video, 64 kbps AAC audio
- **FR-VID-03 (HLS Packaging & Encryption)**: Produce fragmented MPEG-TS or fMP4 segments (6s duration) with master `.m3u8` playlist. Segments are encrypted using AES-128 with dynamic Key URIs pointing to authenticated backend key delivery endpoints.
- **FR-VID-04 (Failure Handling)**: Automatic retries (up to 3 times with exponential backoff) on transcoding crash or timeout. Mark `FAILED` with actionable error diagnostics if retries exhaust.

### 1.6 Secure Playback Delivery
- **FR-PB-01 (Session Initialization)**: Playback requires client calling `POST /api/v1/playback/session` with device details and movie ID. Backend verifies user subscription/entitlement, active device count, and creates a `PlaybackSession` with a short-lived playback token.
- **FR-PB-02 (Key Delivery Verification)**: HLS players request encryption keys at `/api/v1/playback/keys/{keyId}`. The backend serves the 16-byte raw key ONLY if:
  - The request carries a valid, non-expired Playback Token.
  - The associated `PlaybackSession` is in state `ACTIVE`.
  - The IP and User-Agent match session fingerprint.
- **FR-PB-03 (Heartbeat & Concurrency)**: Clients must send a heartbeat ping every 30-60 seconds. Concurrency limit is strictly enforced (e.g., maximum 2 concurrent streams per subscriber account). Exceeding limits revokes the older session or rejects the new one.
- **FR-PB-04 (Progress Sync)**: Heartbeat records current playback position (`currentTimeSeconds`), synchronizing `WatchHistory` ("Continue Watching").

### 1.7 Subtitles & Audio Tracks
- **FR-SUB-01 (Subtitles)**: Support uploading WebVTT (`.vtt`) and SubRip (`.srt`, auto-converted to VTT) tracks with ISO 639-1 language codes, label, and default flag.
- **FR-AUD-02 (Audio Tracks)**: Support multi-track alternate audio (stereo/5.1) associated with HLS master playlists.

---

## 2. Non-Functional Requirements (NFR)

### 2.1 Security & Protection
- **NFR-SEC-01**: OWASP Top 10 compliance: input sanitization via Zod/Joi, parameterized SQL queries, strict CORS, rate-limiting on sensitive auth and playback routes.
- **NFR-SEC-02**: All communication strictly over TLS 1.3 / HTTPS.
- **NFR-SEC-03**: No cleartext secrets in database (passwords hashed via Argon2id, API tokens hashed via SHA-256, video encryption keys stored encrypted using AES-256-GCM server master key).

### 2.2 Performance & Scalability
- **NFR-PERF-01**: Catalog and feed API response time < 80ms p95 under standard load.
- **NFR-PERF-02**: Playback session generation < 120ms p95.
- **NFR-PERF-03**: Video segments and playlists served with edge caching headers (Cache-Control: private, max-age=6 for live playlists; max-age=86400 for immutable segments).

### 2.3 Reliability & Availability
- **NFR-REL-01**: System availability target: 99.95%.
- **NFR-REL-02**: Idempotent upload and processing jobs; duplicate trigger requests do not generate redundant cloud compute.
- **NFR-REL-03**: Database transactions (ACID) for publishing state transitions and watch history commits.

