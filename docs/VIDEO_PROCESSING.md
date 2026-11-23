# Video Processing & Transcoding Specification

## 1. Overview & Transcoding Pipeline
Once a master video file is uploaded and verified, it must be transcoded into adaptive bitrate (ABR) streaming renditions using HLS (HTTP Live Streaming), packaged, and encrypted.

```mermaid
flowchart TD
    Start([Upload Completed]) --> Validate[1. Validate file format & probe metadata via ffprobe]
    Validate --> ProbeMetadata[2. Extract width, height, duration, fps, audio channels]
    ProbeMetadata --> CreateJob[3. Create ProcessingJob record in DB with stage 'QUEUED']
    CreateJob --> TranscodeLoop[4. Transcode to multi-bitrate renditions via FFmpeg]
    
    subgraph Rendition Generation
        TranscodeLoop --> R1080[1080p: 1920x1080 @ 5000k, audio 192k]
        TranscodeLoop --> R720[720p: 1280x720 @ 2800k, audio 128k]
        TranscodeLoop --> R480[480p: 854x480 @ 1400k, audio 96k]
        TranscodeLoop --> R360[360p: 640x360 @ 800k, audio 64k]
    end

    R1080 & R720 & R480 & R360 --> Encrypt[5. AES-128 Envelope Encryption of .ts segments]
    Encrypt --> GenPlaylists[6. Generate variant playlists & Master m3u8]
    GenPlaylists --> UploadStorage[7. Transfer HLS assets to private storage]
    UploadStorage --> VerifyAssets[8. Verify all segment files and playlists exist]
    VerifyAssets --> UpdateDB[9. Save video_renditions, mark ProcessingJob COMPLETED]
    UpdateDB --> MarkReady[10. Transition Movie status to READY]
```

---

## 2. Rendition Profiles & Encoding Standards

| Profile | Resolution | Video Bitrate | Maxrate / Bufsize | Audio Bitrate | Audio Codec | Profile / Level |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **1080p** | 1920x1080 | 5000 kbps | 5350k / 7500k | 192 kbps | AAC-LC | High / 4.1 |
| **720p** | 1280x720 | 2800 kbps | 2996k / 4200k | 128 kbps | AAC-LC | Main / 3.1 |
| **480p** | 854x480 | 1400 kbps | 1498k / 2100k | 96 kbps | AAC-LC | Main / 3.1 |
| **360p** | 640x360 | 800 kbps | 856k / 1200k | 64 kbps | AAC-LC | Baseline / 3.0 |

- **Segment Duration**: 6.0 seconds (`-hls_time 6 -hls_list_size 0`).
- **GOP (Group of Pictures)**: Fixed 2-second keyframe interval (`-g 48 -keyint_min 48 -sc_threshold 0` for 24fps) ensuring clean segment boundary switching across bitrates.
- **Color Space**: Rec.709 (`-colorspace bt709 -color_primaries bt709 -color_trc bt709`).

---

## 3. AES-128 Envelope Encryption Workflow

1. **Key Generation**: For each movie encoding run, generate a cryptographically secure 128-bit key (`crypto.randomBytes(16)`) and 128-bit Initialization Vector (`IV`).
2. **Key Storage**: The raw key is encrypted using the server's Master KMS Key (AES-256-GCM) and stored in `video_renditions.encryption_key_encrypted`.
3. **HLS Playlist Encryption Tag**:
   Each variant playlist `.m3u8` specifies:
   ```m3u8
   #EXT-X-KEY:METHOD=AES-128,URI="/api/v1/playback/keys/{keyId}?token={sessionToken}",IV=0x0123456789ABCDEF0123456789ABCDEF
   ```
4. **Segment Delivery**: Video segments (`.ts`) stored in private storage remain encrypted at rest and in transit.

---

## 4. Failure Handling, Retries & Worker Recovery
- **Timeout Monitoring**: If a job stays in `PROCESSING` state for longer than 60 minutes without progress update, the worker heartbeat monitor marks it as timed out.
- **Automatic Retries**: Each job allows up to 3 automatic retries. If FFmpeg exits with an error code (e.g. corrupt input chunk, memory limit), the job increments `retry_count` and re-queues with backoff.
- **Failure Diagnostics**: Detailed stderr logs from FFmpeg are captured and saved in `processing_jobs.logs` so administrators can inspect failures directly from the dashboard.

