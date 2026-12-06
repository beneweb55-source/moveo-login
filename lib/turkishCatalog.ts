export type TurkishMediaType = "movie" | "tv";
export type TurkishQualification =
  | "TRILINGUAL_CONFIRMED" // retained for old evidence records; no longer required
  | "PARTIAL"
  | "ANNOUNCED_UNTESTED"
  | "NOT_COMPATIBLE"
  | "UNKNOWN"
  | "NOT_INTEGRABLE"
  | "AUTHORIZED_CONFIRMED";
export type SubtitleLanguage = "fr" | "ar" | "en";

export interface SubtitleEvidence {
  status: "CONFIRMED" | "UNKNOWN" | "UNAVAILABLE";
  /** Exact movie or episode key; never a season-wide assertion. */
  unitId?: string;
  evidenceUrl?: string;
  checkedAt?: string;
}

/** One offer represents one specific movie or one specific episode. */
export interface TurkishProviderOffer {
  providerId: string;
  qualification: TurkishQualification;
  rightsAuthorized: boolean;
  embedIntegrationVerified: boolean;
  catalogListingVerified: boolean;
  providerTitleId: string;
  /** Set only after an exact provider-to-TMDB metadata match is reviewed. */
  tmdbId?: number;
  tmdbMatchVerified?: boolean;
  /** Required for TV offers and identifies this exact episode. */
  verifiedEpisodeId?: string;
  subtitleEvidence: Record<SubtitleLanguage, SubtitleEvidence>;
}

export interface TurkishCatalogRecord {
  type: TurkishMediaType;
  title: string;
  originalTitle: string;
  releaseDate?: string;
  overview?: string;
  posterPath?: string;
  backdropPath?: string;
  voteAverage?: number;
  genres: string[];
  /** Provider listing establishes presence; TMDB is enrichment only. */
  offers: TurkishProviderOffer[];
}

const LANGUAGES: SubtitleLanguage[] = ["fr", "ar", "en"];

/**
 * Admission is per exact offer unit, not an all-three-languages gate.
 * Movies and individual episodes pass with one or more confirmed FR/AR/EN
 * subtitle tracks. TV evidence must match the precise episode ID on the offer.
 */
export function isQualifiedOffer(type: TurkishMediaType, offer: TurkishProviderOffer): boolean {
  if (
    !["AUTHORIZED_CONFIRMED", "TRILINGUAL_CONFIRMED"].includes(offer.qualification) ||
    !offer.rightsAuthorized ||
    !offer.embedIntegrationVerified ||
    !offer.catalogListingVerified ||
    !offer.providerId.trim() ||
    !offer.providerTitleId.trim()
  ) return false;

  if (type === "tv" && (!offer.verifiedEpisodeId?.trim() || !offer.tmdbId || offer.tmdbMatchVerified !== true)) return false;
  if (offer.tmdbId !== undefined && offer.tmdbMatchVerified !== true) return false;
  const unitId = type === "tv" ? offer.verifiedEpisodeId : offer.providerTitleId;
  return LANGUAGES.some(language => {
    const evidence = offer.subtitleEvidence[language];
    return evidence.status === "CONFIRMED" && evidence.unitId?.trim() === unitId;
  });
}

function supportsLanguage(type: TurkishMediaType, offer: TurkishProviderOffer, language: SubtitleLanguage): boolean {
  const evidence = offer.subtitleEvidence[language];
  const expectedUnit = type === "tv" ? offer.verifiedEpisodeId : offer.providerTitleId;
  return evidence.status === "CONFIRMED" && evidence.unitId?.trim() === expectedUnit;
}

/**
 * Filter only on evidence for one or more individual offers, then merge exact
 * title matches. Per-episode offers remain distinct; no language is propagated
 * from one episode to another. Unmatched titles stay provider-scoped.
 */
export function filterTurkishCatalog(
  records: TurkishCatalogRecord[],
  language?: SubtitleLanguage,
): TurkishCatalogRecord[] {
  const visible = records.flatMap(record => {
    const offers = record.offers.filter(offer =>
      isQualifiedOffer(record.type, offer) && (!language || supportsLanguage(record.type, offer, language)),
    );
    return offers.length ? [{...record, offers}] : [];
  });

  const merged = new Map<string, TurkishCatalogRecord>();
  for (const record of visible) {
    const matchingOffer = record.offers.find(offer => offer.tmdbId !== undefined);
    const key = matchingOffer
      ? `${record.type}:tmdb:${matchingOffer.tmdbId}`
      : `${record.type}:provider:${record.offers[0].providerId}:${record.offers[0].providerTitleId}`;
    const previous = merged.get(key);
    if (!previous) {
      merged.set(key, record);
      continue;
    }
    const offers = new Map<string, TurkishProviderOffer>();
    for (const offer of [...previous.offers, ...record.offers]) {
      offers.set(`${offer.providerId}:${offer.providerTitleId}:${offer.verifiedEpisodeId ?? "movie"}`, offer);
    }
    merged.set(key, {
      ...previous,
      posterPath: previous.posterPath ?? record.posterPath,
      backdropPath: previous.backdropPath ?? record.backdropPath,
      overview: previous.overview ?? record.overview,
      genres: previous.genres.length ? previous.genres : record.genres,
      offers: [...offers.values()],
    });
  }
  return [...merged.values()];
}

/** No entries pass today: no public candidate has verified Moveo rights + embed. */
export const TURKISH_PROVIDER_CATALOG: TurkishCatalogRecord[] = [];
