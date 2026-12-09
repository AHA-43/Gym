import { addDays, daysBetween, type ISODate } from './dates';

/** «وضع الإجازة»: the program clock stops; nothing is counted as missed. */
export interface Pause {
  since: ISODate;
  /** Reminder settings to restore when she comes back. */
  reminderWas?: { hour: number; minute?: number; days: 'training' | 'all' };
}

export function pausedDays(since: ISODate, today: ISODate): number {
  return Math.max(0, daysBetween(since, today));
}

/**
 * On return, the start date moves forward by the paused days so she lands in the
 * same program week she left (week and phase never advance during a break).
 */
export function resumedStartDate(startDate: ISODate, since: ISODate, today: ISODate): ISODate {
  return addDays(startDate, pausedDays(since, today));
}
