/* Test data for scripts/e2e/player.mjs. Refuses anything but a local database. */
const { Pool } = require('pg');
const url = process.env.DATABASE_URL || '';
if (!/host=\/|@localhost|@127\.0\.0\.1/.test(url)) throw new Error('seed: local test database only');

(async () => {
  const db = new Pool({ connectionString: url });
  await db.query(`DELETE FROM media_sources WHERE url LIKE '/e2e-media/%'`);
  await db.query(`INSERT INTO users (id, name, email, email_verified) VALUES (9001, 'E2E', 'e2e@example.test', true) ON CONFLICT (id) DO NOTHING`);
  for (const table of ['watch_history', 'watch_history_episodes']) await db.query(`DELETE FROM ${table} WHERE user_id = 9001`);
  await db.query(`DELETE FROM reports WHERE reporter_id = 9001`);
  const add = (id, type, s, e, src, kind, label, priority, segments) => db.query(
    `INSERT INTO media_sources (tmdb_id, media_type, season, episode, url, kind, label, audio_lang, subtitles, priority, segments)
     VALUES ($1,$2,$3,$4,$5,$6,$7,'fr',$8::jsonb,$9,$10::jsonb)`,
    [id, type, s, e, src, kind, label, JSON.stringify([{ url: '/e2e-media/fr.vtt', language: 'fr', label: 'Français' }]), priority, JSON.stringify(segments)]);
  const segments = [{ kind: 'intro', start: 20, end: 40 }, { kind: 'credits', start: 165, end: null }];
  await add(10378, 'movie', 0, 0, '/e2e-media/master.m3u8', 'hls', 'HLS', 1, segments);
  await add(10378, 'movie', 0, 0, '/e2e-media/movie.mp4', 'mp4', 'MP4', 2, segments);
  // A title whose first source is broken: the player must fall back by itself.
  await add(550, 'movie', 0, 0, '/e2e-media/missing.m3u8', 'hls', 'Cassée', 1, []);
  await add(550, 'movie', 0, 0, '/e2e-media/movie.mp4', 'mp4', 'Secours', 2, []);
  for (const episode of [1, 2]) await add(1399, 'tv', 1, episode, '/e2e-media/master.m3u8', 'hls', 'HLS', 1, segments);
  await db.end();
  console.log('seeded');
})();
