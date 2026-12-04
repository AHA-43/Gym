/** Implementation intention (Gollwitzer): «لو [موقف] أسوي [فعل] في [مكان وقت]» — far likelier to happen than a bare goal. */

export interface IfThenPlan {
  cue: CueId;
  place: 'gym' | 'home';
  /** 0–23: when she plans to start. */
  hour: number;
}

export type CueId = 'after-work' | 'after-coffee' | 'after-prayer' | 'after-wake' | 'after-class';

export const CUES: readonly { id: CueId; label: string; if: string }[] = [
  { id: 'after-work', label: 'بعد الدوام', if: 'خلصت دوامي' },
  { id: 'after-coffee', label: 'بعد القهوة', if: 'شربت قهوتي' },
  { id: 'after-prayer', label: 'بعد الصلاة', if: 'صليت' },
  { id: 'after-wake', label: 'أول ما أصحى', if: 'صحيت' },
  { id: 'after-class', label: 'بعد المحاضرات', if: 'خلصت محاضراتي' },
];

export const PLACES: readonly { id: IfThenPlan['place']; label: string; then: string }[] = [
  { id: 'gym', label: 'النادي', then: 'أروح النادي' },
  { id: 'home', label: 'البيت', then: 'أتمرن في البيت' },
];

export function hourAr(h: number): string {
  const suffix = h < 12 ? 'ص' : 'م';
  const n = h % 12 === 0 ? 12 : h % 12;
  return `${n} ${suffix}`;
}

/** «لو خلصت دوامي، أروح النادي الساعة 5 م» */
export function planSentence(p: IfThenPlan): string {
  const cue = CUES.find((c) => c.id === p.cue) ?? CUES[0]!;
  const place = PLACES.find((x) => x.id === p.place) ?? PLACES[0]!;
  return `لو ${cue.if}، ${place.then} الساعة ${hourAr(p.hour)}`;
}

export function defaultPlan(): IfThenPlan {
  return { cue: 'after-work', place: 'gym', hour: 17 };
}
