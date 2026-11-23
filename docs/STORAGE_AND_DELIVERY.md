# Storage & Media Delivery Architecture

## 1. Storage Architecture Overview
All media and metadata assets reside in **private, isolated storage**. Direct public bucket access (e.g. public S3 ACLs, unauthenticated HTTP directory listing) is strictly disabled.

```
+------------------------------------------------------------------------------------+
|                                PRIVATE STORAGE ROOT                                |
|                                                                                    |
|  /masters/{movieId}/master_{timestamp}.mp4          [Raw master - strictly private]|
|  /uploads/parts/{uploadJobId}/part_{partNumber}     [Transient upload chunks]      |
|  /hls/{movieId}/                                    [Transcoded HLS assets]        |
|      ├── master.m3u8                                                               |
|      ├── 1080p/index.m3u8, segment_000.ts, ...                                     |
|      ├── 720p/index.m3u8, segment_000.ts, ...                                      |
|      ├── 480p/index.m3u8, segment_000.ts, ...                                      |
|      └── 360p/index.m3u8, segment_000.ts, ...                                      |
|  /images/{movieId}/poster.webp, backdrop.webp        [Optimized WebP graphics]      |
|  /subtitles/{movieId}/{lang}.vtt                    [WebVTT captions]              |
|  /audio/{movieId}/{lang}.aac                        [Alternative audio tracks]     |
+------------------------------------------------------------------------------------+
```

---

## 2. Media Delivery Layer & Origin Shielding

```mermaid
flowchart LR
    Client[ExoPlayer / Web Client] --> Gateway[API Gateway / Playback Router]
    Gateway --> SessionAuth{Validate Session Token}
    SessionAuth -- Invalid/Expired --> Deny[403 Forbidden]
    SessionAuth -- Valid --> StorageDriver[Storage Manager Adapter]
    StorageDriver --> PrivateStore[(Private S3 / Local Storage)]
    PrivateStore --> StreamPipe[Secure Pipe / Short-Lived Signed URL]
    StreamPipe --> Client
```

### 2.1 Media Asset Privacy Rules
1. **Never Expose S3 Hostnames or Bucket Names**: The API responses never contain `s3.amazonaws.com`, bucket credentials, or local system paths like `/var/media/...`.
2. **Dynamic Manifest Rewriting**: When serving `master.m3u8` or variant `index.m3u8`, the backend rewrites playlist URLs dynamically, embedding the active `sessionToken` into relative paths:
   ```m3u8
   #EXTM3U
   #EXT-X-VERSION:3
   #EXT-X-STREAM-INF:BANDWIDTH=5000000,RESOLUTION=1920x1080
   /api/v1/playback/stream/pst_98a7c6b5d4e3/1080p/index.m3u8
   #EXT-X-STREAM-INF:BANDWIDTH=2800000,RESOLUTION=1280x720
   /api/v1/playback/stream/pst_98a7c6b5d4e3/720p/index.m3u8
   ```
3. **Segment Level Access Control**: Every `.ts` segment request verifies that the `sessionToken` in the path is active and not expired.

---

## 3. Cache Invalidation Strategy
- **Master Playlists (`.m3u8`)**: `Cache-Control: private, no-cache, no-store, must-revalidate`. Playlists are dynamic because they embed user-specific session tokens and key endpoints.
- **Media Segments (`.ts`)**: `Cache-Control: private, max-age=86400, immutable`. Video segments are immutable by nature once encoded. If a movie's video is replaced, a new directory/version path is generated, preventing stale cache poisoning.
- **Images (Posters, Backdrops)**: `Cache-Control: public, max-age=604800` (7 days) with ETag headers.

