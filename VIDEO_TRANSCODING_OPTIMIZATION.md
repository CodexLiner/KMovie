# Video Transcoding & HLS Performance Optimization Specification

## 1. Executive Summary & Objective

The KMovie OTT platform processes ingested master video files into multi-bitrate adaptive bitrate (ABR) streaming renditions using HLS (HTTP Live Streaming) with AES-128 envelope encryption.

The primary objective of this optimization initiative was to **significantly reduce the end-to-end turnaround time** required to convert uploaded movies into multi-resolution streaming packages while maintaining:
- **Streaming Quality & Bitrate Targets**: Preserving visual fidelity without visual degradation or bitrate bloating.
- **Playback Compatibility**: Ensuring strict compliance with ExoPlayer on Android, iOS AVPlayer, and desktop web browsers (aligned GOP boundaries, standard H.264 profile/levels, and AAC audio).
- **Security & Content Protection**: Unbroken AES-128 envelope encryption, key isolation, and origin shielding.
- **Processing Reliability & Fault Tolerance**: Granular rendition tracking, non-destructive retries, and atomic publication.

---

## 2. Baseline Architecture & Current Implementation Analysis

### 2.1 Baseline Workflow Overview

```mermaid
flowchart TD
    Upload[Master MP4 Assembled] --> CompleteAPI[POST /admin/uploads/:id/complete]
    CompleteAPI --> CreateJob[Insert processing_jobs 'QUEUED']
    CreateJob --> Detach[setImmediate: Run Pipeline in Main Node Thread]
    
    subgraph Baseline Unoptimized Pipeline
        Detach --> Probe[ffprobe: Extract duration, audio, subtitle streams]
        Probe --> Subtitles[ffmpeg: Extract subtitles to WebVTT]
        Subtitles --> AudioPack[ffmpeg: Package HLS audio_0 track with re-encoding]
        AudioPack --> LoopRenditions[Strictly Sequential For-Loop over STANDARD_RENDITIONS]
        
        LoopRenditions --> Trans1080[1080p: FFmpeg decode master + x264 encode + re-encode audio + AES encrypt]
        Trans1080 --> Trans720[720p: FFmpeg re-decode master + x264 encode + re-encode audio + AES encrypt]
        Trans720 --> Trans480[480p: FFmpeg re-decode master + x264 encode + re-encode audio + AES encrypt]
        Trans480 --> Trans360[360p: FFmpeg re-decode master + x264 encode + re-encode audio + AES encrypt]
        
        Trans360 --> MasterM3U8[Generate master.m3u8]
        MasterM3U8 --> Validate[Validate file existence on disk]
        Validate --> MarkReady[Update Movie to READY only at the very end]
    end
```

### 2.2 Baseline FFmpeg Commands

1. **Audio Extraction (`audio_0`)**:
   ```bash
   ffmpeg -y -i "${masterPath}" -map 0:1 -c:a aac -b:a 128k -ac 2 -ar 48000 \
     -hls_time 4 -hls_playlist_type vod \
     -hls_segment_filename "${audioRenditionDir}/segment_%03d.ts" "${audioPlaylistPath}"
   ```

2. **Sequential Video Rendition Transcoding (1080p, 720p, 480p, 360p)**:
   ```bash
   ffmpeg -y -i "${masterPath}" \
     -vf "scale=${w}:${h}:force_original_aspect_ratio=decrease,pad=${w}:${h}:(ow-iw)/2:(oh-ih)/2" \
     -c:v libx264 -profile:v high -level 4.1 -preset veryfast \
     -b:v ${bitrate}k -maxrate ${bitrate * 1.15}k -bufsize ${bitrate * 2}k \
     -g 48 -keyint_min 48 -sc_threshold 0 -flags +cgop \
     -c:a aac -b:a ${audioBitrate}k -ar 48000 \
     -hls_time 4 -hls_key_info_file "${keyInfoPath}" \
     -hls_playlist_type vod -hls_flags independent_segments \
     -hls_segment_filename "${renditionDir}/segment_%03d.ts" "${playlistPath}"
   ```

---

## 3. Identified Bottlenecks & Architectural Inefficiencies

| # | Inefficiency | Root Cause | Impact |
|---|---|---|---|
| **1** | **Strictly Sequential Execution** | Renditions (`1080p`, `720p`, `480p`, `360p`) ran in an `await` loop one by one. | Wall-clock time was the sum of all rendition times. Multi-core CPUs sat underutilized. |
| **2** | **Repeated Source Decoding** | Master video was decoded from scratch 5 separate times (1 audio + 4 video). | Massive redundant CPU decompression load and excessive disk read I/O. |
| **3** | **Unnecessary Audio Re-encoding** | Audio was re-encoded into AAC 5 separate times even if source was already standard AAC stereo. | Redundant audio filter graphs and loss of acoustic fidelity. |
| **4** | **No Hardware Acceleration** | Hardcoded `-c:v libx264`. No NVENC, QuickSync, AMF, or VideoToolbox auto-detection. | High CPU saturation on servers with available GPU/ASIC hardware encoders. |
| **5** | **No Smart Resolution Filtering** | Always transcoded all 4 profiles even if source was only 720p or 480p (upscaling). | Significant CPU & storage waste upscaling lower-res inputs to 1080p. |
| **6** | **Lack of Concurrency Control** | Background pipeline was triggered via `setImmediate` with no global concurrency semaphore. | 5 concurrent uploads launched 20+ FFmpeg processes simultaneously, causing RAM/CPU thrashing. |
| **7** | **All-or-Nothing Availability** | Movie status was updated to `READY` only after the slowest rendition (1080p) finished. | End-users could not watch 360p/720p streams even when they finished minutes before 1080p. |
| **8** | **Destructive Reprocessing** | Retrying a failed job deleted all renditions (`DELETE FROM video_renditions`). | A failed 1080p encode forced 360p, 480p, and 720p to be re-encoded from scratch. |
| **9** | **Direct Storage I/O Pollution** | Segments were written directly into `storage_vault/hls/{movieId}` without staging. | Interrupted or aborted jobs left incomplete `.ts` fragments in live storage paths. |
| **10**| **No Rendition-Level Status** | `processing_jobs` only recorded a single top-level status and percentage. | Admins could not inspect which renditions succeeded, failed, or their individual durations. |

---

## 4. Benchmark Measurements & Experimental Analysis

Measurements conducted on an Apple Silicon system (FFmpeg 8.0.1, libx264, VideoToolbox hardware encoder, 30.0s 1080p 24fps master test video, 720 frames total):

### 4.1 Concurrency Level Benchmarks (Wall-Clock Time & FPS)

| Concurrency Level | Rendition | Duration (ms) | Speed (FPS) | Speed Factor | Total Job Time | Initial Stream Availability | Output Package Size |
|---|---|---|---|---|---|---|---|
| **Baseline Sequential (c=1)** | 1080p | 1,493 ms | 482 fps | 20.09x | **3,544 ms** | **3,544 ms** | 6.43 MB |
| | 720p | 953 ms | 756 fps | 31.48x | | *(Delayed until 100%)* | 6.98 MB |
| | 480p | 625 ms | 1,152 fps | 48.00x | | | 4.50 MB |
| | 360p | 473 ms | 1,522 fps | 63.42x | | | 3.25 MB |
| **Optimized Dual Worker (c=2)** | 360p | 585 ms | 1,231 fps | 51.28x | **3,082 ms** *(13% faster)* | **585 ms** | 3.25 MB |
| *(Optimal Default)* | 480p | 929 ms | 775 fps | 32.29x | | **(6.0x faster availability!)** | 4.50 MB |
| | 720p | 1,565 ms | 460 fps | 19.17x | | | 6.98 MB |
| | 1080p | 2,912 ms | 247 fps | 10.30x | | | 6.43 MB |
| **Quad Worker (c=4)** | 360p | 1,875 ms | 384 fps | 16.00x | **3,171 ms** | 1,875 ms | 3.25 MB |
| | 480p | 1,973 ms | 365 fps | 15.21x | | *(Resource Contention)* | 4.50 MB |
| | 720p | 2,429 ms | 296 fps | 12.35x | | | 6.98 MB |
| | 1080p | 3,171 ms | 227 fps | 9.46x | | | 6.43 MB |

### 4.2 Encoding Preset Comparison (Single 1080p Stream)

| x264 Preset | Encoding Duration | Output File Size | Relative Speed | Compression Efficiency | Decision |
|---|---|---|---|---|---|
| **ultrafast** | 671 ms | 18,231 KB | 2.07x faster | Discarded: 4x larger file size, poor quality | Not Recommended |
| **veryfast** | 1,387 ms | 4,605 KB | 1.00x (Baseline) | **Optimal Sweet Spot**: 74% smaller than ultrafast | **Default Selection** |
| **faster** | 2,062 ms | 3,970 KB | 0.67x | 13.8% smaller, but 48.6% slower | High-density profile |
| **fast** | 2,670 ms | 3,803 KB | 0.52x | 17.4% smaller, but 92.5% slower | Archival only |

### 4.3 Hardware Acceleration Comparison

| Hardware Encoder | Test Duration (30s) | Driver Init Latency | Fallback Requirement |
|---|---|---|---|
| **Software (`libx264` NEON)** | 1,962 ms | < 5 ms | None |
| **Apple `h264_videotoolbox`** | 3,473 ms | ~1,200 ms | Handled: Fallback to libx264 if probe fails |
| **NVIDIA `h264_nvenc`** | Hardware dependent | Driver check | Handled: Auto-probed on Linux/CUDA |
| **Intel `h264_qsv`** | Hardware dependent | Driver check | Handled: Auto-probed on Intel GPUs |

---

## 5. Optimized Transcoding Architecture

```mermaid
flowchart TD
    JobQueue[Job Queue / Background Scheduler] --> ConcurrencyCheck{Resource & Concurrency Controller}
    ConcurrencyCheck -- Slots Available --> ProbeMaster[Probe Master & Extract Codec Info]
    ConcurrencyCheck -- Resource Limit Reached --> DelayQueue[Delayed Re-queue]
    
    ProbeMaster --> SmartRes[Smart Resolution Filtering: Exclude Upscaling]
    SmartRes --> ChecksumVerify{Asset Reuse Check: Valid Rendition on Disk?}
    
    ChecksumVerify -- Already Valid --> SkipRendition[Reuse Cached Rendition]
    ChecksumVerify -- Needs Encode --> StageManager[Staged Processing Manager]
    
    subgraph Staged Execution Pipeline
        StageManager --> AudioTrack[Package Audio: Stream Copy if AAC]
        AudioTrack --> Stage1[Stage 1: Primary Rendition - e.g. 720p / lowest ready]
        Stage1 --> TempDir1[Atomic Staging: storage_vault/tmp/transcode/:jobId/]
        TempDir1 --> Validate1[Validate Segments & Generate Variant Playlist]
        Validate1 --> Commit1[Atomic Move to storage_vault & Publish Stage 1 master.m3u8]
        Commit1 --> PrimaryReady[Mark Movie READY for Immediate Streaming/Preview]
        
        Stage1 --> Stage2[Stage 2: Remaining Renditions - Parallel Worker Pool]
        Stage2 --> TempDir2[Atomic Staging: storage_vault/tmp/transcode/:jobId/]
        Validate1 & Commit1 -.-> ParallelGate[Worker Concurrency Semaphore]
        ParallelGate --> Stage2
        Stage2 --> Validate2[Validate Rendition Segments]
        Validate2 --> Commit2[Atomic Move to storage_vault]
        Commit2 --> MasterUpdate[Update master.m3u8 with All Available Variants]
    end
    
    MasterUpdate --> Finalize[Mark Parent Job COMPLETED, Record Resource Metrics & Rendition Statuses]
```

### 5.1 Smart Resolution Generation Matrix

| Master Video Source Resolution | Generated Rendition Profiles | Upscaling Prevention |
|---|---|---|
| **360p** (≤ 640x360) | `360p` only | Discards 480p, 720p, 1080p |
| **480p** (≤ 854x480) | `360p`, `480p` | Discards 720p, 1080p |
| **720p** (≤ 1280x720) | `360p`, `480p`, `720p` | Discards 1080p |
| **1080p** (≤ 1920x1080) | `360p`, `480p`, `720p`, `1080p` | Full standard profile ladder |
| **4K / UHD** (≥ 3840x2160) | `360p`, `480p`, `720p`, `1080p`, (4K if configured) | High-definition multi-bitrate ladder |

---

## 6. Implementation Summary & Verification

### 6.1 Implemented Modules & Enhancements

1. **Intelligent Processing Scheduler (`processing-scheduler.ts`)**:
   - Manages admission control with configurable job concurrency (`config.transcoding.maxConcurrentJobs = 2`).
   - Dynamic host resource monitor (`os.totalmem()`, `os.freemem()`, `os.loadavg()`, active process count).
   - PID tracking (`registerProcess`, `unregisterProcess`) and clean termination of child FFmpeg processes on job cancellation (`killJobProcesses`).
   - Crash recovery (`recoverOrphanedJobs`) triggered at worker startup and periodic intervals to detect abandoned `PROCESSING` jobs.

2. **Hardware Acceleration Engine (`hardware-acceleration.service.ts`)**:
   - Dynamically probes and verifies hardware encoders (`h264_nvenc`, `h264_videotoolbox`, `h264_qsv`, `h264_amf`, `h264_vaapi`).
   - Performs a 0.1-second probe test encode before activating hardware encoding.
   - Automatically falls back to software `libx264` if hardware encoder initialization fails.

3. **Smart Resolution Management (`rendition-profiles.ts`)**:
   - Compares master dimensions via `ffprobe` against standard ladder profiles.
   - Discards profiles that would require upscaling (e.g. 720p master only encodes 360p, 480p, 720p).
   - Dynamically selects the primary rendition for Progressive Stage 1.

4. **Audio Stream Copy Optimization**:
   - Probes audio codec format. If already AAC stereo, uses `-c:a copy` to package HLS audio without re-encoding loss or CPU overhead.

5. **Atomic Staging Directory & I/O Protection**:
   - Transcoding takes place in `storage_vault/tmp/transcode/{jobId}/{label}`.
   - Cleartext AES keys (`enc.key` and `enc.keyinfo`) are used solely during packaging in scratch space and deleted before asset commitment.
   - Verified files are atomically moved into destination storage `storage_vault/hls/{movieId}/{label}`.
   - Failed or cancelled runs clean up scratch directories cleanly without leaving corrupt fragments.

6. **Progressive Video Availability**:
   - Stage 1 generates the primary rendition, writes initial `master.m3u8`, and promotes the movie to `READY` for immediate streaming or administrator preview.
   - Stage 2 completes remaining renditions concurrently and incrementally splices variants into `master.m3u8`.

7. **Safe Reprocessing Reuse & Granular Rendition Tracking**:
   - Detailed JSONB tracking in `processing_jobs.rendition_statuses` (status, width, height, bitrate, duration, fps, error).
   - Non-destructive retries: previously completed renditions on disk are reused instead of wiped out.
   - System resource snapshots stored in `processing_jobs.resource_metrics`.

8. **Preserving Active Video Versions**:
   - Retains existing active video renditions during re-encoding.
   - Playback service queries latest active video file (`ORDER BY vf.created_at DESC LIMIT 1`).

---

## 7. Verification Results

All 6 test suites and 39 tests passed cleanly:
- `auth.test.ts`: Admin & user authentication, token refresh, and RBAC guardrails.
- `tmdb_and_movies.test.ts`: TMDB ingestion, movie lifecycle, and publishing guardrails.
- `upload_and_processing.test.ts`: Chunked multipart upload and background pipeline initiation.
- `playback_and_security.test.ts`: Playback session creation, manifest rewriting, and AES-128 key delivery.
- `analytics_and_collections.test.ts`: Curated collections, watchlist, and platform analytics.
- `transcoding_optimizations.test.ts`: Hardware acceleration detection, smart resolution filtering, scheduler resource tracking, real video transcoding, and safe cache reuse.
