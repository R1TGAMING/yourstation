import type { Category, Title } from "@/lib/catalog";

const categoryTextColor: Record<Category, string> = {
  FILM: "text-badge-film",
  SERIES: "text-badge-series",
  ANIME: "text-badge-anime",
};

export function categoryBadgeClass(category: Category): string {
  return categoryTextColor[category];
}

export function platformLabel(item: Title): string {
  return item.access === "Gratis" ? `${item.platform} • Gratis` : item.platform;
}
