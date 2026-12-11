# خارطة طريق خطتي 2.0

> الحالات: Implemented / Verified / Partially Implemented / Requires Real Device Testing / Requires User Approval / Deferred.

## الوضع قبل 2.0 (baseline)
eslint نظيف، `tsc -p tsconfig.app.json` نظيف، Vitest 254/254، Playwright 134 (قبل التعديلات الأخيرة)، JS ≈ 731.6 KB.

## الحالات

### P0 — الموثوقية والأمان
| البند | الحالة |
|---|---|
| استرجاع بمعاينة + معاملة واحدة + تراجع | Verified (قبل 2.0) |
| مركز النسخ: آخر نسخة، تذكير بعد 14 يوم، حالة حماية التخزين والمساحة | Implemented + Verified (e2e)؛ حماية التخزين على iOS: Requires Real Device Testing |
| تصدير مشفّر (PBKDF2 + AES-GCM) وفك التشفير عند الاسترجاع | Implemented + Verified (وحدة + e2e للتصدير) |
| امتلاء المساحة: شريط تنبيه عند QuotaExceededError | Implemented (لم يُختبر بملء حقيقي للمساحة) |
| منسّق التوصيات وحل التعارض | Implemented + Verified |
| حواجز الألم | Implemented + Verified |
| شرح التوصية + ثقة وصفية | Implemented + Verified |
| تطبيق idempotent | Implemented |
| سجل القرارات (تطبيق/تأجيل/تجاهل) | Implemented |
| امتلاء المساحة: شريط تنبيه | Verified بمحاكاة QuotaExceededError في e2e |
| Wake Lock، مؤقت بالـtimestamp، استئناف الحصة | موجودة قبل 2.0؛ Verified في Chromium بمحاكاة (`tests/device-emulated.spec.ts`)؛ iPhone الحقيقي: Requires Real Device Testing |
| مراجعة Web Push | Requires Real Device Testing |

### P1 — تجربة الاستخدام
| البند | الحالة |
|---|---|
| ملاحظة الجاهزية على اليوم + اقتراح حصة أخف | Implemented |
| تقسيم Workout.tsx | Partially Implemented (استخرجنا ThumbBar وInfoSheets وLearnCard وغيرها إلى `components/workout/Parts.tsx`؛ الملف نزل من 991 إلى ~810 سطر وLiftView ما زال كبيرًا) |
| إفصاح تدريجي في Today (قسم «أهدافك وإنجازاتك والمزيد» مطوي بعد أول حصة) | Implemented + Verified (e2e) |
| وضع Gym Focus (مفتاح في الإعدادات: يخفي الشروحات والتلميحات والتبديل ويبقي الألم والتسجيل) | Implemented + Verified (e2e)؛ الإحساس الفعلي Requires Real Device Testing |
| تسريع تسجيل الجولات، نظام تصميم موسّع | Deferred |
| خيارات 15/30 دقيقة، تمرين البيت، ظرف طارئ | موجودة (EmergencySheet + HomeWorkout) |

### P2 — الذكاء
| البند | الحالة |
|---|---|
| Smart Readiness (مستوى + أسباب، بدون رقم) | Implemented + Verified (وحدة) |
| اختبار التبديل (permutation) + تصحيح Benjamini–Hochberg للأنماط | Implemented + Verified |
| RIR كمدى، المفقود محايد | Implemented سابقًا (معادلة التعيين) + موثّق |
| تقرير «شهرك» + مرونة الالتزام (أسبوع فايت ما يمسح اللي قبله) في /more/analytics | Implemented + Verified (وحدة + e2e) |
| تتبع الدورة: تحسينات إضافية | Deferred (الأساس موجود) |
| إعادة تسمية SFR | Implemented في الواجهة («كفاءة التمرين»)؛ الاسم الداخلي في الكود باقٍ |

### P3 — التغذية والمدى البعيد
| البند | الحالة |
|---|---|
| بحث وفلاتر مكتبة التمارين | Implemented + Verified (e2e) |
| وجبات متكررة (مفضلة تلقائية) | Implemented + Verified (وحدة) |
| بطاقة نهاية البرنامج | Partially Implemented (خيارات: رحلتك/نسخة؛ بدء دورة جديدة Requires User Approval لأنه يغيّر ترتيب البرنامج) |
| محاكاة 1 أسبوع…سنة | Implemented + Verified: وحدة + واجهة في مختبر الذكاء («تاريخ طويل») |
| قاعدة الأطعمة | Implemented: من ~45 إلى ~80 صنفًا مع اختبار اتساق الماكروز |
| Nutrition 2.0 الكامل، باركود، مدرّب محادثة | Deferred |
| E2E على WebKit | Deferred (متصفح WebKit غير مثبّت في البيئة) |
| LCP/INP/CLS | Partially Implemented (LCP/CLS مقاسة مخبريًا؛ INP لم تُسجَّل تفاعلات كافية؛ جهاز حقيقي: Requires Real Device Testing) |

### P4
دراسة فقط: `docs/P4_DESIGN_STUDY.md`. كلها Requires User Approval.

## الأداء (headless Chromium، محاكاة جوال، CPU ÷4، وسيط 3 تشغيلات)
| | قبل (8c8e48e) | بعد |
|---|---|---|
| LCP | 432 ms | 420 ms |
| CLS | 0 | 0 |
| INP | غير مقاس | 56 ms (بعد إضافة نقرات حقيقية للسكربت) |
| JS (غير مضغوط) | 731.6 KB | 740.4 KB |
السكربت: `scripts/measure-perf.mjs`. هذه أرقام مخبرية وليست iPhone حقيقي.

## قرار تمرين close-grip-pulldown
أبقيناه: هو من الجدول الأصلي ولا نغيّر البرنامج الأصلي بصمت (قرارك: «إذا مفيد ومطابق للجدول خله»).

## الصقل البصري (Visual Polish)
| البند | الحالة |
|---|---|
| ختام الحصة: مقارنة بآخر مرة لنفس اليوم (بدون لوم) فوق الاحتفال الموجود | Implemented |
| الرسوم البيانية: لمس نقطة يعرض قيمتها | Implemented + Verified (e2e) |
| انتقالات الشاشات (اتجاهية، تحترم تقليل الحركة) | موجودة سابقًا؛ الإحساس على iPhone: Requires Real Device Testing |
| شاشة اليوم: بطاقة التمرين صارت بعرض البطاقة كاملة (إصلاح حشو Card مع p-0) + ملخص صغير للقسم المطوي | Implemented + Verified |
| الوضع الداكن: فحص تباين وإمكانية وصول على 12 شاشة | Verified (axe، `tests/dark.spec.ts`)؛ الحكم البصري الأخير على الجوال |
