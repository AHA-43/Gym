import { useState } from 'react';
import { colors } from '../styles/tokens';
import { fmt } from './Stepper';

export interface Point {
  label: string;
  value: number;
}

/**
 * Tiny dependency-free line chart (keeps the JS budget low).
 * RTL: time runs right → left (oldest on the right, newest on the left),
 * matching the reading direction. Values are also listed in a visually
 * hidden table for screen readers.
 */
export function LineChart({
  points,
  unit,
  height = 160,
  title,
}: {
  points: readonly Point[];
  unit: string;
  height?: number;
  title: string;
}) {
  const [sel, setSel] = useState<number | null>(null);
  const W = 320;
  const H = height;
  const pad = { t: 16, b: 28, x: 34 };
  if (points.length === 0) return null;
  const vals = points.map((p) => p.value);
  let lo = Math.min(...vals);
  let hi = Math.max(...vals);
  if (lo === hi) {
    lo -= 1;
    hi += 1;
  }
  const span = hi - lo;
  lo -= span * 0.15;
  hi += span * 0.15;
  const n = points.length;
  // RTL: index 0 (oldest) at the right edge.
  const x = (i: number) => (n === 1 ? W / 2 : W - pad.x - (i * (W - 2 * pad.x)) / (n - 1));
  const y = (v: number) => pad.t + (1 - (v - lo) / (hi - lo)) * (H - pad.t - pad.b);
  const d = points.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.value).toFixed(1)}`).join(' ');
  const area = `${d} L${x(n - 1).toFixed(1)},${H - pad.b} L${x(0).toFixed(1)},${H - pad.b} Z`;
  const last = points[n - 1]!;
  const showIdx = n <= 6 ? points.map((_, i) => i) : [0, Math.floor((n - 1) / 2), n - 1];

  return (
    <figure className="m-0">
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" aria-hidden="true">
        <defs>
          <linearGradient id="chart-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={colors.pink[400]} stopOpacity="0.35" />
            <stop offset="100%" stopColor={colors.pink[400]} stopOpacity="0" />
          </linearGradient>
        </defs>
        {[0, 0.5, 1].map((f) => (
          <line
            key={f}
            x1={pad.x / 2}
            x2={W - pad.x / 2}
            y1={pad.t + f * (H - pad.t - pad.b)}
            y2={pad.t + f * (H - pad.t - pad.b)}
            style={{ stroke: 'rgb(var(--c-line))' }}
          />
        ))}
        <path className="chart-area" d={area} fill="url(#chart-fill)" />
        <path
          className="chart-line"
          pathLength={1}
          d={d}
          fill="none"
          style={{ stroke: 'rgb(var(--c-pink-ink))' }}
          strokeWidth="3"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        {points.map((p, i) => (
          <circle
            key={i}
            className="chart-dot"
            style={{
              ['--i' as string]: i,
              fill: i === n - 1 ? 'rgb(var(--c-pink-ink))' : 'rgb(var(--c-surface))',
              stroke: 'rgb(var(--c-pink-ink))',
            }}
            cx={x(i)}
            cy={y(p.value)}
            r={i === n - 1 ? 5.5 : 3.5}
            strokeWidth="2"
          />
        ))}
        {points.map((_, i) => (
          <circle
            key={`hit-${i}`}
            cx={x(i)}
            cy={y(points[i]!.value)}
            r="16"
            fill="transparent"
            style={{ cursor: 'pointer' }}
            onPointerDown={() => setSel((c) => (c === i ? null : i))}
          />
        ))}
        {sel !== null && (
          <g data-testid="chart-tip" pointerEvents="none">
            <rect
              x={Math.min(Math.max(x(sel) - 38, 2), W - 78)}
              y={Math.max(y(points[sel]!.value) - 40, 2)}
              width="76"
              height="26"
              rx="8"
              style={{ fill: 'rgb(var(--c-navy))' }}
            />
            <text
              x={Math.min(Math.max(x(sel), 40), W - 40)}
              y={Math.max(y(points[sel]!.value) - 22, 20)}
              textAnchor="middle"
              fontSize="12"
              fontWeight="700"
              style={{ fill: 'rgb(var(--c-surface))' }}
              direction="ltr"
            >
              {fmt(points[sel]!.value)} {unit}
            </text>
          </g>
        )}
        <text
          x={x(n - 1)}
          y={y(last.value) - 10}
          textAnchor="middle"
          fontSize="13"
          fontWeight="700"
          style={{ fill: 'rgb(var(--c-navy))' }}
          direction="ltr"
        >
          {fmt(last.value)}
        </text>
        {showIdx.map((i) => (
          <text key={i} x={x(i)} y={H - 8} textAnchor="middle" fontSize="13" style={{ fill: 'rgb(var(--c-muted))' }}>
            {points[i]!.label}
          </text>
        ))}
      </svg>
      <figcaption className="sr-only">
        <table>
          <caption>{title}</caption>
          <tbody>
            {points.map((p, i) => (
              <tr key={i}>
                <th>{p.label}</th>
                <td>
                  {fmt(p.value)} {unit}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </figcaption>
    </figure>
  );
}

export function Sparkline({ values, label }: { values: readonly number[]; label: string }) {
  const W = 80;
  const H = 28;
  if (values.length < 2) return <span className="sr-only">{label}</span>;
  const lo = Math.min(...values);
  const hi = Math.max(...values);
  const n = values.length;
  const x = (i: number) => W - 2 - (i * (W - 4)) / (n - 1);
  const y = (v: number) => (hi === lo ? H / 2 : 3 + (1 - (v - lo) / (hi - lo)) * (H - 6));
  const d = values.map((v, i) => `${i ? 'L' : 'M'}${x(i)},${y(v)}`).join(' ');
  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label}>
      <path
        className="chart-line"
        pathLength={1}
        d={d}
        fill="none"
        stroke={colors.pink.ink}
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle className="chart-dot" cx={x(n - 1)} cy={y(values[n - 1]!)} r="3" fill={colors.pink.ink} />
    </svg>
  );
}
