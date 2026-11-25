-- 008_episode_upload_support.sql
-- Link upload_jobs to specific episodes for Web Series episode video uploads

ALTER TABLE upload_jobs
  ADD COLUMN IF NOT EXISTS episode_id UUID REFERENCES episodes(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_upload_jobs_episode_id ON upload_jobs(episode_id);

