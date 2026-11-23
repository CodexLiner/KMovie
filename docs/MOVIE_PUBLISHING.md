# Movie Lifecycle & Publishing Workflow

## 1. Complete Movie Status Lifecycle

```mermaid
stateDiagram-v2
    [*] --> DRAFT : Create Movie or Import TMDB
    DRAFT --> UPLOADING : Master Upload Initiated
    UPLOADING --> PROCESSING : Master Upload Completed
    UPLOADING --> DRAFT : Upload Cancelled
    PROCESSING --> READY : Transcoding & Validation Succeeded
    PROCESSING --> FAILED : Transcoding Failed (Retries exhausted)
    FAILED --> PROCESSING : Admin Re-triggers Processing

    READY --> LIVE : Immediate Publish
    READY --> SCHEDULED : Schedule for Future Date
    SCHEDULED --> LIVE : Scheduled Cron Trigger
    SCHEDULED --> READY : Cancel Schedule

    LIVE --> UNPUBLISHED : Admin Unpublishes
    UNPUBLISHED --> LIVE : Re-publish
    UNPUBLISHED --> ARCHIVED : Archive Movie
    ARCHIVED --> UNPUBLISHED : Restore Movie
    
    READY --> UPLOADING : Replace Video Master
    LIVE --> UPLOADING : Replace Video Master (Keeps live until new is ready)
```

---

## 2. Publishing Rules & Validation Guardrails

1. **Pre-Publishing Integrity Verification**:
   Before a movie can transition to `LIVE` or `SCHEDULED`, the publishing validator checks:
   - Status must be `READY`.
   - Master video record exists in `video_files`.
   - At least 3 HLS renditions (e.g. 1080p, 720p, 480p) exist and are verified in `video_renditions`.
   - Master `.m3u8` playlist file exists in storage.
   - Poster image is assigned and uploaded.
   - At least 1 genre is assigned.
   - Title, overview, runtime, and age rating are non-empty.
2. **Automated Scheduled Publishing Worker**:
   - A background cron task runs every 60 seconds (`* * * * *`).
   - Query: `SELECT * FROM movies WHERE status = 'SCHEDULED' AND scheduled_at <= NOW()`.
   - For each matching movie, update `status = 'LIVE'`, set `published_at = NOW()`, record admin audit log, and invalidate consumer feed caches in Redis.
3. **Unpublishing Immediate Revocation**:
   - When a movie is marked `UNPUBLISHED` or `ARCHIVED`:
     - Its status is updated immediately in the database.
     - All active playback sessions for that movie in `playback_sessions` are updated to `REVOKED`.
     - Future playlist requests or key requests for that movie return `403 Forbidden: Movie is no longer available`.
     - Redis catalog caches are purged immediately.

