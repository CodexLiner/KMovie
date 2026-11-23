# API Documentation: KMovie OTT Backend

## 1. Global Conventions & Standards
- **Base URL Prefix**: `/api/v1`
- **Content Type**: `application/json` (except binary chunk uploads and HLS media streams)
- **Standard Envelope Response**:
```json
{
  "success": true,
  "data": {},
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 100,
    "totalPages": 5
  },
  "timestamp": "2026-11-23T11:15:00.000Z"
}
```
- **Standard Error Response**:
```json
{
  "success": false,
  "error": {
    "code": "RESOURCE_NOT_FOUND",
    "message": "The requested movie was not found.",
    "details": null
  },
  "timestamp": "2026-11-23T11:15:00.000Z"
}
```

---

## 2. Authentication APIs

### 2.1 Admin Login
- **Endpoint**: `POST /api/v1/auth/admin/login`
- **Request Body**:
```json
{
  "email": "superadmin@kmovie.com",
  "password": "StrongPassword123!"
}
```
- **Response** (200 OK):
```json
{
  "success": true,
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1Ni...",
    "refreshToken": "d8b3c9f2...",
    "admin": {
      "id": "c8a4d468-15c1-4b16-8611-6be7a0ad2b31",
      "email": "superadmin@kmovie.com",
      "fullName": "System Admin",
      "role": "SUPER_ADMIN"
    }
  }
}
```

### 2.2 User Registration & Login
- **Endpoint**: `POST /api/v1/auth/user/register`
- **Request Body**:
```json
{
  "email": "viewer@example.com",
  "password": "UserPass123!",
  "fullName": "Jane Doe",
  "deviceId": "pixel8-abc123xyz",
  "deviceName": "Pixel 8 Pro",
  "deviceType": "ANDROID_MOBILE"
}
```
- **Response** (201 Created):
```json
{
  "success": true,
  "data": {
    "accessToken": "eyJhbGciOi...",
    "refreshToken": "f7a2e8c1...",
    "user": {
      "id": "e3b0c442-98fc-1c14-9afb-4c7faad67a65",
      "email": "viewer@example.com",
      "fullName": "Jane Doe",
      "isPremium": false
    }
  }
}
```

### 2.3 Token Refresh
- **Endpoint**: `POST /api/v1/auth/token/refresh`
- **Request Body**:
```json
{
  "refreshToken": "d8b3c9f2...",
  "deviceId": "pixel8-abc123xyz"
}
```

---

## 3. TMDB Integration APIs (Admin Only)

### 3.1 Search Movies on TMDB
- **Endpoint**: `GET /api/v1/admin/tmdb/search?query=Inception&page=1`
- **Auth**: Bearer (Admin / Editor)
- **Response** (200 OK):
```json
{
  "success": true,
  "data": [
    {
      "tmdbId": 27205,
      "title": "Inception",
      "originalTitle": "Inception",
      "overview": "Cobb, a skilled thief who commits corporate espionage...",
      "releaseDate": "2010-07-15",
      "posterUrl": "https://image.tmdb.org/t/p/w500/ljsZTbVsrQSqZgWeep2B1QiDKuh.jpg",
      "backdropUrl": "https://image.tmdb.org/t/p/original/8ZTVqvKDQ8emSGUEMjsS4yHAwrp.jpg",
      "alreadyImported": false
    }
  ]
}
```

### 3.2 Import TMDB Movie
- **Endpoint**: `POST /api/v1/admin/tmdb/import`
- **Request Body**:
```json
{
  "tmdbId": 27205
}
```
- **Response** (201 Created):
```json
{
  "success": true,
  "data": {
    "movieId": "a90f42b3-568b-4b21-995c-59bc7631379f",
    "title": "Inception",
    "status": "DRAFT",
    "genres": ["Action", "Science Fiction", "Adventure"],
    "director": "Christopher Nolan",
    "runtimeMinutes": 148,
    "importedCastCount": 10
  }
}
```

---

## 4. Movie Management APIs

### 4.1 Create Movie (Manual)
- **Endpoint**: `POST /api/v1/admin/movies`
- **Request Body**:
```json
{
  "title": "Cosmic Drift",
  "originalTitle": "Cosmic Drift",
  "overview": "A deep space odyssey into uncharted sectors.",
  "releaseDate": "2026-05-10",
  "runtimeMinutes": 115,
  "originalLanguage": "en",
  "ageRating": "PG-13",
  "director": "Elena Rostova",
  "genreIds": [1, 4],
  "isPremium": true
}
```

### 4.2 Update Movie Metadata
- **Endpoint**: `PUT /api/v1/admin/movies/{id}`

### 4.3 Publish / Schedule / Archive Movie
- **Publish Now**: `POST /api/v1/admin/movies/{id}/publish`
  - Validates that status is `READY`. Transitions status to `LIVE` and records `published_at`.
- **Schedule**: `POST /api/v1/admin/movies/{id}/schedule`
  - Body: `{"scheduledAt": "2026-12-01T00:00:00.000Z"}`. Transitions to `SCHEDULED`.
- **Unpublish**: `POST /api/v1/admin/movies/{id}/unpublish`
  - Transitions to `UNPUBLISHED`. Immediately invalidates cached feeds and revokes playback access.
- **Archive**: `POST /api/v1/admin/movies/{id}/archive`

---

## 5. Video Upload & Processing APIs (Admin Only)

### 5.1 Initiate Chunked Upload
- **Endpoint**: `POST /api/v1/admin/uploads/initiate`
- **Request Body**:
```json
{
  "movieId": "a90f42b3-568b-4b21-995c-59bc7631379f",
  "fileName": "inception_master_4k.mp4",
  "fileSizeBytes": 4294967296,
  "mimeType": "video/mp4",
  "totalParts": 64
}
```
- **Response** (200 OK):
```json
{
  "success": true,
  "data": {
    "uploadJobId": "9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d",
    "movieId": "a90f42b3-568b-4b21-995c-59bc7631379f",
    "partSizeBytes": 67108864,
    "uploadUrlTemplate": "/api/v1/admin/uploads/{uploadJobId}/part/{partNumber}"
  }
}
```

### 5.2 Upload Chunk
- **Endpoint**: `PUT /api/v1/admin/uploads/{uploadJobId}/part/{partNumber}`
- **Headers**: `Content-Type: application/octet-stream`
- **Body**: Binary chunk bytes.

### 5.3 Complete Upload & Trigger Processing
- **Endpoint**: `POST /api/v1/admin/uploads/{uploadJobId}/complete`
- **Request Body**:
```json
{
  "sha256": "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855"
}
```
- **Response** (202 Accepted):
```json
{
  "success": true,
  "data": {
    "processingJobId": "e5c7a021-0d33-4f9e-bc43-231a4cf13567",
    "status": "QUEUED",
    "message": "Upload verified. Video encoding initiated."
  }
}
```

### 5.4 Check Processing Status
- **Endpoint**: `GET /api/v1/admin/processing/{jobId}`

---

## 6. Secure Playback APIs (Consumer Application)

### 6.1 Create Playback Session
- **Endpoint**: `POST /api/v1/playback/session`
- **Auth**: Bearer (User Access Token)
- **Request Body**:
```json
{
  "movieId": "a90f42b3-568b-4b21-995c-59bc7631379f",
  "deviceId": "pixel8-abc123xyz"
}
```
- **Response** (200 OK):
```json
{
  "success": true,
  "data": {
    "sessionToken": "pst_98a7c6b5d4e3...",
    "streamUrl": "/api/v1/playback/stream/pst_98a7c6b5d4e3.../master.m3u8",
    "expiresAt": "2026-11-23T15:15:00.000Z",
    "resumePositionSeconds": 1420
  }
}
```

### 6.2 Stream Master & Variant Playlists
- **Endpoint**: `GET /api/v1/playback/stream/{sessionToken}/master.m3u8`
- **Endpoint**: `GET /api/v1/playback/stream/{sessionToken}/{rendition}/index.m3u8`
- **Response**: `application/vnd.apple.mpegurl` text playlist with authenticated relative segment URLs and key endpoints.

### 6.3 Secure Key Delivery
- **Endpoint**: `GET /api/v1/playback/keys/{keyId}?token={sessionToken}`
- **Security Check**:
  - Validates active session token.
  - Verifies user entitlement & IP integrity.
  - Returns raw 16-byte AES decryption key with `Cache-Control: no-store, private`.

### 6.4 Playback Heartbeat & Progress Sync
- **Endpoint**: `POST /api/v1/playback/heartbeat`
- **Request Body**:
```json
{
  "sessionToken": "pst_98a7c6b5d4e3...",
  "currentPositionSeconds": 1450,
  "durationWatchedDeltaSeconds": 30
}
```

---

## 7. Consumer Catalog & User Feature APIs
- `GET /api/v1/movies`: Paginated, filtered catalog (`status=LIVE` only).
- `GET /api/v1/movies/{id}`: Full details, cast, genres, subtitles, audio tracks.
- `GET /api/v1/collections`: Featured collections and rails (Trending, Popular).
- `GET /api/v1/user/continue-watching`: Recent in-progress movies with resume offsets.
- `GET /api/v1/user/watchlist`: Saved watchlist items.
- `POST /api/v1/user/watchlist/{movieId}`: Add/remove watchlist.

