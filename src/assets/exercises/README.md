# صور التمارين الحقيقية

الصور من free-exercise-db (ملك عام / Unlicense). كل تمرين له مجلد باسم الـ id:

    src/assets/exercises/<id>/0.jpg   ← البداية
    src/assets/exercises/<id>/1.jpg   ← النهاية (اختيارية)

أضيفي تمرين جديد بالسكربت (ينزّل ويصغّر الصور ويكتب البيانات):

    node scripts/import-exercise.mjs <datasetId> <myId>
    node scripts/import-exercise.mjs --all        # كل ما حالته "import" في exercise-map.json

بعدها أضيفي الترجمة العربية في `src/data/exerciseInfoAr.ts`.
