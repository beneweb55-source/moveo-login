export type SubtitleLang = "fr" | "ar" | "en";
export type SubtitleMedia = "movie" | "tv";
export interface SubtitleSearchInput {
  tmdbId: string;
  type: SubtitleMedia;
  language: SubtitleLang;
  season?: number;
  episode?: number;
}
export interface SubtitleProvider {
  readonly id: string;
  search(input: SubtitleSearchInput): Promise<SubtitleSearchResult>;
}
export interface SubtitleCandidate {
  id: string;
  language: SubtitleLang;
  label: string;
  url: string;
  source: string;
  aiTranslation: boolean;
  machineTranslated: boolean;
  format: string;
  matchScore: number;
}
export type SubtitleSearchResult =
  | {ok: true; enabled: true; candidates: SubtitleCandidate[]; cached: boolean}
  | {ok: true; enabled: false; candidates: []; reason: "not_configured" | "quota_unavailable"}
  | {ok: false; enabled: true; candidates: []; reason: "invalid_request" | "provider_unavailable" | "quota_exhausted"};

const API = "https://sub.wyzie.io";
const REQUEST_TIMEOUT_MS = 8000;
const SOURCE_TTL_MS = 60 * 60_000;
const RESULT_TTL_MS = 60 * 60_000;
const USAGE_TTL_MS = 60_000;
const DAILY_SAFETY_MARGIN = 50;
const MAX_CACHE_ENTRIES = 500;

interface WyzieItem {
  id?: string | number;
  url?: string;
  language?: string;
  display?: string;
  source?: string;
  ai?: boolean;
  machine?: boolean;
  format?: string;
  rank?: number;
  media?: string;
  release?: string;
  matchedFilter?: string;
}
interface SourceResponse {free?: string[]; tiered?: Array<{key: string; tier: string}>}
interface UsageResponse {key_type?: string; daily_limit?: number | null; daily_used?: number; balance?: number; held?: boolean}

const resultCache = new Map<string, {until: number; candidates: SubtitleCandidate[]}>();
let sourceCache: {until: number; sources: string[]} | undefined;
let usageCache: {until: number; remaining: number} | undefined;
const pending = new Map<string, Promise<SubtitleSearchResult>>();

function trimCache<T>(cache: Map<string, T>, max = MAX_CACHE_ENTRIES) {
  while (cache.size > max) cache.delete(cache.keys().next().value as string);
}
function cacheKey(input: SubtitleSearchInput): string {
  return [input.type, input.tmdbId, input.season ?? "", input.episode ?? "", input.language].join(":");
}
function validUrl(raw: string | undefined): string | null {
  if (!raw) return null;
  try {
    const parsed = new URL(raw);
    return parsed.protocol === "https:" && parsed.hostname === "sub.wyzie.io" ? parsed.toString() : null;
  } catch { return null; }
}
function toCandidate(item: WyzieItem, requested: SubtitleLang): SubtitleCandidate | null {
  if ((item.ai === true || item.source === "ai") && process.env.WYZIE_ALLOW_AI_TRANSLATION !== "true") return null;
  const url = validUrl(item.url);
  if (!url || item.language?.toLowerCase().split("-")[0] !== requested) return null;
  const webvtt = new URL(url);
  webvtt.searchParams.set("to", "vtt");
  const ai = item.ai === true || item.source === "ai";
  const machine = item.machine === true;
  return {
    id: String(item.id ?? `${item.source ?? "source"}:${item.release ?? ""}`),
    language: requested,
    label: ai ? `${requested.toUpperCase()} — Traduction automatique` : item.display ?? requested.toUpperCase(),
    url: webvtt.toString(),
    source: String(item.source ?? "unknown"),
    aiTranslation: ai,
    machineTranslated: machine,
    format: "vtt",
    matchScore: typeof item.rank === "number" && Number.isFinite(item.rank) ? item.rank : 0,
  };
}
function sortCandidates(candidates: SubtitleCandidate[]): SubtitleCandidate[] {
  return [...candidates].sort((a, b) => Number(a.aiTranslation) - Number(b.aiTranslation) || Number(a.machineTranslated) - Number(b.machineTranslated) || b.matchScore - a.matchScore);
}
async function fetchJson<T>(url: URL, init?: RequestInit): Promise<{response: Response; value: T}> {
  const response = await fetch(url, {...init, signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS), cache: "no-store"});
  const value = await response.json().catch(() => null) as T;
  return {response, value};
}
async function getSources(): Promise<string[]> {
  if (sourceCache && sourceCache.until > Date.now()) return sourceCache.sources;
  const url = new URL(`${API}/sources`);
  const {response, value} = await fetchJson<SourceResponse>(url);
  if (!response.ok || !Array.isArray(value?.free)) throw new Error("Wyzie sources unavailable");
  const allowed = new Set((value.tiered ?? []).filter(entry => entry.tier === "free").map(entry => entry.key));
  const sources = [...new Set(value.free)].filter(source => allowed.has(source) && /^[a-z]+$/.test(source));
  if (!sources.length) throw new Error("No free Wyzie sources");
  sourceCache = {until: Date.now() + SOURCE_TTL_MS, sources};
  return sources;
}
async function getDailyRemaining(key: string): Promise<number> {
  if (usageCache && usageCache.until > Date.now()) return usageCache.remaining;
  const url = new URL(`${API}/usage`);
  url.searchParams.set("key", key);
  url.searchParams.set("days", "1");
  const {response, value} = await fetchJson<UsageResponse>(url);
  if (!response.ok || value?.key_type !== "free" || typeof value.daily_limit !== "number" || typeof value.daily_used !== "number") throw new Error("Wyzie quota unavailable");
  const remaining = Math.max(0, value.daily_limit - value.daily_used - DAILY_SAFETY_MARGIN);
  usageCache = {until: Date.now() + USAGE_TTL_MS, remaining};
  return remaining;
}

export function validateSubtitleInput(input: SubtitleSearchInput): boolean {
  if (!/^(\d{1,12}|tt\d{7,12})$/.test(input.tmdbId)) return false;
  if (!["fr", "ar", "en"].includes(input.language) || !["movie", "tv"].includes(input.type)) return false;
  if (input.type === "movie") return input.season === undefined && input.episode === undefined;
  return Number.isInteger(input.season) && input.season! >= 0 && Number.isInteger(input.episode) && input.episode! > 0;
}

/** Server-only Wyzie search. It never proxies or stores subtitle file bytes. */
export async function searchWyzie(input: SubtitleSearchInput, key = process.env.WYZIE_API_KEY): Promise<SubtitleSearchResult> {
  if (!validateSubtitleInput(input)) return {ok: false, enabled: true, candidates: [], reason: "invalid_request"};
  if (!key?.trim()) return {ok: true, enabled: false, candidates: [], reason: "not_configured"};
  const keyForCache = cacheKey(input);
  const cached = resultCache.get(keyForCache);
  if (cached && cached.until > Date.now()) return {ok: true, enabled: true, candidates: cached.candidates, cached: true};
  const existing = pending.get(keyForCache);
  if (existing) return existing;
  const task = (async (): Promise<SubtitleSearchResult> => {
    try {
      const sources = await getSources();
      const remaining = await getDailyRemaining(key);
      if (remaining < sources.length) return {ok: false, enabled: true, candidates: [], reason: "quota_exhausted"};
      // Reserve estimated per-source search cost synchronously before awaiting the API,
      // so parallel requests within this runtime cannot all spend the same balance.
      if (usageCache) usageCache = {...usageCache, remaining: Math.max(0, usageCache.remaining - sources.length)};
      const url = new URL(`${API}/search`);
      url.searchParams.set("id", input.tmdbId);
      url.searchParams.set("language", input.language);
      url.searchParams.set("source", sources.join(","));
      if (process.env.WYZIE_ALLOW_AI_TRANSLATION !== "true") url.searchParams.set("machine", "exclude");
      url.searchParams.set("key", key);
      if (input.type === "tv") {
        url.searchParams.set("season", String(input.season));
        url.searchParams.set("episode", String(input.episode));
      }
      const {response, value} = await fetchJson<WyzieItem[] | {results?: WyzieItem[]}>(url);
      if (response.status === 429) return {ok: false, enabled: true, candidates: [], reason: "quota_exhausted"};
      if (response.status === 404) {
        resultCache.set(keyForCache, {until: Date.now() + RESULT_TTL_MS, candidates: []});
        return {ok: true, enabled: true, candidates: [], cached: false};
      }
      if (!response.ok) return {ok: false, enabled: true, candidates: [], reason: "provider_unavailable"};
      const rows = Array.isArray(value) ? value : Array.isArray(value?.results) ? value.results : [];
      const candidates = sortCandidates(rows.map(item => toCandidate(item, input.language)).filter((item): item is SubtitleCandidate => item !== null));
      resultCache.set(keyForCache, {until: Date.now() + RESULT_TTL_MS, candidates});
      trimCache(resultCache);
      return {ok: true, enabled: true, candidates, cached: false};
    } catch (error) {
      if (error instanceof Error && error.message === "Wyzie quota unavailable") return {ok: true, enabled: false, candidates: [], reason: "quota_unavailable"};
      return {ok: false, enabled: true, candidates: [], reason: "provider_unavailable"};
    }
  })();
  pending.set(keyForCache, task);
  try { return await task; } finally { pending.delete(keyForCache); }
}

export function __resetSubtitleEngineForTests() {
  resultCache.clear(); sourceCache = undefined; usageCache = undefined; pending.clear();
}

/** Extensible subtitle adapter boundary; providers are not video sources. */
export const wyzieSubtitleProvider: SubtitleProvider = {
  id: "wyzie",
  search: input => searchWyzie(input),
};

export class SubtitleResolver {
  constructor(private readonly providers: readonly SubtitleProvider[]) {}

  async resolve(input: SubtitleSearchInput): Promise<SubtitleSearchResult> {
    const outcomes = await Promise.all(this.providers.map(async provider => {
      try { return await provider.search(input); }
      catch { return null; }
    }));
    const available = outcomes.filter((outcome): outcome is SubtitleSearchResult => outcome !== null);
    const candidates = sortCandidates(available.flatMap(outcome => outcome.ok ? outcome.candidates : []));
    const deduplicated = [...new Map(candidates.map(candidate => [`${candidate.language}|${candidate.id}|${candidate.url}`, candidate])).values()];
    if (deduplicated.length) return {ok: true, enabled: true, candidates: deduplicated, cached: available.every(outcome => outcome.ok && outcome.enabled && outcome.cached)};
    if (available.some(outcome => !outcome.ok && outcome.reason === "quota_exhausted")) return {ok: false, enabled: true, candidates: [], reason: "quota_exhausted"};
    if (available.some(outcome => outcome.ok && outcome.enabled === false && outcome.reason === "not_configured")) return {ok: true, enabled: false, candidates: [], reason: "not_configured"};
    if (available.some(outcome => outcome.ok && outcome.enabled === false && outcome.reason === "quota_unavailable")) return {ok: true, enabled: false, candidates: [], reason: "quota_unavailable"};
    if (available.some(outcome => !outcome.ok && outcome.reason === "provider_unavailable")) return {ok: false, enabled: true, candidates: [], reason: "provider_unavailable"};
    return {ok: true, enabled: true, candidates: [], cached: available.length > 0 && available.every(outcome => outcome.ok && outcome.enabled && outcome.cached)};
  }
}

export const subtitleResolver = new SubtitleResolver([wyzieSubtitleProvider]);
