import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { prefersReducedMotion } from '../hooks/useMotion';
import { Icon, type IconName } from './Icon';

export interface ToastOptions {
  message: string;
  icon?: IconName;
  /** Undo instead of confirm dialogs (error recovery). */
  actionLabel?: string;
  onAction?: () => void;
  durationMs?: number;
}

interface ToastState extends ToastOptions {
  id: number;
}

const Ctx = createContext<(o: ToastOptions) => void>(() => {});

export function useToast() {
  return useContext(Ctx);
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<ToastState | null>(null);
  const [leaving, setLeaving] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  const drag = useRef<number | null>(null);
  const [dx, setDx] = useState(0);
  const dismiss = useCallback((id: number) => {
    const wait = prefersReducedMotion() ? 0 : 200;
    setLeaving(true);
    window.setTimeout(() => {
      setToast((cur) => (cur?.id === id ? null : cur));
      setLeaving(false);
      setDx(0);
    }, wait);
  }, []);
  const show = useCallback(
    (o: ToastOptions) => {
      window.clearTimeout(timer.current);
      const t = { ...o, id: Date.now() };
      setLeaving(false);
      setDx(0);
      setToast(t);
      timer.current = window.setTimeout(() => dismiss(t.id), o.durationMs ?? 4000);
    },
    [dismiss],
  );
  useEffect(() => () => window.clearTimeout(timer.current), []);
  // Sheets and overlays ask the toast to step aside so it never covers their options.
  useEffect(() => {
    const hide = () => setToast(null);
    window.addEventListener('khotati:hide-toast', hide);
    return () => window.removeEventListener('khotati:hide-toast', hide);
  }, []);

  return (
    <Ctx.Provider value={show}>
      {children}
      <div
        aria-live="polite"
        aria-atomic="true"
        className="pointer-events-none fixed inset-x-0 z-[60] flex justify-center px-4"
        style={{ bottom: 'calc(env(safe-area-inset-bottom) + 156px)' }}
      >
        {toast && (
          <div
            key={toast.id}
            role="status"
            className={`anim-toast pointer-events-auto flex w-full max-w-md items-center gap-3 rounded-lg bg-ink px-4 py-2 text-white shadow-lift${leaving ? ' is-leaving' : ''}`}
            style={{
              translate: dx ? `${dx}px` : undefined,
              opacity: dx ? 1 - Math.min(0.6, Math.abs(dx) / 200) : undefined,
              touchAction: 'pan-y',
            }}
            onPointerDown={(e) => {
              if ((e.target as HTMLElement).closest('button')) return;
              drag.current = e.clientX;
            }}
            onPointerMove={(e) => {
              if (drag.current !== null) setDx(e.clientX - drag.current);
            }}
            onPointerUp={() => {
              const d = dx;
              drag.current = null;
              if (Math.abs(d) > 70) {
                window.clearTimeout(timer.current);
                dismiss(toast.id);
              } else setDx(0);
            }}
          >
            <Icon name={toast.icon ?? 'check'} size={20} />
            <span className="flex-1 py-1.5">{toast.message}</span>
            {toast.actionLabel && (
              <button
                type="button"
                className="pressable min-h-tap rounded-md px-3 font-bold text-pink-100 underline-offset-4 hover:underline"
                onClick={() => {
                  toast.onAction?.();
                  window.clearTimeout(timer.current);
                  dismiss(toast.id);
                }}
              >
                {toast.actionLabel}
              </button>
            )}
          </div>
        )}
      </div>
    </Ctx.Provider>
  );
}
