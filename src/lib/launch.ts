/** Launch animation hand-off: the inline #boot screen (index.html) plays its
 *  logo reveal, then shrinks up and fades into the app. Once per session,
 *  skippable by tap, instant under reduced motion. */
export const LAUNCH_MIN_MS = 1250;
export const LAUNCH_EXIT_MS = 560;

/** How long to wait before starting the exit, given time already spent. */
export function exitDelay(elapsedMs: number): number {
  return Math.max(0, LAUNCH_MIN_MS - Math.max(0, elapsedMs));
}

export function runLaunch(): void {
  const el = document.getElementById('boot');
  if (!el) return;
  try {
    sessionStorage.setItem('khotati-boot', '1');
  } catch {
    /* storage blocked */
  }
  let done = false;
  const exit = () => {
    if (done) return;
    done = true;
    el.classList.add('out');
    window.setTimeout(() => el.remove(), LAUNCH_EXIT_MS);
  };
  el.addEventListener('pointerdown', exit, { once: true });
  window.setTimeout(exit, exitDelay(performance.now()));
}
