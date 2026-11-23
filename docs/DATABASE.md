# Database Schema Specification: KMovie OTT Backend

## 1. Overview & Principles
The database is built on **PostgreSQL 14+**, following strict normalization (3NF), relational referential integrity with cascading or restricted foreign keys, composite indexes for high-frequency queries, and encrypted storage for sensitive fields.

```mermaid
erDiagram
    ADMINISTRATORS ||--o{ ADMIN_AUDIT_LOGS : performs
    USERS ||--o{ REFRESH_TOKENS : owns
    USERS ||--o{ DEVICES : registers
    USERS ||--o{ PLAYBACK_SESSIONS : initiates
    USERS ||--o{ WATCH_HISTORY : maintains
    USERS ||--o{ WATCHLIST : saves
    MOVIES ||--o{ MOVIE_GENRES : categorized_by
    GENRES ||--o{ MOVIE_GENRES : contains
    MOVIES ||--o{ MOVIE_CAST : stars
    MOVIES ||--o{ MOVIE_ASSETS : has_assets
    MOVIES ||--o{ VIDEO_FILES : contains_master
    VIDEO_FILES ||--o{ VIDEO_RENDITIONS : transcoded_into
    MOVIES ||--o{ UPLOAD_JOBS : uploaded_via
    MOVIES ||--o{ PROCESSING_JOBS : processed_by
    MOVIES ||--o{ PLAYBACK_SESSIONS : streamed_in
    MOVIES ||--o{ SUBTITLES : captioned_by
    MOVIES ||--o{ AUDIO_TRACKS : voiced_by
    COLLECTIONS ||--o{ COLLECTION_MOVIES : groups
    MOVIES ||--o{ COLLECTION_MOVIES : included_in
```

---

## 2. Table Definitions

### 2.1 Administrators & Security
```sql
CREATE TYPE admin_role_enum AS ENUM ('SUPER_ADMIN', 'ADMIN', 'EDITOR', 'UPLOADER');
CREATE TYPE user_status_enum AS ENUM ('ACTIVE', 'SUSPENDED', 'PENDING_VERIFICATION');

CREATE TABLE administrators (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(150) NOT NULL,
    role admin_role_enum NOT NULL DEFAULT 'EDITOR',
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    last_login_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_administrators_email ON administrators(email);

CREATE TABLE admin_audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    admin_id UUID NOT NULL REFERENCES administrators(id) ON DELETE RESTRICT,
    action VARCHAR(100) NOT NULL, -- e.g. 'MOVIE_PUBLISH', 'USER_SUSPEND'
    entity_type VARCHAR(100) NOT NULL, -- e.g. 'MOVIE', 'USER'
    entity_id VARCHAR(100) NOT NULL,
    ip_address VARCHAR(45) NOT NULL,
    user_agent TEXT,
    payload_before JSONB,
    payload_after JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_admin_audit_logs_admin_id ON admin_audit_logs(admin_id);
CREATE INDEX idx_admin_audit_logs_entity ON admin_audit_logs(entity_type, entity_id);
CREATE INDEX idx_admin_audit_logs_created_at ON admin_audit_logs(created_at DESC);
```

### 2.2 Users, Devices & Sessions
```sql
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(150),
    avatar_url TEXT,
    status user_status_enum NOT NULL DEFAULT 'ACTIVE',
    is_premium BOOLEAN NOT NULL DEFAULT FALSE,
    max_concurrent_streams INT NOT NULL DEFAULT 2,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_users_email ON users(email);

CREATE TABLE refresh_tokens (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL, -- Polymorphic Principal ID: references users(id) or administrators(id)
    token_hash VARCHAR(255) NOT NULL UNIQUE,
    device_id VARCHAR(100) NOT NULL,
    expires_at TIMESTAMPTZ NOT NULL,
    revoked_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_refresh_tokens_user_device ON refresh_tokens(user_id, device_id);

CREATE TABLE devices (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    device_id VARCHAR(100) NOT NULL,
    device_name VARCHAR(150) NOT NULL, -- e.g. 'Pixel 8 Pro'
    device_type VARCHAR(50) NOT NULL, -- 'ANDROID_MOBILE', 'ANDROID_TV', 'WEB'
    push_token TEXT,
    last_active_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_user_device UNIQUE (user_id, device_id)
);
```

### 2.3 Movies, Genres & Taxonomy
```sql
CREATE TYPE movie_status_enum AS ENUM (
    'DRAFT', 'UPLOADING', 'PROCESSING', 'READY', 'SCHEDULED', 'LIVE', 'UNPUBLISHED', 'ARCHIVED', 'FAILED'
);

CREATE TABLE movies (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    external_id INT UNIQUE, -- TMDB ID
    imdb_id VARCHAR(20),
    title VARCHAR(300) NOT NULL,
    original_title VARCHAR(300),
    overview TEXT,
    poster_asset_id UUID,
    backdrop_asset_id UUID,
    release_date DATE,
    runtime_minutes INT,
    original_language VARCHAR(10) DEFAULT 'en',
    age_rating VARCHAR(10) DEFAULT 'PG-13',
    director VARCHAR(150),
    is_featured BOOLEAN NOT NULL DEFAULT FALSE,
    is_premium BOOLEAN NOT NULL DEFAULT FALSE,
    status movie_status_enum NOT NULL DEFAULT 'DRAFT',
    scheduled_at TIMESTAMPTZ,
    published_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_movies_status ON movies(status);
CREATE INDEX idx_movies_release_date ON movies(release_date DESC);
CREATE INDEX idx_movies_title ON movies USING gin(to_tsvector('english', title));

CREATE TABLE genres (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE,
    slug VARCHAR(120) NOT NULL UNIQUE
);

CREATE TABLE movie_genres (
    movie_id UUID NOT NULL REFERENCES movies(id) ON DELETE CASCADE,
    genre_id INT NOT NULL REFERENCES genres(id) ON DELETE RESTRICT,
    PRIMARY KEY (movie_id, genre_id)
);

CREATE TABLE movie_cast (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    movie_id UUID NOT NULL REFERENCES movies(id) ON DELETE CASCADE,
    name VARCHAR(150) NOT NULL,
    character_name VARCHAR(150),
    profile_path TEXT,
    cast_order INT NOT NULL DEFAULT 0
);
CREATE INDEX idx_movie_cast_movie ON movie_cast(movie_id);
```

### 2.4 Assets, Videos, Renditions & Jobs
```sql
CREATE TYPE asset_type_enum AS ENUM ('POSTER', 'BACKDROP', 'SUBTITLE', 'AUDIO', 'MASTER_VIDEO', 'HLS_SEGMENT', 'HLS_PLAYLIST');

CREATE TABLE movie_assets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    movie_id UUID NOT NULL REFERENCES movies(id) ON DELETE CASCADE,
    asset_type asset_type_enum NOT NULL,
    storage_key VARCHAR(500) NOT NULL UNIQUE,
    mime_type VARCHAR(100) NOT NULL,
    file_size_bytes BIGINT NOT NULL,
    sha256_checksum VARCHAR(64),
    metadata JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE video_files (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    movie_id UUID NOT NULL REFERENCES movies(id) ON DELETE CASCADE,
    original_filename VARCHAR(255) NOT NULL,
    storage_key VARCHAR(500) NOT NULL UNIQUE,
    file_size_bytes BIGINT NOT NULL,
    duration_seconds INT NOT NULL,
    width INT NOT NULL,
    height INT NOT NULL,
    video_codec VARCHAR(50) NOT NULL,
    audio_codec VARCHAR(50) NOT NULL,
    bitrate_kbps INT NOT NULL,
    frame_rate VARCHAR(20),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE video_renditions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    video_file_id UUID NOT NULL REFERENCES video_files(id) ON DELETE CASCADE,
    resolution_label VARCHAR(20) NOT NULL, -- '1080p', '720p', '480p', '360p'
    width INT NOT NULL,
    height INT NOT NULL,
    bitrate_kbps INT NOT NULL,
    playlist_key VARCHAR(500) NOT NULL, -- Relative or absolute storage key to .m3u8
    encryption_key_encrypted TEXT, -- AES-256 encrypted AES-128 key
    key_id UUID NOT NULL DEFAULT gen_random_uuid(),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE upload_jobs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    movie_id UUID NOT NULL REFERENCES movies(id) ON DELETE CASCADE,
    admin_id UUID NOT NULL REFERENCES administrators(id) ON DELETE RESTRICT,
    file_name VARCHAR(255) NOT NULL,
    file_size_bytes BIGINT NOT NULL,
    mime_type VARCHAR(100) NOT NULL,
    total_parts INT NOT NULL DEFAULT 1,
    uploaded_parts INT NOT NULL DEFAULT 0,
    status VARCHAR(50) NOT NULL DEFAULT 'INITIALIZED', -- 'INITIALIZED', 'UPLOADING', 'COMPLETED', 'FAILED', 'CANCELLED'
    sha256_checksum VARCHAR(64),
    error_message TEXT,
    expires_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE processing_jobs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    movie_id UUID NOT NULL REFERENCES movies(id) ON DELETE CASCADE,
    upload_job_id UUID NOT NULL REFERENCES upload_jobs(id) ON DELETE RESTRICT,
    status VARCHAR(50) NOT NULL DEFAULT 'QUEUED', -- 'QUEUED', 'PROCESSING', 'COMPLETED', 'FAILED', 'CANCELLED'
    progress_percentage INT NOT NULL DEFAULT 0,
    current_stage VARCHAR(100), -- 'VALIDATING', 'PROBING', 'TRANSCODING_720P', 'ENCRYPTING', 'VERIFYING'
    retry_count INT NOT NULL DEFAULT 0,
    max_retries INT NOT NULL DEFAULT 3,
    logs TEXT,
    error_message TEXT,
    started_at TIMESTAMPTZ,
    finished_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_processing_jobs_movie ON processing_jobs(movie_id);
CREATE INDEX idx_processing_jobs_status ON processing_jobs(status);
```

### 2.5 Playback, Sessions, History & Collections
```sql
CREATE TYPE playback_session_status AS ENUM ('ACTIVE', 'COMPLETED', 'TERMINATED', 'EXPIRED', 'REVOKED');

CREATE TABLE playback_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_token VARCHAR(255) NOT NULL UNIQUE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    movie_id UUID NOT NULL REFERENCES movies(id) ON DELETE CASCADE,
    device_id VARCHAR(100) NOT NULL,
    ip_address VARCHAR(45) NOT NULL,
    user_agent TEXT,
    status playback_session_status NOT NULL DEFAULT 'ACTIVE',
    last_heartbeat_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    current_position_seconds INT NOT NULL DEFAULT 0,
    duration_watched_seconds INT NOT NULL DEFAULT 0,
    expires_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_playback_sessions_user_status ON playback_sessions(user_id, status);
CREATE INDEX idx_playback_sessions_token ON playback_sessions(session_token);

CREATE TABLE watch_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    movie_id UUID NOT NULL REFERENCES movies(id) ON DELETE CASCADE,
    last_position_seconds INT NOT NULL DEFAULT 0,
    total_duration_seconds INT NOT NULL DEFAULT 0,
    completed BOOLEAN NOT NULL DEFAULT FALSE,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_user_movie_history UNIQUE (user_id, movie_id)
);
CREATE INDEX idx_watch_history_user ON watch_history(user_id, updated_at DESC);

CREATE TABLE watchlist (
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    movie_id UUID NOT NULL REFERENCES movies(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (user_id, movie_id)
);

CREATE TABLE collections (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title VARCHAR(200) NOT NULL,
    slug VARCHAR(220) NOT NULL UNIQUE,
    description TEXT,
    is_featured BOOLEAN NOT NULL DEFAULT FALSE,
    display_order INT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE collection_movies (
    collection_id UUID NOT NULL REFERENCES collections(id) ON DELETE CASCADE,
    movie_id UUID NOT NULL REFERENCES movies(id) ON DELETE CASCADE,
    sort_order INT NOT NULL DEFAULT 0,
    PRIMARY KEY (collection_id, movie_id)
);

CREATE TABLE subtitles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    movie_id UUID NOT NULL REFERENCES movies(id) ON DELETE CASCADE,
    language_code VARCHAR(10) NOT NULL, -- e.g. 'en', 'es', 'fr'
    label VARCHAR(100) NOT NULL, -- 'English [CC]'
    storage_key VARCHAR(500) NOT NULL,
    is_default BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE audio_tracks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    movie_id UUID NOT NULL REFERENCES movies(id) ON DELETE CASCADE,
    language_code VARCHAR(10) NOT NULL,
    label VARCHAR(100) NOT NULL, -- 'Hindi Original [5.1]'
    audio_codec VARCHAR(50) NOT NULL DEFAULT 'aac',
    channels INT NOT NULL DEFAULT 2,
    storage_key VARCHAR(500) NOT NULL,
    is_default BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
```

