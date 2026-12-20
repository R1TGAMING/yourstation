# Series Home Shelves Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Show featured, popular, and recommended series in separate home shelves.

**Architecture:** Fetch each existing API endpoint through a small hook in `hooks/use-catalog.ts`. Convert results with `seriesToTitle` and render through existing `PosterShelf`.

**Tech Stack:** Next.js 16, React 19, TypeScript.

**Spec:** `docs/superpowers/specs/2026-12-18-series-home-shelves-design.md`

## Global Constraints

- Reuse `/api/series/featured`, `/api/series/popular`, `/api/series/recommended`.
- Preserve existing film and home sections.
- No API scraping or search changes.

## Review Focus

- Empty endpoint result: render empty shelf consistently with existing `PosterShelf` behavior.
- Endpoint failure: preserve existing shared catalog error handling.
- Duplicate slugs across endpoints: keep items in their respective shelves.

---

### Task 1: Fetch category-specific series

**Files:**
- Modify: `lib/series.ts`
- Modify: `hooks/use-catalog.ts`

**Interfaces:**
- Produces: `fetchFeaturedSeries()`, `fetchPopularSeries()`, and `fetchRecommendedSeries()`; hooks `useFeaturedSeries()`, `usePopularSeries()`, and `useRecommendedSeries()` returning `{ status, series, error }`.

- [ ] Add loaders for existing endpoints and hooks using existing `useMediaList` pattern.
- [ ] Verify hooks map endpoint data to `series` and preserve loading/error status.

### Task 2: Render three shelves

**Files:**
- Modify: `components/home-content.tsx`

**Interfaces:**
- Consumes: category hooks from Task 1.

- [ ] Replace combined series shelf data with three respective endpoint datasets.
- [ ] Render headings `Series Unggulan`, `Series Populer`, and `Series Rekomendasi`, category `SERIES`.
- [ ] Keep shared loading/error behavior and all unrelated sections unchanged.
- [ ] Run `npx eslint hooks/use-catalog.ts lib/series.ts components/home-content.tsx` and `npx tsc --noEmit`; both must exit 0.

## Completion

- Confirm three series shelves use featured, popular, and recommended endpoints.
- Confirm `components/search-results.tsx` remains untouched by this task.
- Run `git diff --check` and report runtime endpoint testing as unverified if not run.
- If both film and series endpoints fail, show a neutral catalog error heading; show source-specific heading when only one source fails.
