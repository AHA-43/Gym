import { DAYS } from '../data/days';
import { getExercise } from '../data/exercises';
import { HOME_EXERCISES, HOME_WORKOUTS } from '../data/home';
import type { DayId } from '../data/types';
import type { EmergencyPlan } from '../../api/_lib/aiSchemas';
import { normalizeAr } from './mealParser';
import { homePrescription } from './home';

export interface EmergencyContext {
  week: number;
  /** The session she would have done. */
  nextDayId: DayId;
}

export interface ParsedSituation {
  minutes: number;
  noEquipment: boolean;
  travel: boolean;
}

export function parseSituation(text: string): ParsedSituation {
  const t = normalizeAr(text);
  let minutes = 40;
  const m = /(\d+)\s*(?:دقيقه|دقايق|دقائق|د\b|min)/.exec(t);
  if (m) minutes = Number(m[1]);
  else if (/نص ساعه|نصف ساعه/.test(t)) minutes = 30;
  else if (/ربع ساعه/.test(t)) minutes = 15;
  else if (/ساعتين/.test(t)) minutes = 60;
  else if (/ساعه/.test(t)) minutes = 60;
  const noEquipment = /بدون (?:اجهزه|معدات|ادوات)|ما (?:في|فيه) (?:اجهزه|معدات)|بيت|فندق|غرفه|سفر|مسافره|برا|بره|حديقه/.test(t);
  return { minutes: Math.min(120, Math.max(5, minutes)), noEquipment, travel: /سفر|مسافره|فندق/.test(t) };
}

/** Offline plan: bodyweight when there is no gear, otherwise a short version of today's session. */
export function localEmergencyPlan(text: string, ctx: EmergencyContext): EmergencyPlan {
  const s = parseSituation(text);
  if (s.noEquipment) {
    const w =
      ctx.nextDayId === 'B'
        ? HOME_WORKOUTS.find((x) => x.id === 'upper')!
        : ctx.nextDayId === 'D' || s.minutes <= 20
          ? HOME_WORKOUTS.find((x) => x.id === 'quick')!
          : HOME_WORKOUTS.find((x) => x.id === 'legs')!;
    const perEx = s.minutes >= 30 ? 6 : 4;
    const n = Math.max(2, Math.min(w.exerciseIds.length, Math.floor((s.minutes - 4) / perEx)));
    const items = w.exerciseIds.slice(0, n).map((id) => {
      const ex = HOME_EXERCISES[id]!;
      const rx = homePrescription(ex, ctx.week);
      return {
        nameAr: ex.nameAr,
        sets: rx.sets,
        repsAr: ex.mode === 'hold' ? `${rx.target[0]}–${rx.target[1]} ثانية` : `${rx.target[0]}–${rx.target[1]}`,
        noteAr: ex.perSide ? 'لكل جهة' : undefined,
      };
    });
    return {
      titleAr: `${w.nameAr} بدون أجهزة`,
      minutes: s.minutes,
      items,
      tipAr: 'حصة مؤقتة. ما تغيّر جدولك الأساسي ولا تُحسب من أيام التمرين.',
    };
  }
  const day = DAYS[ctx.nextDayId];
  const order = day.exercises.filter((e) => getExercise(e.exerciseId).compound);
  const rest = day.exercises.filter((e) => !getExercise(e.exerciseId).compound);
  const pool = [...order, ...rest];
  const perEx = s.minutes <= 25 ? 4 : 6;
  const n = Math.max(2, Math.min(pool.length, Math.floor((s.minutes - 5) / perEx)));
  const sets = s.minutes <= 25 ? 2 : 3;
  const items = pool
    .slice(0, n)
    .map((e) => ({ nameAr: getExercise(e.exerciseId).nameAr, sets, repsAr: `${e.reps[0]}–${e.reps[1]}`, noteAr: 'بنفس أوزانك المعتادة' }));
  return {
    titleAr: `نسخة ${s.minutes} دقيقة من ${day.nameAr}`,
    minutes: s.minutes,
    items,
    tipAr: 'أهم التمارين أول شي، وتخطّي الباقي بدون ذنب. هالحصة ما تغيّر جدولك الأساسي.',
  };
}
