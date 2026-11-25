-- 009_episode_playback_support.sql
-- Track episode_id on playback_sessions for Web Series episode streaming

ALTER TABLE playback_sessions
  ADD COLUMN IF NOT EXISTS episode_id UUID REFERENCES episodes(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_playback_sessions_episode_id ON playback_sessions(episode_id);

