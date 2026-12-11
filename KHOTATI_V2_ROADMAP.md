# خارطة طريق خطتي 2.0

> الحالة بصدق: هذي الدفعة الأولى (P0). اللي ما اتنفذ مسجّل كـ «Deferred» ومو مُدّعى.

## الوضع الحالي (baseline قبل 2.0)
- eslint نظيف، `tsc -p tsconfig.app.json` نظيف، Vitest 254/254، البناء ناجح (JS ≈ 740 KB غير مضغوط، precache 1.43 MB).
- ما تحقّقنا منه على جهاز حقيقي: Web Push، سلوك iPhone، مزوّد AI حقيقي (اختبار بمحاكاة فقط).

## الحالات
| البند | الحالة |
|---|---|
| نسخة احتياطية: استرجاع بمعاينة + معاملة واحدة + تراجع | Implemented (موجود قبل 2.0) + Verified (اختبارات e2e قديمة) |
| مركز النسخ: تاريخ آخر نسخة، تنبيه بعد 14 يوم، حالة حماية التخزين والمساحة | Implemented (Requires Real Device Testing لحماية التخزين على iOS) |
| تصدير مشفّر بكلمة سر (PBKDF2 + AES-GCM) + فك التشفير عند الاسترجاع | Implemented + Verified (اختبارات وحدة) |
| معالجة امتلاء المساحة (`isQuotaError`) | Partially Implemented (الدالة جاهزة، ما رُبطت بكل الكتابات) |
| منسّق التوصيات (أولوية: أمان > تعافي > إكمال > تقدم > تغذية > تحفيز) + حل التعارض | Implemented + Verified |
| حواجز الأمان: ألم متكرر يوقف رفع الحمل | Implemented + Verified (اختبارات وحدة) |
| شرح التوصية «ليش اقترحتي لي كذا؟» + مستوى ثقة وصفي | Implemented |
| تطبيق التوصية idempotent | Implemented (حارس مفتاح applied يوم واحد) |
| سجل القرارات المحلي (applied) | Partially Implemented (يسجّل التطبيق فقط؛ التأجيل/التجاهل Deferred) |
| Wake Lock + مؤقت راحة بالـ timestamp + استئناف الحصة | موجود مسبقًا؛ Requires Real Device Testing |
| تقسيم Workout.tsx | Deferred |
| P1: إعادة تنظيم Today / وضع Gym Focus / خيارات 15-30 دقيقة | Deferred |
| P2: Readiness، اختبارات التبديل (permutation)، تقارير | Deferred |
| P3: Nutrition 2.0، باركود، مدرّب محادثة، نهاية البرنامج | Deferred |
| P4: Apple Health/Watch، مزامنة سحابية، متعدد المستخدمين | Requires User Approval (دراسة فقط) |

## معايير القبول المتبقية
- كل بند Deferred يحتاج مرحلة مستقلة: تصميم → تنفيذ → اختبار → توثيق.
- قياس LCP/INP/CLS يحتاج جهاز حقيقي أو Lighthouse؛ لم يُقَس بعد.
