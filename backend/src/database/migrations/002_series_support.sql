-- =============================================================================
-- Migration 002: Web Series and TV Show Support
-- =============================================================================

-- Add content_type, total_seasons, total_episodes to movies table
ALTER TABLE movies 
    ADD COLUMN IF NOT EXISTS content_type VARCHAR(20) NOT NULL DEFAULT 'MOVIE',
    ADD COLUMN IF NOT EXISTS total_seasons INT NOT NULL DEFAULT 1,
    ADD COLUMN IF NOT EXISTS total_episodes INT NOT NULL DEFAULT 1;

CREATE INDEX IF NOT EXISTS idx_movies_content_type ON movies(content_type);

-- Create seasons table for Web Series
CREATE TABLE IF NOT EXISTS seasons (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    series_id UUID NOT NULL REFERENCES movies(id) ON DELETE CASCADE,
    season_number INT NOT NULL,
    title VARCHAR(255) NOT NULL,
    overview TEXT,
    poster_storage_key VARCHAR(500),
    episode_count INT NOT NULL DEFAULT 0,
    air_date DATE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_series_season UNIQUE (series_id, season_number)
);
CREATE INDEX IF NOT EXISTS idx_seasons_series_id ON seasons(series_id);

-- Create episodes table for Web Series
CREATE TABLE IF NOT EXISTS episodes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    series_id UUID NOT NULL REFERENCES movies(id) ON DELETE CASCADE,
    season_id UUID NOT NULL REFERENCES seasons(id) ON DELETE CASCADE,
    episode_number INT NOT NULL,
    title VARCHAR(300) NOT NULL,
    overview TEXT,
    runtime_minutes INT,
    still_storage_key VARCHAR(500),
    air_date DATE,
    video_file_id UUID REFERENCES video_files(id) ON DELETE SET NULL,
    status VARCHAR(50) NOT NULL DEFAULT 'DRAFT',
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_season_episode UNIQUE (season_id, episode_number)
);
CREATE INDEX IF NOT EXISTS idx_episodes_series_id ON episodes(series_id);
CREATE INDEX IF NOT EXISTS idx_episodes_season_id ON episodes(season_id);

