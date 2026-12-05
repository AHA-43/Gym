---
name: pwa-motion-interaction-polish
description: Workflow and ready-made code for adding professional motion design, micro-interactions and interaction-design (IxD/UX) improvements to a mobile-first React/Vite/Tailwind PWA, especially RTL/Arabic apps. Use whenever the user asks to make an app feel more polished, alive, smooth or "professional" — animations, transitions, micro-interactions, UI motion, haptics, swipe/long-press gestures, forgiving inputs, onboarding hints, goal/progress psychology, Awwwards-style or "delight" ideas — or hands over a long wish-list of effects and wants only the ones that fit. Also use to curate such lists against the product's purpose, keep animation accessible (prefers-reduced-motion, WCAG 2.2) and test it with Playwright.
---

# PWA motion & interaction polish

A repeatable way to take a working mobile web app and make it feel crafted, without making it noisy, slow, inaccessible or off-brand. Proven on an Arabic RTL gym companion PWA (React 18, Vite, TypeScript strict, Tailwind, Dexie, vite-plugin-pwa, Vitest, Playwright).

The code in `assets/` is real, tested code from that project. Copy and adapt it; do not paste blindly — rename tokens, colors, and icon names to the target app first.

## Workflow

1. **Read the product first.** Who uses it, on what device, in what moment (e.g. a phone in a gym, one hand, sweaty). Read the existing design tokens, CSS, tab bar, toast/sheet components and test setup. Motion that contradicts the product's tone is worse than none. Consistency beats variety.
2. **Curate, don't implement the whole wish-list.** When the user gives a long list of effects, sort every item into *adopt / adapt / reject* against the product (see `references/curation.md`). Say briefly what was rejected and why; that builds trust and keeps the app coherent. The user usually wants you to decide, so decide.
3. **Build a motion foundation before individual effects** (tokens + reduced-motion + direction logic). See `references/motion-system.md` and `assets/motion.css`.
4. **Add interaction-design principles, not just decoration** (forgiving inputs, gestures with button fallbacks, peak-end moments, goal-gradient, just-in-time hints, implementation intentions). See `references/interaction-principles.md`.
5. **Put logic in pure functions with unit tests** (`navDirection`, `checkWeight`, `pickPeak`, `nearestMilestone`, `easeOutExpo`...). UI code stays thin; behaviour is verifiable without a browser.
6. **Test in the browser two ways**: default `reducedMotion: 'reduce'` (fast, deterministic) and a `test.describe` block with `reducedMotion: 'no-preference'` for the few tests that need real animation. Run axe on every new surface. See `references/testing.md`.
7. **Verify visually once** with a screenshot at 2× in a phone viewport, motion enabled.
8. **Document** what was added and what was deliberately not (a short table in the project's design doc).
9. **Ship and verify the deploy** (commit, push, check the host's latest deployment matches the commit; tell the user how to refresh a PWA — close and reopen the app 2–3 times so the service worker swaps).

## Non-negotiable rules (and why)

- **Respect `prefers-reduced-motion` everywhere.** One global CSS rule shrinks animation/transition durations, and every JS-driven effect (count-up, ring sweep, sheet exit, ripple, FLIP, hold timing) checks `prefersReducedMotion()` and renders the final state instantly. Vestibular safety is not optional, and it also makes tests deterministic.
- **Animate only `transform`, `opacity` (and `clip-path`/`filter` sparingly).** Cheap on iPhones; avoid animating layout, big blurs, or `backdrop-filter` changes.
- **Never block with a gesture.** Every swipe/long-press has a visible button or keyboard equivalent. Hold-to-confirm: keyboard/AT activation confirms immediately (holding is a touch affordance).
- **Don't fight keyframes with inline styles.** An element with `animation-fill-mode: both` ignores inline `transform`. For drag offsets use the `translate` property, or cancel the animation on drag start.
- **Arabic/RTL**: never split Arabic text per letter (breaks joining) — reveal per word. Direction-aware travel via a `--nav-x` variable (-1 in RTL). Use logical properties (`inset-inline-*`); physical left/right only inside a `dir="ltr"` container such as a slider.
- **Targets ≥ 44 px** and no information carried by motion alone.
- **Never block the user's number, only question it.** Forgiving inputs offer a likely fix ("did you mean 20?") and always allow "yes, that's right".
- **Keep it private and light.** No tracking added for polish; no heavy libraries (WebGL, Lottie, scroll-hijack) unless the product truly needs them.

## Order of work that went well

1. Tokens + global reduced-motion + route-direction attribute on `<html>` (`data-nav`)
2. Screen transitions, staggered cascade, tab indicator glide
3. Count-up numbers, ring sweep, chart draw-in, smooth disclosure, sheet enter/exit
4. Forgiving inputs + undo coverage + swipe/long-press with button fallbacks
5. Peak-end moments, goal-gradient card, just-in-time hints, if-then plan
6. Delight pass: word reveal, hold-to-confirm, button loading/success, scroll aids, before/after slider, ambient background
7. Tests, docs, deploy check

## Files

- `references/motion-system.md` — tokens, patterns, gotchas (CSS + JS)
- `references/interaction-principles.md` — each principle → concrete feature → implementation notes
- `references/curation.md` — adopt/reject rubric and the rejected-effects reasoning
- `references/testing.md` — Playwright/Vitest/axe patterns and pitfalls found
- `assets/motion.css` — the full CSS (v8 motion system + v11 delight), copy relevant blocks
- `assets/code/` — pure logic, hooks, and components
- `assets/tests/*.example` — example Playwright specs (renamed so the host project does not run them)
