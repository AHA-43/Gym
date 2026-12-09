import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useMemo, useState } from 'react';
import { db, type Settings } from '../db/schema';
import { toISODate } from '../logic/dates';
import { nextSession, programStatus, type NextSession, type ProgramStatus } from '../logic/program';

/** undefined while loading, null when none. */
export function useSettings(): Settings | null | undefined {
  return useLiveQuery(async () => (await db.settings.get('app')) ?? null, []);
}

/**
 * Today's local date. A `?date=YYYY-MM-DD` query (kept for the tab session)
 * lets QA preview other days; it never touches stored data.
 */
export function useToday(): string {
  const [today, setToday] = useState(() => readToday());
  useEffect(() => {
    const onVis = () => {
      if (document.visibilityState === 'visible') setToday(readToday());
    };
    document.addEventListener('visibilitychange', onVis);
    const t = window.setInterval(onVis, 60_000);
    return () => {
      document.removeEventListener('visibilitychange', onVis);
      window.clearInterval(t);
    };
  }, []);
  return today;
}

function readToday(): string {
  try {
    const q = new URLSearchParams(window.location.search).get('date');
    if (q && /^\d{4}-\d{2}-\d{2}$/.test(q)) sessionStorage.setItem('khotati-date', q);
    const s = sessionStorage.getItem('khotati-date');
    if (s) return s;
  } catch {
    /* storage blocked */
  }
  return toISODate(new Date());
}

export interface ProgramState {
  status: ProgramStatus;
  week: number;
  /** Finished gym sessions so far. */
  done: number;
  /** The next session in the sequence (first … fourth). */
  next: NextSession;
}

/** Where she is in the program, counted by finished sessions (never by calendar days). */
export function useProgram(settings: Settings | null | undefined, _today?: string): ProgramState | null {
  const done = useLiveQuery(() => db.sessions.where('status').equals('done').count(), []);
  return useMemo(() => {
    if (!settings || done === undefined) return null;
    const next = nextSession(done);
    return { status: programStatus(done), week: next.week, done, next };
  }, [settings, done]);
}

/** Keeps the screen awake during a session (feature-detected, released after). */
export function useWakeLock(active: boolean): void {
  useEffect(() => {
    if (!active || !('wakeLock' in navigator)) return;
    let lock: WakeLockSentinel | null = null;
    let cancelled = false;
    const acquire = async () => {
      try {
        lock = await navigator.wakeLock.request('screen');
      } catch {
        /* denied / unsupported */
      }
    };
    void acquire();
    const onVis = () => {
      if (document.visibilityState === 'visible' && !cancelled) void acquire();
    };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', onVis);
      void lock?.release().catch(() => {});
    };
  }, [active]);
}

export function useIsStandalone(): boolean {
  return useMemo(() => {
    const nav = navigator as Navigator & { standalone?: boolean };
    return nav.standalone === true || window.matchMedia?.('(display-mode: standalone)').matches === true;
  }, []);
}

export function useNow(intervalMs = 250, active = true): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return;
    const t = window.setInterval(() => setNow(Date.now()), intervalMs);
    return () => window.clearInterval(t);
  }, [intervalMs, active]);
  return now;
}
