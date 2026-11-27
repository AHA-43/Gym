import { useLiveQuery } from 'dexie-react-hooks';
import { EXERCISES } from '../data/exercises';
import { db } from '../db/schema';
import { ACHIEVEMENTS, isUnlocked, type Achievement, type AchievementInput } from '../logic/achievements';

const MAIN_IDS = EXERCISES.filter((e) => e.kind === 'main').map((e) => e.id);

export async function loadAchievementInput(programWeek: number): Promise<AchievementInput> {
  const [sessions, sets, machineSettingsCount, measurementsCount, habits] = await Promise.all([
    db.sessions.where('status').equals('done').toArray(),
    db.sets.toArray(),
    db.machineSettings.count(),
    db.measurements.count(),
    db.habits.toArray(),
  ]);
  const trainedOn = new Set(sessions.map((s) => s.date));
  const perfectHabitDays = habits.filter(
    (h) => (h.training || trainedOn.has(h.date)) && h.protein && (h.steps ?? 0) >= 8000 && h.water && h.sleep,
  ).length;
  return {
    doneSessions: sessions.map((s) => ({
      date: s.date,
      week: s.week,
      dayId: s.dayId,
      light: s.light,
      cardioMinutes: s.blocks.reduce((a, b) => a + (b.type === 'cardio' && b.done ? (b.minutes ?? 0) : 0), 0),
    })),
    workSets: sets.filter((s) => s.kind === 'work'),
    machineSettingsCount,
    measurementsCount,
    perfectHabitDays,
    programWeek,
    mainExerciseIds: MAIN_IDS,
  };
}

export interface AchievementState {
  input: AchievementInput;
  list: { a: Achievement; unlocked: boolean; current: number; target: number }[];
  unlocked: string[];
}

export function useAchievements(programWeek: number): AchievementState | undefined {
  return useLiveQuery(async () => {
    const input = await loadAchievementInput(programWeek);
    const list = ACHIEVEMENTS.map((a) => {
      const [current, target] = a.progress(input);
      return { a, unlocked: isUnlocked(a, input), current, target };
    });
    return { input, list, unlocked: list.filter((x) => x.unlocked).map((x) => x.a.id) };
  }, [programWeek]);
}
