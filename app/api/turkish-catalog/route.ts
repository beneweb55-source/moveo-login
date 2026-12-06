import {NextResponse} from "next/server";
import {filterTurkishCatalog, TURKISH_PROVIDER_CATALOG, type TurkishMediaType} from "@/lib/turkishCatalog";

const PAGE_SIZE = 24;

export async function GET(request: Request) {
  const {searchParams} = new URL(request.url);
  const typeParam = searchParams.get("type");
  const type: TurkishMediaType | null = typeParam === "movie" || typeParam === "tv" ? typeParam : null;
  const query = (searchParams.get("q") ?? "").trim().toLocaleLowerCase();
  const genre = (searchParams.get("genre") ?? "").trim().toLocaleLowerCase();
  const sort = searchParams.get("sort") ?? "popular";
  const languageParam = searchParams.get("lang");
  const language = languageParam === "fr" || languageParam === "ar" || languageParam === "en" ? languageParam : undefined;
  const page = Math.max(1, Number.parseInt(searchParams.get("page") ?? "1", 10) || 1);

  let records = filterTurkishCatalog(TURKISH_PROVIDER_CATALOG, language);
  if (type) records = records.filter(record => record.type === type);
  if (query) records = records.filter(record => `${record.title} ${record.originalTitle}`.toLocaleLowerCase().includes(query));
  if (genre) records = records.filter(record => record.genres.some(item => item.toLocaleLowerCase() === genre));
  if (sort === "rating") records.sort((a, b) => (b.voteAverage ?? 0) - (a.voteAverage ?? 0));
  else if (sort === "newest") records.sort((a, b) => (b.releaseDate ?? "").localeCompare(a.releaseDate ?? ""));

  const total = records.length;
  const start = (page - 1) * PAGE_SIZE;
  const pageRecords = records.slice(start, start + PAGE_SIZE).map(record => {
    const episodeSubtitles = record.type === "tv"
      ? [...new Map(record.offers.filter(offer => offer.verifiedEpisodeId).map(offer => {
          const languages = (["fr", "ar", "en"] as const).filter(code => {
            const evidence = offer.subtitleEvidence[code];
            return evidence.status === "CONFIRMED" && evidence.unitId === offer.verifiedEpisodeId;
          });
          return [`${offer.providerId}:${offer.verifiedEpisodeId!}`, {providerId: offer.providerId, episodeId: offer.verifiedEpisodeId!, languages}] as const;
        })).values()]
      : undefined;
    const subtitleLanguages = [...new Set(record.offers.flatMap(offer => (["fr", "ar", "en"] as const).filter(code => {
      const evidence = offer.subtitleEvidence[code];
      const unitId = record.type === "tv" ? offer.verifiedEpisodeId : offer.providerTitleId;
      return evidence.status === "CONFIRMED" && evidence.unitId === unitId;
    })))];
    return {...record, subtitleLanguages, ...(episodeSubtitles ? {episodeSubtitles} : {})};
  });
  return NextResponse.json({
    results: pageRecords,
    page,
    pageSize: PAGE_SIZE,
    total,
    totalPages: Math.ceil(total / PAGE_SIZE),
    catalogSource: "verified-turkish-aggregator-offers",
    diagnostics: {
      catalogRows: TURKISH_PROVIDER_CATALOG.length,
      eligibleTitles: filterTurkishCatalog(TURKISH_PROVIDER_CATALOG).length,
      eligibleMovies: filterTurkishCatalog(TURKISH_PROVIDER_CATALOG).filter(record => record.type === "movie").length,
      eligibleSeries: filterTurkishCatalog(TURKISH_PROVIDER_CATALOG).filter(record => record.type === "tv").length,
      ingestedProviders: new Set(TURKISH_PROVIDER_CATALOG.flatMap(record => record.offers.map(offer => offer.providerId))).size,
    },
  }, {headers: {"Cache-Control": "public, max-age=60, stale-while-revalidate=300"}});
}
