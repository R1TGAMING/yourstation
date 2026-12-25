import { apiResponse } from "@/lib/api-response";
import type { MediaItem } from "@/lib/media";
import { ProviderHttpError } from "@/lib/scraper";
import * as lk21 from "@/lib/lk21";
import * as moviestv from "@/lib/moviestv";
import * as moviebox from "@/lib/moviebox";
import * as samehadaku from "@/lib/samehadaku";
import { isCloudflareWorker, socketFetch, socketStream } from "@/lib/worker-socket";

type Category = "film" | "series" | "anime";

type SearchOutcome = {
  items: MediaItem[];
  page: number;
  totalPages: number;
};

type CustomRoute = (
  request: Request,
  rest: string[],
  method: "GET" | "HEAD",
) => Promise<Response>;

type ProviderApi = {
  all?: () => Promise<MediaItem[]>;
  actions?: Record<string, () => Promise<MediaItem[]>>;
  search?: (query: string, page: number) => Promise<SearchOutcome>;
  detail?: (slug: string) => Promise<unknown>;
  detailPattern?: RegExp;
  normalizeSlug?: (slug: string) => string;
  custom?: Record<string, CustomRoute>;
};

const CATEGORY_LABELS: Record<Category, string> = {
  film: "film",
  series: "series",
  anime: "anime",
};

const CATEGORY_TITLES: Record<Category, string> = {
  film: "Film",
  series: "Series",
  anime: "Anime",
};

const ACTION_LABELS: Record<string, string> = {
  newest: "terbaru",
  popular: "populer",
};

const FILM_SLUG = /^[a-z0-9-]+$/;
const SERIES_SLUG = /^[A-Za-z0-9-]+$/;
const ANIME_SLUG = /^[\p{L}\p{N}_-]+$/u;
const DETAIL_PATH_PATTERN = /^[A-Za-z0-9-]+$/;

function searchOutcome(
  items: MediaItem[],
  page: number,
  totalPages: number,
): SearchOutcome {
  return { items, page, totalPages };
}

function srtToVtt(input: string): string {
  if (input.trimStart().startsWith("WEBVTT")) return input;
  const body = input
    .replace(/\r/g, "")
    .replace(/(^|\n)\d+\n(?=\d{2}:\d{2}:\d{2},\d{3} -->)/g, "$1")
    .replace(/(\d{2}:\d{2}:\d{2}),(\d{3})/g, "$1.$2");
  return `WEBVTT\n\n${body}`;
}

async function handleSeriesStream(
  request: Request,
  _rest: string[],
  method: "GET" | "HEAD",
): Promise<Response> {
  const params = new URL(request.url).searchParams;
  const subjectId = params.get("subjectId") ?? "";
  const detailPath = params.get("detailPath") ?? "";
  const se = Number.parseInt(params.get("se") ?? "", 10);
  const ep = Number.parseInt(params.get("ep") ?? "", 10);
  const res = params.get("res") ?? "";

  if (
    !/^\d+$/.test(subjectId) ||
    !DETAIL_PATH_PATTERN.test(detailPath) ||
    !Number.isFinite(se) ||
    se < 1 ||
    !Number.isFinite(ep) ||
    ep < 1 ||
    !/^\d{3,4}$/.test(res)
  ) {
    return new Response("Permintaan stream tidak valid", { status: 400 });
  }

  try {
    const streams = await moviebox.playMovieBoxEpisode(
      subjectId,
      detailPath,
      se,
      ep,
    );
    const stream =
      streams.find(
        (item) => item.source === "mp4" && item.resolution === res,
      ) ?? streams.find((item) => item.source === "mp4");
    if (!stream) {
      return new Response("Stream tidak tersedia", { status: 404 });
    }

    const headers: Record<string, string> = {
      "User-Agent": moviebox.MOVIEBOX_USER_AGENT,
      Referer: moviebox.movieBoxReferer(detailPath),
      Accept: "*/*",
    };
    const range = request.headers.get("range");
    if (range) headers.Range = range;

    const upstream = isCloudflareWorker()
      ? await socketStream(stream.url, { headers })
      : await fetch(stream.url, { headers, cache: "no-store" });
    if (!upstream.ok && upstream.status !== 206) {
      await upstream.body?.cancel().catch(() => {});
      return new Response("Gagal mengambil stream", { status: upstream.status });
    }

    const responseHeaders = new Headers();
    for (const name of [
      "content-type",
      "content-length",
      "content-range",
      "accept-ranges",
      "last-modified",
      "etag",
    ]) {
      const value = upstream.headers.get(name);
      if (value) responseHeaders.set(name, value);
    }
    responseHeaders.set("Cache-Control", "no-store");
    if (method === "HEAD") {
      await upstream.body?.cancel().catch(() => {});
      return new Response(null, {
        status: upstream.status,
        headers: responseHeaders,
      });
    }

    return new Response(upstream.body, {
      status: upstream.status,
      headers: responseHeaders,
    });
  } catch (error) {
    console.error("Gagal proxy stream MovieBox:", error);
    return new Response("Gagal mengambil stream", { status: 502 });
  }
}

const DASH_FILE_PATTERN =
  /^(?:index_web\.mpd|(?:init|chunk)-stream\d+(?:-\d+)?\.m4s)$/;
const DASH_HEADER_PATTERN = /^[A-Za-z0-9-]+$/;

async function handleSeriesDash(
  request: Request,
  rest: string[],
  method: "GET" | "HEAD",
): Promise<Response> {
  const [subjectId = "", detailPath = "", seRaw = "", epRaw = "", res = "", file = ""] =
    rest;
  const se = Number.parseInt(seRaw, 10);
  const ep = Number.parseInt(epRaw, 10);

  if (
    rest.length !== 6 ||
    !/^\d+$/.test(subjectId) ||
    !DETAIL_PATH_PATTERN.test(detailPath) ||
    !Number.isFinite(se) ||
    se < 1 ||
    !Number.isFinite(ep) ||
    ep < 1 ||
    !/^\d{3,4}$/.test(res) ||
    !DASH_FILE_PATTERN.test(file)
  ) {
    return new Response("Permintaan stream tidak valid", { status: 400 });
  }

  try {
    const dash = await moviebox.playMovieBoxDash(subjectId, detailPath, se, ep);
    if (!dash || !dash.resolutions.includes(res)) {
      return new Response("Stream tidak tersedia", { status: 404 });
    }

    const target = new URL(file, dash.url);
    if (target.hostname !== new URL(dash.url).hostname) {
      return new Response("Permintaan stream tidak valid", { status: 400 });
    }

    const headers: Record<string, string> = {
      "User-Agent": moviebox.MOVIEBOX_USER_AGENT,
      Referer: moviebox.movieBoxReferer(detailPath),
      Accept: "*/*",
    };
    if (
      dash.signHeaderKey &&
      dash.signCookie &&
      DASH_HEADER_PATTERN.test(dash.signHeaderKey)
    ) {
      headers[dash.signHeaderKey] = dash.signCookie;
    }
    const range = request.headers.get("range");
    if (range) headers.Range = range;

    const upstream = isCloudflareWorker()
      ? await socketStream(target.href, { headers })
      : await fetch(target.href, { headers, cache: "no-store" });
    if (!upstream.ok && upstream.status !== 206) {
      await upstream.body?.cancel().catch(() => {});
      return new Response("Gagal mengambil stream", { status: upstream.status });
    }

    const responseHeaders = new Headers();
    for (const name of [
      "content-type",
      "content-length",
      "content-range",
      "accept-ranges",
      "last-modified",
      "etag",
    ]) {
      const value = upstream.headers.get(name);
      if (value) responseHeaders.set(name, value);
    }
    if (file === "index_web.mpd") {
      responseHeaders.set("Content-Type", "application/dash+xml; charset=utf-8");
    }
    responseHeaders.set("Cache-Control", "no-store");
    if (method === "HEAD") {
      await upstream.body?.cancel().catch(() => {});
      return new Response(null, {
        status: upstream.status,
        headers: responseHeaders,
      });
    }

    return new Response(upstream.body, {
      status: upstream.status,
      headers: responseHeaders,
    });
  } catch (error) {
    console.error("Gagal proxy stream DASH MovieBox:", error);
    return new Response("Gagal mengambil stream", { status: 502 });
  }
}

async function handleSeriesCaption(
  request: Request,
): Promise<Response> {
  const params = new URL(request.url).searchParams;
  const subjectId = params.get("subjectId") ?? "";
  const detailPath = params.get("detailPath") ?? "";
  const se = Number.parseInt(params.get("se") ?? "", 10);
  const ep = Number.parseInt(params.get("ep") ?? "", 10);
  const lang = params.get("lang") ?? "";

  if (
    !/^\d+$/.test(subjectId) ||
    !DETAIL_PATH_PATTERN.test(detailPath) ||
    !Number.isFinite(se) ||
    se < 1 ||
    !Number.isFinite(ep) ||
    ep < 1 ||
    !/^[a-zA-Z_-]{2,15}$/.test(lang)
  ) {
    return new Response("Permintaan subtitle tidak valid", { status: 400 });
  }

  try {
    const caption = await moviebox.findMovieBoxCaption(
      subjectId,
      detailPath,
      se,
      ep,
      lang,
    );
    if (!caption) {
      return new Response("Subtitle tidak tersedia", { status: 404 });
    }

    const captionHeaders = {
      "User-Agent": moviebox.MOVIEBOX_USER_AGENT,
      Referer: moviebox.movieBoxReferer(detailPath),
      Accept: "*/*",
    };
    const upstream = isCloudflareWorker()
      ? await socketFetch(caption.url, { headers: captionHeaders })
      : await fetch(caption.url, { headers: captionHeaders, cache: "no-store" });
    if (!upstream.ok) {
      await upstream.body?.cancel().catch(() => {});
      return new Response("Gagal mengambil subtitle", {
        status: upstream.status,
      });
    }

    const body = srtToVtt(await upstream.text());
    return new Response(body, {
      status: 200,
      headers: {
        "Content-Type": "text/vtt; charset=utf-8",
        "Cache-Control": "public, max-age=3600, s-maxage=3600",
      },
    });
  } catch (error) {
    console.error("Gagal proxy subtitle MovieBox:", error);
    return new Response("Gagal mengambil subtitle", { status: 502 });
  }
}

async function handleAnimeEpisode(
  _request: Request,
  rest: string[],
): Promise<Response> {
  const slug = samehadaku.normalizeAnimeSlug(rest[0] ?? "");
  if (!samehadaku.isValidAnimeSlug(slug)) {
    return apiResponse(400, "Slug episode tidak valid", null);
  }

  try {
    const stream = await samehadaku.scrapeAnimeEpisode(slug);
    return apiResponse(200, "Berhasil mengambil episode anime", stream);
  } catch (error) {
    if (error instanceof ProviderHttpError && error.status === 404) {
      return apiResponse(404, "Episode tidak ditemukan", null);
    }
    console.error("Gagal mengambil episode anime:", error);
    return apiResponse(500, "Gagal mengambil episode anime", null);
  }
}

const apiProviders: Record<Category, Record<string, ProviderApi>> = {
  film: {
    moviestv: {
      all: moviestv.scrapeFilms,
      actions: {
        newest: moviestv.scrapeFeaturedFilms,
        popular: moviestv.scrapePopularFilms,
        recommended: moviestv.scrapeRecommendedFilms,
      },
      search: async (query, page) => {
        const result = await moviestv.searchMovies(query, page);
        return searchOutcome(result.films, result.page, result.totalPages);
      },
      detail: moviestv.scrapeMovieDetail,
      detailPattern: FILM_SLUG,
    },
    lk21: {
      all: lk21.scrapeFilms,
      actions: {
        newest: lk21.scrapeFeaturedFilms,
        popular: lk21.scrapePopularFilms,
        recommended: lk21.scrapeRecommendedFilms,
      },
      search: async (query, page) => {
        const result = await lk21.searchLk21Films(query, page);
        return searchOutcome(result.films, result.page, result.totalPages);
      },
      detail: lk21.scrapeFilmDetailBySlug,
      detailPattern: FILM_SLUG,
    },
  },
  series: {
    moviestv: {
      all: moviestv.scrapeSeries,
      actions: {
        newest: moviestv.scrapeFeaturedSeries,
        popular: moviestv.scrapePopularSeries,
        recommended: moviestv.scrapeRecommendedSeries,
      },
      search: async (query, page) => {
        const result = await moviestv.searchTvSeries(query, page);
        return searchOutcome(result.series, result.page, result.totalPages);
      },
      detail: moviestv.scrapeTvSeriesDetail,
      detailPattern: SERIES_SLUG,
    },
    moviebox: {
      all: moviebox.scrapeSeries,
      actions: {
        newest: moviebox.scrapeFeaturedSeries,
        popular: moviebox.scrapePopularSeries,
        recommended: moviebox.scrapeRecommendedSeries,
      },
      search: async (query, page) => {
        const result = await moviebox.searchMovieBoxSeries(query, page);
        return searchOutcome(result.films, result.page, result.totalPages);
      },
      detail: moviebox.scrapeMovieBoxSeriesDetail,
      detailPattern: SERIES_SLUG,
      custom: {
        stream: (request, rest, method) =>
          handleSeriesStream(request, rest, method),
        dash: (request, rest, method) =>
          handleSeriesDash(request, rest, method),
        caption: (request) => handleSeriesCaption(request),
      },
    },
  },
  anime: {
    samehadaku: {
      all: samehadaku.scrapeAnime,
      actions: {
        newest: samehadaku.scrapeFeaturedAnime,
        popular: samehadaku.scrapePopularAnime,
        recommended: samehadaku.scrapeRecommendedAnime,
      },
      search: async (query) => {
        const result = await samehadaku.searchAnime(query);
        return searchOutcome(result.anime, result.page, result.totalPages);
      },
      detail: samehadaku.scrapeAnimeDetail,
      detailPattern: ANIME_SLUG,
      normalizeSlug: samehadaku.normalizeAnimeSlug,
      custom: {
        episode: (request, rest) => handleAnimeEpisode(request, rest),
      },
    },
  },
};

function isCategory(value: string): value is Category {
  return value === "film" || value === "series" || value === "anime";
}

function parsePage(value: string | null): number {
  const parsed = Number.parseInt(value ?? "1", 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 1;
}

function actionCopy(action: string): string {
  if (action === "recommended") return "rekomendasi";
  return ACTION_LABELS[action] ?? action;
}

function actionMessage(label: string, action: string, ok: boolean): string {
  const prefix = ok ? "Berhasil" : "Gagal";
  const copy = actionCopy(action);
  return action === "recommended"
    ? `${prefix} mengambil ${copy} ${label}`
    : `${prefix} mengambil ${label} ${copy}`;
}

export async function handleProviderApi(
  method: "GET" | "HEAD",
  request: Request,
  context: {
    params: Promise<{
      category: string;
      provider: string;
      path?: string[];
    }>;
  },
): Promise<Response> {
  const { category, provider, path = [] } = await context.params;
  if (!isCategory(category)) {
    return apiResponse(404, "Kategori tidak ditemukan", null);
  }

  const label = CATEGORY_LABELS[category];
  const api = apiProviders[category][provider];
  if (!api) {
    return apiResponse(404, `Provider ${label} tidak ditemukan`, null);
  }

  const [first, ...rest] = path;

  if (!first) {
    if (!api.all) {
      return apiResponse(404, "Endpoint tidak ditemukan", null);
    }
    try {
      return apiResponse(
        200,
        `Berhasil mengambil daftar ${label}`,
        await api.all(),
      );
    } catch (error) {
      console.error(`Gagal mengambil daftar ${label}:`, error);
      return apiResponse(500, `Gagal mengambil daftar ${label}`, []);
    }
  }

  const action = api.actions?.[first];
  if (action && rest.length === 0) {
    try {
      return apiResponse(
        200,
        actionMessage(label, first, true),
        await action(),
      );
    } catch (error) {
      console.error(`${actionMessage(label, first, false)}:`, error);
      return apiResponse(500, actionMessage(label, first, false), []);
    }
  }

  if (first === "search" && rest.length === 0 && api.search) {
    const params = new URL(request.url).searchParams;
    const query = (params.get("q") ?? "").trim();
    if (!query) {
      return apiResponse(400, "Parameter q wajib diisi", []);
    }
    const page = parsePage(params.get("page"));
    try {
      const result = await api.search(query, page);
      return apiResponse(200, `Berhasil mencari ${label}`, result.items, {
        page: result.page,
        totalPages: result.totalPages,
      });
    } catch (error) {
      console.error(`Gagal mencari ${label}:`, error);
      return apiResponse(500, `Gagal mencari ${label}`, []);
    }
  }

  const custom = api.custom?.[first];
  if (custom) {
    return custom(request, rest, method);
  }

  if (rest.length === 0 && api.detail) {
    const slug = api.normalizeSlug ? api.normalizeSlug(first) : first;
    if (api.detailPattern && !api.detailPattern.test(slug)) {
      return apiResponse(400, `Slug ${label} tidak valid`, null);
    }
    try {
      const detail = await api.detail(slug);
      return apiResponse(
        200,
        `Berhasil mengambil detail ${label}`,
        detail,
      );
    } catch (error) {
      if (error instanceof ProviderHttpError && error.status === 404) {
        return apiResponse(
          404,
          `${CATEGORY_TITLES[category]} tidak ditemukan`,
          null,
        );
      }
      console.error(`Gagal mengambil detail ${label}:`, error);
      return apiResponse(500, `Gagal mengambil detail ${label}`, null);
    }
  }

  return apiResponse(404, "Endpoint tidak ditemukan", null);
}
