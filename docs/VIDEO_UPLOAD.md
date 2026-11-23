# Video Upload Specification: KMovie OTT Backend

## 1. Overview & Security Principles
Uploading production-grade 4K or 1080p feature film master assets (often 5GB to 50GB) requires:
1. **Zero Credential Exposure**: Never send IAM access keys, secret keys, or raw bucket credentials to the Admin Dashboard.
2. **Chunked & Resumable Multipart**: Multi-threaded upload of 5MB - 64MB parts to handle network volatility and transient network breaks.
3. **Integrity Verification**: End-to-end cryptographic checksumming (SHA-256) per chunk and on the final assembled master.
4. **Strict Format & Magic Byte Validation**: Prevent upload of arbitrary binary blobs, executables, or corrupt media files.

```mermaid
sequenceDiagram
    autonumber
    actor Admin as Admin Dashboard
    participant API as Upload API Controller
    participant DB as PostgreSQL
    participant Storage as Storage Manager (S3 / Local Encrypted)

    Admin->>API: POST /api/v1/admin/uploads/initiate (movieId, fileName, size, mimeType)
    API->>DB: Verify Movie exists & Admin has UPLOADER+ role
    API->>Storage: Initialize multipart upload in private storage
    API->>DB: Insert UploadJob (STATUS='INITIALIZED', totalParts)
    API-->>Admin: Return uploadJobId & part upload instructions

    loop Each Part (Parallel or Sequential)
        Admin->>API: PUT /api/v1/admin/uploads/{uploadJobId}/part/{partNumber}
        API->>API: Validate part size & range
        API->>Storage: Stream chunk to temporary multipart part storage
        API->>DB: Increment uploaded_parts counter
        API-->>Admin: 200 OK (Part uploaded)
    end

    Admin->>API: POST /api/v1/admin/uploads/{uploadJobId}/complete (expectedSha256)
    API->>Storage: Complete multipart assembly
    API->>Storage: Compute SHA-256 of assembled file
    alt Checksum Mismatch or Bad File Format
        API->>DB: Mark UploadJob 'FAILED'
        API-->>Admin: 422 Unprocessable Entity (Integrity verification failed)
    else Verification Passed
        API->>DB: Mark UploadJob 'COMPLETED'
        API->>DB: Update Movie status 'PROCESSING'
        API->>DB: Insert video_files record (raw master reference)
        API-->>Admin: 200 OK (Upload finalized, processing queued)
    end
```

---

## 2. Chunk Lifecycle & Multipart Protocol

### 2.1 Multipart Parameters
- **Minimum Part Size**: 5 MB (5,242,880 bytes)
- **Maximum Part Size**: 64 MB
- **Maximum Parts Count**: 10,000 parts (supporting master files up to 640 GB)
- **Upload Timeout / TTL**: Upload sessions automatically expire after 24 hours of inactivity.

### 2.2 Integrity & Magic Byte Inspection
When parts are combined into the master video:
1. **Container Header Validation**: Inspect the first 32 bytes for ISO Base Media File Format markers (`ftypmp42`, `isom`, `dash`, `avc1`) or Matroska (`\x1A\x45\xDF\xA3`).
2. **SHA-256 Checksum**: The client provides the computed SHA-256 hash of the entire file. The backend computes the stream hash during storage assembly; if hashes do not match, the file is rejected immediately and the staging asset is purged.
3. **FFprobe Validation**: Run a light non-blocking `ffprobe` scan verifying video stream, audio stream, codec compatibility, and total duration.

---

## 3. Failure Recovery & Orphan Cleanup
- **Interrupted Uploads**: The Admin Dashboard can query `GET /api/v1/admin/uploads/{uploadJobId}` to receive the list of already-uploaded parts and resume uploading remaining parts without starting over.
- **Orphan Cleanup Cron**: A recurring background task runs daily, identifying `UploadJob` records in `INITIALIZED` or `UPLOADING` state older than 24 hours. The cron calls the storage engine to abort multipart sessions and deletes temporary partial files.

