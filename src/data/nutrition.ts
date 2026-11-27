/** «ملف البيت» pages 9–12: calories, macros, hand portions, meals, substitutions. */

export const NUTRITION = {
  basis:
    'محسوبة على الطول 158–159 سم، والوزن 60.3، والحرق الأساسي من الفحص، ونشاط يومي قليل مع 3–4 أيام تمرين.',
  calories: { range: '1450–1550', floorNote: 'سعرة باليوم · لا تنزلين تحت 1400' },
  macros: [
    { key: 'protein', labelAr: 'بروتين', grams: '100–110', mid: 105, note: '4 وجبات', pct: 27 },
    { key: 'carbs', labelAr: 'كارب', grams: '140–170', mid: 155, note: '~620 سعرة', pct: 42 },
    { key: 'fat', labelAr: 'دهون', grams: '45–55', mid: 50, note: '~450 سعرة', pct: 31 },
  ],
  why: {
    title: 'ليش ما ننزل كثير بالسعرات؟',
    body: 'العضل قليل أصلًا، والأكل القليل جدًا بيضيّعه ويبطّئ الحرق. نقص بسيط ومستمر أفضل.',
  },
} as const;

export const HAND_PORTIONS = {
  title: 'بدون حساب: قسّمي الوجبة بيدك',
  items: [
    { hand: 'كف يد', labelAr: 'بروتين', examples: 'دجاج، سمك، لحم، بيض، تونة' },
    { hand: 'إبهام', labelAr: 'دهون', examples: 'زيت زيتون، مكسرات، أفوكادو' },
    { hand: 'قبضة', labelAr: 'كارب', examples: 'رز، خبز بر، بطاطس، شوفان، فاكهة' },
    { hand: 'كفّين', labelAr: 'خضار', examples: 'سلطة، خضار مطبوخة، خيار، طماط' },
  ],
} as const;

export interface Meal {
  nameAr: string;
  kcal: number;
  proteinG: number;
  body: string;
}

export const MEAL_DAYS: readonly {
  id: 'training' | 'rest';
  title: string;
  intro: string;
  meals: readonly Meal[];
  total: { kcal: number; proteinG: number };
}[] = [
  {
    id: 'training',
    title: 'يوم تمرين — مثال',
    intro: 'الكميات تقريبية. بدّلي بين الأصناف من جدول البدائل.',
    meals: [
      { nameAr: 'الفطور', kcal: 310, proteinG: 22, body: '3 بيض (مسلوق أو أومليت) + شريحة خبز بر + خيار وطماط' },
      { nameAr: 'سناك', kcal: 160, proteinG: 17, body: 'زبادي يوناني لايت (170 جم) + حفنة فراولة أو توت' },
      { nameAr: 'الغداء', kcal: 465, proteinG: 31, body: '100 جم صدر دجاج مشوي + كوب رز + سلطة بملعقة صغيرة زيت زيتون' },
      { nameAr: 'قبل التمرين (ساعة إلى ساعتين)', kcal: 175, proteinG: 4, body: 'موزة + 10 حبات لوز' },
      { nameAr: 'العشاء (بعد التمرين)', kcal: 270, proteinG: 29, body: 'علبة تونة بالماء + خبز بر صغير + سلطة أو خضار' },
      { nameAr: 'مشروب', kcal: 90, proteinG: 6, body: 'قهوة بحليب قليل الدسم بدون سكر' },
    ],
    total: { kcal: 1470, proteinG: 109 },
  },
  {
    id: 'rest',
    title: 'يوم راحة — مثال',
    intro: 'نفس السعرات تقريبًا، والكارب أقل شوي.',
    meals: [
      { nameAr: 'الفطور', kcal: 390, proteinG: 25, body: '40 جم شوفان مطبوخ بكوب حليب قليل الدسم + بيضتين مسلوقة' },
      { nameAr: 'الغداء', kcal: 400, proteinG: 38, body: '150 جم سمك مشوي + بطاطس مشوية متوسطة + خضار سوتيه' },
      { nameAr: 'سناك', kcal: 185, proteinG: 12, body: 'تفاحة + 100 جم جبن قريش' },
      { nameAr: 'العشاء', kcal: 300, proteinG: 25, body: 'خبز تورتيلا صغير ملفوف بـ75 جم دجاج مشوي + خضار وصوص لايت' },
      { nameAr: 'تحلية', kcal: 170, proteinG: 8, body: '3 تمرات + كوب لبن' },
    ],
    total: { kcal: 1445, proteinG: 108 },
  },
];

export const HOME_FOOD = {
  title: 'الكبسة والأكل البيتي؟',
  body: 'عادي. صحن فيه كوب رز تقريبًا، وكف يد دجاج أو لحم، ونص الصحن سلطة. بس خففي الزيت والسمن.',
} as const;

export const SUBSTITUTIONS = {
  intro: 'بدّلي أي صنف بصنف من نفس الخانة بدون ما تتغير الحسبة كثير.',
  rows: [
    { labelAr: 'بروتين', items: '120 جم دجاج · 150 جم سمك · 100 جم لحم قليل الدهن · علبة تونة · 4 بيض · 200 جم زبادي يوناني' },
    { labelAr: 'كارب', items: 'كوب رز · كوب مكرونة مطبوخة · رغيف بر صغير · بطاطس متوسطة · 40 جم شوفان' },
    { labelAr: 'فاكهة', items: 'موزة · تفاحة · كوب فراولة · برتقالة · تمرتين' },
    { labelAr: 'دهون', items: 'ملعقة صغيرة زيت زيتون · 10 لوز · ربع أفوكادو · ملعقة زبدة فول سوداني' },
    { labelAr: 'سناك', items: 'زبادي يوناني · جبن قريش · لبن · بيضتين مسلوقة · حفنة مكسرات' },
  ],
  reduce: [
    { title: 'المشروبات المحلاة', body: 'العصيرات والمشروبات الغازية وقهوة الكراميل والموكا.' },
    { title: 'المقليات والحلويات اليومية', body: 'خليها مرة أو مرتين بالأسبوع بكمية صغيرة، بدون حرمان.' },
    { title: 'الأكل المتأخر من الملل', body: 'جهّزي سناك صحي بالبيت بدال ما تجوعين.' },
  ],
} as const;
