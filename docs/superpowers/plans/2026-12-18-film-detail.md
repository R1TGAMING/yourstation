# Film Detail Implementation Plan

1. Extend `lib/film.ts` with `FilmDetail`.
2. Extend `lib/scraper.ts` with `scrapeFilmDetail`, export parser helper; extend `lib/lk21.ts` with `scrapeFilmDetailBySlug`.
3. Add `app/api/film/[slug]/route.ts` using existing `apiResponse` envelope.
4. Add `app/title/[slug]/page.tsx` following Stitch detail layout, plus small clientless components inline or `components/title-detail.tsx`.
5. Update `components/poster-card.tsx`, `ranked-card.tsx`, `spotlight-card.tsx`, `hero-spotlight.tsx` to link to `/title/[slug]`.
6. Verify: `npm install`, `npm run lint`, `npm run build`; manual fetch of `/api/film/<slug>` in dev if possible.

## Tests / checks

- `npx tsc --noEmit` + `npm run lint` + `npm run build`.
- curl `GET /api/film/avengers-endgame-2019` returns detail; stream card links to provider detail URL (not iframe/embed).
- Detail page renders for valid slug; 404 for invalid.

7. Loading UX: shadcn-style `components/ui/skeleton.tsx`; skeletons for home, search results, film detail; `Suspense`/`loading.tsx` on `/title/[slug]`.
