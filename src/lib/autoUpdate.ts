import { registerSW } from 'virtual:pwa-register';

const IN_SESSION = /^\/(workout|cardio|home-workout)/;

/**
 * Keeps the installed app current without deleting/re-adding it:
 * checks for a new version on launch, when she returns to the app, and hourly;
 * the new version takes over and the app reloads — but never in the middle of a workout
 * (it waits until she leaves the session screen).
 */
export function setupAutoUpdate(): void {
  if (!('serviceWorker' in navigator)) return;
  let pending = false;
  const reloadIfSafe = () => {
    if (!pending) return;
    if (IN_SESSION.test(window.location.pathname)) return;
    pending = false;
    window.location.reload();
  };
  // A reload only when an OLD worker was replaced (not on the very first install).
  const had = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!had) return;
    pending = true;
    reloadIfSafe();
  });
  const unsubscribeRoute = window.setInterval(reloadIfSafe, 3000);
  void unsubscribeRoute;
  registerSW({
    immediate: true,
    onRegisteredSW(_url, reg) {
      if (!reg) return;
      const check = () => void reg.update().catch(() => undefined);
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') check();
      });
      window.setInterval(check, 60 * 60 * 1000);
    },
  });
}
