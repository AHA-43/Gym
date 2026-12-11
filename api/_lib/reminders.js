/**
 * Daily reminder logic shared by the server (api/) and tests.
 * Pure: no I/O. Fun, warm, a little cheeky — never shaming.
 */
/** The one and only daily nudge time (local): 6:30 in the morning. Server ignores any older stored time. */
export const REMINDER_AT = { hour: 6, minute: 30 };
export function localNow(now, tz) {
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
    const get = (t) => parts.find((p) => p.type === t)?.value ?? '';
    const wd = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(get('weekday'));
    return { date: `${get('year')}-${get('month')}-${get('day')}`, hour: Number(get('hour')) % 24, minute: Number(get('minute')), weekday: wd };
}
export function dayKind(_weekday) {
    return 'train';
}
/** Send once per local day, at the chosen time (or up to 2 h late if a run was missed). */
export function isDue(r, now) {
    if (r.lastSent === now.date)
        return false;
    if (r.doneDate === now.date)
        return false;
    const at = r.hour * 60 + (r.minute ?? 0);
    const nowMin = now.hour * 60 + now.minute;
    return nowMin >= at && nowMin <= at + 120;
}
const TRAINING = [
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
export function reminderMessage(name, _kind, seed) {
    const n = name.trim() || 'اسما';
    const [t, b] = TRAINING[Math.abs(Math.floor(seed)) % TRAINING.length];
    const fill = (x) => x.replaceAll('{n}', n);
    return { title: fill(t), body: fill(b), url: '/' };
}
/** Day-of-year seed so the line rotates daily. */
export function daySeed(date) {
    const [y, m, d] = date.split('-').map(Number);
    return Math.floor(Date.UTC(y ?? 2026, (m ?? 1) - 1, d ?? 1) / 86_400_000);
}
export function validRecordInput(x) {
    if (typeof x !== 'object' || x === null)
        return false;
    const r = x;
    const sub = r.subscription;
    const keys = sub?.keys;
    return (typeof sub?.endpoint === 'string' &&
        /^https:\/\//.test(sub.endpoint) &&
        sub.endpoint.length < 1000 &&
        typeof keys?.p256dh === 'string' &&
        typeof keys?.auth === 'string' &&
        Number.isInteger(r.hour) &&
        r.hour >= 0 &&
        r.hour <= 23 &&
        (r.minute === undefined || r.minute === 0 || r.minute === 30) &&
        typeof r.tz === 'string' &&
        r.tz.length < 64 &&
        typeof r.name === 'string' &&
        r.name.length <= 30 &&
        (r.days === 'training' || r.days === 'all'));
}
