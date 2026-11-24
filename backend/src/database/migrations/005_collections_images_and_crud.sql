-- Migration: Add backdrop_url and poster_url to collections for visual management

ALTER TABLE collections 
  ADD COLUMN IF NOT EXISTS backdrop_url TEXT,
  ADD COLUMN IF NOT EXISTS poster_url TEXT;

CREATE INDEX IF NOT EXISTS idx_collections_display_order ON collections(display_order ASC);

