import type { Category, Title } from "@/lib/catalog";

export type CategoryFilter = Category | "ALL";

export const categoryFilters: { label: string; value: CategoryFilter }[] = [
  { label: "Semua", value: "ALL" },
  { label: "Film", value: "FILM" },
  { label: "Series", value: "SERIES" },
  { label: "Anime", value: "ANIME" },
];

export function parseCategory(value: string | string[] | undefined): CategoryFilter {
  const normalized = Array.isArray(value) ? value[0] : value;
  const found = categoryFilters.find((filter) => filter.value === normalized);
  return found ? found.value : "ALL";
}

export function filterTitles(
  items: Title[],
  query: string,
  category: CategoryFilter,
): Title[] {
  const normalized = query.trim().toLowerCase();
  return items.filter((item) => {
    const matchesCategory = category === "ALL" || item.category === category;
    const matchesQuery =
      normalized.length === 0 ||
      item.title.toLowerCase().includes(normalized) ||
      item.category.toLowerCase().includes(normalized) ||
      item.platform.toLowerCase().includes(normalized) ||
      item.synopsis.toLowerCase().includes(normalized);
    return matchesCategory && matchesQuery;
  });
}

export function searchUrl(query: string, category: CategoryFilter): string {
  const params = new URLSearchParams();
  const trimmed = query.trim();
  if (trimmed) params.set("q", trimmed);
  if (category !== "ALL") params.set("kategori", category);
  const queryString = params.toString();
  return queryString ? `/search?${queryString}` : "/search";
}
