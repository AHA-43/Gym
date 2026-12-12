# Content & coach decisions

The user asked us to decide instead of asking, so the coaching team applied the recommended defaults from `01-discovery.md`. Every choice below is in code and covered by tests.

| #   | Topic                                           | Decision                                                                                                                                                                         | Where                                |
| --- | ----------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------ |
| 1   | Saturday arms (week 9+) clash with Sunday Day A | Optional, **off by default**, toggle on Today (Saturday). Shows: «لو حسيتي عضلك تعبان بكرة الأحد، خففي أو اكتفي بالكارديو».                                                      | `Today.tsx`, `logic/program.ts`      |
| 2   | Honesty test                                    | Weeks **4, 6, 8, 10, 12**; last set only; rotates Chest Press → Lat Pulldown → Leg Curl; never on light days, alternatives, or twice per week. More than 4 extra reps → +1 step. | `logic/honesty.ts`                   |
| 3   | Rep ranges                                      | Weeks 1–2: 12–15 (abduction keeps 15–20). Weeks 9–12: first exercise 8–10, others keep their PDF range. Week 13: about ⅓ fewer sets.                                             | `logic/program.ts`                   |
| 4   | Effort «0» at top of range                      | Hold weight one more session. Skipped effort never blocks an increase.                                                                                                           | `logic/progression.ts`               |
| 5   | Light day / pain (PDF rule 5)                   | Session never triggers an increase and doesn't count toward plateau timers.                                                                                                      | `logic/progression.ts`, `db/repo.ts` |
| 6   | Missing PDF content                             | Alternatives + abs got 3 drafted steps + caution, flagged `addedContent: true`. No starting weights invented.                                                                    | `data/exercises.ts`                  |
| 7   | Steps goal                                      | `min(8000, 3000 + 1000 × (week − 1))`, then 8000 (stretch 10000) from week 9. Base editable in Settings.                                                                         | `logic/program.ts`                   |
| 8   | Machine-setting photo                           | Optional, compressed, stored only on the device.                                                                                                                                 | `MachineSettingsSheet.tsx`           |
| 9   | Post-session cardio                             | «10–15 د» everywhere.                                                                                                                                                            | `data/days.ts`                       |
| 10  | Changing days                                   | Rest day shows «فاتك تمرين؟» for yesterday's workout if nothing was done yesterday.                                                                                              | `Today.tsx`                          |
| 11  | After week 13                                   | «خلصتي البرنامج» card → new cycle from Settings; history kept.                                                                                                                   | `Today.tsx`                          |
| 12  | Sound                                           | On by default; the visual end-state always shows (iOS silent switch).                                                                                                            | `RestOverlay.tsx`                    |
| 13  | Deload rounding                                 | −10% rounded down to 0.5 kg; not applied at ≤ 2.5 kg.                                                                                                                            | `logic/progression.ts`               |
| 14  | Rest defaults                                   | Compound 120 s, others 90 s (top of PDF ranges, kinder for a beginner); editable.                                                                                                | `SettingsScreen.tsx`                 |

## Drafted (non-PDF) text, for review

Alternatives: High-foot Leg Press, Seated Row Machine, Pec Deck, Seated Dip Machine, Cable Lateral Raise, Cable Curl, Leg Extension, Cable Hip Abduction. Abs: Ab Crunch Machine, Pallof Press. The second leg-curl type reuses the PDF's leg-curl steps.

## Intentionally not carried over

- «كيف أكتب الوزن؟ (Markup)» and «اطبعيها أو صوّريها»: replaced by in-app logging.
- The printable weight-log grid: replaced by Progress → strength history.

## v3 — cycle awareness & personal touches (user request)

The original brief said "no cycle tracking". The user later explicitly asked to account for the menstrual cycle, so it was added as **opt-in, on-device only**:

- Log period start/end. Averages give approximate predictions (cycle length 21–40, period length 2–8, defaults 28/5), always labelled «تقريبية».
- **Period days:** Today suggests «يوم خفيف». Sessions logged during period days never trigger a weight increase (PDF weight rule 5: «لا تزيدين الوزن لو… كنتي في أيام الدورة»). The InBody sheet reminds her to postpone (PDF test conditions).
- **Phase messages** restate the PDF's own tip («طبيعي تكون الطاقة أقل…») plus gentle, general self-care. There is no medical advice and no diet changes. Disclaimer: «لو عندك ألم قوي أو شي غير معتاد، راجعي الطبيبة».
- **Added general content (not in the PDFs):** the gym bag checklist, gym tips for girls, an energy check-in (low energy → light-day suggestion), and water glasses (8 × 250 ml = the PDF's 2 L habit).
- **Name:** «اسما» by default (editable). A welcome splash on every app open types her name, gives a motivating line («كسري الحديد يا اسما 💪», «مستعدة لتمرين اليوم؟»), and offers a one-tap start.

## Home workout («تمرين البيت») — added content

The home file (`ملف-البيت`) holds nutrition, InBody and goals only. It has no home exercises. Because Asmaa asked for a home mode, the 10 bodyweight exercises, their steps and cautions, and the 3 sessions are **coach-added content, not from the PDFs**. The app says so on the screen and in the guide.

- Sessions: «أرداف ورجل», «علوي وبطن», «جسم كامل سريع». Chosen by the gym day (A/C → legs, B → upper, otherwise quick).
- Prescription grows by phase: 2 sets in phase 1, then 3. Reps +2 per phase, holds +10 s per phase. A light day (period or low energy) removes one set.
- Home sessions are separate from gym sessions: no weights, no honesty test, no effect on gym progression. They do tick the «تمرين» habit.
