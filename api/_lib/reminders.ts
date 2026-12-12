/**
 * Daily reminder logic shared by the server (api/) and tests.
 * Pure: no I/O. Fun, warm, a little cheeky — never shaming.
 */

/** The one and only daily nudge time (local): 6:30 in the morning. Server ignores any older stored time. */
export const REMINDER_AT = { hour: 6, minute: 30 } as const;

/** Training has no fixed weekdays any more, so every reminder is a generic «time to train» nudge. */
export type DayKind = 'train';
export type ReminderDays = 'training' | 'all';

export interface ReminderRecord {
  id: string;
  subscription: { endpoint: string; keys: { p256dh: string; auth: string }; expirationTime?: number | null };
  hour: number; // 0–23 local
  minute?: number; // 0 or 30 (default 0)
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
  minute: number;
  weekday: number; // 0 = Sunday
}

export function localNow(now: Date, tz: string): LocalNow {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: tz,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
    weekday: 'short',
  }).formatToParts(now);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? '';
  const wd = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(get('weekday'));
  return {
    date: `${get('year')}-${get('month')}-${get('day')}`,
    hour: Number(get('hour')) % 24,
    minute: Number(get('minute')),
    weekday: wd,
  };
}

export function dayKind(_weekday?: number): DayKind {
  return 'train';
}

/** Send once per local day, at the chosen time (or up to 2 h late if a run was missed). */
export function isDue(r: ReminderRecord, now: LocalNow): boolean {
  if (r.lastSent === now.date) return false;
  if (r.doneDate === now.date) return false;
  const at = r.hour * 60 + (r.minute ?? 0);
  const nowMin = now.hour * 60 + now.minute;
  return nowMin >= at && nowMin <= at + 120;
}

type Line = readonly [title: string, body: string];

const TRAINING: readonly Line[] = [
  ['{n}! الهيب ثرست زعلان 😤', 'يقول وينك؟ له أيام يستناك. قومي فرّحيه 💪'],
  ['تنبيه رسمي جدًا 🚨', 'الكنبة قدّمت شكوى إنك جالسة عليها كثير. النادي ينتظرك يا {n}!'],
  ['يا {n} الحديد ما يرفع نفسه 🏋️‍♀️', 'ساعة وحدة بس، وبعدها افتخري بنفسك طول اليوم.'],
  ['خبر عاجل 📢', 'عضلاتك طلبت تمرين اليوم. لا تكسرين خاطرها يا {n} 💗'],
  ['مستعدة يا بطلة؟ 👑', 'اليوم يومك. البسي جزمتك وخلّينا نكسر الحديد!'],
  ['{n}، نسختك بعد 12 أسبوع تقول شكرًا 🙏', 'على التمرين اللي بتسوينه اليوم. يلا يلا!'],
  ['لا تخلين المزاج يقرر 😌', 'حتى لو تعبانة، روحي وسوي «يوم خفيف». المهم تروحين يا {n}!'],
  ['الأجهزة اشتاقت لك 🥺', 'خصوصًا جهاز ضغط الصدر، كل شوي يسأل: {n} وينها؟'],
  ['تذكير لطيف… وشوي غصب 😂', 'النادي اليوم يا {n}. الأعذار مرفوضة بكل حب 💗'],
  ['ترا الكسل ما يبني عضل 🙃', 'والنادي يبني. تمرينك ينتظرك يا {n}!'],
  ['يلا يا {n} قومي 🔥', 'الموية، السماعات، الجزمة… وانطلقي! أنتِ قدها.'],
  ['{n} البطلة رجعت؟ 💪', 'أثبتيها اليوم في النادي 😎'],
];

export interface ReminderMessage {
  title: string;
  body: string;
  url: string;
}

export function reminderMessage(name: string, _kind: DayKind, seed: number): ReminderMessage {
  const n = name.trim() || 'اسما';
  const [t, b] = TRAINING[Math.abs(Math.floor(seed)) % TRAINING.length]!;
  const fill = (x: string) => x.replaceAll('{n}', n);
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
    (r.minute === undefined || r.minute === 0 || r.minute === 30) &&
    typeof r.tz === 'string' &&
    r.tz.length < 64 &&
    typeof r.name === 'string' &&
    r.name.length <= 30 &&
    (r.days === 'training' || r.days === 'all')
  );
}
