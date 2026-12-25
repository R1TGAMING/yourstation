import type { MetadataRoute } from "next";
import { cacheLife } from "next/cache";
import { scrapeFilms } from "@/lib/lk21";
import { scrapeSeries } from "@/lib/moviebox";
import { scrapeAnime } from "@/lib/samehadaku";
import { absoluteUrl } from "@/lib/seo";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  "use cache";
  cacheLife("hours");

  const [films, series, anime] = await Promise.allSettled([
    scrapeFilms(),
    scrapeSeries(),
    scrapeAnime(),
  ]);

  const entries: MetadataRoute.Sitemap = [
    {
      url: absoluteUrl("/"),
      changeFrequency: "daily",
      priority: 1,
    },
  ];

  if (films.status === "fulfilled") {
    for (const item of films.value) {
      entries.push({
        url: absoluteUrl(`/title/${encodeURIComponent(item.slug)}`),
        changeFrequency: "weekly",
        priority: 0.8,
      });
    }
  }

  if (series.status === "fulfilled") {
    for (const item of series.value) {
      entries.push({
        url: absoluteUrl(`/title/${encodeURIComponent(item.slug)}`),
        changeFrequency: "weekly",
        priority: 0.8,
      });
    }
  }

  if (anime.status === "fulfilled") {
    for (const item of anime.value) {
      entries.push({
        url: absoluteUrl(`/anime/${encodeURIComponent(item.slug)}`),
        changeFrequency: "weekly",
        priority: 0.8,
      });
    }
  }

  const seen = new Set<string>();
  return entries.filter((entry) => {
    if (seen.has(entry.url)) return false;
    seen.add(entry.url);
    return true;
  });
}
