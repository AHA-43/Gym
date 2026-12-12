import type { Rec, RecKind } from './adaptiveEngine';

/** Priority: Safety > Recovery > Ability to finish > Progression > Nutrition > Motivation. */
export type Domain = NonNullable<Rec['domain']>;
export const DOMAIN_RANK: Record<Domain, number> = {
  safety: 600,
  recovery: 500,
  finish: 400,
  progression: 300,
  nutrition: 200,
  motivation: 100,
};

const KIND_DOMAIN: Record<RecKind, Domain> = {
  recovery: 'recovery',
  deload: 'recovery',
  mobility: 'recovery',
  progress: 'progression',
  plateau: 'progression',
  volume: 'progression',
  sfr: 'progression',
  forecast: 'progression',
  pattern: 'progression',
  calories: 'nutrition',
};

const WHY: Partial<Record<RecKind, string>> = {
  progress: 'بنيناها على آخر حصصك لهالتمرين: لما تكملين المدى بجهد مريح نرفع شوي.',
  plateau: 'الوزن والتكرارات ما تحركوا في آخر حصص — هذا تقدير من سجلك مو حكم.',
  calories: 'من اتجاه وزنك وعدد أيام تسجيل السعرات في آخر أسبوعين.',
  deload: 'من علامات الإجهاد المسجلة (طاقة منخفضة / ألم) وتراجع الحجم.',
  recovery: 'من المسافة بين حصصك وحجم الأرجل والكارديو الأسبوعي.',
  volume: 'من عدد الجولات الأسبوعية لكل عضلة مقارنة بالهدف.',
  mobility: 'تذكير بناءً على آخر مرة سجلتي فيها إطالة.',
  sfr: 'نسبة المكسب لتعب التمرين من سجلك — تقدير شخصي مو علمي قاطع.',
  forecast: 'استقراء من اتجاه حصصك الأخيرة — توقع تقريبي مو مؤكد.',
  pattern: 'ارتباط لقيناه في بياناتك — مو دليل سببية.',
};

export interface CoordinatorInput {
  /** Pain events per exercise within the last 14 days. */
  painByExercise?: Record<string, number>;
  /** Total pain events within the last 7 days. */
  pain7?: number;
}

export const PAIN_EXERCISE_LIMIT = 2;
export const PAIN_WEEK_LIMIT = 3;

const isProgressionAction = (r: Rec) => r.action.type === 'weight' || r.action.type === 'extra-set';

function confidenceOf(r: Rec): Rec['confidence'] {
  if (r.kind === 'pattern' || r.kind === 'forecast' || r.kind === 'sfr') return 'low';
  if (r.kind === 'plateau' || r.kind === 'calories') return 'medium';
  return 'medium';
}

/** Resolve conflicts, add safety recs, order by domain, and make every rec explainable. Pure. */
export function coordinate(recs: Rec[], input: CoordinatorInput = {}): Rec[] {
  const out: Rec[] = [];
  const painEx = Object.entries(input.painByExercise ?? {})
    .filter(([, n]) => n >= PAIN_EXERCISE_LIMIT)
    .map(([id]) => id);
  const painOverall = (input.pain7 ?? 0) >= PAIN_WEEK_LIMIT;
  const hasRecovery = recs.some((r) => (r.kind === 'deload' || r.kind === 'recovery') && r.priority >= 0);

  for (const r of recs) {
    const domain = KIND_DOMAIN[r.kind] ?? 'motivation';
    // Safety: no loading up on an exercise (or at all) while pain keeps repeating.
    if (isProgressionAction(r) && (painOverall || (r.exerciseId && painEx.includes(r.exerciseId)))) continue;
    // Recovery beats progression: don't push load while a deload/recovery rec is live.
    if (hasRecovery && domain === 'progression' && isProgressionAction(r)) continue;
    // A calorie cut conflicts with a recovery rec.
    if (hasRecovery && r.kind === 'calories' && r.action.type === 'kcal' && r.action.delta < 0) continue;
    out.push({ ...r, domain, why: r.why ?? WHY[r.kind], confidence: r.confidence ?? confidenceOf(r) });
  }

  for (const id of painEx) {
    out.push({
      id: `safety-pain-${id}`,
      kind: 'recovery',
      priority: 999,
      domain: 'safety',
      title: 'الألم تكرر في هالتمرين',
      body: 'سجلتي ألم فيه أكثر من مرة قريب. الأفضل بديل مريح بدل ما نزيد الحمل. لو الألم يستمر استشيري مختصة.',
      actionLabel: 'جرّبي بديل',
      action: { type: 'swap', exerciseId: id },
      exerciseId: id,
      why: 'سجلتي ألم لنفس التمرين مرتين أو أكثر خلال ١٤ يوم.',
      confidence: 'high',
    });
  }
  if (painOverall && !painEx.length) {
    out.push({
      id: 'safety-pain-week',
      kind: 'recovery',
      priority: 998,
      domain: 'safety',
      title: 'تعب وألم هالأسبوع',
      body: 'سجلتي ألم أكثر من مرة هالأسبوع. خففي الحمل وخذي راحة، وراجعي مختصة لو يستمر.',
      actionLabel: 'تمام، بخفف الحمل',
      action: { type: 'goto', to: '/' },
      why: 'ثلاث مرات ألم أو أكثر خلال ٧ أيام.',
      confidence: 'high',
    });
  }

  // one rec per exercise: keep the best-ranked
  const seen = new Map<string, Rec>();
  const noEx: Rec[] = [];
  const better = (a: Rec, b: Rec) => DOMAIN_RANK[a.domain!] + a.priority > DOMAIN_RANK[b.domain!] + b.priority;
  for (const r of out) {
    if (!r.exerciseId) {
      noEx.push(r);
      continue;
    }
    const cur = seen.get(r.exerciseId);
    if (!cur || better(r, cur)) seen.set(r.exerciseId, r);
  }
  return [...noEx, ...seen.values()].sort((a, b) => DOMAIN_RANK[b.domain!] - DOMAIN_RANK[a.domain!] || b.priority - a.priority);
}
