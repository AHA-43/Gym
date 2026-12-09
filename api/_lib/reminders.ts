/**
 * Daily reminder logic shared by the server (api/) and tests.
 * Pure: no I/O. Fun, warm, a little cheeky — never shaming.
 */

export type DayKind = 'A' | 'B' | 'C' | 'D' | 'rest';
export type ReminderDays = 'training' | 'all';

export interface ReminderRecord {
  id: string;
  subscription: { endpoint: string; keys: { p256dh: string; auth: string }; expirationTime?: number | null };
  hour: number; // 0–23 local
  tz: string; // IANA, e.g. Asia/Riyadh
  name: string;
  days: ReminderDays;
  lastSent?: string; // YYYY-MM-DD local
  doneDate?: string; // trained today → skip the nudge
  createdAt: number;
}

export interface LocalNow {
  date: string; // YYYY-MM-DD
  hour: number;
  weekday: number; // 0 = Sunday
}

export function localNow(now: Date, tz: string): LocalNow {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: tz,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    hourCycle: 'h23',
    weekday: 'short',
  }).formatToParts(now);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? '';
  const wd = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(get('weekday'));
  return { date: `${get('year')}-${get('month')}-${get('day')}`, hour: Number(get('hour')) % 24, weekday: wd };
}

export function dayKind(weekday: number): DayKind {
  return (['rest', 'A', 'rest', 'B', 'rest', 'C', 'D'] as const)[weekday] ?? 'rest';
}

/** Send once per local day, in the chosen hour (or up to 2 h late if a run was missed). */
export function isDue(r: ReminderRecord, now: LocalNow): boolean {
  if (r.lastSent === now.date) return false;
  if (r.doneDate === now.date) return false;
  if (r.days === 'training' && dayKind(now.weekday) === 'rest') return false;
  return now.hour >= r.hour && now.hour <= r.hour + 2;
}

const DAY_NAME: Record<Exclude<DayKind, 'rest'>, string> = {
  A: 'يوم الأرداف والظهر',
  B: 'يوم الجزء العلوي',
  C: 'يوم الأرداف والرجل',
  D: 'يوم الكارديو',
};

type Line = readonly [title: string, body: string];

const TRAINING: readonly Line[] = [
  ['{n}! الهيب ثرست زعلان 😤', 'يقول وينك؟ له أيام يستناك. قومي فرّحيه 💪'],
  ['تنبيه رسمي جدًا 🚨', 'الكنبة قدّمت شكوى إنك جالسة عليها كثير. النادي ينتظرك يا {n}!'],
  ['يا {n} الحديد ما يرفع نفسه 🏋️‍♀️', 'ساعة وحدة بس، وبعدها افتخري بنفسك طول اليوم.'],
  ['خبر عاجل 📢', 'عضلاتك طلبت تمرين اليوم ({d}). لا تكسرين خاطرها يا {n} 💗'],
  ['مستعدة يا بطلة؟ 👑', 'اليوم {d}. البسي جزمتك وخلّينا نكسر الحديد!'],
  ['{n}، نسختك بعد 12 أسبوع تقول شكرًا 🙏', 'على التمرين اللي بتسوينه اليوم. يلا يلا!'],
  ['لا تخلين المزاج يقرر 😌', 'حتى لو تعبانة، روحي وسوي «يوم خفيف». المهم تروحين يا {n}!'],
  ['الأجهزة اشتاقت لك 🥺', 'خصوصًا جهاز ضغط الصدر، كل شوي يسأل: {n} وينها؟'],
  ['تذكير لطيف… وشوي غصب 😂', 'النادي اليوم يا {n}. الأعذار مرفوضة بكل حب 💗'],
  ['ترا الكسل ما يبني عضل 🙃', 'والنادي يبني. {d} ينتظرك يا {n}!'],
  ['يلا يا {n} قومي 🔥', 'الموية، السماعات، الجزمة… وانطلقي! أنتِ قدها.'],
  ['{n} البطلة رجعت؟ 💪', 'أثبتيها اليوم في {d} 😎'],
];

const CARDIO: readonly Line[] = [
  ['يوم الكارديو يا {n} 🏃‍♀️', 'قلبك بيشكرك، والدهون الحشوية بتزعل 😂 يلا 30 دقيقة!'],
  ['السير يناديك 🎶', 'حطي أغنيتك المفضلة وامشي بميلان. سهلة يا {n}!'],
  ['{n}، الكارديو ما يعض 😅', 'تكلمين وتمشين؟ ممتاز، هذي الشدة المطلوبة. يلا!'],
  ['آخر يوم بالأسبوع… اختميها صح 🏁', 'كارديو وبطن، وبعدها انبسطي بإنجازك يا {n} 👑'],
];

const REST: readonly Line[] = [
  ['يوم راحة يا {n} 😌', 'بس مو راحة من المشي! 10 دقايق بعد الغدا تكفي 🚶‍♀️'],
  ['عضلاتك تتبني الحين 💪', 'اشربي موية، ونامي بدري، وبكرة نكسر الحديد.'],
  ['تذكير صحي 💧', 'كم كوب موية شربتي اليوم يا {n}؟ سجليهم في «صحتي».'],
  ['دلّعي نفسك اليوم 🌸', 'راحة اليوم جزء من التمرين. وبكرة نرجع أقوى!'],
];

export interface ReminderMessage {
  title: string;
  body: string;
  url: string;
}

export function reminderMessage(name: string, kind: DayKind, seed: number): ReminderMessage {
  const n = name.trim() || 'اسما';
  const list = kind === 'rest' ? REST : kind === 'D' ? CARDIO : TRAINING;
  const [t, b] = list[Math.abs(Math.floor(seed)) % list.length]!;
  const d = kind === 'rest' ? '' : DAY_NAME[kind];
  const fill = (s: string) => s.replaceAll('{n}', n).replaceAll('{d}', d);
  return { title: fill(t), body: fill(b), url: '/' };
}

/** Day-of-year seed so the line rotates daily. */
export function daySeed(date: string): number {
  const [y, m, d] = date.split('-').map(Number);
  return Math.floor(Date.UTC(y ?? 2026, (m ?? 1) - 1, d ?? 1) / 86_400_000);
}

export function validRecordInput(x: unknown): x is Omit<ReminderRecord, 'id' | 'createdAt'> {
  if (typeof x !== 'object' || x === null) return false;
  const r = x as Record<string, unknown>;
  const sub = r.subscription as Record<string, unknown> | undefined;
  const keys = sub?.keys as Record<string, unknown> | undefined;
  return (
    typeof sub?.endpoint === 'string' &&
    /^https:\/\//.test(sub.endpoint) &&
    sub.endpoint.length < 1000 &&
    typeof keys?.p256dh === 'string' &&
    typeof keys?.auth === 'string' &&
    Number.isInteger(r.hour) &&
    (r.hour as number) >= 0 &&
    (r.hour as number) <= 23 &&
    typeof r.tz === 'string' &&
    r.tz.length < 64 &&
    typeof r.name === 'string' &&
    r.name.length <= 30 &&
    (r.days === 'training' || r.days === 'all')
  );
}
