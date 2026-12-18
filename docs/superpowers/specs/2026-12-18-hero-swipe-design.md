# Hero Swipe Design

- Intent: Let visitors browse landing-page hero slides automatically and by touch or mouse drag.
- Goals: Advance every five seconds; accept horizontal swipe/drag; pause autoplay during interaction; preserve existing visual style and slide content.
- Non-goals: New slide content, new controls, or redesigning hero.
- Constraints: Keep existing Next.js client component and slide data. Maintain accessible button controls.
- Approaches: (1) Native pointer events on hero, minimal and supports touch/mouse; (2) add carousel dependency, unnecessary for this small interaction. Pick approach 1 because it fits existing component and needs no dependency.
- Calls: Keep current dots as accessible slide selectors. Pause autoplay while dragging and resume after pointer release.
- Verification: Run lint/build checks available in project; inspect pointer event handling and reduced-motion behavior.
