# البنية

- واجهة: React 18 + TS + Vite + Tailwind، RTL. بيانات: Dexie/IndexedDB (محلي فقط).
- المحركات (`src/logic`): adaptiveEngine (قواعد)، predictiveCoachEngine (تنبؤ)، **recommendationCoordinator** (يرتّب ويحلّ التعارض ويضيف الأمان والشرح).
- `src/db/engine.ts`: يجمع التوصيات ← المنسّق ← الإخفاء/التأجيل؛ `applyRec` idempotent ويسجّل القرار في `settings.recLog`.
- `src/db/backup*.ts`، `storageHealth.ts`: النسخ والتشفير وصحة التخزين.
- `api/ai.ts`: اختياري، مغلق افتراضيًا، المفتاح في Vercel فقط.
