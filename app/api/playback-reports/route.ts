import { NextResponse } from 'next/server';
import pool from '@/lib/db';
import { auth } from '@/lib/auth';
import { clientKeyFrom, createRateLimiter } from '@/lib/rateLimit';
import { parsePlaybackReport } from '@/lib/player/report';

const limiter = createRateLimiter({ windowMs: 60_000, maxRequests: 5 });

/** Playback problems land in the existing `reports` table, read by the admin panel. */
export async function POST(request: Request) {
  const session = await auth();
  const userId = Number(session?.user?.userId);
  if (!Number.isInteger(userId)) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  if (limiter.isRateLimited(clientKeyFrom(request))) {
    return NextResponse.json({ error: 'rate_limited' }, { status: 429, headers: { 'Retry-After': '60' } });
  }
  const report = parsePlaybackReport(await request.json().catch(() => null));
  if (!report) return NextResponse.json({ error: 'invalid_request' }, { status: 400 });
  try {
    await pool.query(
      `INSERT INTO reports (reporter_id, reported_item_type, reported_item_id, reason) VALUES ($1, $2, $3, $4)`,
      [userId, report.itemType, report.itemId, report.text],
    );
    return NextResponse.json({ ok: true }, { status: 201 });
  } catch (error) {
    console.error('[playback-reports] insert failed', error);
    return NextResponse.json({ error: 'write_failed' }, { status: 500 });
  }
}
