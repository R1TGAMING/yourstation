# Anime Feature Implementation Plan

**Goal:** Scrape Samehadaku into `/api/anime` endpoints and integrate anime catalog, search, detail, and inline iframe streaming in the frontend.

**Architecture:** Add `lib/samehadaku.ts` (provider fetching/parsing) and `lib/anime.ts` (types + client fetchers + `animeToTitle`), mirror film/series route structure, extend hooks and home/search views, add `/anime/[slug]` detail page with client `AnimePlayer`.

**Tech Stack:** Next.js 16 App Router, React 19, TypeScript, cheerio.

**Spec:** `docs/superpowers/specs/2026-12-20-anime-feature-design.md`

---

### Task 1: Provider + scraper

**Files:** `lib/provider.ts`, `lib/samehadaku.ts`, `lib/anime.ts`, `lib/media.ts`

- [ ] Add `anime` provider entry (Samehadaku).
- [ ] Implement listing/section parser, search parser, anime detail parser, episode embed/mirror parser.
- [ ] Add `lib/anime.ts` types and client fetch helpers; allow `mediaToTitle` platform override.

### Task 2: API routes

**Files:** `app/api/anime/route.ts`, `app/api/anime/{featured,popular,recommended}/route.ts`, `app/api/anime/search/route.ts`, `app/api/anime/[slug]/route.ts`, `app/api/anime/episode/[slug]/route.ts`

- [ ] Mirror film/series handlers and envelopes; validate slugs; map provider 404 to 404.

### Task 3: Frontend integration

**Files:** `hooks/use-catalog.ts`, `components/home-content.tsx`, `components/search-results.tsx`, `components/poster-card.tsx`, `app/anime/[slug]/page.tsx`, `components/anime-player.tsx`, `components/anime-detail-skeleton.tsx`, `next.config.ts`

- [ ] Add anime hooks/loaders; wire home shelves and search (category + global).
- [ ] Link anime cards to `/anime/[slug]`.
- [ ] Build detail page with metadata/synopsis and episode links; add `/anime/[slug]/episode/[episode]` SSR watch page with iframe, previous/next episode links, title, description, and recommended anime.
- [ ] Allow Samehadaku image hosts in Next config.

### Task 4: Verification

- [ ] `npx tsc --noEmit`, `npm run lint`, `npm run build`.
- [ ] Runtime: curl `/api/anime`, `/api/anime/search?q=`, `/api/anime/[slug]`, `/api/anime/episode/[slug]`.
- [ ] Browser check detail page iframe loads and plays.
- [ ] Update docs changelog/spec references as needed; remove leftover untracked test file if appropriate.
