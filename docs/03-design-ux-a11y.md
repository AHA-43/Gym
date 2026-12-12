# Design system, HCI and accessibility

## Tokens (`src/styles/tokens.ts` → Tailwind)

- **Brand:** blue `#6EA8DC/#A9CDEE/#E3F0FB`, pink `#EE8FAA/#FDE3EB/#D9688A`, navy `#2E3A59`, background `#F8FAFD`.
- **Text-safe shades (WCAG AA on white, #F8FAFD, blue-100 and pink-100):**

  | Token    | Hex       | Contrast on white |
  | -------- | --------- | ----------------- |
  | navy     | `#2E3A59` | 11.3              |
  | muted    | `#56627C` | 6.1               |
  | blue-ink | `#2A649A` | 6.2               |
  | pink-ink | `#A8395C` | 6.2               |
  | success  | `#1F7A4D` | 5.3               |
  | warning  | `#9A5B00` | 5.4               |
  | danger   | `#B42318` | 6.6               |

- The pastel brand colours are used only for fills, icons and illustrations, never for body text (their contrast is 2.2–3.3).
- **Type:** Thmanyah Sans (self-hosted, licence in `src/assets/fonts`).
  - Scale: display 40/48, title 24, heading 18, body 16 (line-height 1.6), caption 13 (minimum).
  - Sizes are in rem, and iOS Dynamic Type is followed via `font: -apple-system-body`.
- **Spacing and radius:** 4/8 px grid; radius 12–24; soft shadows only.
- **Motion:** 150–250 ms ease-out, only for screen enter, sheets, set completion and the timer.
  - Everything is disabled under `prefers-reduced-motion`.
- **Components:** Button, IconButton, Chip, Card, Badge, Stepper, BottomSheet, SegmentedControl, ProgressDots, Ring (timer, consistency, steps), Toast with Undo, EmptyState, Skeleton, Disclosure, SwitchRow, CheckRow, LineChart, Sparkline, TabBar.
  - All of them are shown at `/styleguide`.
- **Illustrations (`components/figure.tsx`):**
  - One style throughout: a woman figure with real proportions, built with forward kinematics (joint angles).
  - Detailed machines: frame, upholstery, weight stack with selector pin, pulleys and cables.
  - A pink arrow shows the direction of the movement.

## Where each HCI principle is applied

| Principle               | Applied in                                                                                                                |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| Context of use          | Weight and reps at 44 px; high contrast; primary actions in the bottom thumb zone (Workout, Rest, Cardio, sheets).        |
| Fitts's law             | Every control ≥ 48 px, primary actions 56 px. Enforced by the e2e test «tap targets».                                     |
| Hick's law              | One primary action per screen. Secondary actions sit in a 4-item row plus the «المزيد» sheet.                             |
| Recognition over recall | Pre-filled weight and reps; «المرة اللي فاتت»; machine-settings chip with photo; thumbnails everywhere.                   |
| Visibility of status    | «تمرين 2 من 5»; set dots; rest ring; «انحفظت الجولة» toast; weekly consistency ring.                                      |
| Feedback ≤ 100 ms       | `.pressable` scale on press; Web Audio tones; vibration only when supported (Android).                                    |
| Error prevention        | Steppers (typing still possible, Arabic digits accepted); jump > 50% asks for confirmation.                               |
| Error recovery          | Undo toast for logging, skipping, «later», ending a session, deleting measurements, import and reset. No confirm dialogs. |
| Progressive disclosure  | How-to steps are open for the first 2 sessions on a machine, then collapsed (the caution stays visible).                  |
| Consistency             | One component per job; «تم» and «next» always in the same place.                                                          |
| Interruption tolerance  | Auto-save after every set; resume card; rest timer restored from its stored end time.                                     |
| Ethical motivation      | Personal records, first-machine badges, strength percentages, consistency ring. No streaks, no red. Waist before scale.   |
| Trust                   | Local IndexedDB, `storage.persist()`, no analytics; the only external links are YouTube searches.                         |

## RTL craft

- `dir="rtl" lang="ar"` and logical properties (`ps-`, `ms-`, `start-`).
- Directional icons are drawn for RTL («next» points left). Play icons, clocks and checkmarks are not mirrored.
- Swiping left goes to the next exercise.
- Numbers use Western digits.
  - `<Num>` isolates numbers.
  - `<T>` auto-isolates every range or product («40–45», «3 × 12») inside PDF text, because Unicode bidi would otherwise flip en-dash ranges to «45–40».
- Charts run time right-to-left.

## Nielsen heuristic review of Workout mode

Findings and fixes:

1. **Match with the real world:** mixed number and Arabic isolates scrambled «كجم × 10». Fixed with `KgReps` and `T`.
2. **Visibility of status:** the toast covered the secondary row. Moved it above the thumb zone.
3. **User control:** the learn step's action was outside the thumb zone. Moved it into the bottom bar.
4. **Flexibility:** effort chips read «+3». Changed to «3+».
5. **Aesthetic:** ranges wrapped across lines. Added `white-space: nowrap` to number isolates.
6. **Error prevention:** at 200% text the illustration overflowed and pushed the bottom bar off-screen. Switched it to a percentage width.

## QA results

- **Unit tests (Vitest):** 87 passing. They cover phases, progression, honesty test, stats, session model, repository, backup and bidi.
- **End-to-end (Playwright):** 38 passing at 390×844 and 375×667. They cover the flows, axe (WCAG 2.2 AA tags), 200% text zoom, tap-target sizes and offline mode.
- **Lighthouse:** Accessibility 100 · Best Practices 100 · PWA 100 (Lighthouse 11) · Performance 91–96 with simulated slow 4G.
- **Initial JS:** 121 KB gzipped, against a 200 KB budget.

## Motivation layer (v2)

| Feature                                    | Why it helps                                                                                                                                | Where                                                            |
| ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| Personal greeting + daily encouraging line | Warmth and identity; makes the app feel like her coach                                                                                      | `Today.tsx`, `logic/achievements.ts` (`greeting`, `DAILY_LINES`) |
| Week strip (Sun–Sat)                       | Plan at a glance; done days get a ✓; nothing is ever marked «missed»                                                                        | `components/motivation.tsx` (`WeekStrip`)                        |
| 12-week journey card                       | Progress across the 3 phases with «you are here» and weeks left in the phase                                                                | `Journey`                                                        |
| 15 achievements                            | Reward effort, consistency, learning and listening to the body («سمعتي جسمك»). Locked badges show progress, never failure                   | `logic/achievements.ts` (unit-tested), Progress → «الإنجازات»    |
| Summary celebration                        | Confetti (hidden under reduced motion), total kg with a fun comparison («وزن جمل 🐪»), newly unlocked badges (celebrated once)              | `Summary.tsx`                                                    |
| Workout micro-motivation                   | Exercise progress bar, varied cheers in the save toast, a «last set» nudge, breathing/water tip and the next exercise's caution during rest | `Workout.tsx`, `RestOverlay.tsx`                                 |
| Habits                                     | «يوم مثالي» banner; «باقي X» nudge                                                                                                          | `Habits.tsx`                                                     |

## v5 additions

- **Dark mode:**
  - Theme tokens are CSS variables (RGB channels). Tailwind reads them via `rgb(var(--c-*) / <alpha-value>)`.
  - Filled colours under white text use fixed solids (`rose`, `sky`, `leaf`, `ink`), so contrast holds in both themes.
  - Choice: تلقائي / فاتح / داكن in Settings. An axe colour-contrast e2e test runs in dark mode.
- **Animated illustrations:**
  - Every scene takes a motion progress `t` (0 = start, 1 = end).
  - Arms and legs that reach for handles or plates use 2-bone IK (`armTo`, `legTo`), and the weight stack lifts with the effort.
  - Animation plays in the zoom sheet, on the exercise page and on first use. It is off under reduced motion.
- **Weekly challenge:** one light challenge per week, rotating (`logic/challenges.ts`). It celebrates once.
- **Progress photos:** stay on the phone. They can be saved to the Photos app via the share sheet. A branded before/after collage (1080×1350) is drawn on canvas on the device.
- **Favourite video per exercise:** a YouTube link saved locally, played in-app via youtube-nocookie.

## v6: custom icons and micro-interactions

- **Duotone icon set (`components/DuoIcon.tsx`):** 56 custom icons. Navy 1.8 px line plus a soft colour shape (pink, blue, mint or sun).
  - They replace generic emoji in titles and lists: habits, gym bag, girls tips, app guide, macros and hand portions, meals, More rows, settings, challenges, recap, summary stats, tour and badges.
  - All are `aria-hidden`; the text label carries the meaning.
- **Micro-interactions (all off under `prefers-reduced-motion`):**
  - Tick draws itself and the box pops (CheckRow).
  - Stepper number ticks up or down.
  - Tab pill grows in and the icon hops.
  - Water glass fills from the bottom.
  - Done set-dot pops; selected chip pops.
  - Springy switch knob; toast springs in.
  - Icon tiles tilt on press; bell rings once; tour bullets cascade.
  - «تم» pulse ring.
  - Bottom sheets can be dragged down to close (the close button and Esc still work).

## v7

- **InBody trend:** a line chart for fat %, muscle kg or weight once there are two scans. The approximate first scan is flagged.
- **Varied sounds:** four rotating «set done» motifs, a rising sparkle for a personal record, and a short fanfare when a session ends (only within 2 minutes of finishing). All follow the sound setting.
- **Vacation mode (Settings):** stops the program clock and the reminders, and nothing counts as missed. On return the start date moves by the paused days, so she lands in the same week and phase. The reminder is restored.
- **Home file:** `ملف-البيت` holds nutrition, InBody and the goals. It has no home exercises, so no home-workout mode was invented.

## v8 — Motion system

One token set drives every animation (`--dur-instant/small/medium/large` = 120/200/320/480 ms; `--ease-out-expo` for entrances, `--ease-in-out` for moves, `--ease-spring` only for playful confirmations). The global `prefers-reduced-motion` rule neutralises all of it; JS-driven motion (count-ups, ring sweep, sheet exit, ripple) checks the same media query and renders the final state instantly.

| Pattern                          | Where                            | How                                                                                                                                                                                                                                                        |
| -------------------------------- | -------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Directional screen transitions   | every route                      | `navDirection()` (unit-tested) sets `html[data-nav]`: tab → fade + cascade, drill-in → slide in the reading direction (RTL-aware via `--nav-x`), up a level → slide back, session → rise as a modal. Browser/iOS back is left alone (no double animation). |
| Staggered cascade                | tab switches, modals             | blocks rise 45 ms apart, capped at 8                                                                                                                                                                                                                       |
| Gliding tab indicator            | tab bar                          | one pill translates between tabs and stretches briefly while moving                                                                                                                                                                                        |
| Count-up numbers                 | steps, workout volume            | ease-out-expo, tabular digits, exact final value                                                                                                                                                                                                           |
| Ring sweep / line draw / dot pop | rings, charts, sparklines        | sweep from empty; the line draws with `pathLength`; dots pop in sequence. Timers stay linear.                                                                                                                                                              |
| Smooth disclosure                | `Disclosure`, native `<details>` | CSS grid-rows (no measuring); closed content is `visibility:hidden` so it leaves the tab order                                                                                                                                                             |
| Sheet enter + exit               | `BottomSheet`                    | backdrop fades, sheet slides up and back down; `inert` while leaving                                                                                                                                                                                       |
| Ripple                           | primary/accent buttons           | decorative span, removed on `animationend`                                                                                                                                                                                                                 |
| Theme cross-fade                 | settings → theme                 | colours transition once for 420 ms, then the helper class is removed                                                                                                                                                                                       |
| Focus/hover polish               | inputs, buttons                  | border/shadow glide instead of snapping; hover lift on pointer devices only                                                                                                                                                                                |

## v9 — Interaction-design principles applied

| Principle                                 | What was added                                                                                                                                                                                                                                                                             | Notes                                                                              |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------- |
| Error prevention + user control (Nielsen) | `logic/plausibility.ts`: ×10/÷10 typo detection with a one-tap fix («تقصدين 20؟»), big-jump confirm, absurd reps, and a "double-check" for unusual changes in waist/arm/hips/InBody; undo for deleting the last logged set and for finishing a home workout (existing undo kept elsewhere) | A number is never blocked, only questioned                                         |
| Direct manipulation + Fitts               | `SwipeAction`: drag the weight/reps card left to log the set; drag the last logged set left to delete it (reveal layer, rubber-band, haptic tick at threshold). Long-press a number, or tap ⋯, for quick-pick chips (`logic/quick.ts`)                                                     | A plain button always exists for the same action (gestures are never the only way) |
| Peak–end rule                             | Mid-workout halfway moment, confetti + glow on a new record, «لحظة اليوم» card in the summary, and a calm closing line with the next session («الجاية: …»)                                                                                                                                 | `logic/peak.ts`                                                                    |
| Goal-gradient                             | Today shows the nearest locked achievement with a filling bar; the workout header says «باقي N تمارين»                                                                                                                                                                                     | `logic/gradient.ts`                                                                |
| Just-in-time learning                     | `Hint` coach-marks appear once where a feature lives (gestures, undo) and remember dismissal in settings (`hintsSeen`); `?hints=0` mutes them for QA                                                                                                                                       | The first-run tour is unchanged                                                    |
| Implementation intentions (Gollwitzer)    | `PlanCard` on Today: «لو [موقف] أسوي [فعل] الساعة [وقت]», editable, with a one-tap reminder at that hour. Stored locally only (`settings.plan`)                                                                                                                                            | The cue is not sent to the server                                                  |

## v10 — More frontend animation

- **FLIP reorder** (`useFlip`): in «ترتيب التمارين» rows glide to their new position instead of jumping.
- **Toast**: animated exit, swipe sideways to dismiss (uses the `translate` property so it does not fight the entrance keyframes).
- **Staggered lists** (`.stagger-list`): library, progress, and weekly-schedule rows rise in one after another.
- **Scroll-driven header shadow** (`.scroll-shadow`, `animation-timeline: scroll()`): the sticky workout header gains depth as you scroll; ignored where unsupported.
- **Idle float** on empty-state icons.
- Quick-pick toggle enlarged to a 44 px target. All of it respects `prefers-reduced-motion`.

## v11 — Delight & polish (curated)

Chosen only where it fits a calm, feminine, touch-first fitness companion; each item has a reduced-motion fallback.

**Added:** blur-to-focus headline words + animated gradient on the celebration title (`RevealText`, whole words only because Arabic letters must stay joined) · long-press to confirm for destructive actions (`HoldButton`: keyboard/AT activate instantly) · button loading + success states (spinner → drawn tick) · elastic press release · inline validation with shake · scroll progress bar + animated back-to-top (`ScrollAids`) · rows fade up as they scroll into view (scroll-driven, where supported) · before/after photo slider with a visible range control · blur-up photo loading · exercise picture wipe-in · animated gradient halo on a record day · tap glow on rows · ambient drifting colour behind tab screens · scroll-snap on horizontal tables · hover colour sweep on secondary buttons.

**Deliberately not added:** smooth-scroll hijacking (iOS momentum is better), WebGL/Three.js/Spline/shaders/Rive/Lottie (weight, battery, off-tone), cursor effects/hover distortion/image trail (no cursor on a phone), marquee/oversized/kinetic-per-letter text (off-tone; per-letter breaks Arabic), mega/fullscreen menus and command palette (5-tab app), parallax tilt (needs a motion-permission prompt), voice/audio-reactive, infinite scroll, FAB (the primary action is already one tap in the hero).

## v12 — summary: varied comparisons + journey line

- «يعني تقريبًا وزن …» now comes from a ladder of 21 things (cat → school bus → truck) in `logic/compare.ts`. Only rungs within 0.4×–1× of the lifted kg are candidates; the phrase says «تقريبًا / أكثر من / حوالي ضعف» honestly. The pick is saved on the session (`compareId`) once it is done and the next sessions skip the last 12 picks; if every close rung was used, the one shown longest ago returns.
- The top of the summary has a «رحلتك» card: session X of 48 (12 weeks × 4), sessions and weeks left, a milestone line, sessions left this week and the next training day (`logic/journey.ts`).

## v12b — varied praise

- «أحسنتي» was replaced by user-approved lists in `logic/praise.ts`: praise words (normal workout), PR words (personal record) and 26 sub-lines. The title and sub-line are saved on the session (`praise`, `closer`); the next sessions skip the last 8 words, so nothing repeats back to back. The rest-overlay PR badge and home workout use the same lists.

## v12c — tick a past day by hand

- Past days of the current week (since the program start) in «هالأسبوع» are buttons: tap → «رحتي النادي X؟» → pick which workout → ✓ (a done session with `manual: true`, no sets). It counts in the weekly count, the journey and the badges; the toast and the sheet can undo/remove it. Today and future days are not tappable.

## v12d — gift message

- A really strong session shows «عندك هدية مني 🎁» on the summary and on the Today «done» card: a new record 20%+ above the previous best of that exercise, or new records on 3+ different exercises (`logic/gift.ts`). Saved on the session once seen. «تستاهلين» and «هنيئًا لك» were removed from the praise list.

## v12e — البرنامج تسلسل، مو أيام أسبوع

- ما فيه أيام ثابتة: التمارين «يوم التمرين الأول / الثاني / الثالث / الرابع». أي يوم تروح فيه النادي ينحسب التمرين اللي بعده بالترتيب، وبعد الرابع يبدأ أسبوع برنامج جديد.
- أسبوع البرنامج = عدد التمارين المخلّصة ÷ 4 (`nextSession`, `programStatus` في `logic/program.ts`)، مو التاريخ. لا فيه «ما بدأ البرنامج»، ولا «فاتك تمرين»، ولا يوم راحة محدد.
- «أسبوعك» في الرئيسية صار 4 دوائر بالترتيب (`SessionStrip`). «رحتي النادي وما سجلتي؟» يحسب تمرين الجاي ويسأل بس متى رحتي (اليوم / أمس / قبل أمس)، ويرجع بزر «تراجعي».
- تاريخ البداية انشال من الإعداد الأول والإعدادات. الإجازة ما تحتاج تزحزح تاريخ لأن البرنامج ما يمشي مع الوقت.
- تذكيرات الإشعارات صارت كل يوم بنص عام بدون أسماء أيام. الخطوات ونصيحة اليوم صارت بطاقة ثابتة في الرئيسية.

## v12f — المحرك الذكي (adaptiveEngine)

وحدة مستقلة قابلة للاختبار: `src/logic/adaptiveEngine.ts` (دوال نقية) + `src/db/engine.ts` (قراءة البيانات وتطبيق القرارات).
القواعد: ترقية مزدوجة تلقائية، كشف الثبات (RIR≥2 → وزن/تكرارين؛ RIR 0–1 → قرار واحد: set إضافي إذا العضلة <12 set أسبوعيًا، وإلا بديل، وإلا تخفيف)،
TDEE تكيّفي (متوسط 7 أيام مقابل الأسبوع السابق، يحتاج ≥4 قراءات و≥70% تسجيل سعرات)، تخفيف ذكي (أسبوع ≤12 فقط)، حارس التعافي (Zone 2)، رادار الحجم والمرونة.
انحرافات مقصودة: MEV لكل عضلة (8 للكبيرة، 6 للمبعدات، 4 للصغيرة)؛ الرادار من الأسبوع 5؛ التخفيف يقلل الجولات 40% والأوزان نصيحة فقط.
الواجهة: أعلى توصيتين في «اليوم» (تطبيق/تأجيل 3 أيام/تجاهل 14 يومًا)، بطاقة داخل التمرين، وبطاقة التغذية في العادات.
المختبر: `/more/smart-lab` يشغّل 8 سيناريوهات ببيانات وهمية في الذاكرة دون كتابة في القاعدة (`src/data/scenarios.ts`).

## v12g — المدرب التنبؤي وطبقة الذكاء (3 طبقات)

**الطبقة 1 (Offline، بمعادلات):** `adaptiveEngine` (ترقية، ثبات، TDEE، Deload، تعافي، رادار الحجم) + `predictiveCoachEngine`:

- **بصمة SFR** لكل تمرين (الجهاز البديل تمرين مستقل): تطور e1RM بالأسبوع (انحدار خطي) ÷ (0.25 + إجهاد). الإجهاد = 50% قرب الفشل (RIR) + 30% هبوط التكرارات بين الجولات + 20% نسبة الحصص التي بدأت بقوة أقل من السابقة بأكثر من 5%. «عائد ضعيف» مطلق، و«ممتاز» نسبي (أعلى ربع من تمارينها).
- **الارتباطات:** درجة الحصة = انحراف e1RM عن خط تقدم التمرين نفسه (يزيل أثر «صرتِ أقوى»). العوامل: كارب/بروتين/سعرات/خطوات اليوم السابق، كارديو آخر يومين، النوم. يُبحث عن أفضل حد فاصل وتُطلب دلالة صارمة (|t| ≥ 4) لأن البحث عن الحد يرفع الإيجابيات الكاذبة، فالصمت أفضل من نمط وهمي. «نمط ثابت» يحتاج |t| ≥ 5.5 و12 حصة.
- **التنبؤ بالثبات:** آخر 3–4 حصص: الجهد يرتفع (RIR ينزل ≥ 0.6 إلى ≤ 1.6) والقوة التقديرية لم تزد > 1.5%. تمرين واحد → تخفيف جولة؛ ثلاثة → اقتراح Deload.
- **التكيّف اللحظي:** الجولة الأولى أقل من المتوقع (آخر مرة بنفس الوزن، وإلا أدنى المدى) بفارق ≥ 2 تكرار وجهد «0» أو «1–2» → خفض ~5% للباقي (وجولة أقل لو تبقى 3+ وكان فشلًا). الزر «تكييف الحصة الآن».
- **المحاكاة (لو غيّرتي):** متوسط وزن 7 أيام، ميل 3 أسابيع، حرق تقديري = سعرات − الميل×7700، تأقلم 22 سعرة/كجم. تقدير اتجاه عام وليس وعدًا. تحتاج 8 وزنات و7 أيام سعرات.

**الطبقة 2:** أهم قرارين فقط في «اليوم» (تطبيق/تأجيل/تجاهل)، ذاكرة النادي (المقعد، الوسادة، الملاحظة، أصغر زيادة، **البديل المفضل**)، الإحماء يُحسب من آخر وزن.

**الطبقة 3 (اختيارية، `aiAssistantService`):** بريف أسبوعي (3 نقاط)، «ظرف طارئ؟» (حصة مؤقتة لا تغيّر الجدول ولا تُحسب)، وجبة من نص أو صورة (تقدير ← تعديل ← حفظ). كل واحدة لها بديل محلي يعمل بلا إنترنت (جدول أكلات، قواعد وقت/معدات، بريف من الأرقام). الذكاء الاصطناعي **مطفي افتراضيًا** (الإعدادات)، ولا يُرسل اسم ولا تاريخ تمرين: أرقام الأسبوع فقط، أو وصف/صورة الوجبة. الصورة تُصغَّر وتُعاد ترميزها على الجوال (يزول EXIF). الخادم `/api/ai` يحتاج `ANTHROPIC_API_KEY` (أو `GEMINI_API_KEY`) في Vercel، وبدونها يرد 503 فيشتغل المحلي. مخرجاته تُتحقق (`api/_lib/aiSchemas.ts`) قبل العرض. الحماية: حد حجم، JSON فقط، `max_tokens` صغير، وحد طلبات لكل عنوان (best effort على serverless).

**الاختبار:** `/more/smart-lab` → «٦ أسابيع كاملة» (بيانات مزروعة فيها: تمرين نجم، تمرين ضعيف، تمرين يتعب، تأثير الكارب، وزن ثابت) و«سيناريوهات» (8 حالات). كله في الذاكرة، لا يُكتب شيء. التحليلات الحقيقية: `/more/analytics`.
