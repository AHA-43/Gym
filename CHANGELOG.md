# CHANGELOG

- شاشة انطلاق متحركة: ظهور الشعار (قلب ← دمبل ← لمعة) ثم ينكمش ويذوب في التطبيق؛ مرة لكل جلسة، تُتخطّى باللمس، وتُلغى مع «تقليل الحركة».

- بطاقة «جاهزة ترفعين الوزن» في ملخص التمرين: التمارين اللي أداؤها يسمح بزيادة، مع الوزن المقترح (اقتراح فقط، ولا تظهر في الأيام الخفيفة أو مع الألم).

- رسومات التمارين: تلوين العضلات الشغّالة (أساسية وداعمة) على الجسم نفسه، مربوط بخريطة العضلات، مع مفتاح صغير.

- دعم صور التمارين الحقيقية: ضعي الصورة في src/assets/exercises باسم رقم التمرين (id)، وتظهر تحت الرسمة تلقائيًا ومعها نسخة للعمل بدون إنترنت.

- صور حقيقية للتمارين من free-exercise-db (ملك عام): 25 تمرين بصور بداية/نهاية تتبدّل تلقائيًا، مع شرح عربي (وEN) ونصائح وعضلات مظلّلة. الباقي يبقى على الرسمة. سكربت إضافة: scripts/import-exercise.mjs.

## 2.0 (دفعة التحسينات الصغيرة)

- حساب اختياري + قاعدة بيانات (Supabase): دخول بالإيميل، مزامنة تلقائية، استرجاع كامل بعد حذف التطبيق، وحماية: جوال فارغ لا يمسح السحابة، تعارض النسختين يُسأل عنه، وآخر ١٠ نسخ قديمة محفوظة في السيرفر.
- الدورة: نافذة توقع (±١ إلى ±٤ أيام حسب انتظام دورتك) بدل تاريخ واحد، ملاحظة تأخر محايدة بدون لوم، وتسجيل بداية الدورة بتاريخ سابق. التوقعات تقريبية.
- شاشة التمرين: `LiftView` قُسّم، والأجزاء العرضية صارت في `components/workout/LiftPanels.tsx` (Workout.tsx ٨٤٨ ← ~٦٦٠ سطر). لا تغيير في السلوك.
- نسخة سحابية مشفّرة اختيارية (مطفأة افتراضيًا): تشفير على الجهاز، رفع يومي تلقائي، استرجاع برمز، وبطاقة تحذير «قبل أي حذف» في الإعدادات.
- حماية البيانات: بطاقة «خذي نسخة احتياطية» في اليوم (بعد أول تمرين، وكل أسبوع)، حفظ النسخة عبر قائمة المشاركة (ملفات/iCloud) بضغطة، تحذير واضح أن حذف التطبيق يمسح البيانات، وتسجيل حتى ٤ تمارين دفعة وحدة بعد فقدان البيانات.
- التذكير اليومي: ثابت على ٦:٣٠ الصبح فقط. السيرفر يتجاهل أي وقت قديم محفوظ، والتطبيق يحدّث اشتراكه القديم تلقائياً.
- نظام التصميم: مكوّن `Callout` موحّد للصناديق الملوّنة بدل التكرار.

## 2.0 (دفعة P0)

- مركز النسخ الاحتياطي: آخر نسخة، تذكير، حالة حماية التخزين/المساحة، تصدير مشفّر وفك تشفيره عند الاسترجاع.
- `recommendationCoordinator`: ترتيب بالأولوية، حل التعارض، توصية واحدة لكل تمرين.
- حواجز أمان الألم، شرح التوصية، مستوى ثقة وصفي.
- تطبيق التوصية idempotent وسجل قرارات محلي (آخر 200).
- Smart Readiness (heuristic، بدون رقم) وملاحظته في اليوم.
- اختبار التبديل وتصحيح Benjamini–Hochberg لاكتشافات الأنماط (`stats.ts`).
- بحث/فلتر مكتبة التمارين، وجبات متكررة، بطاقة نهاية البرنامج، شريط امتلاء التخزين.
- مكوّنات Workout الصغيرة في `components/workout/Parts.tsx`.
- `seedLongRun` واختبارات 1–52 أسبوعًا، `scripts/measure-perf.mjs`.
- وضع Gym Focus، وإفصاح تدريجي في شاشة اليوم.
- تحديث تلقائي للتطبيق المثبّت: فحص عند الفتح/الرجوع/كل ساعة، وتحميل النسخة الجديدة بدون حذف التطبيق (لا يعيد التحميل أثناء التمرين).
- استخراج ThumbBar وInfoSheets من Workout، واختبارات أجهزة بالمحاكاة.
- صقل بصري: مقارنة الحصة بآخر مرة، لمس نقاط الرسم، إصلاح بطاقة التمرين، ملخص القسم المطوي، اختبار الوضع الداكن.
- شاشة اليوم: حلقة تقدّم الأسبوع بجانب التحية، لمعة خفيفة على زر البدء، تدرّج أنعم لبطاقة التمرين، وزر «لفوق» يظهر فقط أثناء الصعود (ما يغطي الأزرار).
- تقرير شهرك + مرونة الالتزام، مختبر «تاريخ طويل»، توسعة قاعدة الأطعمة، قياس INP، اختبار امتلاء المساحة.

## Cleanup

- Old SVG illustrations moved to `src/archive/` (still the fallback for exercises without a photo).
- e2e test for the «جاهزة ترفعين الوزن» card (seeded history).
- Whole project formatted with Prettier (`prettier --check .` is now clean).

## Photos for the remaining SVG exercises

- Real photos for 7 of the 8: bird-dog (woman, 2 photos, exact), high-foot-leg-press (woman, 2 photos), cable-lateral-raise (woman, band), lateral-raise, seated-row-machine, chair-squat, cable-hip-abduction (free-exercise-db near-matches).
- Near-match photos show a short note under the picture (`photoNote_ar` / `photoNote_en`).
- `src/data/photoCredits.json`: author, license, source URL, model gender and AI flag for every new image; non-public-domain ones are listed on the Credits screen.
- `scripts/import-photo.mjs` adds one licensed photo and its credit.
- knee-plank stays on its drawing: no safe, licensed knees-down photo found.

## Pilates classes

- «سوّيتي كلاس بيلاتيس؟» on Today: type (فورمر / مات), optional minutes, how it felt, soreness. Saved locally in the new `classes` table (included in backups and account sync).
- An extra activity: it ticks the day's «تمرين» habit but never changes the A→B→C→D gym order. No weights or progression.
- A gentle tip after a hard or sore class (suggests lighter weights or a longer warm-up; never blocks anything).
- Pilates: undo toast after logging, and a small ✕ on each class this week to remove a wrong entry (the «تمرين» tick goes with it only if the class had set it).

## Pilates sheet: photos, free minutes, why-note
- Photos for Reformer (CC0, Maddi Bazzocco) and Mat (CC BY-SA 4.0, José Vílchez) in the class sheet; credits on the Credits screen.
- Free minutes field next to the 30/45/55/60 chips.
- Short «ليش أسجّل الكلاس؟» note in the sheet. Reformer shows as «فورمر» with «ريفورمر» under it.

## Light visual polish
- Cards get a hairline border for clearer edges; quick-log buttons on Today get a plus icon and soft border.

## Day A order
- The two cable exercises (lat pulldown, triceps pushdown) now run back to back: hip thrust, leg curl, chest press, lat pulldown, triceps pushdown.
