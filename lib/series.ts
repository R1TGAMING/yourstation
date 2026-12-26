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

export async function fetchFeaturedSeries(): Promise<Series[]> {
  return fetchMediaList(
    "/api/series/moviestv/newest",
    "Gagal mengambil series unggulan",
  );
}

export async function fetchPopularSeries(): Promise<Series[]> {
  return fetchMediaList("/api/series/moviestv/popular", "Gagal mengambil series populer");
}

export async function fetchRecommendedSeries(): Promise<Series[]> {
  return fetchMediaList(
    "/api/series/moviestv/recommended",
    "Gagal mengambil rekomendasi series",
  );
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
