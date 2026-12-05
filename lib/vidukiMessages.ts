export interface VidukiMedia {type: "movie" | "tv"; id: string; season?: number; episode?: number}
const ORIGIN = "https://www.viduki.net";
const stages = new Set(["initial", "manual-switch", "playback-error"]);

/** Accept only the documented failure envelope for exactly the currently displayed title/episode. */
export function isVidukiAllServersFailed(origin: string, data: unknown, current: VidukiMedia): boolean {
  if (origin !== ORIGIN || !data || typeof data !== "object") return false;
  const event = data as Record<string, unknown>;
  if (event.type !== "viduki:all-servers-failed" || event.source !== "viduki-api-1" || event.status !== 404 || typeof event.message !== "string" || !stages.has(String(event.stage))) return false;
  if (!event.media || typeof event.media !== "object") return false;
  const media = event.media as Record<string, unknown>;
  if (media.type !== current.type || String(media.tmdbid) !== current.id) return false;
  if (current.type === "movie") return media.season === undefined && media.episode === undefined;
  return String(media.season) === String(current.season) && String(media.episode) === String(current.episode);
}
