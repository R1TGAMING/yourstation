import { cached } from "@/lib/cache";
import { provider } from "@/lib/provider";
import type { Film, FilmDetail } from "@/lib/film";
import { ProviderHttpError } from "@/lib/scraper";

const IMAGE_W500 = "https://image.tmdb.org/t/p/w500";
const STREAM_PROVIDERS: { name: string; movieUrl: string }[] = [
  { name: "VidFast VIP", movieUrl: "https://vidfast.vc/movie/{id}" },
  { name: "Embed Master", movieUrl: "https://embedmaster.link/movie/{id}" },
  { name: "Vidcore Pro", movieUrl: "https://vidcore.org/embed/movie/{id}" },
  { name: "Vidzee Titan", movieUrl: "https://player.vidzee.wtf/embed/movie/{id}" },
  { name: "Vidstorm Super", movieUrl: "https://vidstorm.to/movie/{id}" },
  { name: "2Embed Elite", movieUrl: "https://www.2embed.cc/embed/{id}" },
  { name: "Mapple Cinematic", movieUrl: "https://mapple.uk/watch/movie/{id}" },
  { name: "PrimeSrc", movieUrl: "https://primesrc.me/embed/movie?tmdb={id}" },
  { name: "High Stream", movieUrl: "https://cinesrc.st/embed/movie/{id}" },
  { name: "Global Node", movieUrl: "https://www.nontongo.win/embed/movie/{id}" },
  { name: "Dynamic VIP", movieUrl: "https://multiembed.mov/?video_id={id}&tmdb=1" },
  { name: "France VF/Vost", movieUrl: "https://frembed.cyou/embed/movie/{id}" },
  { name: "Hyper Stream", movieUrl: "https://vidup.to/movie/{id}" },
];

function resolveStreamServers(id: string) {
  return STREAM_PROVIDERS.map((provider) => ({
    name: provider.name,
    url: provider.movieUrl.replace("{id}", id),
  }));
}
const USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36";
const REQUEST_TIMEOUT = 15000;
const REQUEST_CACHE_TTL = 5 * 60 * 1000;

type TmdbItem = {
  id?: unknown;
  title?: unknown;
  name?: unknown;
  poster_path?: unknown;
  vote_average?: unknown;
  release_date?: unknown;
  first_air_date?: unknown;
};

type TmdbList = {
  page?: unknown;
  total_pages?: unknown;
  results?: unknown;
};

type TmdbGenre = { name?: unknown };

type TmdbMovieDetail = TmdbItem & {
  overview?: unknown;
  runtime?: unknown;
  vote_count?: unknown;
  genres?: unknown;
  production_countries?: unknown;
  adult?: unknown;
};

type TmdbCredits = {
  cast?: unknown;
  crew?: unknown;
};

function providerApiUrl(): string {
  const entry = provider.film.find((item) => item.provider === "moviestv");
  if (!entry?.apiUrl) throw new Error("Provider film belum dikonfigurasi");
  return entry.apiUrl;
}

async function api<T>(endpoint: string): Promise<T> {
  return cached(`moviestv:${endpoint}`, REQUEST_CACHE_TTL, async () => {
    const url = new URL(providerApiUrl());
    url.searchParams.set("endpoint", endpoint);
    const response = await fetch(url, {
      headers: {
        "User-Agent": USER_AGENT,
        Referer: "https://moviestv.my/",
        Accept: "application/json, text/plain, */*",
      },
      cache: "no-store",
      signal: AbortSignal.timeout(REQUEST_TIMEOUT),
    });
    if (!response.ok) {
      throw new ProviderHttpError(response.status);
    }
    return (await response.json()) as T;
  });
}

function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function toNumberOrNull(value: unknown): number | null {
  const parsed =
    typeof value === "number"
      ? value
      : typeof value === "string"
        ? Number.parseFloat(value)
        : Number.NaN;
  return Number.isFinite(parsed) ? parsed : null;
}

function yearOf(value: unknown): number | null {
  const match = text(value).match(/^(\d{4})/);
  return match ? Number(match[1]) : null;
}

function toFilm(raw: TmdbItem): Film | null {
  const id = toNumberOrNull(raw.id);
  if (id === null || !Number.isInteger(id)) return null;
  const title = text(raw.title) || text(raw.name);
  if (!title) return null;
  const posterPath = text(raw.poster_path);
  const rating = toNumberOrNull(raw.vote_average);
  return {
    title,
    slug: String(id),
    url: `https://moviestv.my/movie/${id}`,
    poster: posterPath ? `${IMAGE_W500}${posterPath}` : "",
    rating: rating === null ? null : Math.round(rating * 10) / 10,
    year: yearOf(raw.release_date ?? raw.first_air_date),
    quality: "",
    duration: "",
    genres: [],
  };
}

function parseList(
  data: TmdbList,
  fallbackPage: number,
): { films: Film[]; page: number; totalPages: number } {
  const results = Array.isArray(data.results) ? data.results : [];
  const films = results.flatMap((item) => {
    if (typeof item !== "object" || item === null) return [];
    const film = toFilm(item as TmdbItem);
    return film ? [film] : [];
  });
  const page = toNumberOrNull(data.page) ?? fallbackPage;
  const totalPages = Math.max(
    1,
    Math.trunc(toNumberOrNull(data.total_pages) ?? 1),
  );
  return { films, page, totalPages };
}

async function fetchMovieList(endpoint: string): Promise<Film[]> {
  const data = await api<TmdbList>(endpoint);
  return parseList(data, 1).films;
}

export async function scrapeFeaturedFilms(): Promise<Film[]> {
  return fetchMovieList("/trending/movie/week?page=1");
}

export async function scrapePopularFilms(): Promise<Film[]> {
  return fetchMovieList("/movie/popular?page=1");
}

export async function scrapeRecommendedFilms(): Promise<Film[]> {
  return fetchMovieList("/movie/top_rated?page=1");
}

export async function scrapeFilms(): Promise<Film[]> {
  const [featured, popular, recommended] = await Promise.all([
    scrapeFeaturedFilms(),
    scrapePopularFilms(),
    scrapeRecommendedFilms(),
  ]);
  const seen = new Set<string>();
  return [...featured, ...popular, ...recommended].filter((film) => {
    if (seen.has(film.slug)) return false;
    seen.add(film.slug);
    return true;
  });
}

export async function searchMovies(
  query: string,
  page = 1,
): Promise<{ films: Film[]; page: number; totalPages: number }> {
  const trimmed = query.trim();
  if (!trimmed) return { films: [], page: 1, totalPages: 0 };
  const data = await api<TmdbList>(
    `/search/movie?query=${encodeURIComponent(trimmed)}&page=${page}&include_adult=false`,
  );
  return parseList(data, page);
}

export function isMovieSlug(slug: string): boolean {
  return /^\d+$/.test(slug);
}

export async function scrapeMovieDetail(slug: string): Promise<FilmDetail> {
  if (!isMovieSlug(slug)) throw new ProviderHttpError(404);
  const [movie, credits, recommendationData] = await Promise.all([
    api<TmdbMovieDetail>(`/movie/${slug}`),
    api<TmdbCredits>(`/movie/${slug}/credits`).catch(() => ({
      cast: [],
      crew: [],
    })),
    api<TmdbList>(`/movie/${slug}/recommendations`).catch(() => ({
      results: [],
    })),
  ]);
  if (movie.id === undefined || movie.id === null) {
    throw new ProviderHttpError(404);
  }
  const title = text(movie.title) || text(movie.name);
  if (!title) throw new ProviderHttpError(404);

  const posterPath = text(movie.poster_path);
  const genres = Array.isArray(movie.genres)
    ? movie.genres
        .map((genre) => text((genre as TmdbGenre).name))
        .filter(Boolean)
    : [];
  const countries = Array.isArray(movie.production_countries)
    ? movie.production_countries
        .map((country) => text((country as TmdbGenre).name))
        .filter(Boolean)
    : [];
  const cast = Array.isArray(credits.cast)
    ? credits.cast
        .slice(0, 10)
        .map((person) => text((person as { name?: unknown }).name))
        .filter(Boolean)
    : [];
  const directors = Array.from(
    new Set(
      Array.isArray(credits.crew)
        ? credits.crew
            .filter(
              (person) =>
                text((person as { job?: unknown }).job) === "Director",
            )
            .map((person) => text((person as { name?: unknown }).name))
            .filter(Boolean)
        : [],
    ),
  );
  const rating = toNumberOrNull(movie.vote_average);
  const runtime = toNumberOrNull(movie.runtime);
  const streamingServers = resolveStreamServers(slug);
  const recommendations = parseList(recommendationData, 1)
    .films.filter((film) => film.slug !== slug)
    .slice(0, 14);

  return {
    title,
    slug,
    kind: "FILM",
    url: `https://moviestv.my/movie/${slug}`,
    poster: posterPath ? `${IMAGE_W500}${posterPath}` : "",
    rating: rating === null ? null : Math.round(rating * 10) / 10,
    year: yearOf(movie.release_date),
    quality: "",
    duration: runtime ? `${runtime} min` : "",
    genres,
    synopsis: text(movie.overview),
    country: countries.join(", "),
    directors,
    cast,
    votes: toNumberOrNull(movie.vote_count),
    releaseDate: text(movie.release_date),
    ratingAge: movie.adult === true ? "18+" : "",
    episodes: [],
    embedUrl: streamingServers[0]?.url,
    streamingServers,
    recommendations,
  };
}
