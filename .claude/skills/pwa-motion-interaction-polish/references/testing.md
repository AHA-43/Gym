# Testing motion and interaction

## Setup

- Playwright config: `use.reducedMotion: 'reduce'` globally (deterministic, fast). Opt in per describe: `test.use({ reducedMotion: 'no-preference' })` for count-up, sheet exit, toast swipe, FLIP, scroll aids.
- Add a QA query switch for things that would otherwise clutter every test (`?hints=0` stored in `sessionStorage`; the shared `setup()` helper appends it). Keep one test that runs without it.
- Two viewports (390×844 and 375×667): small screens surface fixed-bar overlap and off-screen targets.

## Patterns

- **Direction attribute**: assert `document.documentElement.dataset.nav` after tab nav (`tab`), drill-in (`forward`), `page.goBack()` (`none`).
- **Gestures** with `page.mouse`: move to the card edge (away from input fields), `down`, two `move`s with `steps`, `up`. `scrollIntoView` first, then pick a y near the card top so fixed bottom bars don't cover it.
- **Hold-to-confirm**: a plain `click()` must do nothing; `mouse.down()` + `waitForTimeout(holdMs+250)` + `up()` confirms; `locator.press('Enter')` confirms immediately (use it in older tests that clicked the action).
- **Toast swipe / FLIP**: drag the toast >70 px and expect it to disappear; after a reorder, wait ~450 ms and assert order.
- **Scroll aids**: wait until `scrollHeight` is large _before_ `scrollTo`, otherwise the page is still empty.
- **axe**: run with `wcag2a, wcag2aa, wcag22aa` on every new surface (hint, editor, new cards), light and dark; fail on serious/critical.
- **Tap-target test**: any new control must be ≥ 44 px (a 28 px toggle was caught late; size it up with negative margins instead of shrinking it).
- **Text collisions**: new toast/labels can duplicate existing strings and break strict `getByText` locators — pick distinct wording.
- Visual check once: 2× screenshot in a phone viewport with motion enabled.

## Unit tests

Pure logic only: direction map, easing/count maths, stagger cap, plausibility (typos, jumps, ranges), quick-pick sets, peak/halfway, nearest milestone, Arabic plurals, plan sentence. They run in ms and guard the behaviour while the UI evolves.

## Gate before pushing

`tsc -p tsconfig.app.json` · `eslint src tests` · `vitest run` · `npm run build` · `playwright test` — all green, then commit.
