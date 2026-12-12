import { Suspense, lazy, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { SplashIntro } from './components/SplashIntro';
import { WelcomeSplash } from './components/WelcomeSplash';
import { ensureSettings, requestPersistence } from './db/repo';
import { isQuotaError } from './db/storageHealth';
import { Tour } from './components/Tour';
import { enableReminders } from './lib/push';
import { updateSettings } from './db/repo';
import { cloudDue, uploadCloud } from './lib/cloudBackup';
import { useCloudSync } from './hooks/useCloudSync';
import { SyncContext } from './hooks/SyncContext';
import { BottomSheet } from './components/BottomSheet';
import { Button } from './components/ui';
import { Navigate, Route, Routes, useLocation, useNavigationType } from 'react-router-dom';
import { navDirection } from './logic/motion';
import { Ambient } from './components/Ambient';
import { TabBar } from './components/TabBar';
import { Skeleton } from './components/ui';
import { useSettings } from './hooks/useApp';
import { Today } from './screens/Today';

const Workout = lazy(() => import('./screens/Workout').then((m) => ({ default: m.Workout })));
const Train = lazy(() => import('./screens/Train').then((m) => ({ default: m.Train })));
const Summary = lazy(() => import('./screens/Summary'));
const HomeWorkout = lazy(() => import('./screens/HomeWorkout'));
const Cardio = lazy(() => import('./screens/Cardio'));
const Progress = lazy(() => import('./screens/Progress'));
const ExerciseProgress = lazy(() => import('./screens/ExerciseProgress'));
const Habits = lazy(() => import('./screens/Habits'));
const Analytics = lazy(() => import('./screens/Analytics'));
const SmartLab = lazy(() => import('./screens/SmartLab'));
const More = lazy(() => import('./screens/More'));
const InfoPage = lazy(() => import('./screens/InfoPage'));
const SettingsScreen = lazy(() => import('./screens/SettingsScreen'));
const ExerciseLibrary = lazy(() => import('./screens/ExerciseLibrary'));
const ExerciseDetail = lazy(() => import('./screens/ExerciseDetail'));
const Onboarding = lazy(() => import('./screens/Onboarding'));
const Styleguide = lazy(() => import('./screens/Styleguide'));

function Loading() {
  return (
    <div className="mx-auto max-w-xl space-y-3 p-4 pt-8" aria-busy="true" aria-label="جاري التحميل">
      <Skeleton className="h-8 w-2/3" />
      <Skeleton className="h-40 w-full" />
      <Skeleton className="h-24 w-full" />
    </div>
  );
}

const FULLSCREEN = ['/workout', '/cardio', '/home-workout', '/onboarding', '/summary'];

function alreadyWelcomed(): boolean {
  try {
    return sessionStorage.getItem('khotati-welcomed') === '1';
  } catch {
    return true;
  }
}

export function App() {
  const settings = useSettings();
  const sync = useCloudSync(settings?.account);

  // One-time move of an existing daily reminder to the early-morning 6:30 slot.
  const reminder = settings?.reminder;
  const movedReminder = useRef(false);
  useEffect(() => {
    if (!settings || !reminder?.enabled || (reminder.hour === 6 && reminder.minute === 30) || movedReminder.current || settings.pause)
      return;
    movedReminder.current = true;
    void enableReminders({ hour: 6, minute: 30, days: reminder.days, name: settings.name?.trim() || 'اسما' }).then((res) => {
      if (res === 'ok') void updateSettings({ reminder: { ...reminder, hour: 6, minute: 30 } });
    });
  }, [settings, reminder]);
  // Opt-in encrypted cloud backup: once a day, quietly, when the app is open and online.
  const cloudBackup = settings?.cloudBackup;
  const cloudBusy = useRef(false);
  useEffect(() => {
    if (!cloudBackup) return;
    const run = () => {
      if (cloudBusy.current || document.visibilityState !== 'visible' || !navigator.onLine || !cloudDue(cloudBackup.lastAt)) return;
      cloudBusy.current = true;
      void uploadCloud(cloudBackup.code)
        .then((r) => (r === 'ok' ? updateSettings({ cloudBackup: { ...cloudBackup, lastAt: new Date().toISOString() } }) : undefined))
        .finally(() => {
          cloudBusy.current = false;
        });
    };
    run();
    document.addEventListener('visibilitychange', run);
    return () => document.removeEventListener('visibilitychange', run);
  }, [cloudBackup]);
  const loc = useLocation();
  const navType = useNavigationType();
  const lastPath = useRef(loc.pathname);
  // Tell the CSS which way we travelled so screens slide/fade/rise accordingly.
  useLayoutEffect(() => {
    const dir = navDirection(lastPath.current, loc.pathname, navType === 'POP');
    lastPath.current = loc.pathname;
    if (dir !== 'none' || navType === 'POP') document.documentElement.dataset.nav = dir;
  }, [loc.pathname, navType]);
  // Welcome moment once per app open (tab session), never during onboarding.
  const [welcome, setWelcome] = useState(() => {
    try {
      return sessionStorage.getItem('khotati-welcomed') !== '1';
    } catch {
      return false;
    }
  });
  const closeWelcome = () => {
    setWelcome(false);
    try {
      sessionStorage.setItem('khotati-welcomed', '1');
    } catch {
      /* ignore */
    }
  };

  // Theme: auto (system) / light / dark.
  const theme = settings?.theme ?? 'auto';
  const themeSeen = useRef(false);
  useEffect(() => {
    const root = document.documentElement;
    // Cross-fade colours when the user changes theme (not on first paint).
    if (themeSeen.current) {
      root.classList.add('theme-fade');
      window.setTimeout(() => root.classList.remove('theme-fade'), 420);
    }
    themeSeen.current = true;
    if (theme === 'auto') delete root.dataset.theme;
    else root.dataset.theme = theme;
    const dark = theme === 'dark' || (theme === 'auto' && window.matchMedia?.('(prefers-color-scheme: dark)').matches);
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#16121C' : '#FFF7FA');
  }, [theme]);

  const [quota, setQuota] = useState(false);
  useEffect(() => {
    void ensureSettings();
    void requestPersistence();
    const onRej = (e: PromiseRejectionEvent) => {
      if (isQuotaError(e.reason)) {
        e.preventDefault();
        setQuota(true);
      }
    };
    window.addEventListener('unhandledrejection', onRej);
    return () => window.removeEventListener('unhandledrejection', onRej);
  }, []);

  if (settings === undefined) return <Loading />;
  const needsOnboarding = settings !== null && !settings.onboarded;
  const free = loc.pathname.startsWith('/onboarding') || loc.pathname.startsWith('/styleguide');
  if (needsOnboarding && !free) return <Navigate to="/onboarding" replace />;
  if (settings === null) return <Loading />;

  const hideTabs = FULLSCREEN.some((p) => loc.pathname.startsWith(p));
  const inSession = loc.pathname.startsWith('/workout') || loc.pathname.startsWith('/cardio') || loc.pathname.startsWith('/home-workout');
  const showWelcome =
    welcome &&
    !alreadyWelcomed() &&
    settings.onboarded &&
    !free &&
    !loc.pathname.startsWith('/workout') &&
    !loc.pathname.startsWith('/cardio') &&
    !loc.pathname.startsWith('/home-workout');
  const showTour = settings.onboarded && !settings.tourSeen && !showWelcome && !free && !inSession;
  return (
    <SyncContext.Provider value={{ status: sync.status, run: sync.run, signOut: sync.signOut }}>
      {quota && (
        <div role="alert" className="fixed inset-x-4 top-4 z-50 rounded-xl bg-danger-bg p-3 text-danger shadow-lg">
          مساحة التخزين في جوالك امتلت وما قدرنا نحفظ آخر تغيير. فضّي مساحة ثم جرّبي، وخذي نسخة احتياطية من الإعدادات.
          <button type="button" className="mr-2 min-h-tap underline" onClick={() => setQuota(false)}>
            تمام
          </button>
        </div>
      )}
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:start-2 focus:top-2 focus:z-[70] focus:rounded-md focus:bg-surface focus:p-3"
      >
        تخطي إلى المحتوى
      </a>
      <Suspense fallback={<Loading />}>
        <Routes>
          <Route path="/" element={<Today />} />
          <Route path="/train" element={<Train />} />
          <Route path="/workout" element={<Workout />} />
          <Route path="/cardio" element={<Cardio />} />
          <Route path="/home-workout" element={<HomeWorkout />} />
          <Route path="/summary/:id" element={<Summary />} />
          <Route path="/progress" element={<Progress />} />
          <Route path="/progress/exercise/:id" element={<ExerciseProgress />} />
          <Route path="/habits" element={<Habits />} />
          <Route path="/more" element={<More />} />
          <Route path="/more/info/:page" element={<InfoPage />} />
          <Route path="/more/analytics" element={<Analytics />} />
          <Route path="/more/smart-lab" element={<SmartLab />} />
          <Route path="/more/settings" element={<SettingsScreen />} />
          <Route path="/more/exercises" element={<ExerciseLibrary />} />
          <Route path="/more/exercises/:id" element={<ExerciseDetail />} />
          <Route path="/onboarding" element={<Onboarding />} />
          <Route path="/styleguide" element={<Styleguide />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
      {!hideTabs && <Ambient />}
      {!hideTabs && <TabBar />}
      <SplashIntro />
      {showWelcome && <WelcomeSplash settings={settings} onClose={closeWelcome} />}
      {showTour && <Tour name={settings.name?.trim() || 'اسما'} onDone={() => void updateSettings({ tourSeen: true })} />}
      <BottomSheet
        open={!!sync.conflict}
        onClose={() => {}}
        title="لقينا بيانات في حسابك"
        footer={
          <div className="flex w-full flex-col gap-2">
            <Button size="lg" className="w-full" onClick={() => void sync.useCloud()}>
              ارجعي بيانات حسابي
            </Button>
            <Button variant="secondary" className="w-full" onClick={() => void sync.keepPhone()}>
              خلّي اللي في هالجوال (يحفظ نسخة قديمة في السيرفر)
            </Button>
          </div>
        }
      >
        <p className="text-muted" data-testid="sync-conflict">
          حسابك فيه بيانات محفوظة، وهالجوال فيه بيانات مختلفة. ما نبدّل شي بدون اختيارك. أي اختيار ما يضيّع شي: النسخة اللي ما اخترتيها تنحفظ
          في السيرفر كنسخة قديمة.
        </p>
      </BottomSheet>
    </SyncContext.Provider>
  );
}
