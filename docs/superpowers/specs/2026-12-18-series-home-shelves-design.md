# Series Home Shelves

- Intent: Show series from existing featured, popular, and recommended endpoints in distinct home-page shelves.
- Goals: Display three category-specific series shelves while preserving existing film and home sections.
- Non-goals: Change API scraping, search, ranking, or add pagination.
- Constraints: Reuse `/api/series/featured`, `/api/series/popular`, `/api/series/recommended`, `PosterShelf`, and existing category links.
- Approaches: Use separate existing endpoints (chosen: preserves endpoint semantics and enables distinct shelves); alter `/api/series` response (rejected: breaks its current list contract); keep combined list (rejected: cannot show categories separately).
- Implementation call: Add small endpoint-backed hooks and render three shelves on the home page; loading state remains shared with current catalog loading.
- Acceptance: Each endpoint's results appear in its matching shelf, converted to `Title` with category `SERIES`; existing sections remain unchanged.
