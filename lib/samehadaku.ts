import { load } from "cheerio";
import { provider } from "@/lib/provider";
import type {
  Anime,
  AnimeDetail,
  AnimeEpisode,
  AnimeEpisodeStream,
  AnimeMirror,
} from "@/lib/anime";
import {
  ProviderHttpError,
  fetchHtml,
  toNumber,
} from "@/lib/scraper";

type AnimeOrder = "update" | "popular" | "rating";

// Provider slugs are decoded from URL segments and may contain characters like "½".
export function normalizeAnimeSlug(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return "";
  }
}

export function isValidAnimeSlug(slug: string): boolean {
  return /^[\p{L}\p{N}_-]+$/u.test(slug);
}

function providerAnimeUrl(): string {
  const entry = provider.anime[0];
  if (!entry) throw new Error("Provider anime belum dikonfigurasi");
  return entry.url;
}

function normalizeUrl(value: string, base: string): string {
  if (!value) return "";
  try {
    const url = new URL(value.startsWith("//") ? `https:${value}` : value, base);
    return url.href;
  } catch {
    return "";
  }
}

function parseAnimeCards(html: string, baseUrl: string): Anime[] {
  const $ = load(html);
  const items: Anime[] = [];

  $("article .bsx").each((_, element) => {
    const box = $(element);
    const link = box.find('a[itemprop="url"]').first();
    const href = link.attr("href");
    if (!href) return;

    let url: URL;
    try {
      url = new URL(href, baseUrl);
    } catch {
      return;
    }
    if (!url.pathname.startsWith("/anime/")) return;
    const slug = decodeURIComponent(url.pathname.replace(/^\/anime\/|\/$/g, ""));
    if (!slug) return;

    const title =
      link.attr("title")?.trim() || box.find(".tt").first().text().trim();
    if (!title) return;

    const image = box.find("img").first();
    const poster = normalizeUrl(
      image.attr("src") ?? image.attr("data-src") ?? "",
      url.href,
    );

    items.push({
      title,
      slug,
      url: url.href,
      poster,
      rating: null,
      year: null,
      quality: box.find(".typez").first().text().trim(),
      duration: box.find(".bt .epx").first().text().trim(),
      genres: [],
    });
  });

  return items;
}

async function scrapeAnimeOrder(order: AnimeOrder): Promise<Anime[]> {
  const base = providerAnimeUrl();
  const url = new URL("/anime/", base);
  url.searchParams.set("order", order);
  const html = await fetchHtml(url.href);
  return parseAnimeCards(html, url.href);
}

export async function scrapeFeaturedAnime(): Promise<Anime[]> {
  return scrapeAnimeOrder("update");
}

export async function scrapePopularAnime(): Promise<Anime[]> {
  return scrapeAnimeOrder("popular");
}

export async function scrapeRecommendedAnime(): Promise<Anime[]> {
  return scrapeAnimeOrder("rating");
}

export async function scrapeAnime(): Promise<Anime[]> {
  const [featured, popular, recommended] = await Promise.all([
    scrapeFeaturedAnime(),
    scrapePopularAnime(),
    scrapeRecommendedAnime(),
  ]);
  const seen = new Set<string>();
  return [...featured, ...popular, ...recommended].filter((item) => {
    if (seen.has(item.slug)) return false;
    seen.add(item.slug);
    return true;
  });
}

export async function searchAnime(
  query: string,
): Promise<{ anime: Anime[]; page: number; totalPages: number }> {
  const trimmed = query.trim();
  if (!trimmed) return { anime: [], page: 1, totalPages: 0 };
  const url = new URL("/", providerAnimeUrl());
  url.searchParams.set("s", trimmed);
  const html = await fetchHtml(url.href);
  return { anime: parseAnimeCards(html, url.href), page: 1, totalPages: 1 };
}

export function parseAnimeDetail(
  html: string,
  slug: string,
  detailUrl: string,
): AnimeDetail {
  const $ = load(html);
  const title =
    $(".infox .entry-title").first().text().trim() ||
    $(".entry-title").first().text().trim();

  const image = $(".thumbook .thumb img").first();
  const poster = normalizeUrl(
    image.attr("src") ??
      image.attr("data-src") ??
      $('meta[property="og:image"]').attr("content") ??
      "",
    detailUrl,
  );

  const info: Record<string, string> = {};
  $(".info-content .spe > span").each((_, element) => {
    const span = $(element);
    const bold = span.find("b").first();
    const label = bold.text().replace(/:\s*$/, "").trim().toLowerCase();
    if (!label) return;
    const value = span.clone().find("b").remove().end().text().trim();
    info[label] = value;
  });

  const genres = $(".genxed a")
    .map((_, element) => $(element).text().trim())
    .get()
    .filter(Boolean);
  const synopsis =
    $(".bixbox.synp .entry-content").first().text().trim() ||
    $(".info-content .desc").first().text().trim();

  const episodes: AnimeEpisode[] = [];
  $(".eplister ul li a").each((_, element) => {
    const anchor = $(element);
    const href = anchor.attr("href");
    if (!href) return;
    let episodeUrl: URL;
    try {
      episodeUrl = new URL(href, detailUrl);
    } catch {
      return;
    }
    const episodeSlug = decodeURIComponent(
      episodeUrl.pathname.replace(/^\/+|\/+$/g, ""),
    );
    if (!episodeSlug) return;
    const number = toNumber(anchor.find(".epl-num").text().trim()) ?? 0;
    episodes.push({
      number,
      title:
        anchor.find(".epl-title").text().trim() || `Episode ${number}`,
      slug: episodeSlug,
      url: episodeUrl.href,
      date: anchor.find(".epl-date").text().trim(),
    });
  });

  const released = info.released ?? "";
  const season = info.season ?? "";
  const status = info.status ?? "";
  const type = info.type ?? "";
  const yearText = released.match(/\b(19|20)\d{2}\b/)?.[0] ?? season.match(/\b\d{4}\b/)?.[0];
  const year = yearText ? Number(yearText) : null;

  return {
    title,
    slug,
    url: detailUrl,
    poster,
    rating: null,
    year: year !== null && Number.isFinite(year) ? year : null,
    quality: type,
    duration: status,
    genres,
    synopsis,
    studio: info.studio ?? "",
    season,
    status,
    type,
    releaseDate: released,
    episodes,
  };
}

export async function scrapeAnimeDetail(slug: string): Promise<AnimeDetail> {
  const target = new URL(
    `/anime/${encodeURIComponent(slug)}/`,
    providerAnimeUrl(),
  );
  const html = await fetchHtml(target.href);
  const detail = parseAnimeDetail(html, slug, target.href);
  if (!detail.title) throw new ProviderHttpError(404);
  return detail;
}

function decodeMirrors($: ReturnType<typeof load>): AnimeMirror[] {
  const mirrors: AnimeMirror[] = [];
  $("select.mirror option").each((_, element) => {
    const option = $(element);
    const value = option.attr("value")?.trim() ?? "";
    if (!value) return;
    try {
      const decoded = Buffer.from(value, "base64").toString("utf8");
      const src = decoded.match(/\bsrc=["']([^"']+)["']/i)?.[1] ?? "";
      if (src) {
        mirrors.push({ label: option.text().trim(), embedUrl: src });
      }
    } catch {
      // malformed base64 option, skip
    }
  });
  return mirrors;
}

export function parseAnimeEpisode(
  html: string,
  slug: string,
  pageUrl: string,
): AnimeEpisodeStream {
  const $ = load(html);
  const title =
    $(".title-section .entry-title").first().text().trim() ||
    $("h1.entry-title").first().text().trim();
  const embedUrl = $("#embed_holder iframe").first().attr("src")?.trim() ?? "";
  if (!embedUrl) throw new ProviderHttpError(404);

  const episode = toNumber(
    $('meta[itemprop="episodeNumber"]').attr("content") ?? "",
  );

  const seriesAnchor = $('.lm .year a[href*="/anime/"]').first();
  const seriesHref = seriesAnchor.attr("href") ?? "";
  let animeSlug = "";
  if (seriesHref) {
    try {
      animeSlug = decodeURIComponent(
        new URL(seriesHref, pageUrl).pathname.replace(/^\/anime\/|\/$/g, ""),
      );
    } catch {
      animeSlug = "";
    }
  }
  const animeTitle =
    $('h2[itemprop="partOfSeries"]').first().text().trim() ||
    seriesAnchor.text().trim();

  return {
    title,
    episode,
    slug,
    url: pageUrl,
    animeSlug,
    animeTitle,
    embedUrl,
    mirrors: decodeMirrors($),
  };
}

export async function scrapeAnimeEpisode(
  slug: string,
): Promise<AnimeEpisodeStream> {
  const target = new URL(
    `/${encodeURIComponent(slug)}/`,
    providerAnimeUrl(),
  );
  const html = await fetchHtml(target.href);
  return parseAnimeEpisode(html, slug, target.href);
}
