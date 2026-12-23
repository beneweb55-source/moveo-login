CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  password VARCHAR(255),
  google_id VARCHAR(255) UNIQUE,
  avatar_url TEXT,
  banner_url TEXT,
  bio TEXT,
  role VARCHAR(50) DEFAULT 'Membre',
  email_verified BOOLEAN DEFAULT FALSE,
  verification_token VARCHAR(255),
  verification_token_expires TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS user_list (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  media_type VARCHAR(50) NOT NULL, -- 'movie' or 'tv'
  media_id INTEGER NOT NULL,
  list_type VARCHAR(50) NOT NULL, -- 'watchlist', 'favorites', 'watched'
  title VARCHAR(255) NOT NULL,
  poster_path VARCHAR(255),
  added_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(user_id, media_type, media_id, list_type)
);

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
