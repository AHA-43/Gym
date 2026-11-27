import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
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
  const timer = useRef<number | undefined>(undefined);
  const show = useCallback((o: ToastOptions) => {
    window.clearTimeout(timer.current);
    const t = { ...o, id: Date.now() };
    setToast(t);
    timer.current = window.setTimeout(() => setToast((cur) => (cur?.id === t.id ? null : cur)), o.durationMs ?? 4000);
  }, []);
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
            className="anim-screen pointer-events-auto flex w-full max-w-md items-center gap-3 rounded-lg bg-navy px-4 py-2 text-white shadow-lift"
          >
            <Icon name={toast.icon ?? 'check'} size={20} />
            <span className="flex-1 py-1.5">{toast.message}</span>
            {toast.actionLabel && (
              <button
                type="button"
                className="pressable min-h-tap rounded-md px-3 font-bold text-pink-100 underline-offset-4 hover:underline"
                onClick={() => {
                  toast.onAction?.();
                  setToast(null);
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
