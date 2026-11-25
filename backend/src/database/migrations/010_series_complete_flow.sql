-- 010_series_complete_flow.sql
-- Track episode_id on watch_history so Web Series resume the exact last-watched episode

ALTER TABLE watch_history
  ADD COLUMN IF NOT EXISTS episode_id UUID REFERENCES episodes(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_watch_history_episode_id ON watch_history(episode_id);

