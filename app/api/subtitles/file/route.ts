import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { clientKeyFrom, createRateLimiter } from '@/lib/rateLimit';

export const runtime = 'nodejs';

const limiter = createRateLimiter({ windowMs: 60_000, maxRequests: 30 });
const HOST = 'sub.wyzie.io';
const MAX_BYTES = 5 * 1024 * 1024;

/**
 * Same-origin delivery of a subtitle the search returned. Restricted to the
 * search provider's host so this can never be used as an open proxy.
 */
export async function GET(request: Request) {
  const session = await auth();
  if (!session?.user?.userId) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  if (limiter.isRateLimited(clientKeyFrom(request))) return NextResponse.json({ error: 'rate_limited' }, { status: 429 });

  let target: URL;
  try {
    target = new URL(new URL(request.url).searchParams.get('url') ?? '');
  } catch {
    return NextResponse.json({ error: 'invalid_request' }, { status: 400 });
  }
  if (target.protocol !== 'https:' || target.hostname !== HOST || target.port) {
    return NextResponse.json({ error: 'invalid_request' }, { status: 400 });
  }
  try {
    const upstream = await fetch(target, { redirect: 'error', signal: AbortSignal.timeout(10_000) });
    if (!upstream.ok) return NextResponse.json({ error: 'unavailable' }, { status: 502 });
    const bytes = await upstream.arrayBuffer();
    if (bytes.byteLength > MAX_BYTES) return NextResponse.json({ error: 'too_large' }, { status: 502 });
    return new NextResponse(bytes, {
      headers: { 'Content-Type': 'text/plain', 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'private, max-age=3600' },
    });
  } catch {
    return NextResponse.json({ error: 'unavailable' }, { status: 502 });
  }
}
