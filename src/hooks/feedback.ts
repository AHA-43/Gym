/**
 * Action feedback. iOS Safari has no Vibration API, so feedback is visual +
 * optional sound (Web Audio, no files). Vibration is feature-detected for Android.
 */
let ctx: AudioContext | null = null;

function audio(): AudioContext | null {
  try {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    ctx ??= new AC();
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

/** Must be called from a user gesture once so iOS unlocks audio. */
export function unlockAudio(): void {
  const a = audio();
  if (!a) return;
  const b = a.createBuffer(1, 1, 22050);
  const s = a.createBufferSource();
  s.buffer = b;
  s.connect(a.destination);
  s.start(0);
}

function tone(freq: number, start: number, dur: number, gain = 0.18): void {
  const a = audio();
  if (!a) return;
  const o = a.createOscillator();
  const g = a.createGain();
  o.type = 'sine';
  o.frequency.value = freq;
  g.gain.setValueAtTime(0, a.currentTime + start);
  g.gain.linearRampToValueAtTime(gain, a.currentTime + start + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + start + dur);
  o.connect(g).connect(a.destination);
  o.start(a.currentTime + start);
  o.stop(a.currentTime + start + dur + 0.02);
}

export function playTap(enabled: boolean): void {
  if (enabled) tone(880, 0, 0.06, 0.08);
  vibrate(10);
}

export function playDone(enabled: boolean): void {
  if (enabled) {
    tone(660, 0, 0.12);
    tone(990, 0.1, 0.16);
  }
  vibrate(20);
}

export function playTimerEnd(enabled: boolean): void {
  if (enabled) {
    tone(784, 0, 0.18, 0.25);
    tone(784, 0.25, 0.18, 0.25);
    tone(1175, 0.5, 0.35, 0.25);
  }
  vibrate([80, 60, 80]);
}

export function vibrate(p: number | number[]): void {
  if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
    try {
      navigator.vibrate(p);
    } catch {
      /* ignore */
    }
  }
}
