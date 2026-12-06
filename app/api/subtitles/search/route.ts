import {NextResponse} from "next/server";
import {auth} from "@/lib/auth";
import {clientKeyFrom, createRateLimiter} from "@/lib/rateLimit";
import {subtitleResolver, type SubtitleLang, type SubtitleMedia} from "@/lib/subtitleEngine";

export const runtime = "nodejs";
const limiter = createRateLimiter({windowMs: 60_000, maxRequests: 12});

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.userId) {
    return NextResponse.json({ok: false, enabled: false, candidates: [], reason: "unauthorized"}, {status: 401, headers: {"Cache-Control": "no-store"}});
  }
  if (limiter.isRateLimited(clientKeyFrom(request))) {
    return NextResponse.json({ok: false, enabled: true, candidates: [], reason: "rate_limited"}, {status: 429, headers: {"Retry-After": "60", "Cache-Control": "no-store"}});
  }
  const body = await request.json().catch(() => null) as Partial<{tmdbId: string | number; type: SubtitleMedia; language: SubtitleLang; season: number; episode: number}> | null;
  if (!body || (typeof body.tmdbId !== "string" && typeof body.tmdbId !== "number")) {
    return NextResponse.json({ok: false, enabled: false, candidates: [], reason: "invalid_request"}, {status: 400, headers: {"Cache-Control": "no-store"}});
  }
  const result = await subtitleResolver.resolve({
    tmdbId: String(body.tmdbId), type: body.type as SubtitleMedia, language: body.language as SubtitleLang,
    ...(body.season !== undefined ? {season: Number(body.season)} : {}),
    ...(body.episode !== undefined ? {episode: Number(body.episode)} : {}),
  });
  return NextResponse.json(result, {status: result.ok ? 200 : result.reason === "invalid_request" ? 400 : 503, headers: {"Cache-Control": "private, no-store"}});
}
