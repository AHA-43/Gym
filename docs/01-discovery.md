# خطتي — Discovery (Step 1)

Status: **waiting for approval**. Nothing is built yet.

Sources read in full: `ملف-النادي-نهائي-4.pdf` (gym file, 24 pages) and `ملف-البيت-نهائي-4.pdf` (home file, 15 pages). Every exercise page was checked visually as well as through its text, because the text extraction mixes up the week 4/8/12 numbers.

---

## 1. Product brief

**What it is.** A calm, kind coach in Asmaa's pocket. It turns the two PDFs into an app that always answers one question: _"What do I do right now, on which machine, with what weight, and how do I do it safely?"_

**Who it's for.** Asmaa, 26. First time in a gym, at a women-only gym, using machines and cables. She uses an iPhone with Safari, in Arabic (Saudi). She checks the phone in 2–5 second glances between machines, maybe one-handed, maybe on weak Wi-Fi, maybe feeling self-conscious.

**Goal.** Body recomposition over 12 weeks (3 phases) plus a light week 13. The PDF's targets are measured by waist, fat % and strength, not by the scale.

**North star.** From opening the app to knowing the first set takes **≤ 2 taps**. Logging a set takes **1 tap**.

**What's in scope (v1).**

- Today screen that knows the day, week and phase.
- Workout mode:
  - Pre-filled weight and reps, with 1-tap logging.
  - Optional effort check and a rest timer.
  - Machine settings, alternatives, and the pain flow.
  - A light-day option and the honesty test.
  - Resume after an interruption.
- Coaching logic: phases, double progression, plateau handling and the honesty test. All unit-tested.
- Progress screens: strength charts, PRs, body measurements and InBody entries.
- Daily habits checklist.
- All PDF info pages: InBody, goals, phases, weekly plan, why these exercises, nutrition, meal examples, substitutions, 8 steps, tips, stop-signs.
- Settings, plus JSON backup and import.
- Offline PWA that can be installed to the iPhone home screen.

**Not in scope.**

- Accounts, cloud sync, analytics or trackers.
- Dumbbells, free weights or supersets.
- Food logging or calorie counting. Nutrition is information plus one "protein each meal" habit tick.
- Cycle tracking.
- Medical advice.

**Success = the Definition of Done in the brief.** That means:

- All PDF content is in the app.
- Logic tests are green.
- The key flows work offline as an installed PWA on iPhone.
- Lighthouse scores ≥ 95 and axe passes.
- There is a working Vercel URL.

---

## 2. Content inventory (what I extracted — please spot-check)

### 2.1 Exercises (13 unique main exercises; 3 are shared between days)

| #   | Arabic                                      | English                          | Muscles                | Start | Wk 4    | Wk 8    | Wk 12   | Step | Rest*  |
| --- | ------------------------------------------- | -------------------------------- | ---------------------- | ----- | ------- | ------- | ------- | ---- | ------ |
| 1   | جهاز الهيب ثرست                             | Hip Thrust Machine               | الأرداف                | 10–20 | 20–25   | 30–35   | 40+     | +5   | 90–120 |
| 2   | جهاز ثني الأرجل                             | Leg Curl Machine                 | خلفية الفخذ            | 10–15 | 15      | 17.5    | 20+     | +2.5 | 60–90  |
| 3   | السحب الأمامي                               | Lat Pulldown                     | الظهر · مقدمة الذراع   | 15    | 17.5–20 | 22.5    | 25+     | +2.5 | 90–120 |
| 4   | جهاز ضغط الصدر                              | Chest Press Machine              | الصدر · خلفية الذراع   | 10    | 12.5    | 15      | 17.5–20 | +2.5 | 90–120 |
| 5   | تراي كيبل                                   | Triceps Pushdown                 | خلفية الذراع           | 5     | 7.5     | 10      | 12.5    | +2.5 | 60–90  |
| 6   | سحب كيبل جالسة                              | Seated Cable Row                 | منتصف الظهر · الأكتاف  | 15    | 17.5–20 | 22.5    | 25+     | +2.5 | 90–120 |
| 7   | جهاز ضغط الأكتاف                            | Shoulder Press Machine           | الأكتاف · خلفية الذراع | 5–10  | 7.5–10  | 10–12.5 | 12.5–15 | +2.5 | 60–90  |
| 8   | جهاز الرفرفة الجانبي                        | Lateral Raise Machine            | الأكتاف                | 2.5–5 | 5       | 5–7.5   | 7.5     | +2.5 | 60–90  |
| 9   | جهاز الباي                                  | Biceps Curl Machine              | مقدمة الذراع           | 5     | 7.5     | 10      | 12.5    | +2.5 | 60–90  |
| 10  | جهاز دفع الأرجل                             | Leg Press                        | الأرداف · الفخذ        | 20–40 | 35–45   | 50–60   | 65+     | +5   | 90–120 |
| 11  | جهاز فتح الأرجل                             | Hip Abduction Machine            | جانب الأرداف           | 20    | 25      | 30      | 35+     | +5   | 60–90  |
| 12  | سحب أمامي قبضة ضيقة                         | Close-grip Pulldown              | الظهر · مقدمة الذراع   | 15    | 17.5    | 20      | 22.5+   | +2.5 | 90–120 |
| 13  | (abs) جهاز البطن / تمرين ثبات البطن بالكيبل | Ab Crunch Machine / Pallof Press | البطن                  | —     | —       | —       | —       | —    | —      |

All weights are in كجم.

\*Rest times come from the PDF: «التمارين الكبيرة (دفع الأرجل، الهيب ثرست، السحب، ضغط الصدر): 90–120 ث، وباقي التمارين 60–90 ث». I've treated both pulldowns and the seated row as «السحب».

For each exercise I also have the benefit (الفائدة), the 3 steps (طريقة الأداء), the warning (انتبهي), the alternative with its note, and the increase step.

**Alternatives:**

- Hip Thrust → High-foot Leg Press, or Smith Machine Hip Thrust if the gym has one.
- Leg Curl → the other type of leg curl machine (Seated / Lying).
- Lat Pulldown → Seated Row Machine, or seated cable row.
- Chest Press → Pec Deck (light weight).
- Triceps Pushdown → Seated Dip Machine (same number of sets).
- Seated Cable Row → Seated Row Machine.
- Shoulder Press → Lateral Raise Machine (light).
- Lateral Raise → Cable Lateral Raise (one hand, light).
- Biceps → Cable Curl (from the low cable).
- Leg Press → Leg Extension, or a light Hack Squat.
- Abduction → Cable Hip Abduction (12 per leg).
- Close-grip Pulldown → Seated Row Machine, or seated cable row.

### 2.2 Day templates

| Day             | Name               | Exercises (sets × reps from week 5)                                                                              | Cardio after                                                    |
| --------------- | ------------------ | ---------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------- |
| A · الأحد       | يوم الأرداف والظهر | Hip Thrust 3×10–12 · Leg Curl 3×10–15 · Lat Pulldown 3×10–12 · Chest Press 3×10–12 · Triceps 3×12–15             | Incline walk on the treadmill (مشي بميلان على السير), 10–15 min |
| B · الثلاثاء    | يوم الجزء العلوي   | Seated Cable Row 3×10–12 · Chest Press 3×10–12 · Shoulder Press 3×10–12 · Lateral Raise 3×12–15 · Biceps 3×12–15 | Elliptical (المشاية البيضاوية), 10–15 min                       |
| C · الخميس      | يوم الأرداف والرجل | Leg Press 3×10–12 · Hip Thrust 3×10–12 · Abduction 3×15–20 · Leg Curl 3×10–15 · Close-grip Pulldown 3×10–12      | Incline walk on the treadmill, 10–15 min                        |
| D · السبت       | يوم الكارديو       | See below                                                                                                        | —                                                               |
| Mon / Wed / Fri | راحة + مشي         | —                                                                                                                | —                                                               |

**Saturday (Day D):**

- **Weeks 1–4:** 30 min at moderate effort: 15 min incline walk + 15 min elliptical. The intensity cue is «تقدرين تتكلمين بس ما تقدرين تغنين».
- **From week 5:** 40–45 min. Alternatively, intervals on the bike once a week only: 5 min warm-up, then 30 s fast + 90 s easy × 6–8, then 5 min cool-down.
- **After cardio, abs × 2 rounds:** ab crunch machine 12–15, and Pallof press 10 each side.
- **From week 9 (optional), arms before cardio:**
  - lateral raise 3×12–15
  - cable curl 3×12–15
  - triceps cable 3×12–15
  - close-grip pulldown 3×10–12

### 2.3 Rules and other content

- **Weight rules (gym p.2), 6 rules:**
  1. The first session is a test.
  2. 10 → 12 → increase.
  3. +2.5 kg on most machines; +5 kg on leg press, hip thrust and abduction. If the machine only goes up in 5 kg steps, add 2 reps first.
  4. A test every 2 weeks: if she can do more than 4 extra reps, raise the weight.
  5. Don't increase if form breaks, she has joint pain, she's tired, she slept badly, or it's her period.
  6. No progress for 2 sessions → check sleep and food. Stuck for 3 weeks → −10%.
- **Warm-up and stretching (gym p.3):**
  - 5 min bike or brisk walk.
  - On the first exercise: ½ weight × 10, then ¾ weight × 5.
  - 5 min of stretching, 20–30 s per muscle.
  - "How to choose a weight": the last rep is hard, with about 2 left in reserve.
- **Session shape:** 50–60 min total. Warm-up 5–8 min · 5 exercises 30–40 min · cardio 10–15 min · stretch 5 min.
- **Phases:**
  - **1 التأسيس, weeks 1–4.** Weeks 1–2 are 2 sets × 12–15 with 3–4 reps left in reserve. Weeks 3–4 are 3 sets for the first 2 exercises and 2 for the rest. Cardio is 10 min after each session and 30 min on Saturday. Steps go up +1000 per week. InBody in week 1 with the correct height.
  - **2 البناء, weeks 5–8.** Full sets, with 1–2 reps left in reserve. Saturday is 40 min or intervals. 8000 steps by week 6. InBody and waist in week 6.
  - **3 التقدّم, weeks 9–12.** The first exercise of each day is 8–10 reps and heavier; the rest are 10–15. Optional arms on Saturday. Saturday is 45 min. 8000–10000 steps. InBody in week 12. Week 13 is light.
- **InBody (31 Oct 2026, age 26):**
  - Weight 60.3 · fat 40.5% · fat mass 24.4 · muscle 19.2 · visceral 13 · WHR 0.93 · score 61/100 · BMR 1146.
  - Segmental muscle: arms 78/79%, trunk 88% (lower), legs 87/86%.
  - Segmental fat: arms 197/194%, trunk 231%, legs 158/157%, 12.1 kg.
  - Normal ranges are included, plus the height note.
- **Goals table:** now / week 6 / week 12 for fat %, fat mass, muscle, visceral fat, waist and weight. Also «ليش الوزن ما ينزل كثير», the long-term goal, and «متى يبان الفرق».
- **Nutrition:**
  - 1450–1550 kcal, never below 1400.
  - Protein 100–110 g over 4 meals; carbs 140–170 g (~620 kcal); fat 45–55 g (~450 kcal); split 27/42/31%.
  - Hand portions.
  - «ليش ما ننزل كثير بالسعرات».
- **Meal examples:** a training day (~1470 kcal / ~109 g protein) and a rest day (~1445 kcal / ~108 g), plus «الكبسة والأكل البيتي».
- **Substitutions table:** protein, carbs, fruit, fats and snacks, plus 3 "reduce" items.
- **Other info:** the 8 steps, the habits table, the results-tracking table, the InBody test conditions and 8 tips (including the stop-signs and the disclaimer).
- **"Why these exercises" page:** the 4 findings → solutions, plus «كلها أجهزة».

**Intentionally not carried over:** «كيف أكتب الوزن؟ (Markup)», «اطبعيها أو صوّريها» and the printable weight-log grid. The app replaces these: the weight log becomes the strength history.

---

## 3. User flows

**F1 — First run (≤ 4 screens, skippable)**

1. Welcome: one line each for training, logging and progress → «يلا نبدأ».
2. Start date: defaults to next Sunday (29 Nov 2026), changeable. If the date is in the past, the app computes the current week.
3. Install guide: only if not already installed (`display-mode: standalone` false). Share → «إضافة إلى الشاشة الرئيسية».
4. Privacy: «كل بياناتك تبقى في جوالك، ما فيه حسابات ولا تتبع.» → goes to Today.

**F2 — Start today's workout (target: 1 tap, max 2)**

- Open the app → Today shows «الأسبوع 3 من 12 — التأسيس» and the day's hero card.
- Tap **«ابدئي التمرين»** → workout mode on exercise 1, with the warm-up card (5 min cardio + ½×10, ¾×5, weights auto-calculated).
- If an unfinished session exists, the hero becomes **«نكمل من وين وقفتي؟»**, which resumes at the exact set.

**F3 — Log a set (1 tap)**

- Weight and reps are pre-filled: from the last session, or from the suggestion, or from the PDF start weight on the first session.
- Tap **«تم ✓»**. In order:
  - The set is saved to IndexedDB, the dot fills, and «تم الحفظ» shows.
  - An undo toast appears for 5 s.
  - The rest timer starts. It shows the effort chips «كم تقدرين زيادة؟ 0 · 1–2 · 3+» (optional) and a preview of the next set.
- Timer ends → sound (if on) and a visual pulse → back to the next set.

**F4 — First time on a machine** (no history for that exercise)

- Shown before set 1 as the card «تعرّفي على الجهاز»:
  1. Adjust the seat.
  2. Do one very light set × 15.
  3. Save the machine settings: seat height, pad position, free note, optional photo.
  4. Pick a working weight using the hint «وزن تسوين فيه 12 وتحسين إنك تقدرين 3 زيادة».
- The settings then show as a chip every time after.

**F5 — Machine busy** («الجهاز مشغول؟» in the actions sheet)

- **Use the alternative:** shows the alternative's name, illustration, note and video. It's logged as `isAlternative` with its own history.
- **Do the next exercise first:** the current exercise moves to a «بعدين» slot at the end of the queue, which can be reordered.

**F6 — Pain** («أحس بألم», always visible in the secondary row)

- The current exercise stops.
- A sheet shows the stop-signs: sharp or sudden joint pain, dizziness, unusual shortness of breath. Also: «لو حسيتي بأي وحدة منها، وقفي اليوم».
- Options: try the alternative · skip this exercise · end the session.
- A `PainEvent` is logged with no judgement. That session doesn't count toward progression.

**F7 — Finish**

- Summary: sets, time, PRs and «أحسنتي».
- Then the day's cardio (simple timer + log minutes) → the 5-min stretch card → done. Wake lock is released.

**F8 — Add a measurement**

- Progress → Body → «أضيفي قياس»: waist (Sundays prompted), arm and hips.
- InBody: a test-conditions checklist first, then weight, fat %, muscle and visceral fat.
- The first scan is pre-filled and labelled «تقريبي — الطول كان خطأ».

---

## 4. Coach review — things I found and need you to decide

These are places where the PDFs and the brief are unclear, contradict each other, or are missing content. I have **not** changed anything. Each one has my recommendation.

1. **Saturday arms (week 9+) back-to-back with Sunday Day A.**
   - Day A trains triceps, pulldown and chest press. Saturday arms trains triceps, pulldown and lateral raise.
   - Doing both means 2 days in a row on the same muscles. That contradicts the PDF's own rule «المهم يوم راحة بين أيام الأوزان».
   - _Recommendation:_ keep it optional as in the PDF, off by default, with a neutral one-liner when she turns it on: «لو حسيتي عضلك تعبان الأحد، خففي أو اكتفي بالكارديو».
2. **Honesty test: which exercise and which weeks?** The PDF only says "one machine, every 2 weeks".
   - _Recommendation:_ weeks 4, 6, 8, 10 and 12. Skip week 2: she's still learning, and phase 1 asks for 3–4 reps left in reserve.
   - Only the last set. Rotate through Chest Press → Lat Pulldown → Leg Curl.
   - Never on leg press, hip thrust or shoulder press, where form breaks down near failure. Hidden on light days and in week 13.
3. **Rep ranges by phase.**
   - Weeks 1–2: _recommend_ 12–15 for all, except abduction, which keeps 15–20.
   - Weeks 9–12, "the rest 10–15": _recommend_ each exercise keeps its own PDF range.
4. **Progression when the effort chip is «0».** She hit the top reps on all sets but had nothing left.
   - Your brief says to increase only at "1–2 or better".
   - _Recommendation:_ follow the brief. At «0» she holds the weight one more session. If the chip is skipped, it doesn't block the suggestion (logging is never blocked).
5. **PDF rule 5 (no increase when tired, in pain, or on her period).**
   - _Recommendation:_ a session marked «يوم خفيف» or with a pain event never triggers an increase. It also doesn't count toward the plateau counters (2 sessions / 3 weeks).
6. **Content missing from the PDFs.**
   - The 12 alternatives, Ab Crunch Machine and Pallof Press have **no 3-step how-to, no starting weight and no targets**. Your brief asks for steps for alternatives.
   - Option A: show only the PDF note + video.
   - Option B _(recommended):_ I draft 3 short steps + a warning for each, flagged as "added content" in the data file, for your sign-off before release.
   - Starting weights for these stay unset. Hint: «ابدئي أخف من الجهاز الأساسي».
7. **Steps goal.**
   - The PDF says +1000/week to reach 8000 by week 6, then 8000–10000 from week 9. It doesn't give a starting number.
   - _Recommendation:_ goal = min(8000, 3000 + 1000×(week−1)), which reaches 8000 in week 6, and then 8000 (stretch 10000) from week 9. Editable in settings.
8. **Machine-setting photo.**
   - The PDF says «صوّري الإعداد».
   - _Recommendation:_ an optional photo, compressed and stored only on the phone, inside the machine settings.
9. **Cardio after the session.**
   - The home file says 10 min (phase 1); the gym file says 10–15 min.
   - _Recommendation:_ show «10–15 د» everywhere.
10. **Changing days.**
    - The PDF allows moving days as long as there's a rest day between weight days.
    - _Recommendation:_ on a rest day, Today shows a small «فاتك تمرين؟ سويه اليوم» link. It's only offered if she didn't lift yesterday.
11. **After week 13.**
    - _Recommendation:_ a «خلصتي البرنامج 🎉» screen with an option to start a new cycle from a new date. History is kept.
12. **Sound default.**
    - _Recommendation:_ rest-timer sound ON (gyms are loud and she's glancing).
    - Note: iOS may mute web audio when the ring/silent switch is on, so a visual end-state always shows too.
13. **Deploy.**
    - This session has a Vercel connector, so I can create the project from `AHA-43/Gym` and deploy directly.
    - Confirm that's OK, and whether there's a specific Vercel team or project name. Otherwise I'll use `khotati`.

---

## 5. Build plan (with your checkpoints)

1. ✅ Discovery (this doc) → **your approval**
2. Data files + coaching logic + Vitest → **you review the extracted data**
3. Design tokens + components + `/styleguide`
4. Workout mode → Playwright screenshots at 390×844 → Nielsen heuristic review → fixes
5. Today · Progress · Habits · More · Onboarding → PWA/offline
6. QA: Playwright (390×844, 375×667), Lighthouse ≥ 95, axe, 200% zoom, offline
7. Handover: Vercel URL, Arabic «كيف تستخدمين التطبيق» guide, README

**Stack:** Vite + React + TS (strict) · Tailwind (from tokens) · Dexie (IndexedDB, versioned) · Zustand · React Router · vite-plugin-pwa · uPlot or a tiny custom SVG chart (to stay under 200 KB) · IBM Plex Sans Arabic via `@fontsource` (self-hosted woff2) · Vitest · Playwright · ESLint + Prettier.
