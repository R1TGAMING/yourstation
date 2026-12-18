# Film Detail Page — Design

## Scope

Film category only. Series/Anime stay on seed catalog until provider ready.

## Data contracts

`FilmDetail` extends `Film` (`lib/film.ts`):

```ts
type FilmDetail = Film & {
  synopsis: string;
  country: string;
  directors: string[];
  cast: string[];
  votes: number | null;
  releaseDate: string;
  ratingAge: string;
};
```

## API

- `GET /api/film/[slug]` → `{ status, message, data: FilmDetail }`.
- Unknown slug / provider error → `404` / `500` envelope via existing `apiResponse`.
- Validation: slug only `[a-z0-9-]`; reject others with 400.

## Scraper

- `scrapeFilmDetail(providerUrl, slug)` in `lib/scraper.ts` parses LK21 detail HTML:
  - title/year: `h1` (strip trailing `(YYYY)`), fallback LD+JSON `datePublished`.
  - rating/votes: `.rating-number` data-base-rating, `.rating-users` data-base-votes, fallback LD+JSON `aggregateRating`.
  - genres: `.tag-list .tag a` excluding `/country/` links.
  - country: `.tag-list .tag a[href^="/country/"]`.
  - meta: `.info-tag span` → first is age rating, last is duration, middle joined quality.
  - synopsis: `.meta-info .synopsis` first text node before `<br>`.
  - detail: `a[href^="/director/"]`, `a[href^="/artist/"]`, release/votes text labels.
  - poster: LD+JSON `image`, fallback `.detail img` lazy src.
  - stream target: provider detail page URL (`detail.url`), not iframe/embed URLs.
- `scrapeFilmDetailBySlug(slug)` in `lib/lk21.ts` resolves URL `${providerUrl.origin}/${slug}`.

## UI — `/title/[slug]`

Follows Stitch screen "YourStation — Detail Tayangan" (`node_2936955768757474455`):

- Server component page fetches `scrapeFilmDetailBySlug`; `notFound()` on missing.
- Ambient backdrop: 360px blurred poster, gradient to `bg-surface`.
- Breadcrumb pill "← Kembali ke Katalog" linking `/`.
- Two columns: 280px 2:3 poster left; right column:
  - metadata row: `FILM` badge, year, quality, duration, `★ rating`.
  - `<h1>` title (display-hero), muted subtitle when quality exists (or country).
  - genre chips.
  - "Sinopsis" heading + synopsis paragraph.
  - "Tonton di Platform Resmi" card: links to provider detail page (`detail.url`) with `target="_blank" rel="noopener noreferrer"`, label "LK21", "Gratis", quality chip. Never iframe/embed URL.
- Metadata details block (director, cast, country, votes, release) as optional concise grid above synopsis or under it? Keep minimal: chips row for director/country/release below synopsis.

## Navigation

- `PosterCard`: link card to `/title/[slug]`.
- `RankedCard`: link to detail.
- `SpotlightCard`: link to detail.
- `HeroSpotlight`: "Tonton Sekarang" and "Detail Tayangan" link to first slide's `/title/[slug]`.

Only FILM items generate detail link? All scraped films are FILM; seed series/anime posters currently are non-film and detail route won't scrape them. Keep seed cards non-linked (avoid dead links) by linking only when `category === "FILM"`.
Hero slides derived from scraped films → always linkable. Spotlights are film-derived. Ranked are film-derived. Poster cards include seed series/anime → conditional link.

## Config

`next.config.ts` already allows `poster.assetsy.de` remote images.

## Loading skeletons

- `components/ui/skeleton.tsx` (shadcn base-nova pattern: `animate-pulse rounded-md`, `data-slot="skeleton"`, `aria-hidden`).
- Home (`hooks/use-films` loading), search results loading, and `/title/[slug]` suspense fallback render layout-matching skeletons.
- `/title/[slug]`: layout mirrors Stitch screen (360px backdrop, 280px poster, metadata rows, synopsis lines, metadata grid, stream card).
