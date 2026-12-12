import type { IfThenPlan } from '../logic/plan';
import Dexie, { type Table } from 'dexie';
import type { DayId, RepRange } from '../data/types';
import type { EffortHint } from '../logic/program';
import type { Effort } from '../logic/progression';
import type { Period } from '../logic/cycle';
import type { Pause } from '../logic/pause';
import type { Goal } from '../logic/adaptiveEngine';
import type { Brief } from '../../api/_lib/aiSchemas';
import type { HomeSetLog } from '../logic/home';

export interface Settings {
  key: 'app';
  onboarded: boolean;
  startDate: string;
  sound: boolean;
  restCompound: number;
  restOther: number;
  saturdayArms: boolean;
  stepsBase: number;
  showEnglish: boolean;
  /** Optional first name for a personal greeting. */
  name?: string;
  /** Achievement ids already celebrated. */
  seenBadges?: string[];
  /** Opt-in private cycle awareness. */
  cycleTracking?: boolean;
  /** First-time guided tour completed. */
  tourSeen?: boolean;
  /** Daily push reminder (server stores only subscription, hour, first name). */
  reminder?: { enabled: boolean; hour: number; minute?: number; days: 'training' | 'all' };
  reminderPromptDismissed?: boolean;
  theme?: 'auto' | 'light' | 'dark';
  /** Vacation mode: program clock and reminders are paused. */
  pause?: Pause;
  /** Coach-marks already dismissed (just-in-time hints). */
  hintsSeen?: string[];
  /** «لو… أسوي…» implementation intention. */
  plan?: IfThenPlan;
  /** Smart engine: nutrition goal and calorie target (set by her). */
  goal?: Goal;
  kcalTarget?: number;
  /** Smart engine: the program week that runs as a deload week, and the last one taken. */
  deloadWeek?: number;
  lastDeloadWeek?: number;
  /** Smart engine: recommendations she snoozed or ignored (hidden until that date). */
  recState?: Record<string, { until?: string }>;
  /** Smart engine: accepted weight for an exercise's next session (cleared once she logs a set). */
  overrides?: Record<string, { weight: number; reps: number }>;
  /** Smart engine: exercises that get one extra work set / the alternative in their next session. */
  extraSets?: string[];
  preferAlt?: string[];
  /** Smart engine: exercises that lose one work set in their next session (early fatigue forecast). */
  trimSets?: string[];
  /** Opt-in: send a meal text/photo or a weekly summary (numbers only) to the AI service. */
  aiEnabled?: boolean;
  lastBackupAt?: string;
  /** Opt-in encrypted cloud backup (off unless she turns it on). `code` never leaves the phone. */
  cloudBackup?: { code: string; lastAt?: string };
  /** Cloud account (optional): data syncs to the database so deleting the app never loses it. Password is never stored. */
  account?: CloudAccount;
  /** Today's backup nudge is hidden until this date (YYYY-MM-DD). */
  backupNudgeUntil?: string;
  /** Gym Focus: hide explanations/hints during a session. */
  gymFocus?: boolean;
  /** Local decision log (capped to 200). */
  recLog?: { id: string; kind: string; event: 'applied' | 'snoozed' | 'ignored'; date: string }[];
  /** Last weekly brief (cached per calendar week so it is written once). */
  brief?: { key: string; brief: Brief; source: 'ai' | 'local' };
  /** Smart engine: today's cardio is kept easy (Zone 2). */
  zone2Date?: string;
}

export const DEFAULT_SETTINGS: Omit<Settings, 'startDate'> = {
  key: 'app',
  onboarded: false,
  sound: true,
  restCompound: 120,
  restOther: 90,
  saturdayArms: false,
  stepsBase: 3000,
  showEnglish: true,
  name: 'اسما',
  cycleTracking: false,
  seenBadges: [],
};

export interface CloudAccount {
  userId: string;
  email: string;
  accessToken: string;
  refreshToken: string;
  /** Unix seconds. */
  expiresAt: number;
  /** `updated_at` of the cloud copy we last pushed/pulled. */
  lastCloudAt?: string;
  /** Fingerprint of local data at the last sync (detects local changes). */
  lastFingerprint?: string;
  lastSyncAt?: string;
}

export interface SlotState {
  /** Main exercise of the slot (template). */
  exerciseId: string;
  position: number;
  /** Sets before the light-day adjustment. */
  baseSets: number;
  sets: number;
  reps: RepRange;
  effort: EffortHint;
  heavy: boolean;
  useAlt: boolean;
  /** Which alternative is in use (default: the primary one). */
  altId?: string;
  skipped: boolean;
  later: boolean;
  painStopped: boolean;
  /** Pain reported but continued on the alternative: excluded from progression. */
  painFlag?: boolean;
  learnDone: boolean;
  honesty: boolean;
  honestyEligible: boolean;
}

export type SessionBlock =
  | { type: 'lift'; label: 'main' | 'arms' | 'abs'; slots: SlotState[]; order: number[] }
  | {
      type: 'cardio';
      label: 'post' | 'main';
      done: boolean;
      minutes?: number;
      mode?: 'steady' | 'intervals';
      skipped?: boolean;
      /** Stopwatch: running since `runningSince`, plus `accumMs` from earlier runs. */
      runningSince?: number;
      accumMs?: number;
    };

export interface Session {
  id: string;
  date: string;
  dayId: DayId;
  week: number;
  startedAt: number;
  finishedAt?: number;
  status: 'active' | 'done';
  light: boolean;
  blocks: SessionBlock[];
  blockIndex: number;
  /** Index into the current lift block's `order` being viewed. */
  cursor: number;
  warmupDone: boolean;
  /** Logged during period days → no weight increase from this session (PDF rule 5). */
  period?: boolean;
  restEndsAt?: number;
  restTotal?: number;
  stretchDone?: boolean;
  /** «يعني تقريبًا وزن …» shown on the summary (kept so it never repeats). */
  compareId?: string;
  /** Title and sub-line shown on the summary (kept so they never repeat). */
  praise?: string;
  closer?: string;
  /** Marked by hand afterwards («رحتي النادي»): no sets were logged. */
  manual?: boolean;
  /** Really strong record → «عندك هدية مني» (kept once seen). */
  gift?: boolean;
}

export interface SetLog {
  id: string;
  sessionId: string;
  date: string;
  /** Exercise actually performed (alternative id when swapped). */
  exerciseId: string;
  /** Main exercise of the slot. */
  slotExerciseId: string;
  blockIndex: number;
  slotIndex: number;
  setIndex: number;
  weight: number;
  reps: number;
  effort?: Effort;
  isAlternative: boolean;
  kind: 'work' | 'learn';
  honestyExtra?: number;
  isPR?: boolean;
  timestamp: number;
}

export interface MachineSetting {
  exerciseId: string;
  seat?: string;
  pad?: string;
  note?: string;
  minJumpKg?: number;
  /** Alternative she prefers when this machine is busy. */
  preferredAltId?: string;
  /** Her favourite YouTube video for this exercise (plays in-app). */
  videoUrl?: string;
  photo?: Blob;
  updatedAt: number;
}

export interface Measurement {
  id: string;
  date: string;
  waistCm?: number;
  armCm?: number;
  hipsCm?: number;
}

export interface InBodyScan {
  id: string;
  date: string;
  weightKg?: number;
  fatPct?: number;
  muscleKg?: number;
  visceral?: number;
  approximate?: boolean;
  note?: string;
}

export interface HabitLog {
  date: string;
  training?: boolean;
  protein?: boolean;
  steps?: number;
  water?: boolean;
  sleep?: boolean;
  /** Glasses of water (250 ml). 8 = 2 L. */
  waterCups?: number;
  energy?: 'low' | 'ok' | 'high';
  symptoms?: string[];
  /** Body weight (kg) and calories eaten, for the adaptive calorie advice. */
  weightKg?: number;
  kcal?: number;
  proteinG?: number;
  carbsG?: number;
  fatG?: number;
  /** Meals confirmed from text or photo (totals above include them). */
  meals?: { text: string; kcal: number; proteinG: number; carbsG: number; fatG: number; approx: boolean }[];
}

/** Private progress photo (stays on the phone). */
export interface ProgressPhoto {
  id: string;
  date: string;
  blob: Blob;
}

/** A finished «تمرين البيت» (bodyweight) session. */
export interface HomeSession {
  id: string;
  date: string;
  workoutId: 'legs' | 'upper' | 'quick';
  week: number;
  light: boolean;
  startedAt: number;
  finishedAt: number;
  sets: HomeSetLog[];
}

/** A pilates class (reformer or mat) she did at the gym. An extra activity: it never changes the A→B→C→D order. */
export interface PilatesClass {
  id: string;
  date: string;
  kind: 'reformer' | 'mat';
  /** Optional class length in minutes. */
  minutes?: number;
  /** Optional: how the class felt. */
  feel?: 'easy' | 'medium' | 'hard';
  /** Optional: any muscle soreness afterwards. */
  sore?: boolean;
  loggedAt: number;
}

export interface PainEvent {
  id: string;
  sessionId?: string;
  exerciseId: string;
  timestamp: number;
  action: 'alternative' | 'skip' | 'end' | 'none';
}

export class KhotatiDB extends Dexie {
  settings!: Table<Settings, string>;
  sessions!: Table<Session, string>;
  sets!: Table<SetLog, string>;
  machineSettings!: Table<MachineSetting, string>;
  measurements!: Table<Measurement, string>;
  inbody!: Table<InBodyScan, string>;
  habits!: Table<HabitLog, string>;
  pain!: Table<PainEvent, string>;
  periods!: Table<Period, string>;
  photos!: Table<ProgressPhoto, string>;
  homeSessions!: Table<HomeSession, string>;
  classes!: Table<PilatesClass, string>;

  constructor(name = 'khotati') {
    super(name);
    // Version 1. Add future migrations with this.version(2).stores({...}).upgrade(tx => ...).
    this.version(1).stores({
      settings: '&key',
      sessions: '&id, date, dayId, status, week',
      sets: '&id, sessionId, exerciseId, slotExerciseId, date, [exerciseId+date]',
      machineSettings: '&exerciseId',
      measurements: '&id, date',
      inbody: '&id, date',
      habits: '&date',
      pain: '&id, sessionId, exerciseId, timestamp',
    });
    // v2: private cycle log + personal name default.
    this.version(2)
      .stores({ periods: '&id, start' })
      .upgrade(async (tx) => {
        await tx
          .table('settings')
          .toCollection()
          .modify((st: Settings) => {
            if (!st.name) st.name = 'اسما';
            if (st.cycleTracking === undefined) st.cycleTracking = false;
          });
      });
    // v3: private progress photos.
    this.version(3).stores({ photos: '&id, date' });
    // v4: bodyweight «تمرين البيت» sessions.
    this.version(4).stores({ homeSessions: '&id, date' });
    // v5: pilates classes (reformer / mat) logged by hand.
    this.version(5).stores({ classes: '&id, date' });
  }
}

export const db = new KhotatiDB();

export const TABLES = [
  'settings',
  'sessions',
  'sets',
  'machineSettings',
  'measurements',
  'inbody',
  'habits',
  'pain',
  'periods',
  'photos',
  'homeSessions',
  'classes',
] as const;
export type TableName = (typeof TABLES)[number];

export function uid(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}
