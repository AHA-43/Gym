# Interaction-design principles → features

| Principle | Feature | Notes |
|---|---|---|
| Error prevention & user control (Nielsen) | `plausibility.ts`: ×10/÷10 typo suggestion, big-jump confirm, body-measurement change warning; undo snackbar on every destructive action | Never block; offer the likely fix; "yes, correct" always available. Second tap on save for unusual body changes. |
| Direct manipulation + Fitts | `SwipeAction` (drag a card left to commit, reveal layer, rubber-band, haptic tick at threshold); long-press number → quick-pick chips | Always keep the plain button; confine gestures to a card so page-level swipes don't conflict (stopPropagation on touch events). Only the *last* logged item is swipe-deletable to avoid index gaps. |
| Peak–end rule | Halfway toast, confetti + glow on a record, "moment of the day" card in the summary, calm closing line with what's next | `pickPeak`, `halfwayReached` are pure. Animated gradient halo only on a real record day. |
| Goal-gradient | Always show the nearest locked milestone with a filling bar and "N left"; header "N exercises left" | `nearestMilestone`, Arabic plural helper `remainingAr`. |
| Just-in-time learning | `Hint` coach-marks, shown once where the feature lives, dismissal stored in settings; `?hints=0` QA switch | Keep the first-run tour short; don't re-explain features that now have hints. |
| Implementation intentions | "If [cue] I will [action] at [time]" plan card, editable, optional one-tap reminder at that hour | Stored locally only; never send free-text cues to a server. |
| Feedback & status | Button loading → success tick, inline validation with shake + `role=alert` + `aria-invalid` | Spinner replaces icon and ignores taps while busy. |
| Recognition over recall | Pre-filled steppers, quick-pick values from last time | |
| Hold-to-confirm | `HoldButton` for destructive/irreversible actions | Pointer: hold ~1 s with fill; keyboard/AT: confirm immediately. Suppress iOS callout/context menu. |

Always pair a gesture with: visible affordance, haptic tick (`navigator.vibrate`, no-op on iOS Safari), alternative control, and an undo.
