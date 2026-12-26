import type { Title } from "@/lib/catalog";
import {
  fetchMediaList,
  mediaToTitle,
  searchMedia,
  type MediaItem,
} from "@/lib/media";

export type SeriesProvider = "moviestv" | "moviebox";

export type Series = MediaItem & { provider?: SeriesProvider };

const MOVIESTV_SERIES_SLUG = /^tv-\d+$/;

function tagSeries(
  items: MediaItem[],
  provider: SeriesProvider,
): Series[] {
  return items.map((item) => ({ ...item, provider }));
}

// Series search/landing mixes both providers. MoviesTV series use `tv-<id>`
// slugs while MovieBox uses its own detailPath slugs, so the same title from
// both providers stays visible as two separate posters.
export async function fetchSeries(): Promise<Series[]> {
  const [tvResult, boxResult] = await Promise.allSettled([
    fetchMediaList("/api/series/moviestv", "Gagal mengambil daftar series"),
    fetchMediaList("/api/series/moviebox", "Gagal mengambil daftar series"),
  ]);
  if (tvResult.status === "rejected" && boxResult.status === "rejected") {
    throw tvResult.reason;
  }
  return [
    ...(tvResult.status === "fulfilled"
      ? tagSeries(tvResult.value, "moviestv")
      : []),
    ...(boxResult.status === "fulfilled"
      ? tagSeries(boxResult.value, "moviebox")
      : []),
  ];
}

// Landing shelves lead with MovieBox and keep a small MoviesTV tail so the
// catalog still spans both providers without looking like a mixed bag.
const SHELF_TOTAL = 14;
const SHELF_MOVIEBOX_COUNT = 10;

function titleKey(title: string): string {
  return title
    .toLowerCase()
    .replace(/\[[^\]]*\]/g, "")
    .replace(/\bs\d+(?:-s\d+)?\b/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

async function fetchSeriesShelf(
  action: "newest" | "popular" | "recommended",
  fallbackMessage: string,
): Promise<Series[]> {
  const [boxResult, tvResult] = await Promise.allSettled([
    fetchMediaList(`/api/series/moviebox/${action}`, fallbackMessage),
    fetchMediaList(`/api/series/moviestv/${action}`, fallbackMessage),
  ]);
  if (boxResult.status === "rejected" && tvResult.status === "rejected") {
    throw boxResult.reason;
  }
  if (boxResult.status === "rejected") {
    return tvResult.status === "fulfilled"
      ? tagSeries(tvResult.value, "moviestv").slice(0, SHELF_TOTAL)
      : [];
  }
  if (tvResult.status === "rejected") {
    return tagSeries(boxResult.value, "moviebox").slice(0, SHELF_TOTAL);
  }
  const box = tagSeries(boxResult.value, "moviebox").slice(
    0,
    SHELF_MOVIEBOX_COUNT,
  );
  // Skip MoviesTV entries whose title is already on the shelf from MovieBox
  // (e.g. "Wednesday" from both providers) so the tail adds variety, not dupes.
  const seenTitles = new Set(box.map((item) => titleKey(item.title)));
  const tv: Series[] = [];
  for (const item of tagSeries(tvResult.value, "moviestv")) {
    if (tv.length >= SHELF_TOTAL - SHELF_MOVIEBOX_COUNT) break;
    const key = titleKey(item.title);
    if (!key || seenTitles.has(key)) continue;
    seenTitles.add(key);
    tv.push(item);
  }
  return [...box, ...tv];
}

export async function fetchFeaturedSeries(): Promise<Series[]> {
  return fetchSeriesShelf("newest", "Gagal mengambil series unggulan");
}

export async function fetchPopularSeries(): Promise<Series[]> {
  return fetchSeriesShelf("popular", "Gagal mengambil series populer");
}

export async function fetchRecommendedSeries(): Promise<Series[]> {
  return fetchSeriesShelf("recommended", "Gagal mengambil rekomendasi series");
}

export async function searchSeries(
  query: string,
  page = 1,
  signal?: AbortSignal,
): Promise<{ series: Series[]; page: number; totalPages: number }> {
  const [tvResult, boxResult] = await Promise.allSettled([
    searchMedia(
      "/api/series/moviestv/search",
      query,
      page,
      signal,
      "Gagal mencari series",
    ),
    searchMedia(
      "/api/series/moviebox/search",
      query,
      page,
      signal,
      "Gagal mencari series",
    ),
  ]);
  if (tvResult.status === "rejected" && boxResult.status === "rejected") {
    throw tvResult.reason;
  }
  const tv = tvResult.status === "fulfilled" ? tvResult.value : null;
  const box = boxResult.status === "fulfilled" ? boxResult.value : null;
  return {
    series: [
      ...tagSeries(tv?.items ?? [], "moviestv"),
      ...tagSeries(box?.items ?? [], "moviebox"),
    ],
    page,
    totalPages: Math.max(1, tv?.totalPages ?? 0, box?.totalPages ?? 0),
  };
}

export function seriesToTitle(series: Series): Title {
  const provider =
    series.provider ??
    (MOVIESTV_SERIES_SLUG.test(series.slug) ? "moviestv" : "moviebox");
  const platform = provider === "moviebox" ? "MovieBox HD" : "MoviesTV";
  return mediaToTitle(
    series,
    "SERIES",
    `Series pilihan dari ${platform}.`,
    platform,
  );
}
