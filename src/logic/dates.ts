/** Local-calendar date helpers. Dates are stored as 'YYYY-MM-DD' (local). */

export type ISODate = string;

export function toISODate(d: Date): ISODate {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function parseISODate(s: ISODate): Date {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y ?? 1970, (m ?? 1) - 1, d ?? 1);
}

/** Whole calendar days from a to b (b − a). DST-safe. */
export function daysBetween(a: ISODate, b: ISODate): number {
  const ua = Date.UTC(...ymd(a));
  const ub = Date.UTC(...ymd(b));
  return Math.round((ub - ua) / 86_400_000);
}

function ymd(s: ISODate): [number, number, number] {
  const [y, m, d] = s.split('-').map(Number);
  return [y ?? 1970, (m ?? 1) - 1, d ?? 1];
}

export function addDays(s: ISODate, n: number): ISODate {
  const d = parseISODate(s);
  d.setDate(d.getDate() + n);
  return toISODate(d);
}

export function weekdayOf(s: ISODate): number {
  return parseISODate(s).getDay();
}

/** Next Sunday strictly after `from` unless `from` is itself Sunday → returns from. */
export function nextSunday(from: ISODate): ISODate {
  const wd = weekdayOf(from);
  return wd === 0 ? from : addDays(from, 7 - wd);
}

/** Monday that starts the calendar week containing `s` (shown week = Mon..Sun). */
export function weekStartMonday(s: ISODate): ISODate {
  return addDays(s, -((weekdayOf(s) + 6) % 7));
}

/** Sunday that starts the calendar week containing `s` (week = Sun..Sat). */
export function weekStartSunday(s: ISODate): ISODate {
  return addDays(s, -weekdayOf(s));
}

const MONTHS_AR = [
  'يناير',
  'فبراير',
  'مارس',
  'أبريل',
  'مايو',
  'يونيو',
  'يوليو',
  'أغسطس',
  'سبتمبر',
  'أكتوبر',
  'نوفمبر',
  'ديسمبر',
];

/** «29 نوفمبر» with Western digits. */
export function formatDayMonthAr(s: ISODate): string {
  const [, m, d] = ymd(s);
  return `${d} ${MONTHS_AR[m]}`;
}
