-- Migration 003: Video Transcoding Performance Optimizations

-- Processing Jobs Enhancements
ALTER TABLE processing_jobs 
  ADD COLUMN IF NOT EXISTS rendition_statuses JSONB DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS resource_metrics JSONB DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS active_pid INT,
  ADD COLUMN IF NOT EXISTS source_checksum VARCHAR(64),
  ADD COLUMN IF NOT EXISTS config_version VARCHAR(20) DEFAULT 'v2';

-- Video Renditions Enhancements
ALTER TABLE video_renditions 
  ADD COLUMN IF NOT EXISTS status VARCHAR(20) DEFAULT 'COMPLETED',
  ADD COLUMN IF NOT EXISTS source_checksum VARCHAR(64),
  ADD COLUMN IF NOT EXISTS duration_seconds INT,
  ADD COLUMN IF NOT EXISTS file_size_bytes BIGINT;

CREATE INDEX IF NOT EXISTS idx_video_renditions_lookup ON video_renditions(video_file_id, resolution_label);
CREATE INDEX IF NOT EXISTS idx_processing_jobs_checksum ON processing_jobs(source_checksum);

