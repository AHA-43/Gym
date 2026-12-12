import type { IllustrationKey, RepRange } from './types';

/**
 * «تمرين البيت»: bodyweight sessions for days she can't make it to the gym.
 * NOT from the PDFs (the home file covers nutrition, InBody and goals only), so
 * everything here is added coach content. Kept deliberately gentle and beginner-safe.
 */
export interface HomeExercise {
  id: string;
  nameAr: string;
  nameEn: string;
  muscles: string;
  /** 'reps' = repetitions, 'hold' = seconds. */
  mode: 'reps' | 'hold';
  /** Phase-1 target: reps range, or [secs, secs] for holds. */
  base: RepRange;
  /** Count each side separately. */
  perSide?: boolean;
  equipment: 'none' | 'chair';
  steps: readonly [string, string, string];
  caution: string;
  easier: string;
  harder: string;
  illustration: IllustrationKey;
}

export const HOME_EXERCISES: Readonly<Record<string, HomeExercise>> = {
  'glute-bridge': {
    id: 'glute-bridge',
    nameAr: 'جسر الأرداف',
    nameEn: 'Glute Bridge',
    muscles: 'الأرداف · خلفية الفخذ',
    mode: 'reps',
    base: [10, 12],
    equipment: 'none',
    steps: [
      'استلقي على ظهرك، الركب مثنية والقدمين ثابتة على الأرض بعرض الحوض.',
      'ارفعي الحوض بعصر الأرداف لين يصير جسمك خط مستقيم من الكتف للركبة.',
      'ثبّتي ثانية فوق، وانزلي ببطء بدون ما ترتاح الأرداف على الأرض.',
    ],
    caution: 'لا تقوسين أسفل الظهر. الدفع من الكعب والأرداف، مو من الظهر.',
    easier: 'ارفعي أقل وثبّتي ثانية.',
    harder: 'جسر برجل وحدة (بالتناوب)، أو ثبّتي 3 ثواني فوق.',
    illustration: 'home-glute-bridge',
  },
  'chair-squat': {
    id: 'chair-squat',
    nameAr: 'سكوات للكرسي',
    nameEn: 'Chair Squat',
    muscles: 'الأرداف · الفخذ',
    mode: 'reps',
    base: [10, 12],
    equipment: 'chair',
    steps: [
      'قفي قدام الكرسي، القدمين بعرض الكتف والأصابع شوي للخارج.',
      'ادفعي الحوض للخلف كأنك بتجلسين، والصدر مرفوع والذراعين قدامك.',
      'المسي الكرسي بخفة وقومي من الكعبين، وشدّي الأرداف فوق.',
    ],
    caution: 'الركبة تتبع اتجاه الأصابع وما تنحني للداخل. لو حسيتي ألم بالركبة وقفي.',
    easier: 'اجلسي واقفي بدون ما تنزلين كامل، أو ارفعي الكرسي بمخدة.',
    harder: 'انزلي ببطء 3 ثواني، أو المسي الكرسي بدون ما تجلسين.',
    illustration: 'home-squat',
  },
  'reverse-lunge': {
    id: 'reverse-lunge',
    nameAr: 'لانج للخلف',
    nameEn: 'Reverse Lunge',
    muscles: 'الأرداف · الفخذ',
    mode: 'reps',
    base: [8, 10],
    perSide: true,
    equipment: 'none',
    steps: [
      'قفي معتدلة والذراعين قدامك. ارجعي بخطوة كبيرة للخلف بقدم وحدة.',
      'انزلي لين تصير الركبتين تقريبًا زاوية قائمة، والجذع مستقيم.',
      'ادفعي بالقدم الأمامية ورجعي للوقوف، وبدّلي الجهة.',
    ],
    caution: 'الركبة الأمامية فوق الكاحل مو قدامه بكثير. ممكن تمسكين كرسي للتوازن.',
    easier: 'انزلي نصف النزول وامسكي كرسي.',
    harder: 'ثبّتي ثانيتين تحت قبل ما تقومين.',
    illustration: 'home-lunge',
  },
  'side-leg-raise': {
    id: 'side-leg-raise',
    nameAr: 'رفع الرجل جانبًا',
    nameEn: 'Standing Side Leg Raise',
    muscles: 'جانب الأرداف',
    mode: 'reps',
    base: [12, 15],
    perSide: true,
    equipment: 'chair',
    steps: [
      'قفي معتدلة وامسكي ظهر الكرسي بيد، والرجل الثانية ثابتة.',
      'ارفعي الرجل للجنب ببطء وكعبها لتحت، من غير ما يميل جسمك.',
      'انزلي ببطء بدون ما تتأرجحين، وكرري ثم بدّلي الجهة.',
    ],
    caution: 'ارفعي لين تحسين الشد بجانب الأرداف، مو أعلى. لا تميلين الجذع.',
    easier: 'ارفعي أقل ونزّلي ببطء.',
    harder: 'ثبّتي ثانيتين فوق كل تكرار.',
    illustration: 'home-leg-raise',
  },
  'donkey-kick': {
    id: 'donkey-kick',
    nameAr: 'رفسة الحمار',
    nameEn: 'Donkey Kick',
    muscles: 'الأرداف',
    mode: 'reps',
    base: [10, 12],
    perSide: true,
    equipment: 'none',
    steps: [
      'على أربع: اليدين تحت الكتف والركب تحت الحوض، وظهرك مستقيم.',
      'ارفعي رجل مثنية للخلف والسما كأن كعبك يدفع السقف، واعصري الأرداف.',
      'ارجعي ببطء من غير ما تلمسين الأرض بالركبة، وكرري ثم بدّلي.',
    ],
    caution: 'لا تقوسين أسفل الظهر ولا تدورين الحوض. الحركة صغيرة ومسيطر عليها.',
    easier: 'ارفعي أقل. ضعي مخدة تحت الركبة لو تألمك.',
    harder: 'ثبّتي ثانيتين فوق.',
    illustration: 'home-donkey-kick',
  },
  'incline-pushup': {
    id: 'incline-pushup',
    nameAr: 'ضغط مائل على الكرسي',
    nameEn: 'Incline Push-up',
    muscles: 'الصدر · الكتف · خلفية الذراع',
    mode: 'reps',
    base: [8, 10],
    equipment: 'chair',
    steps: [
      'ضعي يديك على مقعد كرسي ثابت بعرض أوسع من الكتف شوي، والجسم خط مستقيم.',
      'انزلي بالصدر ناحية الكرسي والمرفقين بزاوية للخلف (مو مفتوحة للجنب).',
      'ادفعي الكرسي لين تفردين اليدين، مع شد البطن.',
    ],
    caution: 'الكرسي يكون ثابت وعلى سجادة ما تنزلق. لا ترخين الحوض. لو تألم الكتف خففي النزول.',
    easier: 'ضغط على الحائط (قفي بعيدة عنه بخطوة).',
    harder: 'استخدمي سطح أوطى (درج أو أريكة قصيرة).',
    illustration: 'home-pushup',
  },
  'bird-dog': {
    id: 'bird-dog',
    nameAr: 'الطائر والكلب',
    nameEn: 'Bird Dog',
    muscles: 'الظهر · البطن · الأرداف',
    mode: 'reps',
    base: [8, 10],
    perSide: true,
    equipment: 'none',
    steps: [
      'على أربع، ظهرك مستقيم وبطنك مشدود.',
      'مدّي يد للأمام ورجل من الجهة المعاكسة للخلف في نفس الوقت.',
      'ثبّتي ثانية بدون ما يميل حوضك، وارجعي ببطء وبدّلي.',
    ],
    caution: 'الحوض يبقى مستقيم مثل كأس ماي فوق ظهرك. ارفعي الرجل لمستوى الحوض بس.',
    easier: 'مدّي رجل بس أو يد بس.',
    harder: 'ثبّتي 3 ثواني، وقرّبي المرفق من الركبة تحت الجسم ثم مدّي.',
    illustration: 'home-bird-dog',
  },
  'dead-bug': {
    id: 'dead-bug',
    nameAr: 'الحشرة الميتة',
    nameEn: 'Dead Bug',
    muscles: 'البطن العميقة',
    mode: 'reps',
    base: [8, 10],
    perSide: true,
    equipment: 'none',
    steps: [
      'استلقي على ظهرك، الذراعين للسقف والركبتين مثنية فوق الحوض.',
      'نزّلي يد للخلف ورجل من الجهة المعاكسة للأمام ببطء، وأسفل ظهرك لاصق بالأرض.',
      'ارجعي وبدّلي. لو انقطع التصاق الظهر، قلّلي المدى.',
    ],
    caution: 'أسفل الظهر يبقى لاصق بالأرض. تنفسي ولا تحبسين نفسك.',
    easier: 'حرّكي الرجل بس بدون اليد.',
    harder: 'أبطأ، ومدّي الرجل أبعد.',
    illustration: 'home-dead-bug',
  },
  superman: {
    id: 'superman',
    nameAr: 'سوبرمان',
    nameEn: 'Superman',
    muscles: 'أسفل الظهر · الأرداف',
    mode: 'reps',
    base: [8, 10],
    equipment: 'none',
    steps: [
      'استلقي على بطنك والذراعين ممدودة قدامك.',
      'ارفعي الذراعين والصدر والرجلين شوي عن الأرض وعيونك للأرض.',
      'ثبّتي ثانيتين وانزلي ببطء.',
    ],
    caution: 'ارفعي شوي بس، مو لأعلى حد. لو تألمك الظهر ارفعي الذراعين والصدر بس أو الرجلين بس.',
    easier: 'ارفعي الذراعين والصدر بس.',
    harder: 'ثبّتي 4 ثواني.',
    illustration: 'home-superman',
  },
  'knee-plank': {
    id: 'knee-plank',
    nameAr: 'بلانك على الركبتين',
    nameEn: 'Knee Plank',
    muscles: 'البطن · الكتف',
    mode: 'hold',
    base: [20, 20],
    equipment: 'none',
    steps: [
      'على الساعدين والركبتين، المرفقين تحت الكتف.',
      'خط مستقيم من الركبتين للرأس، والبطن مشدود والأرداف ما ترتفع.',
      'ثبّتي وتنفسي عادي للوقت المحدد.',
    ],
    caution: 'لا ينزل الحوض ولا ترفعينه. توقفي لو حسيتي ألم بأسفل الظهر.',
    easier: 'قصّري الوقت وارتاحي بينها.',
    harder: 'بلانك على الأصابع بدل الركبتين.',
    illustration: 'home-plank',
  },
};

export interface HomeWorkout {
  id: 'legs' | 'upper' | 'quick';
  nameAr: string;
  focusAr: string;
  exerciseIds: readonly string[];
}

export const HOME_WORKOUTS: readonly HomeWorkout[] = [
  {
    id: 'legs',
    nameAr: 'أرداف ورجل',
    focusAr: 'الأرداف · الفخذ · جانب الأرداف',
    exerciseIds: ['glute-bridge', 'chair-squat', 'reverse-lunge', 'donkey-kick', 'side-leg-raise'],
  },
  {
    id: 'upper',
    nameAr: 'علوي وبطن',
    focusAr: 'الصدر · الظهر · البطن',
    exerciseIds: ['incline-pushup', 'bird-dog', 'dead-bug', 'superman', 'knee-plank'],
  },
  {
    id: 'quick',
    nameAr: 'جسم كامل سريع',
    focusAr: 'من كل شي شوي',
    exerciseIds: ['glute-bridge', 'chair-squat', 'incline-pushup', 'bird-dog', 'knee-plank'],
  },
];

export const HOME_NOTES = {
  intro: 'ما قدرتي تروحين النادي؟ تمرين البيت يحافظ على عادتك — بدون أجهزة، وبدون ما يأثر على برنامج النادي.',
  gear: 'تحتاجين: سجادة أو بطانية، وكرسي ثابت (لبعض التمارين). مو لازم أي أدوات ثانية.',
  disclaimer: 'هذي التمارين ما هي من ملفات البرنامج، أضفناها كبديل خفيف لأيام البيت. لو عندك ألم أو إصابة، استشيري مختصة.',
} as const;

export const findHomeExercise = (id: string): HomeExercise => {
  const e = HOME_EXERCISES[id];
  if (!e) throw new Error(`Unknown home exercise: ${id}`);
  return e;
};
