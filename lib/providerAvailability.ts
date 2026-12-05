import type { MediaType } from "./providers";

export type AvailabilityState = "AVAILABLE" | "UNAVAILABLE" | "UNKNOWN";
export type LanguageBadge = "FRANÇAIS" | "TRUEFRENCH" | "VOSTFR" | "SOUS-TITRES FR" | "VO" | "VF PRIORITAIRE" | "LANGUE NON VÉRIFIÉE";
export interface ProviderAvailability {
  providerId: string;
  status: AvailabilityState;
  languages: { audio: string[]; subtitles: string[] };
  frenchAudioConfirmed: boolean;
  frenchSubtitlesConfirmed: boolean;
  badge: LanguageBadge;
  checkedAt: number;
  readerCount?: number;
}

const TTL_MS = 5 *  60 * 1000;
const cache = new Map<string, {until: number; value: ProviderAvailability}>();
const inflight = new Map<string, Promise<ProviderAvailability>>();
const metrics = {cacheHits: 0, cacheMisses: 0, deduplicated: 0, requests: 0, errors: 0, latencyMs: [] as number[]};
export function getAvailabilityMetrics() {
  const sorted = [...metrics.latencyMs].sort((a, b) => a - b);
  return {cacheHits: metrics.cacheHits, cacheMisses: metrics.cacheMisses, deduplicated: metrics.deduplicated, requests: metrics.requests, errors: metrics.errors, meanMs: sorted.length ? sorted.reduce((a, b) => a + b, 0) / sorted.length : null, p95Ms: sorted.length ? sorted[Math.min(sorted.length - 1, Math.ceil(sorted.length * 0.95) - 1)] : null};
}

const unknown = (providerId: string): ProviderAvailability => ({providerId, status: "UNKNOWN", languages: {audio: [], subtitles: []}, frenchAudioConfirmed: false, frenchSubtitlesConfirmed: false, badge: providerId === "nyxora" ? "VF PRIORITAIRE" : "LANGUE NON VÉRIFIÉE", checkedAt: Date.now()});

// Provider-specific parsers: only documented language fields/explicit assertions count.
function frembedResult(data: unknown, media: {type: MediaType; id: string; season?: number; episode?: number}): ProviderAvailability {
  const out = unknown("frembed");
  if (!data || typeof data !== "object") return out;
  const root = data as Record<string, unknown>;
  const result = root.result && typeof root.result === "object" ? root.result as Record<string, unknown> : null;
  const items = result && Array.isArray(result.items) ? result.items : null;
  if (root.status !== 200 || !result || !items) return out;
  const item = items.find((value): value is Record<string, unknown> => {
    if (!value || typeof value !== "object") return false;
    const record = value as Record<string, unknown>;
    if (String(record.tmdb ?? record.imdb ?? "") !== media.id) return false;
    if (media.type === "movie") return true;
    return Number(record.sa) === (media.season ?? 1) && Number(record.epi) === (media.episode ?? 1);
  });
  if (!item) { out.status = "UNAVAILABLE"; return out; }
  out.status = "AVAILABLE";
  const version = typeof item.version === "string" ? item.version.trim().toLowerCase().replace(/[\s-]/g, "") : "";
  if (["truefrench", "vftruefrench", "truefrench_vostfr"].includes(version)) {
    out.frenchAudioConfirmed = true; out.languages.audio.push("fr");
    if (version.includes("vostfr")) { out.languages.subtitles.push("fr"); out.frenchSubtitlesConfirmed = true; }
    out.badge = "TRUEFRENCH";
  } else if (["french", "vf", "vf_vostfr"].includes(version)) {
    out.frenchAudioConfirmed = true; out.languages.audio.push("fr");
    if (version.includes("vostfr")) { out.languages.subtitles.push("fr"); out.frenchSubtitlesConfirmed = true; }
    out.badge = "FRANÇAIS";
  } else if (version === "vostfr") {
    out.languages.audio.push("original"); out.languages.subtitles.push("fr"); out.frenchSubtitlesConfirmed = true; out.badge = "VOSTFR";
  } else if (version === "vo") {
    out.languages.audio.push("original"); out.badge = "VO";
  }
  return out;
}

function moviezResult(data: unknown): ProviderAvailability {
  const out = unknown("moviez");
  if (!data || typeof data !== "object") return out;
  const d = data as Record<string, unknown>;
  if (typeof d.available === "boolean") out.status = d.available ? "AVAILABLE" : "UNAVAILABLE";
  const raw = Array.isArray(d.languages) ? d.languages : [];
  const normalized = raw.filter((v): v is string => typeof v === "string").map(v => v.toLowerCase());
  out.languages.audio = normalized.filter(v => ["vf", "french", "fr", "vo", "vostfr", "multi"].includes(v));
  out.frenchAudioConfirmed = normalized.some(v => ["vf", "french", "fr", "truefrench"].includes(v));
  out.badge = out.frenchAudioConfirmed ? "FRANÇAIS" : normalized.includes("vostfr") ? "VOSTFR" : normalized.includes("vo") ? "VO" : "LANGUE NON VÉRIFIÉE";
  return out;
}
function anicloudResult(data: unknown): ProviderAvailability {
  const out = unknown("anicloud");
  if (!data || typeof data !== "object") return out;
  const d = data as Record<string, unknown>;
  const vf = d.vf && typeof d.vf === "object" ? d.vf as Record<string, unknown> : null;
  const vo = d.vo && typeof d.vo === "object" ? d.vo as Record<string, unknown> : null;
  if (typeof vf?.playerCount === "number" || typeof vo?.playerCount === "number") out.readerCount = Number(vf?.playerCount ?? 0) + Number(vo?.playerCount ?? 0);
  if (typeof vf?.available === "boolean") out.frenchAudioConfirmed = vf.available;
  if (typeof d.available === "boolean") out.status = d.available ? "AVAILABLE" : "UNAVAILABLE";
  else if (typeof vf?.playerCount === "number" || typeof vo?.playerCount === "number") out.status = Number(vf?.playerCount ?? 0) + Number(vo?.playerCount ?? 0) > 0 ? "AVAILABLE" : "UNAVAILABLE";
  if (out.frenchAudioConfirmed) out.languages.audio.push("fr");
  if (vo?.available === true) out.languages.audio.push("original");
  out.badge = out.frenchAudioConfirmed ? "FRANÇAIS" : vo?.available === true ? "VO" : "LANGUE NON VÉRIFIÉE";
  return out;
}

export async function getProviderAvailability(providerId: string, media: {type: MediaType; id: string; season?: number; episode?: number}, fetcher: typeof fetch = fetch): Promise<ProviderAvailability> {
  if (!/^\d{1,12}$/.test(media.id)) return unknown(providerId);
  const key = `${providerId}:${media.type}:${media.id}:${media.season ?? ""}:${media.episode ?? ""}`;
  const hit = cache.get(key);
  if (hit && hit.until > Date.now()) { metrics.cacheHits++; return hit.value; }
  metrics.cacheMisses++;
  const running = inflight.get(key);
  if (running) { metrics.deduplicated++; return running; }
  const request = (async () => {
    const startedAt = Date.now();
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 4500);
    try {
      let endpoint: string | null = null;
      if (providerId === "frembed") {
        endpoint = media.type === "movie"
          ? `https://frembed.rest/api/public/v1/movies/${encodeURIComponent(media.id)}`
          : `https://frembed.rest/api/public/v1/tv/${encodeURIComponent(media.id)}?${new URLSearchParams({sa: String(media.season ?? 1), epi: String(media.episode ?? 1)})}`;
      }
      if (providerId === "moviez") endpoint = `https://api.moviez.ac/api/check/${encodeURIComponent(media.id)}`;
      if (providerId === "anicloud") {
        const q = new URLSearchParams({type: media.type === "movie" ? "movie" : "serie", tmdbId: media.id});
        if (media.type === "tv") { q.set("season", String(media.season ?? 1)); q.set("episode", String(media.episode ?? 1)); }
        endpoint = `https://anicloud.top/api/embed-availability?${q}`;
      }
      if (!endpoint) return unknown(providerId);
      metrics.requests++;
      const response = await fetcher(endpoint, {signal: controller.signal, headers: {Accept: "application/json"}});
      if (!response.ok) { metrics.errors++; return unknown(providerId); }
      const data: unknown = await response.json();
      const value = providerId === "moviez" ? moviezResult(data) : providerId === "anicloud" ? anicloudResult(data) : frembedResult(data, media);
      value.checkedAt = Date.now();
      cache.set(key, {until: Date.now() + TTL_MS, value});
      return value;
    } catch { metrics.errors++; return unknown(providerId); }
    finally { metrics.latencyMs.push(Date.now() - startedAt); if (metrics.latencyMs.length > 500) metrics.latencyMs.shift(); clearTimeout(timeout); inflight.delete(key); }
  })();
  inflight.set(key, request);
  return request;
}
export function clearProviderAvailabilityCache(): void { cache.clear(); }
