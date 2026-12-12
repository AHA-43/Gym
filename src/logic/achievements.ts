/**
 * Achievements (ethical motivation): celebrate effort, consistency, learning and
 * listening to your body. Never punish, never streak-shame. All computed from data.
 */

import { pickComparison } from './compare';

export type AchievementIcon = 'star' | 'heart' | 'trophy' | 'lift' | 'check' | 'ruler' | 'steps' | 'feather' | 'settings' | 'habits';

export interface AchievementInput {
  doneSessions: readonly { date: string; week: number; dayId: string; light: boolean; cardioMinutes: number }[];
  workSets: readonly { exerciseId: string; isPR?: boolean; honestyExtra?: number; weight: number; reps: number }[];
  machineSettingsCount: number;
  measurementsCount: number;
  perfectHabitDays: number;
  programWeek: number;
  mainExerciseIds: readonly string[];
}

export interface Achievement {
  id: string;
  title: string;
  body: string;
  icon: AchievementIcon;
  /** [current, target] */
  progress: (i: AchievementInput) => [number, number];
}

const count = (n: number, target: number): [number, number] => [Math.min(n, target), target];

function fullWeeks(i: AchievementInput): number {
  const byWeek = new Map<number, Set<string>>();
  for (const s of i.doneSessions) byWeek.set(s.week, (byWeek.get(s.week) ?? new Set()).add(s.dayId));
  return [...byWeek.values()].filter((d) => ['A', 'B', 'C', 'D'].every((x) => d.has(x))).length;
}

function bestCardioWeek(i: AchievementInput): number {
  const byWeek = new Map<number, number>();
  for (const s of i.doneSessions) byWeek.set(s.week, (byWeek.get(s.week) ?? 0) + s.cardioMinutes);
  return Math.max(0, ...byWeek.values());
}

export function totalVolume(sets: AchievementInput['workSets']): number {
  return Math.round(sets.reduce((a, s) => a + s.weight * s.reps, 0));
}

export const ACHIEVEMENTS: readonly Achievement[] = [
  {
    id: 'first-step',
    title: 'أول خطوة',
    body: 'خلصتي أول حصة. البداية هي أصعب شي!',
    icon: 'star',
    progress: (i) => count(i.doneSessions.length, 1),
  },
  { id: 'three', title: 'ثلاث حصص', body: 'ثلاث حصص — العادة بدت تتكوّن.', icon: 'check', progress: (i) => count(i.doneSessions.length, 3) },
  {
    id: 'full-week',
    title: 'أسبوع كامل',
    body: 'كل أيام الأسبوع: أرداف، علوي، رجل، وكارديو.',
    icon: 'trophy',
    progress: (i) => count(fullWeeks(i), 1),
  },
  { id: 'ten', title: '10 حصص', body: 'عشر حصص! جسمك يشكرك.', icon: 'lift', progress: (i) => count(i.doneSessions.length, 10) },
  {
    id: 'first-pr',
    title: 'أول رقم جديد',
    body: 'رفعتي أكثر من أي مرة قبل. قوتك تزيد!',
    icon: 'trophy',
    progress: (i) => count(i.workSets.filter((s) => s.isPR).length, 1),
  },
  {
    id: 'ten-prs',
    title: '10 أرقام جديدة',
    body: 'عشرة أرقام قياسية. أنتِ أقوى مما تتوقعين.',
    icon: 'trophy',
    progress: (i) => count(i.workSets.filter((s) => s.isPR).length, 10),
  },
  {
    id: 'explorer',
    title: 'جربتي كل الأجهزة',
    body: 'كل أجهزة البرنامج صارت صديقتك.',
    icon: 'star',
    progress: (i) => {
      const tried = new Set(i.workSets.map((s) => s.exerciseId));
      return count(i.mainExerciseIds.filter((id) => tried.has(id)).length, i.mainExerciseIds.length);
    },
  },
  {
    id: 'organized',
    title: 'منظّمة',
    body: 'حفظتي إعدادات 3 أجهزة — ما عاد تحتاجين تتذكرين.',
    icon: 'settings',
    progress: (i) => count(i.machineSettingsCount, 3),
  },
  {
    id: 'honest',
    title: 'اختبار الصراحة',
    body: 'سويتي اختبار كل أسبوعين. الحين وزنك مضبوط.',
    icon: 'check',
    progress: (i) => count(i.workSets.filter((s) => s.honestyExtra !== undefined).length, 1),
  },
  {
    id: 'listen',
    title: 'سمعتي جسمك',
    body: 'اخترتي يوم خفيف بدل ما توقفين. هذا ذكاء مو ضعف.',
    icon: 'feather',
    progress: (i) => count(i.doneSessions.filter((s) => s.light).length, 1),
  },
  {
    id: 'cardio-150',
    title: '150 دقيقة كارديو',
    body: 'وصلتي هدف الكارديو بأسبوع واحد. قلبك مبسوط.',
    icon: 'heart',
    progress: (i) => count(bestCardioWeek(i), 150),
  },
  {
    id: 'measured',
    title: 'بالمتر مو بالميزان',
    body: 'سجلتي أول قياس للخصر.',
    icon: 'ruler',
    progress: (i) => count(i.measurementsCount, 1),
  },
  {
    id: 'perfect-day',
    title: 'يوم مثالي',
    body: 'كل عادات اليوم: تمرين، بروتين، خطوات، موية، ونوم.',
    icon: 'habits',
    progress: (i) => count(i.perfectHabitDays, 1),
  },
  {
    id: 'phase-1',
    title: 'خلصتي التأسيس',
    body: 'أول 4 أسابيع وراك. الحين وقت البناء!',
    icon: 'star',
    progress: (i) => count(i.programWeek >= 5 && i.doneSessions.length >= 6 ? 1 : 0, 1),
  },
  {
    id: 'tonnage',
    title: 'رفعتي وزن جمل',
    body: 'مجموع اللي رفعتيه تعدّى 600 كجم — وزن جمل!',
    icon: 'lift',
    progress: (i) => count(totalVolume(i.workSets), 600),
  },
];

export function isUnlocked(a: Achievement, i: AchievementInput): boolean {
  const [c, t] = a.progress(i);
  return c >= t;
}

export function unlockedIds(i: AchievementInput): string[] {
  return ACHIEVEMENTS.filter((a) => isUnlocked(a, i)).map((a) => a.id);
}

/** Fun, motivating comparison for total kg lifted in a session (no history: closest rung). */
export function volumeComparison(kg: number): string | null {
  return pickComparison(kg, [], 0)?.text ?? null;
}

/** Encouraging lines, rotated by day (Saudi dialect, feminine, no guilt). */
export const DAILY_LINES = [
  'كل جولة تسوينها تبني نسخة أقوى منك.',
  'مو لازم تكونين مثالية، لازم بس تكملين.',
  'جسمك يسمعك — كلميه بلطف ودرّبيه بثقة.',
  'خطوة صغيرة اليوم = فرق كبير بعد 12 أسبوع.',
  'القوة مو بس عضل، القوة إنك جيتي.',
  'افتخري بنفسك، أنتِ تسوين شي عشانك.',
  'اليوم أحسن يوم تبدين فيه — أو تكملين فيه.',
] as const;

export const SET_CHEERS = ['ممتازة! 💪', 'قوية!', 'كذا الشغل!', 'جولة ورا جولة ✓', 'أداء حلو!', 'كمّلي كذا!', 'فخورين فيك!'] as const;

export function pick<T>(list: readonly T[], seed: number): T {
  return list[Math.abs(Math.floor(seed)) % list.length]!;
}

export function greeting(hour: number, name?: string): string {
  const base = hour >= 4 && hour < 12 ? 'صباح الخير' : hour < 17 && hour >= 12 ? 'هلا والله' : 'مساء الخير';
  return name ? `${base} يا ${name}` : base;
}

/** Shown during rest: breathing + encouragement. */
export const REST_LINES = [
  'خذي نفس عميق من الأنف، وطلّعيه على مهل.',
  'اشربي رشفة موية 💧',
  'أداءك حلو — الجولة الجاية بنفس الهدوء.',
  'رخّي كتوفك، وخلّي الراحة تسوي شغلها.',
  'كل جولة تخلصينها تحسب لك.',
] as const;
