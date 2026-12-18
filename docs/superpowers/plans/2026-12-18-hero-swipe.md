# Hero Swipe Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Add five-second autoplay and user swipe/drag navigation to landing hero.

**Architecture:** Extend existing `HeroSpotlight` client component with a timer and pointer events. Keep existing dot buttons as accessible direct selectors; pause timer during pointer interaction.

**Tech Stack:** Next.js 16.5.2, React 19.3.1, TypeScript.

**Spec:** `docs/superpowers/specs/2026-12-18-hero-swipe-design.md`

## Global Constraints

- No new dependencies.
- Preserve existing hero content, styling, and direct dot navigation.
- Autoplay interval: 5 seconds.

## Review Focus

- One-slide or empty slide list must not crash or start an invalid timer.
- Short/vertical pointer movement must not change slides.
- Pointer cancel/release must resume autoplay.
- Honor `prefers-reduced-motion` by disabling autoplay.

---

### Task 1: Add hero autoplay and swipe

**Files:**
- Modify: `components/hero-spotlight.tsx`

**Interfaces:**
- Consumes existing `HeroSlide[]` prop; no public API changes.

- [ ] Add a five-second interval that advances slides and cleans up on unmount; skip timer for fewer than two slides and when reduced motion is requested.
- [ ] Add pointer down/move/up/cancel handling to hero. Track horizontal intent; change slide only after a horizontal movement threshold, and pause autoplay while pointer is active.
- [ ] Preserve dot navigation and ensure controls do not initiate drag.
- [ ] Run `npm run lint` and `npm run build`.
- [ ] Verify pointer interaction code handles touch, mouse, and keyboard-accessible dot controls.
