export type TurkishMediaType = "movie" | "tv";
export type TurkishQualification =
  | "TRILINGUAL_CONFIRMED"
  | "PARTIAL"
  | "ANNOUNCED_UNTESTED"
  | "NOT_COMPATIBLE"
  | "UNKNOWN"
  | "NOT_INTEGRABLE";
export type SubtitleLanguage = "fr" | "ar" | "en";

export interface SubtitleEvidence {
  status: "CONFIRMED" | "UNKNOWN" | "UNAVAILABLE";
  /** Evidence-unit key for the exact same film or episode. */
  unitId?: string;
  evidenceUrl?: string;
  checkedAt?: string;
}

export interface TurkishProviderOffer {
  providerId: string;
  qualification: TurkishQualification;
  rightsAuthorized: boolean;
  embedIntegrationVerified: boolean;
  catalogListingVerified: boolean;
  /** The provider's own stable title/episode reference, never guessed. */
  providerTitleId: string;
  /** Only set after an exact metadata match; otherwise omit it. */
  tmdbId?: number;
  /** Series offers must be tied to a verified episode for language assertions. */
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
  /** The provider listing, not TMDB discover/search, establishes catalog presence. */
  offers: TurkishProviderOffer[];
}

const REQUIRED_LANGUAGES: SubtitleLanguage[] = ["fr", "ar", "en"];

/**
 * Strict admission: the provider, embed authorization and exact catalog listing
 * must be validated, and FR/AR/EN must all have rendered on the same title or
 * episode. A generic provider-level language menu cannot admit a record.
 */
export function isTrilingualConfirmedOffer(
  type: TurkishMediaType,
  offer: TurkishProviderOffer,
): boolean {
  if (
    offer.qualification !== "TRILINGUAL_CONFIRMED" ||
    !offer.rightsAuthorized ||
    !offer.embedIntegrationVerified ||
    !offer.catalogListingVerified ||
    !offer.providerId.trim() ||
    !offer.providerTitleId.trim()
  ) return false;

  const languageEvidence = REQUIRED_LANGUAGES.map(language => offer.subtitleEvidence[language]);
  if (languageEvidence.some(item => item.status !== "CONFIRMED" || !item.unitId?.trim())) return false;
  const evidenceUnitIds = new Set(languageEvidence.map(item => item.unitId));
  if (evidenceUnitIds.size !== 1) return false;

  // A TV title's evidence is episode-scoped, so preserve its exact episode key.
  if (type === "tv" && (!offer.verifiedEpisodeId || offer.verifiedEpisodeId !== languageEvidence[0].unitId)) return false;
  return true;
}

/** Keep only catalog listings backed by an individually qualified offer. */
export function filterTurkishCatalog(records: TurkishCatalogRecord[]): TurkishCatalogRecord[] {
  const visible = records.flatMap(record => {
    const offers = record.offers.filter(offer => isTrilingualConfirmedOffer(record.type, offer));
    return offers.length ? [{...record, offers}] : [];
  });

  // Merge duplicate TMDB matches, preserving all qualified offers. Without an
  // exact TMDB match, do not guess cross-provider identity from similar titles.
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
      offers.set(`${offer.providerId}:${offer.providerTitleId}`, offer);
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

/** No catalog feed currently passes the strict legal + episode-test gate. */
export const TURKISH_PROVIDER_CATALOG: TurkishCatalogRecord[] = [];
