# Anime Feature — Design

## Intent

Add a dedicated anime catalog backed by scraping Samehadaku, with the same REST API shape as film/series, plus inline iframe streaming on the anime detail page.

## Goals

- REST endpoints under `/api/anime` matching film/series conventions (`route`, `featured`, `popular`, `recommended`, `search`, `[slug]`).
- Scrape Samehadaku for catalog, search, detail, and episode embed URLs.
- Anime detail streams via the provider iframe directly; film/series keep outbound provider links.
- Integrate anime into home shelves, search (category + global), and card links.

## Non-Goals

- Film/series detail or streaming changes.
- Episode download links, mirrors beyond iframe embeds, or account features.
- Caching layer beyond Next.js defaults.

## Provider facts

- Listing: `https://samehadaku.li/anime/?order=update|popular|rating` (50 cards/page).
- Search: `https://samehadaku.li/?s=<q>` returns anime series cards; no pagination.
- Detail: `/anime/<slug>/` yields title, poster, synopsis, genres, metadata (status/studio/season/type), and `.eplister` episode list (newest-first, capped by provider).
- Episode: `/<episode-slug>/` yields `#embed_holder iframe` plus base64 iframe mirrors in `select.mirror`.

## Data contracts

In `lib/anime.ts`:

```ts
type Anime = MediaItem;
type AnimeEpisode = { number: number; title: string; slug: string; url: string; date: string };
type AnimeDetail = Anime & {
  synopsis: string;
  genres: string[];
  studio: string;
  season: string;
  status: string;
  type: string;
  releaseDate: string;
  episodes: AnimeEpisode[];
};
type AnimeEpisodeStream = {
  title: string;
  episode: number | null;
  slug: string;
  url: string;
  animeSlug: string;
  animeTitle: string;
  embedUrl: string;
  mirrors: { label: string; embedUrl: string }[];
};
```

- `MediaItem.quality` = type, `MediaItem.duration` = status; `rating`/`year` parsed when present else null.
- Slugs canonicalized by decoding URL path segments; requests re-encode with `encodeURIComponent`.

## API

- `GET /api/anime` → combined unique featured/popular/recommended.
- `GET /api/anime/featured|popular|recommended` → listing by `order=update|popular|rating`.
- `GET /api/anime/search?q=&page=` → Samehadaku search, envelope `meta { page, totalPages }`.
- `GET /api/anime/[slug]` → `AnimeDetail`; 404 when missing.
- `GET /api/anime/episode/[slug]` → `AnimeEpisodeStream`; 404 when iframe missing.
- All routes use existing `apiResponse` envelope and `connection()`.

## Frontend

- Home: three anime shelves from featured/popular/recommended replacing the seed "Anime Populer" shelf.
- `/search`: category `ANIME` calls anime search; `ALL` combines film, series, and anime; no-query catalog includes scraped anime (seed catalog removed from results).
- `PosterCard`: all categories link (`/anime/[slug]` for anime, `/title/[slug]` otherwise).
- `/anime/[slug]`: SSR detail page modeled on film detail; lists episode links (no inline player).
- `/anime/[slug]/episode/[episode]`: SSR watch page for one episode; renders provider iframe directly, previous/next episode links, title, description, and recommended anime. Clicking an episode on the detail page navigates to this page.

## Config

- `next.config.ts` remote image patterns: `**.wp.com` and `samehadaku.li`.
- `lib/provider.ts`: add `anime` entry for Samehadaku.
