# Curating a wish-list of effects

Ask of every item: **Does it serve the product's moment of use? Does it work with a thumb on a phone? Is it cheap on battery and bundle size? Is it consistent with the existing tone? Is there an accessible fallback?**

## Adopt (fits a calm, touch-first, personal app)

Directional screen transitions · sliding tab indicator · count-up numbers · ring/chart draw-in · smooth disclosure · sheet exit · swipe actions · long-press confirm · button loading/success · inline validation shake · undo snackbar · just-in-time hints · before/after slider (when the app has progress photos) · blur-up image load · word-level text reveal · scroll progress + back-to-top on long pages · soft ambient background · tap glow · skeleton shimmer · confetti/halo on genuine achievements · theme cross-fade.

## Adapt

- "Kinetic typography" → reveal per _word_ only (Arabic).
- "Scroll-linked effects" → `animation-timeline` inside `@supports`, off under reduced motion.
- "Glassmorphism" → keep to bars that already use blur; don't add new heavy blurs.
- "Particle/aurora backgrounds" → 3 cheap gradient blobs, transform only.
- "Drag-to-reorder" → FLIP glide + up/down buttons (accessible); real drag only if the user asks.

## Reject (and say why)

- JS smooth-scroll/inertia libraries — iOS native momentum is better; hijacking hurts.
- WebGL / Three.js / Spline / Rive / Lottie / shaders — weight, battery, tone mismatch.
- Cursor effects, hover distortion, image trails, mega menus, command palette — no cursor/too many items on a phone.
- Marquee, oversized scroll-velocity text, per-letter animation — off-tone, breaks Arabic.
- Device-orientation parallax — needs a motion-permission prompt.
- Voice/audio-reactive visuals, infinite scroll, FAB — the primary action is already one tap.

Write the accepted/rejected split into the project's design doc so future requests stay consistent.
