import type { Category, Title } from "@/lib/catalog";

const categoryTextColor: Record<Category, string> = {
  FILM: "text-badge-film",
  SERIES: "text-badge-series",
  ANIME: "text-badge-anime",
};

export function categoryBadgeClass(category: Category): string {
  return categoryTextColor[category];
}

const providerTextColor: Record<string, string> = {
  MoviesTV: "text-provider-moviestv",
  "MovieBox HD": "text-provider-moviebox",
  Samehadaku: "text-provider-samehadaku",
};

export function platformLabel(item: Title): string {
  return item.access === "Gratis" ? `${item.platform} • Gratis` : item.platform;
}

export function platformLabelClass(item: Title): string {
  return providerTextColor[item.platform] ?? "text-on-surface";
}
