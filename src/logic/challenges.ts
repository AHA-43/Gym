import type { DuoName } from '../components/DuoIcon';
/** One gentle weekly challenge, rotating every calendar week. Never shames. */
import { daysBetween } from './dates';

export interface ChallengeInput {
  days: readonly { waterOk: boolean; steps: number; protein: boolean; sleep: boolean }[];
  trainingDays: number; // distinct A/B/C/D done this week
  prs: number;
}

export interface Challenge {
  id: string;
  title: string;
  emoji: string;
  icon: DuoName;
  goal: string;
  target: number;
  progress: (i: ChallengeInput) => number;
}

export const CHALLENGES: readonly Challenge[] = [
  {
    id: 'water',
    title: 'أسبوع الموية',
    emoji: '💧',
    icon: 'water',
    goal: '8 أكواب موية في 5 أيام',
    target: 5,
    progress: (i) => i.days.filter((d) => d.waterOk).length,
  },
  {
    id: 'steps',
    title: 'تحدي الخطوات',
    emoji: '🚶‍♀️',
    icon: 'sneaker',
    goal: '8000 خطوة في 4 أيام',
    target: 4,
    progress: (i) => i.days.filter((d) => d.steps >= 8000).length,
  },
  {
    id: 'protein',
    title: 'بروتين البطلة',
    emoji: '🍗',
    icon: 'protein',
    goal: 'بروتين مع كل وجبة في 5 أيام',
    target: 5,
    progress: (i) => i.days.filter((d) => d.protein).length,
  },
  {
    id: 'full-week',
    title: 'أسبوع كامل',
    emoji: '👑',
    icon: 'crown',
    goal: 'الأيام الأربعة: A و B و C والكارديو',
    target: 4,
    progress: (i) => i.trainingDays,
  },
  {
    id: 'sleep',
    title: 'النوم الذهبي',
    emoji: '😴',
    icon: 'sleep',
    goal: '7 ساعات نوم أو أكثر في 5 أيام',
    target: 5,
    progress: (i) => i.days.filter((d) => d.sleep).length,
  },
  { id: 'pr', title: 'القوة تتكلم', emoji: '🏆', icon: 'trophy', goal: 'رقم جديد واحد على الأقل', target: 1, progress: (i) => i.prs },
];

/** Same challenge all week (Sunday-based), rotating weekly from a fixed epoch. */
export function challengeFor(weekStart: string): Challenge {
  const n = Math.floor(daysBetween('2026-01-04', weekStart) / 7); // 2026-01-04 is a Sunday
  return CHALLENGES[((n % CHALLENGES.length) + CHALLENGES.length) % CHALLENGES.length]!;
}

export function challengeProgress(c: Challenge, i: ChallengeInput): { current: number; done: boolean } {
  const current = Math.min(c.target, c.progress(i));
  return { current, done: current >= c.target };
}
