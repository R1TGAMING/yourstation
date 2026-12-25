import { load } from "cheerio";
import { cached } from "@/lib/cache";
import type { Episode, Film, FilmDetail } from "@/lib/film";

export class ProviderHttpError extends Error {
  status: number;

  constructor(status: number) {
    super(`Provider membalas HTTP ${status}`);
    this.name = "ProviderHttpError";
    this.status = status;
  }
}

const USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36";
const REQUEST_TIMEOUT = 15000;
const REQUEST_CACHE_TTL = 5 * 60 * 1000;

export function toNumber(value: string): number | null {
  const parsed = Number.parseFloat(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function toNullableNumber(value: unknown): number | null {
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  if (typeof value === "string") return toNumber(value);
  return null;
}

function requestHeaders(referer?: string): HeadersInit {
  return {
    "User-Agent": USER_AGENT,
    Accept: "text/html,application/xhtml+xml",
    ...(referer ? { Referer: referer } : {}),
  };
}

export async function fetchHtml(url: string, referer?: string): Promise<string> {
  return cached(`html:${url}:${referer ?? ""}`, REQUEST_CACHE_TTL, async () => {
    const response = await fetch(url, {
      headers: requestHeaders(referer),
      cache: "no-store",
      signal: AbortSignal.timeout(REQUEST_TIMEOUT),
    });
    if (!response.ok) {
      throw new ProviderHttpError(response.status);
    }
    return response.text();
  });
}

function parseTitles(html: string, baseUrl: string): Film[] {
  const $ = load(html);
  const items: Film[] = [];

  $("article").each((_, element) => {
    const item = $(element);
    const link = item.find('a[itemprop="url"]').first();
    const href = link.attr("href");
    const title = item.find(".poster-title").text().trim();
    if (!href || !title) return;

    const url = new URL(href, baseUrl);
    const image = item.find("img").first();
    const source = item.find("source").first();
    const poster =
      image.attr("data-src") ??
      image.attr("src") ??
      source.attr("data-srcset") ??
      source.attr("srcset") ??
      "";
    const genres = item
      .find(".genre")
      .text()
      .split(",")
      .map((genre) => genre.trim())
      .filter(Boolean);

    const pathSlug = url.pathname.replace(/^\/|\/$/g, "");
    const pageSlug = url.searchParams.get("page")?.replace(/^\/+|\/+$/g, "");
    // Skip /nontondrama links with an empty page param: they share one
    // href and would all collide on the slug "nontondrama".
    if (pathSlug === "nontondrama" && !pageSlug) return;
    const slug = pathSlug === "nontondrama" ? pageSlug ?? "" : pathSlug;
    if (!slug) return;

    items.push({
      title,
      slug,
      url: url.href,
      poster,
      rating: toNumber(item.find(".rating").text()),
      year: toNumber(item.find(".year").text()),
      quality: item.find(".label").text().trim(),
      duration: item.find(".duration").text().trim(),
      genres,
    });
  });

  return items;
}

export async function scrapeListing(
  providerUrl: string,
  path: string,
): Promise<Film[]> {
  const pageUrl = new URL(path, providerUrl).href;
  const html = await fetchHtml(pageUrl);
  return parseTitles(html, pageUrl);
}

export async function scrapeSection(
  providerUrl: string,
  heading: string,
): Promise<Film[]> {
  const pageUrl = new URL("/", providerUrl).href;
  const html = await fetchHtml(pageUrl);
  const $ = load(html);
  const title = $("h2")
    .filter((_, element) => $(element).text().trim().toLowerCase() === heading.toLowerCase())
    .first();
  if (title.length === 0) return [];
  return parseTitles(title.closest(".widget").html() ?? "", pageUrl);
}

function filterFields(html: string): URLSearchParams {
  const $ = load(html);
  const fields = new URLSearchParams();
  for (const name of ["rtype", "rgenre1", "rgenre2", "rcountry", "ryears", "rartist"]) {
    const select = $(`select[name="${name}"]`);
    const field = select.length > 0 ? select : $(`input[name="${name}"]`);
    const selected = field.find("option[selected]").attr("value");
    const first = field.find("option").first().attr("value");
    fields.set(name, selected ?? first ?? field.attr("value") ?? "");
  }
  return fields;
}

export async function scrapeRecommendation(
  providerUrl: string,
  rtype?: string,
): Promise<Film[]> {
  return cached(`recommendation:${providerUrl}:${rtype ?? ""}`, REQUEST_CACHE_TTL, async () => {
    const pageHtml = await fetchHtml(providerUrl);
    const fields = filterFields(pageHtml);
    if (rtype) fields.set("rtype", rtype);
    const ajaxUrl = new URL("/ajax/filter-recommendation", providerUrl);
    const response = await fetch(ajaxUrl, {
      method: "POST",
      headers: {
        ...requestHeaders(providerUrl),
        "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
        "X-Requested-With": "XMLHttpRequest",
      },
      body: fields,
      cache: "no-store",
      signal: AbortSignal.timeout(REQUEST_TIMEOUT),
    });
    if (!response.ok) {
      throw new Error(`Endpoint rekomendasi membalas HTTP ${response.status}`);
    }
    return parseTitles(await response.text(), ajaxUrl.origin);
  });
}

type SearchPayloadItem = {
  type?: unknown;
  title?: unknown;
  slug?: unknown;
  poster?: unknown;
  rating?: unknown;
  year?: unknown;
  quality?: unknown;
  runtime?: unknown;
  season?: unknown;
};

type SearchPayload = {
  data?: SearchPayloadItem[];
  items?: SearchPayloadItem[];
  totalPages?: unknown;
  total_pages?: unknown;
  error?: unknown;
};

function cleanSearchTitle(raw: string): string {
  return raw
    .replace(/\s*-\s*Series\s*$/i, "")
    .replace(/\s*\(\d{4}\)\s*$/, "")
    .trim();
}

function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

export async function scrapeSearch(
  searchPageUrl: string,
  query: string,
  page = 1,
  typeFilter?: string,
): Promise<{ films: Film[]; page: number; totalPages: number }> {
  const trimmed = query.trim();
  if (!trimmed) return { films: [], page: 1, totalPages: 0 };

  return cached(
    `search:${searchPageUrl}:${trimmed}:${page}:${typeFilter ?? ""}`,
    REQUEST_CACHE_TTL,
    async () => {
      const pageUrl = new URL(searchPageUrl);
      pageUrl.searchParams.set("s", trimmed);
      const pageHtml = await fetchHtml(pageUrl.href);
      const $ = load(pageHtml);
      const searchBase = text($("body").attr("data-search_url"));
      const thumbnailBase = text($("body").attr("data-thumbnail_url"));
      if (!searchBase) {
        throw new Error("Konfigurasi pencarian provider tidak ditemukan");
      }

      const apiUrl = new URL("search.php", searchBase);
      apiUrl.searchParams.set("s", trimmed);
      apiUrl.searchParams.set("page", String(page));

      const response = await fetch(apiUrl, {
        headers: {
          ...requestHeaders(pageUrl.href),
          Accept: "application/json, text/javascript, */*; q=0.01",
          "X-Requested-With": "XMLHttpRequest",
        },
        cache: "no-store",
        signal: AbortSignal.timeout(REQUEST_TIMEOUT),
      });
      if (!response.ok) {
        throw new Error(`Pencarian provider membalas HTTP ${response.status}`);
      }

      const payload = (await response.json()) as SearchPayload;
      if (typeof payload.error === "string" && payload.error.trim()) {
        throw new Error(payload.error.trim());
      }

      const items = Array.isArray(payload.data)
        ? payload.data
        : Array.isArray(payload.items)
          ? payload.items
          : [];
      const origin = pageUrl.origin;
      const base = thumbnailBase || origin;

      const films: Film[] = items.flatMap((item) => {
        if (typeFilter && text(item.type) !== typeFilter) return [];
        const rawTitle = text(item.title);
        const slug = text(item.slug);
        if (!rawTitle || !slug) return [];

        const title = cleanSearchTitle(rawTitle);
        if (!title) return [];

        const posterPath = text(item.poster);
        let poster = "";
        if (posterPath) {
          try {
            poster = new URL(posterPath, base).href;
          } catch {
            poster = "";
          }
        }

        const runtime = text(item.runtime);
        const season = toNullableNumber(item.season);
        return [
          {
            title,
            slug,
            url: new URL(`/${slug.replace(/^\/+/, "")}`, origin).href,
            poster,
            rating: toNullableNumber(item.rating),
            year: toNullableNumber(item.year),
            quality: text(item.quality),
            duration: runtime || (season ? `S.${season}` : ""),
            genres: [],
          },
        ];
      });

      // Provider totalPages counts mixed movie+series results, so a filtered
      // series page can be empty near the end. Computing the true series page
      // count would require crawling every provider page; keep the contract.
      const totalPages = Math.max(
        1,
        Number(payload.totalPages ?? payload.total_pages ?? 1) || 1,
      );

      return { films, page, totalPages };
    },
  );
}

type LdMovie = {
  "@type"?: unknown;
  description?: unknown;
  image?: unknown;
  datePublished?: unknown;
  genre?: unknown;
  aggregateRating?: {
    ratingValue?: unknown;
    ratingCount?: unknown;
  };
};

function parseLdMovie(html: string): LdMovie {
  const $ = load(html);
  let movie: LdMovie = {};
  $('script[type="application/ld+json"]').each((_, element) => {
    const raw = $(element).text().trim();
    if (!raw) return;
    try {
      const parsed = JSON.parse(raw) as unknown;
      const root = parsed as { "@graph"?: unknown };
      const entries = Array.isArray(parsed)
        ? parsed
        : Array.isArray(root["@graph"])
          ? (root["@graph"] as unknown[])
          : [parsed];
      const found = entries.find(
        (entry) =>
          typeof entry === "object" &&
          entry !== null &&
          ["Movie", "TVSeries"].includes(String((entry as LdMovie)["@type"])),
      ) as LdMovie | undefined;
      if (found) movie = found;
    } catch {
      // ignore malformed JSON-LD
    }
  });
  return movie;
}

type SeasonDatum = {
  s?: unknown;
  episode_no?: unknown;
  title?: unknown;
  slug?: unknown;
};

// Series pages embed every season's episodes as JSON in #season-data; there is
// no AJAX call to reproduce, so parse that block and flatten seasons in order.
function parseSeasonData(
  $: ReturnType<typeof load>,
  detailUrl: string,
): Episode[] {
  const raw = $("#season-data").text().trim();
  if (!raw) return [];

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return [];
  }
  if (typeof parsed !== "object" || parsed === null) return [];

  const origin = new URL(detailUrl).origin;
  return Object.entries(parsed as Record<string, unknown>).flatMap(
    ([season, list]) => {
      if (!Array.isArray(list)) return [];
      return (list as SeasonDatum[]).flatMap((item) => {
        const slug = typeof item.slug === "string" ? item.slug.trim() : "";
        if (!slug) return [];
        const seasonNo = toNullableNumber(item.s) ?? toNumber(season) ?? 0;
        const number = toNullableNumber(item.episode_no) ?? 0;
        return [
          {
            season: seasonNo,
            number,
            title:
              typeof item.title === "string" && item.title.trim()
                ? item.title.trim()
                : `Episode ${number}`,
            slug,
            url: new URL(`/${slug.replace(/^\/+/, "")}`, origin).href,
          },
        ];
      });
    },
  );
}

function detailLabelValue($: ReturnType<typeof load>, label: string): string {
  let result = "";
  $(".detail p").each((_, element) => {
    if (result) return;
    const span = $(element).find("span").first();
    if (span.text().trim().toLowerCase().startsWith(label.toLowerCase())) {
      result = $(element).text().replace(span.text(), "").trim();
    }
  });
  return result;
}

export function parseFilmDetail(
  html: string,
  slug: string,
  detailUrl: string,
): FilmDetail {
  const $ = load(html);
  const ld = parseLdMovie(html);
  const h1 = $(".movie-info h1").first().text().trim();
  const yearMatch = h1.match(/\((\d{4})\)\s*$/);
  const title = h1.replace(/\s*\(\d{4}\)\s*$/, "").trim();

  const infoSpans = $(".info-tag span")
    .map((_, element) => $(element).text().trim())
    .get()
    .filter(Boolean);
  // Series pages reuse .info-tag for [release date, region, status] instead of
  // [age rating, quality, duration]; mapping them the film way yields garbage.
  const isSeries =
    $('meta[property="og:type"]').attr("content") === "series" ||
    ld["@type"] === "TVSeries";
  const ratingAge = isSeries ? "" : infoSpans[0] ?? "";
  const duration =
    isSeries || infoSpans.length < 2 ? "" : infoSpans[infoSpans.length - 1];
  const quality = isSeries ? "" : infoSpans.slice(1, -1).join(" ").trim();

  const tags = $(".tag-list .tag a");
  const genres: string[] = [];
  let country = "";
  tags.each((_, element) => {
    const label = $(element).text().trim();
    const href = $(element).attr("href") ?? "";
    if (!label) return;
    if (href.includes("/country/")) {
      if (!country) country = label;
      return;
    }
    if (href.includes("/genre/") || !genres.includes(label)) genres.push(label);
  });

  const synopsis =
    $(".meta-info .synopsis")
      .contents()
      .filter((_, node) => node.type === "text")
      .first()
      .text()
      .trim() || $(".meta-info .synopsis").text().trim();

  const episodes = parseSeasonData($, detailUrl);

  const directors = $('.detail a[href^="/director/"]')
    .map((_, element) => $(element).text().trim())
    .get()
    .filter(Boolean);
  const cast = $('.detail a[href^="/artist/"]')
    .map((_, element) => $(element).text().trim())
    .get()
    .filter(Boolean);

  const posterRaw =
    (typeof ld.image === "string" && ld.image) ||
    $(".detail img").first().attr("data-src") ||
    $(".detail img").first().attr("src") ||
    $("picture source[data-srcset]").first().attr("data-srcset") ||
    "";
  const poster = posterRaw.startsWith("//") ? `https:${posterRaw}` : posterRaw;

  const votesText = detailLabelValue($, "votes");
  const ldRating = toNullableNumber(ld.aggregateRating?.ratingValue);
  const ldVotes = toNullableNumber(ld.aggregateRating?.ratingCount);
  const releaseRaw =
    detailLabelValue($, "release") ||
    (typeof ld.datePublished === "string" ? ld.datePublished : "");
  const releaseYear = releaseRaw.match(/\b(\d{4})\b/)?.[1];

  const rating =
    toNumber($(".rating-number").first().attr("data-base-rating") ?? "") ??
    toNumber($(".rating-number").first().text()) ??
    ldRating;
  const votes =
    toNullableNumber($(".rating-users").first().attr("data-base-votes")) ??
    toNullableNumber(votesText.replace(/\./g, "")) ??
    ldVotes;

  const year =
    (yearMatch ? Number(yearMatch[1]) : null) ??
    (releaseYear ? Number(releaseYear) : null) ??
    (ld.datePublished ? Number(String(ld.datePublished).slice(0, 4)) : null);

  return {
    title,
    slug,
    kind: isSeries ? "SERIES" : "FILM",
    url: detailUrl,
    poster,
    rating,
    year: Number.isFinite(year) ? year : null,
    quality,
    duration,
    genres,
    synopsis,
    country,
    directors,
    cast,
    votes,
    releaseDate: releaseRaw,
    ratingAge,
    episodes,
  };
}

export async function scrapeFilmDetail(
  providerUrl: string,
  slug: string,
): Promise<FilmDetail> {
  const target = new URL(`/${slug}`, providerUrl);
  const html = await fetchHtml(target.href);
  const detail = parseFilmDetail(html, slug, target.href);
  if (!detail.title) throw new ProviderHttpError(404);
  return detail;
}
