# Motion system

## Tokens

```css
:root {
  --dur-instant: 120ms;
  --dur-small: 200ms;
  --dur-medium: 320ms;
  --dur-large: 480ms;
  --ease-out-expo: cubic-bezier(0.16, 1, 0.3, 1); /* entrances: fast start, soft landing */
  --ease-in-out: cubic-bezier(0.65, 0, 0.35, 1); /* moves */
  --ease-in: cubic-bezier(0.4, 0, 1, 1); /* exits */
  --ease-spring: cubic-bezier(0.34, 1.56, 0.64, 1); /* playful confirmations only */
  --nav-x: -1; /* RTL: forward travels left */
}
html[dir='ltr'] {
  --nav-x: 1;
}
```

One rhythm everywhere is what makes it feel professional. Exits are faster than entrances.

## Global reduced-motion rule

Durations → 0.01ms, iteration-count → 1, delays → 0, `scroll-behavior:auto`. Add explicit `animation:none` where a scroll-driven timeline is used (durations don't affect them).

## Screen transitions

- `navDirection(from,to,popped)` (pure, tested) returns `tab | forward | back | modal | none`.
- In `App`: `useLayoutEffect` on `location.pathname` sets `document.documentElement.dataset.nav`; use `useNavigationType()` so POP (browser/iOS swipe-back) is `none` — the OS already animates it, doubling looks broken.
- CSS: `.anim-screen` fades; `html[data-nav=forward|back|modal] .anim-screen` use directional keyframes; children cascade only for tab/modal (`:where(...)` zero-specificity so components with their own animation win).
- In-screen step changes use a separate quick class (`.anim-step`); fixed overlays use `.anim-overlay` so they don't inherit a stale direction.
- A transformed ancestor breaks `position:fixed` descendants during the animation — keep fixed bars as siblings of the animated `<main>`.

## Components

- **Tab indicator**: one absolutely positioned pill under the list, `translateX(calc(var(--tab-i) * 100% * var(--nav-x)))`, stretches briefly via a keyframe while moving. Put it behind icons with `isolation:isolate; z-index:-1`.
- **Count-up** (`useCountUp`): rAF with `easeOutExpo`, tabular digits, exact final value, instant under reduced motion. Resolve from the previous value, not always 0.
- **Ring**: start at 0 then set the value after two rAFs (so the transition runs); timers use a short linear tween instead.
- **Charts**: `pathLength=1` + `stroke-dasharray:1; stroke-dashoffset:1` → animate to 0; area fades in; dots pop with `--i` delays.
- **Disclosure**: wrapper `display:grid; grid-template-rows:0fr → 1fr` with an inner `overflow:hidden; min-height:0`; closed content gets `visibility:hidden` (delayed) so it leaves the tab order. Native `<details>`: `::details-content` + `interpolate-size` as progressive enhancement.
- **Bottom sheet**: keep mounted ~220 ms after close for the exit animation, `inert` while leaving, skip the linger under reduced motion (otherwise two dialogs coexist briefly and strict test locators fail). Drag-to-dismiss: set `animation:none` on touch start.
- **Toast**: exit animation + swipe-away using the `translate` property.
- **FLIP reorder** (`useFlip`): record `getBoundingClientRect().top` per `data-flip` child in `useLayoutEffect`, animate from the old offset with WAAPI.
- **Scroll**: progress bar and back-to-top via one rAF-throttled passive listener; scroll-driven CSS (`animation-timeline: view()/scroll()`) only inside `@supports`, as enhancement.
- **Ripple / tap glow**: one delegated `pointerdown` listener in `main.tsx`; wave removed on `animationend`; skip under reduced motion.
- **Theme switch**: add a temporary `html.theme-fade` class (360 ms colour transitions) then remove it.
- **Ambient background**: 3 big radial-gradient blobs animated with transform only; static under reduced motion; lower opacity in dark mode. `z-index:-1` behind content, mounted only on tab screens.

## Gotchas found

- `animation-fill-mode: both` overrides inline `transform` (use `translate`).
- `background-clip:text` gradients don't paint through children with `filter` animations: put the gradient class on the same element that animates.
- Opacity animations mid-flight can trip axe contrast checks; run axe with reduced motion on.
- `pointer-events` + `touch-action: pan-y` on swipe containers so vertical scroll still works; call `setPointerCapture` only after the drag threshold so taps still reach buttons/inputs.
