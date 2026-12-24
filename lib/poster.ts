const ALLOWED_HOSTS = new Set([
  "poster.assetsy.de",
  "samehadaku.li",
  "image.tmdb.org",
]);

const ALLOWED_SUFFIXES = [".wp.com", ".aoneroom.com"];

export function isAllowedPosterHost(hostname: string): boolean {
  const host = hostname.toLowerCase();
  return (
    ALLOWED_HOSTS.has(host) ||
    ALLOWED_SUFFIXES.some(
      (suffix) => host.endsWith(suffix) || host === suffix.slice(1),
    )
  );
}

export function posterSrc(url: string): string {
  const trimmed = url.trim();
  if (!trimmed || trimmed.startsWith("/")) return trimmed;
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return trimmed;
  }
  if (
    (parsed.protocol !== "https:" && parsed.protocol !== "http:") ||
    !isAllowedPosterHost(parsed.hostname)
  ) {
    return trimmed;
  }
  return `/api/poster?url=${encodeURIComponent(parsed.href)}`;
}
