import type { Metadata } from "next";

export const SITE_URL = "https://www.yourstation.web.id";
export const SITE_HOST = "www.yourstation.web.id";
export const SITE_NAME = "YourStation";
export const SITE_TITLE =
  "YourStation — Temukan Film, Series & Anime Terbaru";
export const SITE_DESCRIPTION =
  "Mau nonton apa hari ini? Jelajahi film, series, dan anime terbaru di YourStation. Cek sinopsis, rating, genre, dan platform resminya. Tanpa login.";
export const SITE_KEYWORDS = [
  "film Indonesia",
  "nonton film",
  "series",
  "anime",
  "agregator film",
  "platform streaming resmi",
  "YourStation",
];

export function absoluteUrl(path: string): string {
  return new URL(path, SITE_URL).toString();
}

export function truncateDescription(value: string, max = 160): string {
  const normalized = value.replace(/\s+/g, " ").trim();
  if (normalized.length <= max) return normalized;
  return `${normalized.slice(0, max - 1).trimEnd()}…`;
}

type BuildMetadataOptions = {
  title: string;
  description: string;
  path: string;
  image?: string;
  type?: "website" | "article" | "video.movie" | "video.tv_show";
  absoluteTitle?: boolean;
  noindex?: boolean;
};

export function buildMetadata({
  title,
  description,
  path,
  image,
  type = "website",
  absoluteTitle = false,
  noindex = false,
}: BuildMetadataOptions): Metadata {
  const url = absoluteUrl(path);
  const socialTitle = absoluteTitle ? title : `${title} | ${SITE_NAME}`;

  return {
    title: absoluteTitle ? { absolute: title } : title,
    description,
    alternates: { canonical: url },
    openGraph: {
      title: socialTitle,
      description,
      url,
      siteName: SITE_NAME,
      locale: "id_ID",
      type,
      ...(image ? { images: [{ url: image, alt: title }] } : {}),
    },
    twitter: {
      card: "summary_large_image",
      title: socialTitle,
      description,
      ...(image ? { images: [image] } : {}),
    },
    ...(noindex ? { robots: { index: false, follow: true } } : {}),
  };
}
