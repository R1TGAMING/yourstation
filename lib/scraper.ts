import { load } from "cheerio";
import type { Film } from "@/lib/film";

const USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36";
const REQUEST_TIMEOUT = 15000;

function toNumber(value: string): number | null {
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

async function fetchHtml(url: string, referer?: string): Promise<string> {
  const response = await fetch(url, {
    headers: requestHeaders(referer),
    cache: "no-store",
    signal: AbortSignal.timeout(REQUEST_TIMEOUT),
  });
  if (!response.ok) {
    throw new Error(`Provider membalas HTTP ${response.status}`);
  }
  return response.text();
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
}
