import { computeRecs, type EngineContext, type EngineData } from '../db/engine';
import type { Session, SetLog, Settings } from '../db/schema';
import type { Effort } from '../logic/progression';
import { DEFAULT_SETTINGS } from '../db/schema';
import type { DayId } from './types';

/** Test scenarios for the smart engine: fake data that is only ever read in memory, never saved. */
export interface Scenario {
  id: string;
  title: string;
  description: string;
  /** Id of the recommendation the engine should produce (prefix match). */
  expects: string;
  build: () => { data: EngineData; ctx: EngineContext };
}

const TODAY = '2026-12-14';
const NOW = Date.parse('2026-12-14T09:00:00');
const day = (n: number) => {
  const d = new Date(Date.parse(`${TODAY}T12:00:00`) - n * 86_400_000);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

let seq = 0;
function session(daysAgo: number, week: number, dayId: DayId = 'A', o: Partial<Session> = {}): Session {
  const date = day(daysAgo);
  const t = Date.parse(`${date}T10:00:00`);
  return {
    id: `sc-${++seq}`,
    date,
    dayId,
    week,
    startedAt: t,
    finishedAt: t + 3_000_000,
    status: 'done',
    light: false,
    blocks: [],
    blockIndex: 0,
    cursor: 0,
    warmupDone: true,
    ...o,
  };
}
function sets(s: Session, exerciseId: string, n: number, weight: number, reps: number, effort?: Effort): SetLog[] {
  return Array.from({ length: n }, (_, i) => ({
    id: `${s.id}-${exerciseId}-${i}`,
    sessionId: s.id,
    date: s.date,
    exerciseId,
    slotExerciseId: exerciseId,
    blockIndex: 0,
    slotIndex: 0,
    setIndex: i,
    weight,
    reps,
    effort,
    isAlternative: false,
    kind: 'work' as const,
    timestamp: s.startedAt + i * 60_000,
  }));
}
const settings = (o: Partial<Settings> = {}): Settings => ({ ...DEFAULT_SETTINGS, startDate: day(60), onboarded: true, ...o });
const base = (o: Partial<EngineData>, week: number, nextDayId = 'A'): { data: EngineData; ctx: EngineContext } => ({
  data: { settings: settings(), sessions: [], sets: [], habits: [], painTimestamps: [], machineJumps: {}, ...o },
  ctx: { today: TODAY, nowMs: NOW, week, nextDayId },
});
const weights = (kgs: number[], from = 13) => kgs.map((kg, i) => ({ date: day(from - i), weightKg: kg }));

export const SCENARIOS: readonly Scenario[] = [
  {
    id: 'plateau-easy',
    title: 'تمرين ثابت أسبوعين وجهدك مريح',
    description: 'هيب ثرست: نفس الوزن ونفس التكرارات حصتين، وكل جولة باقي فيها 2 أو أكثر.',
    expects: 'plateau:hip-thrust',
    build: () => {
      const a = session(10, 3),
        b = session(3, 4);
      return base({ sessions: [a, b], sets: [...sets(a, 'hip-thrust', 3, 40, 10, '3+'), ...sets(b, 'hip-thrust', 3, 40, 10, '3+')] }, 4);
    },
  },
  {
    id: 'plateau-hard',
    title: 'ثبات عند أقصى جهد',
    description: 'ضغط الصدر: ثلاث حصص نفس الوزن والتكرارات، وبأقصى جهد (ما باقي ولا تكرار).',
    expects: 'plateau:chest-press',
    build: () => {
      const a = session(17, 3, 'B'),
        b = session(10, 4, 'B'),
        c = session(3, 5, 'B');
      return base({ sessions: [a, b, c], sets: [a, b, c].flatMap((s) => sets(s, 'chest-press', 3, 20, 9, '0')) }, 6);
    },
  },
  {
    id: 'progress-ready',
    title: 'ترقية الوزن جاهزة',
    description: 'سحب علوي: 12/12/12 بجهد مريح وبدون ألم → ترقية +2.5 كجم.',
    expects: 'progress:lat-pulldown',
    build: () => {
      const a = session(4, 3);
      return base({ sessions: [a], sets: sets(a, 'lat-pulldown', 3, 30, 12, '3+') }, 4);
    },
  },
  {
    id: 'weight-flat-cut',
    title: 'وزن الجسم ثابت أسبوعين (تنشيف)',
    description: 'وزنك 60 كجم لأسبوعين مع تسجيل السعرات أغلب الأيام → اخفضي 150 سعرة.',
    expects: 'calories:cut-stall',
    build: () =>
      base(
        {
          settings: settings({ goal: 'cut', kcalTarget: 1700 }),
          habits: [
            ...weights([60, 60.1, 59.9, 60, 60, 60.1, 59.9, 60, 60, 59.9]),
            ...Array.from({ length: 12 }, (_, i) => ({ date: day(i), kcal: 1700 })),
          ].reduce<EngineData['habits']>((m, h) => {
            const e = m.find((x) => x.date === h.date);
            if (e) Object.assign(e, h);
            else m.push({ ...h });
            return m;
          }, []),
        },
        4,
      ),
  },
  {
    id: 'weight-flat-bulk',
    title: 'وزن الجسم ثابت أسبوعين (تضخيم)',
    description: 'هدفك تضخيم والوزن ما تحرك → ارفعي 150–200 سعرة من الكربوهيدرات.',
    expects: 'calories:bulk-up',
    build: () =>
      base(
        {
          settings: settings({ goal: 'bulk', kcalTarget: 2300 }),
          habits: Array.from({ length: 14 }, (_, i) => ({ date: day(i), kcal: 2300, ...(i % 2 === 0 || i > 8 ? { weightKg: 60 } : {}) })),
        },
        4,
      ),
  },
  {
    id: 'deload',
    title: 'تراجع في 3 تمارين',
    description: 'حجم ثلاثة تمارين نزل عن الحصة اللي قبلها → اقتراح أسبوع تخفيف الحمل.',
    expects: 'deload',
    build: () => {
      const a = session(8, 4),
        b = session(2, 5);
      const ex = ['hip-thrust', 'leg-curl', 'lat-pulldown'];
      return base({ sessions: [a, b], sets: ex.flatMap((e) => [...sets(a, e, 3, 40, 12, '1-2'), ...sets(b, e, 3, 40, 9, '0')]) }, 5);
    },
  },
  {
    id: 'legs-then-cardio',
    title: 'أرجل ثقيلة ثم كارديو',
    description: 'خلصتي أرجل قبل 12 ساعة والجاي كارديو → خليه Zone 2 خفيف.',
    expects: 'recovery',
    build: () => {
      const a = session(0, 4, 'C', { startedAt: NOW - 14 * 3_600_000, finishedAt: NOW - 12 * 3_600_000 });
      return base(
        {
          sessions: [a],
          sets: [...sets(a, 'leg-press', 3, 80, 10), ...sets(a, 'hip-thrust', 3, 50, 10), ...sets(a, 'leg-curl', 3, 25, 12)],
        },
        4,
        'D',
      );
    },
  },
  {
    id: 'volume-low',
    title: 'عضلة تحت الحد الأدنى أسبوعين',
    description: 'أسبوعين كاملين بدون أي شغل لمقدمة الفخذ → تنبيه الحجم.',
    expects: 'volume:',
    build: () => {
      const ss = [session(22, 6), session(20, 6, 'B'), session(18, 6, 'C'), session(15, 7), session(13, 7, 'B'), session(11, 7, 'C')];
      const lifts = [
        'hip-thrust',
        'leg-curl',
        'lat-pulldown',
        'chest-press',
        'triceps-pushdown',
        'seated-cable-row',
        'shoulder-press',
        'lateral-raise',
        'biceps-curl',
        'hip-abduction',
        'close-grip-pulldown',
        'ab-crunch',
      ];
      return base(
        {
          sessions: ss,
          sets: ss.flatMap((s) => lifts.flatMap((e) => sets(s, e, 3, 20, 10, '1-2'))),
          habits: [{ date: day(9), energy: 'ok' }],
        },
        8,
      );
    },
  },
];

export function runScenario(sc: Scenario) {
  const { data, ctx } = sc.build();
  return computeRecs(data, ctx);
}
