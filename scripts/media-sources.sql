-- Media Moveo is allowed to stream itself (played by the native player).
-- Films use season = 0 and episode = 0.
CREATE TABLE IF NOT EXISTS media_sources (
  id SERIAL PRIMARY KEY,
  tmdb_id INTEGER NOT NULL,
  media_type VARCHAR(10) NOT NULL CHECK (media_type IN ('movie', 'tv')),
  season INTEGER NOT NULL DEFAULT 0,
  episode INTEGER NOT NULL DEFAULT 0,
  url TEXT NOT NULL,
  kind VARCHAR(8) NOT NULL CHECK (kind IN ('hls', 'mp4', 'webm')),
  label VARCHAR(80) NOT NULL,
  audio_lang VARCHAR(12),
  subtitles JSONB NOT NULL DEFAULT '[]'::jsonb,
  segments JSONB NOT NULL DEFAULT '[]'::jsonb,
  priority INTEGER NOT NULL DEFAULT 100,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (tmdb_id, media_type, season, episode, url)
);
