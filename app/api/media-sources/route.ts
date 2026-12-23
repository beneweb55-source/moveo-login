import { NextResponse } from 'next/server';
import pool from '@/lib/db';
import { checkAdminAccess } from '@/lib/adminAuth';
import { parseSegments, parseSlot, parseSourceInput, parseSubtitles, type PlayableSource, type SourceKind } from '@/lib/player/sources';

export const dynamic = 'force-dynamic';

const NO_STORE = { 'Cache-Control': 'no-store' };
/** `undefined_table`: the migration has not run yet, so there is no catalogue. */
const isMissingTable = (error: unknown) => (error as { code?: string })?.code === '42P01';

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const slot = parseSlot(params.get('tmdbId'), params.get('type'), params.get('season'), params.get('episode'));
  if (!slot) return NextResponse.json({ error: 'invalid_request' }, { status: 400, headers: NO_STORE });
  try {
    const result = await pool.query(
      `SELECT id, url, kind, label, audio_lang, subtitles, segments
       FROM media_sources
       WHERE tmdb_id = $1 AND media_type = $2 AND season = $3 AND episode = $4
       ORDER BY priority, id`,
      [slot.tmdbId, slot.mediaType, slot.season, slot.episode],
    );
    const sources: PlayableSource[] = result.rows.map((row) => ({
      id: String(row.id),
      url: row.url as string,
      kind: row.kind as SourceKind,
      label: row.label as string,
      ...(row.audio_lang ? { audioLang: row.audio_lang as string } : {}),
      subtitles: parseSubtitles(row.subtitles),
      segments: parseSegments(row.segments),
    }));
    return NextResponse.json({ sources }, { headers: NO_STORE });
  } catch (error) {
    if (!isMissingTable(error)) console.error('[media-sources] read failed', error);
    return NextResponse.json({ sources: [] }, { headers: NO_STORE });
  }
}

/** Registers (or updates) a source Moveo has the right to stream. Admins only. */
export async function POST(request: Request) {
  const admin = await checkAdminAccess('access_admin_panel');
  if (!admin) return NextResponse.json({ error: 'forbidden' }, { status: 403, headers: NO_STORE });
  const input = parseSourceInput(await request.json().catch(() => null));
  if (!input) return NextResponse.json({ error: 'invalid_request' }, { status: 400, headers: NO_STORE });
  try {
    const result = await pool.query(
      `INSERT INTO media_sources (tmdb_id, media_type, season, episode, url, kind, label, audio_lang, subtitles, segments)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9::jsonb, $10::jsonb)
       ON CONFLICT (tmdb_id, media_type, season, episode, url)
       DO UPDATE SET kind = $6, label = $7, audio_lang = $8, subtitles = $9::jsonb, segments = $10::jsonb
       RETURNING id`,
      [input.tmdbId, input.mediaType, input.season, input.episode, input.url, input.kind, input.label,
        input.audioLang, JSON.stringify(input.subtitles), JSON.stringify(input.segments)],
    );
    return NextResponse.json({ id: result.rows[0].id }, { status: 201, headers: NO_STORE });
  } catch (error) {
    console.error('[media-sources] write failed', error);
    return NextResponse.json({ error: isMissingTable(error) ? 'migration_required' : 'write_failed' }, { status: 500, headers: NO_STORE });
  }
}

export async function DELETE(request: Request) {
  const admin = await checkAdminAccess('access_admin_panel');
  if (!admin) return NextResponse.json({ error: 'forbidden' }, { status: 403, headers: NO_STORE });
  const id = Number(new URL(request.url).searchParams.get('id'));
  if (!Number.isInteger(id) || id <= 0) return NextResponse.json({ error: 'invalid_request' }, { status: 400, headers: NO_STORE });
  await pool.query('DELETE FROM media_sources WHERE id = $1', [id]);
  return NextResponse.json({ ok: true }, { headers: NO_STORE });
}
