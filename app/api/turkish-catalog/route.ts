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
  const page = Math.max(1, Number.parseInt(searchParams.get("page") ?? "1", 10) || 1);

  let records = filterTurkishCatalog(TURKISH_PROVIDER_CATALOG);
  if (type) records = records.filter(record => record.type === type);
  if (query) records = records.filter(record => `${record.title} ${record.originalTitle}`.toLocaleLowerCase().includes(query));
  if (genre) records = records.filter(record => record.genres.some(item => item.toLocaleLowerCase() === genre));
  if (sort === "rating") records.sort((a, b) => (b.voteAverage ?? 0) - (a.voteAverage ?? 0));
  else if (sort === "newest") records.sort((a, b) => (b.releaseDate ?? "").localeCompare(a.releaseDate ?? ""));

  const total = records.length;
  const start = (page - 1) * PAGE_SIZE;
  return NextResponse.json({
    results: records.slice(start, start + PAGE_SIZE),
    page,
    pageSize: PAGE_SIZE,
    total,
    totalPages: Math.ceil(total / PAGE_SIZE),
    catalogSource: "verified-turkish-aggregator-offers",
  }, {headers: {"Cache-Control": "public, max-age=60, stale-while-revalidate=300"}});
}
