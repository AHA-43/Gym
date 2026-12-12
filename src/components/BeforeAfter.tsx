import { useRef, useState } from 'react';
import { Icon } from './Icon';

/**
 * Before/after slider. The AFTER photo sits on the left and the BEFORE on the right
 * (matches the RTL side-by-side order). Drag, or use the range input (keyboard / screen reader).
 */
export function BeforeAfter({
  before,
  after,
  beforeLabel,
  afterLabel,
}: {
  before: string;
  after: string;
  beforeLabel: string;
  afterLabel: string;
}) {
  const [pos, setPos] = useState(50);
  const box = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);
  const move = (clientX: number) => {
    const r = box.current?.getBoundingClientRect();
    if (!r) return;
    setPos(Math.min(100, Math.max(0, Math.round(((clientX - r.left) / r.width) * 100))));
  };
  return (
    <div>
      <div
        ref={box}
        dir="ltr"
        className="relative aspect-[3/4] w-full select-none overflow-hidden rounded-xl bg-blue-100 shadow-soft"
        style={{ touchAction: 'pan-y' }}
        onPointerDown={(e) => {
          dragging.current = true;
          e.currentTarget.setPointerCapture(e.pointerId);
          move(e.clientX);
        }}
        onPointerMove={(e) => dragging.current && move(e.clientX)}
        onPointerUp={() => (dragging.current = false)}
        onPointerCancel={() => (dragging.current = false)}
      >
        <img src={before} alt={beforeLabel} className="absolute inset-0 h-full w-full object-cover" draggable={false} />
        <img
          src={after}
          alt={afterLabel}
          className="absolute inset-0 h-full w-full object-cover"
          style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}
          draggable={false}
        />
        <span className="absolute start-2 top-2 rounded-full bg-surface/90 px-2.5 py-0.5 text-caption font-semibold shadow-soft">
          الحين
        </span>
        <span className="absolute end-2 top-2 rounded-full bg-surface/90 px-2.5 py-0.5 text-caption font-semibold shadow-soft">
          البداية
        </span>
        <div className="ba-handle" style={{ left: `${pos}%` }} aria-hidden="true">
          <span className="ba-knob">
            <Icon name="swap" size={20} />
          </span>
        </div>
      </div>
      <label className="mt-3 block text-center text-caption font-semibold text-muted" htmlFor="ba-range">
        اسحبي الفاصل (أو هذا الشريط) للمقارنة
      </label>
      <input
        id="ba-range"
        type="range"
        min={0}
        max={100}
        value={pos}
        onChange={(e) => setPos(Number(e.target.value))}
        className="mt-1 h-11 w-full accent-[rgb(var(--c-pink-ink))]"
        aria-valuetext={`تظهر صورة الحين ${pos}%`}
      />
    </div>
  );
}
