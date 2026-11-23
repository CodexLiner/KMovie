# Background Jobs & Asynchronous Workers

## 1. Background Processing Architecture
To maintain sub-100ms API responsiveness, resource-heavy operations are offloaded to asynchronous background workers.

```mermaid
flowchart TD
    API[Backend API Thread] -->|Push Job| Queue[(Job Queue / DB Worker)]
    Queue -->|Fetch Next Job| WorkerCluster[Background Worker Engine]
    
    subgraph Worker Tasks
        WorkerCluster --> T1[1. Video Transcoding & HLS Packaging]
        WorkerCluster --> T2[2. Scheduled Movie Publishing Cron]
        WorkerCluster --> T3[3. Playback Session Heartbeat Cleaner]
        WorkerCluster --> T4[4. Expired Upload Chunk Purging]
        WorkerCluster --> T5[5. TMDB Image Sync & Storage Ingestion]
    end

    T1 & T2 & T3 & T4 & T5 -->|Update Status & Logs| DB[(PostgreSQL Database)]
```

---

## 2. Job Categories & Specifications

### 2.1 Video Transcoding Job (`video_transcode`)
- **Trigger**: Fired when an admin completes master video upload (`POST /uploads/{id}/complete`).
- **Concurrency**: Configurable (e.g., 2 concurrent encodes per CPU core limit).
- **Phases**:
  1. `VALIDATING`: Run `ffprobe` to verify audio/video streams and dimensions.
  2. `TRANSCODING`: Spawn FFmpeg child processes for 360p, 480p, 720p, and 1080p.
  3. `ENCRYPTING`: Apply AES-128 key generation and segment encryption.
  4. `VERIFYING`: Check generated manifests and file checksums.
- **Retry Strategy**: Up to 3 retries with exponential backoff (2m, 5m, 15m).
- **Timeout**: 120 minutes maximum execution time before worker termination.

### 2.2 Scheduled Publishing Worker (`movie_scheduler`)
- **Schedule**: Every minute (`* * * * *`).
- **Action**: Queries `movies` where `status = 'SCHEDULED'` and `scheduled_at <= NOW()`. Promotes them to `LIVE` in a single atomic transaction.

### 2.3 Session & Heartbeat Reaper (`session_reaper`)
- **Schedule**: Every 2 minutes.
- **Action**: Marks `playback_sessions` as `EXPIRED` if `status = 'ACTIVE'` and `last_heartbeat_at < NOW() - INTERVAL '90 seconds'`. Releases concurrent stream slots for subscribers.

### 2.4 Orphan Asset Cleaner (`storage_cleanup`)
- **Schedule**: Daily at 03:00 UTC.
- **Action**: Identifies abandoned multipart upload jobs older than 24 hours and orphaned assets with no foreign keys in `movies`, deleting physical files from storage.

