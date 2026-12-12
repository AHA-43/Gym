import { useEffect, useId, useRef, useState, type ReactNode, type TouchEvent } from 'react';
import { createPortal } from 'react-dom';
import { prefersReducedMotion } from '../hooks/useMotion';
import { IconButton } from './ui';

/**
 * Bottom sheet (Hick: secondary actions live here). Modal dialog with focus
 * trap, Esc to close, backdrop tap to close, focus returned on close.
 */
export function BottomSheet({
  open,
  onClose,
  title,
  children,
  footer,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const titleId = useId();
  // Keep the sheet mounted for its exit animation (backdrop fades, sheet slides down).
  const [lingering, setLingering] = useState(false);
  const wasOpen = useRef(open);
  useEffect(() => {
    if (wasOpen.current && !open && !prefersReducedMotion()) {
      setLingering(true);
      const id = window.setTimeout(() => setLingering(false), 220);
      wasOpen.current = open;
      return () => window.clearTimeout(id);
    }
    wasOpen.current = open;
  }, [open]);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return;
    window.dispatchEvent(new Event('khotati:hide-toast'));
    const prev = document.activeElement as HTMLElement | null;
    const el = ref.current;
    const focusables = () =>
      el
        ? [...el.querySelectorAll<HTMLElement>('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')].filter(
            (x) => !x.hasAttribute('disabled'),
          )
        : [];
    (focusables()[1] ?? focusables()[0])?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseRef.current();
      if (e.key === 'Tab') {
        const f = focusables();
        if (!f.length) return;
        const first = f[0]!;
        const last = f[f.length - 1]!;
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener('keydown', onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
      prev?.focus?.();
    };
  }, [open]);

  // Drag the handle/header down to dismiss (the close button and Esc still work).
  const drag = useRef<{ y: number; dy: number } | null>(null);
  const onTouchStart = (e: TouchEvent) => {
    drag.current = { y: e.touches[0]!.clientY, dy: 0 };
    if (ref.current) {
      // The entrance animation's fill would override the inline transform.
      ref.current.style.animation = 'none';
      ref.current.style.transition = 'none';
    }
  };
  const onTouchMove = (e: TouchEvent) => {
    if (!drag.current || !ref.current) return;
    const dy = Math.max(0, e.touches[0]!.clientY - drag.current.y);
    drag.current.dy = dy;
    ref.current.style.transform = `translateY(${dy}px)`;
  };
  const onTouchEnd = () => {
    const el = ref.current;
    const dy = drag.current?.dy ?? 0;
    drag.current = null;
    if (!el) return;
    el.style.transition = 'transform 220ms cubic-bezier(0.2, 0.8, 0.2, 1)';
    if (dy > 90) {
      el.style.transform = 'translateY(100%)';
      window.setTimeout(() => onCloseRef.current(), 180);
    } else {
      el.style.transform = '';
    }
  };

  if (!open && !lingering) return null;
  return createPortal(
    <div
      className={`fixed inset-0 z-50 flex flex-col justify-end${open ? '' : ' is-closing pointer-events-none'}`}
      {...(open ? {} : ({ inert: '' } as Record<string, string>))}
    >
      <div className="anim-backdrop absolute inset-0 bg-ink/50" onClick={onClose} aria-hidden="true" />
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="anim-sheet relative mx-auto flex max-h-[88dvh] w-full max-w-xl flex-col rounded-t-xl bg-bg shadow-lift"
      >
        <div className="touch-none pt-2" onTouchStart={onTouchStart} onTouchMove={onTouchMove} onTouchEnd={onTouchEnd} aria-hidden="true">
          <div className="mx-auto h-1.5 w-10 rounded-full bg-[#C9D2E0]" />
        </div>
        <div className="flex items-center gap-2 px-4 pt-1" onTouchStart={onTouchStart} onTouchMove={onTouchMove} onTouchEnd={onTouchEnd}>
          <h2 id={titleId} className="flex-1 text-heading">
            {title}
          </h2>
          <IconButton icon="close" label="إغلاق" onClick={onClose} />
        </div>
        <div className="overflow-y-auto px-4 pb-4">{children}</div>
        {footer && <div className="safe-bottom border-t border-line bg-surface px-4 pt-3">{footer}</div>}
        {!footer && <div className="safe-bottom" />}
      </div>
    </div>,
    document.body,
  );
}
