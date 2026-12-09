import type { DayId, DayTemplate, TemplateExercise } from './types';

/** «ملف النادي» pages 4, 10, 16, 22 + «ملف البيت» page 7 (weekly schedule). */
export const DAYS: Readonly<Record<DayId, DayTemplate>> = {
  A: {
    id: 'A',
    weekday: 0,
    weekdayAr: 'الأحد',
    nameAr: 'يوم الأرداف والظهر',
    focusAr: 'الأرداف · خلفية الفخذ · الظهر · الصدر · خلفية الذراع',
    exercises: [
      { exerciseId: 'hip-thrust', sets: 3, reps: [10, 12] },
      { exerciseId: 'leg-curl', sets: 3, reps: [10, 15] },
      { exerciseId: 'lat-pulldown', sets: 3, reps: [10, 12] },
      { exerciseId: 'chest-press', sets: 3, reps: [10, 12] },
      { exerciseId: 'triceps-pushdown', sets: 3, reps: [12, 15] },
    ],
    postCardio: {
      nameAr: 'مشي بميلان على السير',
      minutes: '10–15',
      noteAr: 'أو أي جهاز كارديو فاضي',
      illustration: 'treadmill',
    },
  },
  B: {
    id: 'B',
    weekday: 2,
    weekdayAr: 'الثلاثاء',
    nameAr: 'يوم الجزء العلوي',
    focusAr: 'الظهر · الصدر · الأكتاف · الذراع',
    exercises: [
      { exerciseId: 'seated-cable-row', sets: 3, reps: [10, 12] },
      { exerciseId: 'chest-press', sets: 3, reps: [10, 12] },
      { exerciseId: 'shoulder-press', sets: 3, reps: [10, 12] },
      { exerciseId: 'lateral-raise', sets: 3, reps: [12, 15] },
      { exerciseId: 'biceps-curl', sets: 3, reps: [12, 15] },
    ],
    postCardio: {
      nameAr: 'المشاية البيضاوية',
      nameEn: 'Elliptical',
      minutes: '10–15',
      noteAr: 'أو أي جهاز كارديو فاضي',
      illustration: 'elliptical',
    },
  },
  C: {
    id: 'C',
    weekday: 4,
    weekdayAr: 'الخميس',
    nameAr: 'يوم الأرداف والرجل',
    focusAr: 'الأرداف · الفخذ · جانب الأرداف · الظهر',
    exercises: [
      { exerciseId: 'leg-press', sets: 3, reps: [10, 12] },
      { exerciseId: 'hip-thrust', sets: 3, reps: [10, 12] },
      { exerciseId: 'hip-abduction', sets: 3, reps: [15, 20] },
      { exerciseId: 'leg-curl', sets: 3, reps: [10, 15] },
      { exerciseId: 'close-grip-pulldown', sets: 3, reps: [10, 12] },
    ],
    postCardio: {
      nameAr: 'مشي بميلان على السير',
      minutes: '10–15',
      noteAr: 'أو أي جهاز كارديو فاضي',
      illustration: 'treadmill',
    },
  },
  D: {
    id: 'D',
    weekday: 6,
    weekdayAr: 'السبت',
    nameAr: 'يوم الكارديو',
    focusAr: 'كارديو · بطن',
    /** Abs, 2 rounds, after the cardio. */
    exercises: [
      { exerciseId: 'ab-crunch', sets: 2, reps: [12, 15] },
      { exerciseId: 'pallof-press', sets: 2, reps: [10, 10] },
    ],
  },
};

/** Optional arm work before Saturday cardio, from week 9 (gym file p.22). */
export const SATURDAY_ARMS: readonly TemplateExercise[] = [
  { exerciseId: 'lateral-raise', sets: 3, reps: [12, 15] },
  { exerciseId: 'cable-curl', sets: 3, reps: [12, 15] },
  { exerciseId: 'triceps-pushdown', sets: 3, reps: [12, 15] },
  { exerciseId: 'close-grip-pulldown', sets: 3, reps: [10, 12] },
];

export const SATURDAY_ARMS_FROM_WEEK = 9;

export const WEEKDAYS_AR = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'] as const;

/** Weekdays in display order: the week starts on Monday (Mon…Sun). */
export const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0] as const;

/** Weekday (0=Sun) → day id, or null for rest days (Mon/Wed/Fri: «راحة + مشي»). */
export function dayIdForWeekday(weekday: number): DayId | null {
  switch (weekday) {
    case 0:
      return 'A';
    case 2:
      return 'B';
    case 4:
      return 'C';
    case 6:
      return 'D';
    default:
      return null;
  }
}

/** «شكل كل حصة (50–60 دقيقة)» — home file p.7. */
export const SESSION_SHAPE = [
  { labelAr: 'إحماء', minutes: '5–8' },
  { labelAr: '5 تمارين', minutes: '30–40' },
  { labelAr: 'كارديو', minutes: '10–15' },
  { labelAr: 'تمدد', minutes: '5' },
] as const;
export const SESSION_TOTAL_MINUTES = '50–60';
