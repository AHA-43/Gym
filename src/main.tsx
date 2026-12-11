import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { App } from './App';
import { ToastProvider } from './components/Toast';
import './styles/index.css';
import { setupAutoUpdate } from './lib/autoUpdate';
import { runLaunch } from './lib/launch';

setupAutoUpdate();

// QA: `?date=YYYY-MM-DD` previews another day (kept for this tab only).
try {
  const q = new URLSearchParams(window.location.search).get('date');
  if (q && /^\d{4}-\d{2}-\d{2}$/.test(q)) sessionStorage.setItem('khotati-date', q);
  if (new URLSearchParams(window.location.search).get('hints') === '0') sessionStorage.setItem('khotati-nohints', '1');
} catch {
  /* storage blocked */
}

// Ripple: soft ink from the touch point on primary buttons (purely decorative).
document.addEventListener(
  'pointerdown',
  (e) => {
    const btn = (e.target as Element | null)?.closest?.<HTMLElement>('.ripple');
    if (!btn || (btn as HTMLButtonElement).disabled || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const r = btn.getBoundingClientRect();
    const size = Math.max(r.width, r.height) * 2.2;
    const wave = document.createElement('span');
    wave.className = 'ripple-wave';
    wave.setAttribute('aria-hidden', 'true');
    wave.style.cssText = `width:${size}px;height:${size}px;left:${e.clientX - r.left - size / 2}px;top:${e.clientY - r.top - size / 2}px`;
    btn.appendChild(wave);
    wave.addEventListener('animationend', () => wave.remove(), { once: true });
  },
  { passive: true },
);

// Tap glow: a soft light blooms where the finger lands, then fades.
document.addEventListener(
  'pointerdown',
  (e) => {
    const el = (e.target as Element | null)?.closest?.<HTMLElement>('.tap-glow');
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const r = el.getBoundingClientRect();
    el.style.setProperty('--gx', `${e.clientX - r.left}px`);
    el.style.setProperty('--gy', `${e.clientY - r.top}px`);
    el.classList.add('is-glowing');
    const off = () => el.classList.remove('is-glowing');
    window.addEventListener('pointerup', off, { once: true });
    window.addEventListener('pointercancel', off, { once: true });
  },
  { passive: true },
);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <ToastProvider>
        <App />
      </ToastProvider>
    </BrowserRouter>
  </StrictMode>,
);

runLaunch();
