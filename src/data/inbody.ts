/** «ملف البيت» pages 3–5: InBody result, interpretation, goals. */

export const INBODY_SCAN = {
  dateIso: '2026-10-31',
  dateAr: '31 أكتوبر 2026',
  age: 26,
  weightKg: 60.3,
  heightNote:
    'الأرقام فوق من فحص سجّل الطول 163 سم، والصحيح 158–159 سم. فهي تقريبية: الدهون غالبًا أعلى شوي والعضل أقل. أعيدي الفحص في أول أسبوع بالطول الصحيح، واعتمديه نقطة البداية.',
  metrics: [
    { key: 'fatPct', labelAr: 'نسبة الدهون', value: '40.5', unit: '%', status: 'عالية', normal: 'الطبيعي 18–28%' },
    { key: 'fatMass', labelAr: 'كتلة الدهون', value: '24.4', unit: 'كجم', status: 'عالية', normal: 'الطبيعي 11.2–17.9 كجم' },
    { key: 'muscle', labelAr: 'كتلة العضل', value: '19.2', unit: 'كجم', status: 'أقل من الطبيعي', normal: 'الطبيعي تقريبًا 21.5–26 كجم' },
    { key: 'visceral', labelAr: 'الدهون الحشوية', value: '13', unit: 'مستوى', status: 'مرتفعة', normal: 'المطلوب أقل من 10' },
    { key: 'whr', labelAr: 'نسبة الخصر للورك', value: '0.93', unit: '', status: 'مرتفعة', normal: 'الطبيعي 0.75–0.85' },
    { key: 'weight', labelAr: 'الوزن', value: '60.3', unit: 'كجم', status: 'طبيعي', normal: 'الطبيعي 47.4–64.2 كجم' },
  ],
  summary: 'الوزن طبيعي، لكن الدهون عالية والعضل قليل. يعني المشكلة مو بالوزن، بالتركيبة.',
  muscleDistribution: [
    { labelAr: 'الذراعين', sub: 'يمين / يسار', value: '78% / 79%', status: 'أقل' },
    { labelAr: 'الجذع', sub: 'البطن والظهر', value: '88%', status: 'أقل' },
    { labelAr: 'الرجلين', sub: 'يمين / يسار', value: '87% / 86%', status: 'أقل' },
  ],
  fatDistribution: [
    { labelAr: 'الذراعين', sub: 'يمين / يسار', value: '197% / 194%', status: 'عالية' },
    { labelAr: 'الجذع (البطن)', sub: '12.1 كجم', value: '231%', status: 'الأعلى' },
    { labelAr: 'الرجلين', sub: 'يمين / يسار', value: '158% / 157%', status: 'طبيعية' },
  ],
  score: { labelAr: 'InBody Score', value: '61 / 100', note: 'يتحسن مع العضل' },
  bmr: { labelAr: 'الحرق الأساسي', sub: 'BMR', value: '1146 سعرة', note: 'يرتفع مع العضل' },
  conclusion:
    'أكثر الدهون في البطن والذراعين، وهذا يطابق اللي تحسّين فيه. والعضل قليل بكل الجسم. عشان كذا الخطة تركز على بناء العضل بكل الجسم، مع نزول الدهون بالأكل والحركة اليومية.',
} as const;

/** Numeric baseline used to prefill the first InBody entry (marked approximate). */
export const INBODY_BASELINE = {
  dateIso: '2026-10-31',
  weightKg: 60.3,
  fatPct: 40.5,
  muscleKg: 19.2,
  visceral: 13,
} as const;

export const GOALS = {
  intro: 'أرقام تقديرية واقعية لو التزمتي بالخطة. النتيجة تختلف من شخص لشخص.',
  rows: [
    { labelAr: 'نسبة الدهون', now: '40.5%', w6: '38.5–39.5%', w12: '36–38%' },
    { labelAr: 'كتلة الدهون', now: '24.4 كجم', w6: '22.5–23.5', w12: '20.5–22' },
    { labelAr: 'كتلة العضل', now: '19.2 كجم', w6: '19.2–19.7', w12: '19.7–20.4' },
    { labelAr: 'الدهون الحشوية', now: '13', w6: '12–13', w12: '10–12' },
    { labelAr: 'محيط الخصر', now: '—', w6: '−1.5 إلى −3 سم', w12: '−3 إلى −6 سم' },
    { labelAr: 'الوزن', now: '60.3 كجم', w6: '58.5–59.5', w12: '57–59' },
  ],
  notes: [
    {
      title: 'ليش الوزن ما ينزل كثير؟',
      body: 'لأن الدهون تنزل والعضل يزيد بنفس الوقت. عشان كذا نتابع نسبة الدهون والخصر، مو الميزان.',
    },
    {
      title: 'الهدف البعيد',
      body: 'الجهاز اقترح −11.6 كجم دهون و+7.1 كجم عضل. هذا هدف سنة إلى سنتين، و12 أسبوع هي المرحلة الأولى منه.',
    },
    {
      title: 'متى يبان الفرق؟',
      body: 'الإحساس بالقوة والنشاط من أول 3–4 أسابيع. الفرق في الملابس والخصر بعد 6–8 أسابيع. والفرق الواضح بالصور بعد 12 أسبوع.',
    },
  ],
} as const;

/** InBody check weeks (home file: «فحص InBody في أسبوع 1 و6 و12»). */
export const INBODY_WEEKS = [1, 6, 12] as const;

/** «شروط الفحص» — home file p.14. */
export const INBODY_CONDITIONS = [
  'نفس الجهاز',
  'الطول 158–159 سم',
  'الصبح في يوم راحة',
  'بدون أكل 3–4 ساعات',
  'بدون قهوة',
  'بعد ما تروحين الحمام',
  'مو أيام الدورة',
] as const;
