/** Daily reminder subscription (Web Push). Needs an installed PWA on iOS 16.4+. */
import type { ReminderDays } from '../shared/reminders';

export type PushSupport = 'ok' | 'needs-install' | 'unsupported';

export function isIOS(): boolean {
  return /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
}

export function isStandalone(): boolean {
  const nav = navigator as Navigator & { standalone?: boolean };
  return nav.standalone === true || window.matchMedia?.('(display-mode: standalone)').matches === true;
}

export function pushSupport(): PushSupport {
  const hasApi = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  if (isIOS() && !isStandalone()) return 'needs-install';
  return hasApi ? 'ok' : 'unsupported';
}

function b64ToBytes(b64: string): Uint8Array {
  const pad = '='.repeat((4 - (b64.length % 4)) % 4);
  const raw = atob((b64 + pad).replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

async function currentSubscription(): Promise<PushSubscription | null> {
  if (!('serviceWorker' in navigator)) return null;
  const reg = await navigator.serviceWorker.ready;
  return reg.pushManager.getSubscription();
}

export type EnableResult = 'ok' | 'denied' | 'needs-install' | 'unsupported' | 'error';

/** Must be called from a tap (iOS asks for permission only on a user gesture). */
export async function enableReminders(o: { hour: number; minute?: number; days: ReminderDays; name: string }): Promise<EnableResult> {
  const sup = pushSupport();
  if (sup !== 'ok') return sup;
  try {
    const perm = await Notification.requestPermission();
    if (perm !== 'granted') return 'denied';
    const reg = await navigator.serviceWorker.ready;
    let sub = await reg.pushManager.getSubscription();
    if (!sub) {
      const { publicKey } = (await (await fetch('/api/push/key')).json()) as { publicKey: string | null };
      if (!publicKey) return 'error';
      sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToBytes(publicKey) });
    }
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Riyadh';
    const res = await fetch('/api/push/subscribe', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ subscription: sub.toJSON(), hour: o.hour, minute: o.minute ?? 0, days: o.days, name: o.name, tz }),
    });
    return res.ok ? 'ok' : 'error';
  } catch {
    return 'error';
  }
}

export async function disableReminders(): Promise<void> {
  const sub = await currentSubscription().catch(() => null);
  if (!sub) return;
  await fetch('/api/push/unsubscribe', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ endpoint: sub.endpoint }),
  }).catch(() => {});
  await sub.unsubscribe().catch(() => {});
}

export async function sendTestReminder(): Promise<boolean> {
  const sub = await currentSubscription().catch(() => null);
  if (!sub) return false;
  const res = await fetch('/api/push/test', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ endpoint: sub.endpoint }),
  }).catch(() => null);
  return !!res?.ok;
}

/** She trained today → the server skips today's nudge. Fire-and-forget. */
export async function markTrainedToday(date: string): Promise<void> {
  const sub = await currentSubscription().catch(() => null);
  if (!sub) return;
  await fetch('/api/push/done', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ endpoint: sub.endpoint, date }),
  }).catch(() => {});
}

export function timeLabel(h: number, m = 0): string {
  return m === 0 ? hourLabel(h) : `${hourLabel(h)} و${m === 30 ? 'نص' : m}`;
}

export function hourLabel(h: number): string {
  const part = h < 5 ? 'الفجر' : h < 12 ? 'الصبح' : h < 15 ? 'الظهر' : h < 18 ? 'العصر' : h < 20 ? 'المغرب' : 'الليل';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12} ${part}`;
}
