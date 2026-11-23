# Project Overview: OTT Movie Streaming Backend ("KMovie")

## 1. Executive Summary & Purpose
The **KMovie Backend** is an enterprise-grade, high-performance Over-The-Top (OTT) video streaming backend engineered to support two distinct consumer tiers:
1. **Admin Dashboard (Web/Desktop)**: Operational control plane for catalog management, TMDB metadata imports, chunked/resumable video uploads, background encoding pipelines, scheduled publishing, user management, audit logging, and platform analytics.
2. **Android Streaming Application (Mobile/TV/Tablet)**: High-speed, secure, low-latency client application consuming personalized content feeds, categorized collections, synchronized watch history, and adaptive bitrate (ABR) encrypted video streams.

The architecture emphasizes **Zero-Trust Security**, **Clean Separation of Concerns**, **Decoupled Asynchronous Processing**, and **Resilient Content Delivery**, guaranteeing that raw media assets and direct storage credentials never reach client applications.

---

## 2. System Boundaries & Core Entities
```
+-----------------------------------------------------------------------------------------+
|                                    KMOVIE ECOSYSTEM                                     |
|                                                                                         |
|  +--------------------+                                      +-----------------------+  |
|  |  Admin Dashboard   |                                      | Android Streaming App |  |
|  |  (React/Next.js)   |                                      |  (Kotlin / ExoPlayer) |  |
|  +---------+----------+                                      +-----------+-----------+  |
|            |                                                             |              |
|            | REST / TLS 1.3                                              | REST / HLS   |
|            v                                                             v              |
|  +-----------------------------------------------------------------------------------+  |
|  |                                  API GATEWAY / LOAD BALANCER                      |  |
|  +-----------------------------------------+-----------------------------------------+  |
|                                            |                                            |
|                                            v                                            |
|  +-----------------------------------------------------------------------------------+  |
|  |                           MODULAR BACKEND APPLICATION (NODE/TS)                   |  |
|  |  - Auth & RBAC               - Movie Management          - Secure Playback        |  |
|  |  - TMDB Ingestion            - Upload Coordination       - Key Delivery (AES-128) |  |
|  |  - Catalog & Collections     - Publishing Engine         - Audit & Analytics      |  |
|  +---------------------+-------------------+---------------------+-------------------+  |
|                        |                   |                     |                      |
|           +------------+     +-------------+----+      +---------+---------+            |
|           v                  v                  v      v                   v            |
|    +--------------+   +---------------+   +----------------+   +---------------------+  |
|    | PostgreSQL   |   | Redis 7       |   | Storage Origin |   | Background Encoding |  |
|    | Primary DB   |   | Cache / Queue |   | (Private S3/   |   | Worker Cluster      |  |
|    | (Normalized) |   | & Rate Limit  |   | Local Enc.)    |   | (FFmpeg / HLS)      |  |
|    +--------------+   +---------------+   +----------------+   +---------------------+  |
+-----------------------------------------------------------------------------------------+
```

---

## 3. Scope of Features

### 3.1 Identity, Access & Governance
- Multi-tier role-based access control (`SUPER_ADMIN`, `ADMIN`, `EDITOR`, `UPLOADER`).
- Subscriber accounts with password hashing (Argon2id/Bcrypt), activation states, session revocation, and device binding.
- Immutable admin audit trails for regulatory compliance and operational security.

### 3.2 Metadata Ingestion (TMDB)
- Resilient client integration fetching movies, directors, crew, cast, high-res posters, backdrops, release dates, age ratings, and IMDb linkages.
- De-duplication engine preventing accidental re-imports while enabling idempotent updates.

### 3.3 Catalog & Movie Lifecycle Management
- Multi-state lifecycle: `DRAFT` -> `UPLOADING` -> `PROCESSING` -> `READY` -> `SCHEDULED` -> `LIVE` -> `UNPUBLISHED` -> `ARCHIVED` -> `FAILED`.
- Multi-language audio tracks and multi-lingual WebVTT subtitle management.
- Dynamic collections (Trending, Featured, Top Rated, Genre/Language groupings).

### 3.4 Direct & Multipart Storage Uploads
- Chunked, resumable direct uploads for multi-gigabyte master videos.
- Signed, short-lived, single-purpose upload tokens preventing credential exposure.
- File validation (magic bytes, MIME type, SHA-256 integrity checks).

### 3.5 Media Processing & Encoding Pipeline
- Asynchronous task worker decoupling API throughput from video transcoding workloads.
- FFmpeg-driven adaptive bitrate HLS packaging (Master playlist + 1080p, 720p, 480p, 360p).
- Automated HLS AES-128 envelope encryption with unique dynamic keys per rendition.
- Extensible architecture ready for Widevine / FairPlay DRM integration.

### 3.6 Secure Content Delivery & Playback
- Zero direct access to storage: media segments and master playlists are delivered through an authenticated media gateway or pre-signed edge URLs with IP/User-Agent and short expiration locks.
- Dedicated, verified Playback Session management with concurrent device limits and heartbeats.
- Secure, authenticated key retrieval endpoint verifying active playback sessions before serving AES decryption keys.

### 3.7 Consumer Experience & Telemetry
- Watchlist, continue watching, resume offset persistence across devices.
- Comprehensive platform analytics: concurrent sessions, stream completions, popular genres, storage usage, and error rates.

---

## 4. Architectural Principles
1. **Zero-Trust Asset Exposure**: Neither raw video files, internal object storage buckets, nor encryption keys are ever made public.
2. **Deterministic State Machine**: Movies and processing jobs transition strictly through well-defined lifecycle states with audit checkpoints.
3. **Fail-Safe Asynchrony**: Long-running media jobs are executed out-of-band with automatic exponential backoff, worker dead-letter queues, and health probes.
4. **Platform Portability**: Deployable via Docker containerization with configurable cloud storage (S3/GCS/MinIO) or local sandboxed storage for testing.

