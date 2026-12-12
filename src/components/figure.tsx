/**
 * Illustration kit: an anatomically-proportioned woman figure built from a
 * joint skeleton (forward kinematics), plus realistic gym-equipment parts.
 * Coordinates: 160×100 box, floor at y = 88. Angles in degrees, SVG space
 * (0 = right, 90 = down, -90 = up).
 */
import { createContext, useContext, type ReactNode } from 'react';
import type { MuscleId } from '../data/muscles';

export type Pt = { x: number; y: number };
const rad = (d: number) => (d * Math.PI) / 180;
export const dir = (d: number): Pt => ({ x: Math.cos(rad(d)), y: Math.sin(rad(d)) });
export const add = (a: Pt, v: Pt, k = 1): Pt => ({ x: a.x + v.x * k, y: a.y + v.y * k });
export const p = (x: number, y: number): Pt => ({ x, y });

/** Segment lengths of the figure (side view). */
export const L = { torso: 22, neck: 3, head: 5.4, upper: 13, fore: 11.5, thigh: 18, shin: 17, foot: 6.5 } as const;

export const C = {
  skin: '#E2AE8B',
  skinShade: '#C99474',
  hair: '#3A2721',
  top: '#EE8FAA',
  topShade: '#D9688A',
  legs: '#3F4D70',
  legsShade: '#2E3A59',
  shoe: '#FFFFFF',
  sole: '#B7C2D3',
  frame: '#6EA8DC',
  frameDark: '#4F86BE',
  frameLight: '#A9CDEE',
  steel: '#9AAABD',
  steelDark: '#6F8096',
  pad: '#2B3245',
  padLight: '#46506A',
  plate: '#8796AB',
  plateDark: '#64748B',
  pin: '#D9688A',
  cable: '#2B3245',
  arrow: '#A8395C',
} as const;

/** Muscles to light up on the figure: 1 = working, 0.5 = helping. Provided by <Illustration muscles />. */
export type Highlight = Partial<Record<MuscleId, 1 | 0.5>>;
export const HighlightCtx = createContext<Highlight>({});
export const HL_COLOR = '#E0245E';

/** Soft colored patches on the near side of the side-view figure. */
function SideHighlights({ pose, j }: { pose: SidePose; j: Joints }) {
  const hl = useContext(HighlightCtx);
  const ids = Object.keys(hl) as MuscleId[];
  if (!ids.length) return null;
  const fwd = dir(pose.torso + 90 * pose.face);
  const along = (k: number, off = 0) => add(add(j.hip, dir(pose.torso), L.torso * k), fwd, off);
  return (
    <g pointerEvents="none">
      {ids.map((id) => {
        const o = hl[id]! * 0.55;
        const f = { fill: HL_COLOR, opacity: o };
        switch (id) {
          case 'glutes':
            return <circle key={id} cx={j.hip.x} cy={j.hip.y} r={5.2} {...f} />;
          case 'abductors': {
            const c = add(j.hip, dir(pose.torso), 3.5);
            return <circle key={id} cx={c.x} cy={c.y} r={4.2} {...f} />;
          }
          case 'quads':
            return <path key={id} d={capsule(add(j.hip, dir(pose.leg.thigh), 3), add(j.kn, dir(pose.leg.thigh), -2), 4.2, 3.3)} {...f} />;
          case 'hamstrings':
            return <path key={id} d={capsule(add(j.hip, dir(pose.leg.thigh), 3), add(j.kn, dir(pose.leg.thigh), -2), 3.6, 2.8)} {...f} />;
          case 'back':
            return <path key={id} d={capsule(along(0.35, -2.2), along(0.9, -2.2), 3.4, 3.2)} {...f} />;
          case 'chest': {
            const c = along(0.78, 2.6);
            return <circle key={id} cx={c.x} cy={c.y} r={3.6} {...f} />;
          }
          case 'abs':
            return <path key={id} d={capsule(along(0.12, 2.4), along(0.5, 2.4), 2.8, 2.8)} {...f} />;
          case 'shoulders':
            return <circle key={id} cx={j.sh.x} cy={j.sh.y} r={3.7} {...f} />;
          case 'biceps':
          case 'triceps':
            return <path key={id} d={capsule(add(j.sh, dir(pose.arm.upper), 2), add(j.el, dir(pose.arm.upper), -1), 2.6, 2.2)} {...f} />;
        }
      })}
    </g>
  );
}

/** Tapered capsule between a (radius ra) and b (radius rb). */
export function capsule(a: Pt, b: Pt, ra: number, rb: number): string {
  const t = Math.atan2(b.y - a.y, b.x - a.x);
  const n = { x: -Math.sin(t), y: Math.cos(t) };
  const f = (v: number) => v.toFixed(2);
  const a1 = add(a, n, ra);
  const b1 = add(b, n, rb);
  const b2 = add(b, n, -rb);
  const a2 = add(a, n, -ra);
  return `M${f(a1.x)},${f(a1.y)} L${f(b1.x)},${f(b1.y)} A${rb},${rb} 0 0 0 ${f(b2.x)},${f(b2.y)} L${f(a2.x)},${f(a2.y)} A${ra},${ra} 0 0 0 ${f(a1.x)},${f(a1.y)} Z`;
}

const Seg = ({ a, b, ra, rb, fill }: { a: Pt; b: Pt; ra: number; rb: number; fill: string }) => <path d={capsule(a, b, ra, rb)} fill={fill} />;

export interface Limb {
  upper: number;
  fore: number;
}
export interface Leg {
  thigh: number;
  shin: number;
  foot?: number;
}

export interface SidePose {
  hip: Pt;
  torso: number;
  head?: number;
  /** 1 = facing right, -1 = facing left. */
  face: 1 | -1;
  arm: Limb;
  leg: Leg;
  farArm?: Limb;
  farLeg?: Leg;
}

export interface Joints {
  hip: Pt;
  sh: Pt;
  head: Pt;
  el: Pt;
  ha: Pt;
  kn: Pt;
  an: Pt;
  toe: Pt;
  fel: Pt;
  fha: Pt;
  fkn: Pt;
  fan: Pt;
  ftoe: Pt;
}

export function fk(s: SidePose): Joints {
  const sh = add(s.hip, dir(s.torso), L.torso);
  const head = add(sh, dir(s.head ?? s.torso), L.neck + L.head);
  const el = add(sh, dir(s.arm.upper), L.upper);
  const ha = add(el, dir(s.arm.fore), L.fore);
  const kn = add(s.hip, dir(s.leg.thigh), L.thigh);
  const an = add(kn, dir(s.leg.shin), L.shin);
  const toe = add(an, dir(s.leg.foot ?? s.leg.shin - 90 * s.face), L.foot);
  const fa = s.farArm ?? s.arm;
  const fl = s.farLeg ?? s.leg;
  const back = { x: -1.6 * s.face, y: -0.4 };
  const fsh = add(sh, back);
  const fhip = add(s.hip, back);
  const fel = add(fsh, dir(fa.upper), L.upper);
  const fha = add(fel, dir(fa.fore), L.fore);
  const fkn = add(fhip, dir(fl.thigh), L.thigh);
  const fan = add(fkn, dir(fl.shin), L.shin);
  const ftoe = add(fan, dir(fl.foot ?? fl.shin - 90 * s.face), L.foot);
  return { hip: s.hip, sh, head, el, ha, kn, an, toe, fel, fha, fkn, fan, ftoe };
}

function Head({ c, up, face }: { c: Pt; up: number; face: 1 | -1 }) {
  const u = dir(up);
  const fr = dir(up + 90 * face);
  const skin = add(add(c, fr, 1.1), u, -0.5);
  const bun = add(add(c, fr, -4.6), u, 2.6);
  const eye = add(add(c, fr, 3.4), u, 0.4);
  return (
    <g>
      <circle cx={bun.x} cy={bun.y} r={2.7} fill={C.hair} />
      <circle cx={c.x} cy={c.y} r={L.head + 0.5} fill={C.hair} />
      <circle cx={skin.x} cy={skin.y} r={L.head - 0.5} fill={C.skin} />
      <circle cx={eye.x} cy={eye.y} r={0.65} fill={C.hair} />
    </g>
  );
}

function Shoe({ an, toe }: { an: Pt; toe: Pt }) {
  return (
    <g>
      <path d={capsule(an, toe, 2.6, 2.2)} fill={C.shoe} stroke={C.sole} strokeWidth={0.8} />
    </g>
  );
}

/** Side-view figure. `front` is drawn after the body (e.g. handles held in front). */
export function SideFigure({ pose, front }: { pose: SidePose; front?: ReactNode }) {
  const j = fk(pose);
  const fsh = add(j.sh, { x: -1.6 * pose.face, y: -0.4 });
  const fhip = add(j.hip, { x: -1.6 * pose.face, y: -0.4 });
  const neckBase = add(j.sh, dir(pose.torso), 1);
  return (
    <g>
      {/* far limbs (shaded) */}
      <Seg a={fhip} b={j.fkn} ra={5} rb={3.9} fill={C.legsShade} />
      <Seg a={j.fkn} b={j.fan} ra={3.6} rb={2.4} fill={C.legsShade} />
      <Shoe an={j.fan} toe={j.ftoe} />
      <Seg a={fsh} b={j.fel} ra={2.9} rb={2.3} fill={C.topShade} />
      <Seg a={j.fel} b={j.fha} ra={2.1} rb={1.6} fill={C.skinShade} />
      <circle cx={j.fha.x} cy={j.fha.y} r={2} fill={C.skinShade} />
      {/* torso */}
      <Seg a={neckBase} b={add(j.head, dir(pose.head ?? pose.torso), -L.head)} ra={2} rb={1.8} fill={C.skin} />
      <Seg a={j.hip} b={j.sh} ra={6.2} rb={5.6} fill={C.top} />
      <path d={capsule(j.hip, add(j.hip, dir(pose.torso), 5), 6.3, 6)} fill={C.legs} />
      {/* near leg */}
      <Seg a={j.hip} b={j.kn} ra={5.4} rb={4} fill={C.legs} />
      <Seg a={j.kn} b={j.an} ra={3.8} rb={2.5} fill={C.legs} />
      <Shoe an={j.an} toe={j.toe} />
      <Head c={j.head} up={pose.head ?? pose.torso} face={pose.face} />
      {/* near arm */}
      <Seg a={j.sh} b={j.el} ra={3.1} rb={2.4} fill={C.top} />
      <Seg a={j.el} b={j.ha} ra={2.2} rb={1.7} fill={C.skin} />
      <circle cx={j.ha.x} cy={j.ha.y} r={2.1} fill={C.skin} />
      <SideHighlights pose={pose} j={j} />
      {front}
    </g>
  );
}

/* ───────────── Front-view figure ───────────── */

export interface FrontPose {
  cx: number;
  hipY: number;
  /** Arms (viewer's left / right). */
  left: Limb;
  right: Limb;
  legL: Leg & { thighLen?: number; shinLen?: number };
  legR: Leg & { thighLen?: number; shinLen?: number };
}

export function frontJoints(f: FrontPose) {
  const shY = f.hipY - 21;
  const shL = p(f.cx - 7.5, shY + 1.5);
  const shR = p(f.cx + 7.5, shY + 1.5);
  const elL = add(shL, dir(f.left.upper), L.upper);
  const haL = add(elL, dir(f.left.fore), L.fore);
  const elR = add(shR, dir(f.right.upper), L.upper);
  const haR = add(elR, dir(f.right.fore), L.fore);
  const hipL = p(f.cx - 4.5, f.hipY);
  const hipR = p(f.cx + 4.5, f.hipY);
  const knL = add(hipL, dir(f.legL.thigh), f.legL.thighLen ?? L.thigh);
  const anL = add(knL, dir(f.legL.shin), f.legL.shinLen ?? L.shin);
  const knR = add(hipR, dir(f.legR.thigh), f.legR.thighLen ?? L.thigh);
  const anR = add(knR, dir(f.legR.shin), f.legR.shinLen ?? L.shin);
  const head = p(f.cx, shY - 8.6);
  return { shY, shL, shR, elL, haL, elR, haR, hipL, hipR, knL, anL, knR, anR, head };
}

function FrontHighlights({ j, cx, hipY }: { j: ReturnType<typeof frontJoints>; cx: number; hipY: number }) {
  const hl = useContext(HighlightCtx);
  const ids = Object.keys(hl) as MuscleId[];
  if (!ids.length) return null;
  return (
    <g pointerEvents="none">
      {ids.map((id) => {
        const f = { fill: HL_COLOR, opacity: hl[id]! * 0.55 };
        const pair = (a: Pt, b: Pt, ra: number, rb: number, k: string) => (
          <path key={k} d={capsule(a, b, ra, rb)} {...f} />
        );
        switch (id) {
          case 'chest':
            return <ellipse key={id} cx={cx} cy={j.shY + 6} rx={6.4} ry={3.6} {...f} />;
          case 'back':
            return <ellipse key={id} cx={cx} cy={j.shY + 8} rx={6} ry={6.5} {...f} />;
          case 'abs':
            return <rect key={id} x={cx - 3.4} y={j.shY + 11} width={6.8} height={Math.max(4, hipY - j.shY - 15)} rx={2.6} {...f} />;
          case 'shoulders':
            return (
              <g key={id}>
                <circle cx={j.shL.x} cy={j.shL.y} r={3.5} {...f} />
                <circle cx={j.shR.x} cy={j.shR.y} r={3.5} {...f} />
              </g>
            );
          case 'biceps':
          case 'triceps':
            return (
              <g key={id}>
                {pair(j.shL, j.elL, 2.5, 2.1, 'l')}
                {pair(j.shR, j.elR, 2.5, 2.1, 'r')}
              </g>
            );
          case 'glutes':
          case 'abductors':
            return <ellipse key={id} cx={cx} cy={hipY - 1} rx={7.4} ry={4} {...f} />;
          case 'quads':
          case 'hamstrings':
            return (
              <g key={id}>
                {pair(j.hipL, j.knL, 3.8, 3, 'l')}
                {pair(j.hipR, j.knR, 3.8, 3, 'r')}
              </g>
            );
        }
      })}
    </g>
  );
}

export function FrontFigure({ pose, front }: { pose: FrontPose; front?: ReactNode }) {
  const j = frontJoints(pose);
  const { cx, hipY } = pose;
  const torso = `M${cx - 8.5},${j.shY + 0.5} Q${cx},${j.shY - 2} ${cx + 8.5},${j.shY + 0.5} L${cx + 6.2},${hipY - 6} L${cx + 7.5},${hipY + 1} L${cx - 7.5},${hipY + 1} L${cx - 6.2},${hipY - 6} Z`;
  return (
    <g>
      {/* legs */}
      <Seg a={j.hipL} b={j.knL} ra={5} rb={4} fill={C.legs} />
      <Seg a={j.knL} b={j.anL} ra={3.7} rb={2.5} fill={C.legs} />
      <Seg a={j.hipR} b={j.knR} ra={5} rb={4} fill={C.legs} />
      <Seg a={j.knR} b={j.anR} ra={3.7} rb={2.5} fill={C.legs} />
      <ellipse cx={j.anL.x - 0.5} cy={j.anL.y + 1.5} rx={3} ry={2.2} fill={C.shoe} stroke={C.sole} strokeWidth={0.8} />
      <ellipse cx={j.anR.x + 0.5} cy={j.anR.y + 1.5} rx={3} ry={2.2} fill={C.shoe} stroke={C.sole} strokeWidth={0.8} />
      <path d={`M${cx - 7.5},${hipY - 4} L${cx + 7.5},${hipY - 4} L${cx + 7.8},${hipY + 2} L${cx - 7.8},${hipY + 2} Z`} fill={C.legs} />
      {/* neck + torso */}
      <Seg a={p(cx, j.shY + 1)} b={p(cx, j.head.y + 3)} ra={2.2} rb={2} fill={C.skin} />
      <path d={torso} fill={C.top} />
      {/* arms */}
      <Seg a={j.shL} b={j.elL} ra={3.1} rb={2.4} fill={C.top} />
      <Seg a={j.elL} b={j.haL} ra={2.2} rb={1.7} fill={C.skin} />
      <circle cx={j.haL.x} cy={j.haL.y} r={2.1} fill={C.skin} />
      <Seg a={j.shR} b={j.elR} ra={3.1} rb={2.4} fill={C.top} />
      <Seg a={j.elR} b={j.haR} ra={2.2} rb={1.7} fill={C.skin} />
      <circle cx={j.haR.x} cy={j.haR.y} r={2.1} fill={C.skin} />
      <FrontHighlights j={j} cx={cx} hipY={hipY} />
      {/* head (front): bun on top, hair framing face */}
      <circle cx={cx} cy={j.head.y - 6.2} r={2.6} fill={C.hair} />
      <circle cx={cx} cy={j.head.y} r={L.head + 0.4} fill={C.hair} />
      <ellipse cx={cx} cy={j.head.y + 0.9} rx={4.4} ry={4.9} fill={C.skin} />
      <circle cx={cx - 1.7} cy={j.head.y + 0.6} r={0.6} fill={C.hair} />
      <circle cx={cx + 1.7} cy={j.head.y + 0.6} r={0.6} fill={C.hair} />
      {front}
    </g>
  );
}

/* ───────────── Equipment parts ───────────── */

/** Steel tube frame (brand blue) with a highlight. */
export function Tube({ d, w = 4.2 }: { d: string; w?: number }) {
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} stroke={C.frameDark} strokeWidth={w} />
      <path d={d} stroke={C.frame} strokeWidth={w - 1.4} />
      <path d={d} stroke={C.frameLight} strokeWidth={0.8} strokeOpacity={0.9} />
    </g>
  );
}

/** Upholstered pad (rounded, dark, with a sheen line). `angle` rotates around its centre. */
export function Pad({ x, y, w, h, angle = 0, r = 2.5 }: { x: number; y: number; w: number; h: number; angle?: number; r?: number }) {
  return (
    <g transform={`rotate(${angle} ${x + w / 2} ${y + h / 2})`}>
      <rect x={x} y={y} width={w} height={h} rx={r} fill={C.pad} />
      <rect x={x + 1.2} y={y + 0.9} width={Math.max(0, w - 2.4)} height={Math.min(1.2, h / 4)} rx={0.6} fill={C.padLight} />
    </g>
  );
}

/** Roller pad seen end-on. */
export function Roller({ c, r = 3.4 }: { c: Pt; r?: number }) {
  return (
    <g>
      <circle cx={c.x} cy={c.y} r={r} fill={C.pad} />
      <circle cx={c.x - r * 0.3} cy={c.y - r * 0.3} r={r * 0.35} fill={C.padLight} />
    </g>
  );
}

/** Weight stack: guide rods, plates, top plate and the pink selector pin. */
export function Stack({ x, y = 44, h = 44, w = 15, sel = 3, lift = 0 }: { x: number; y?: number; h?: number; w?: number; sel?: number; lift?: number }) {
  const plates = Math.floor((h - 8) / 3.4);
  const top = y + h - plates * 3.4;
  const up = lift * 9; // selected plates rise while she lifts
  return (
    <g>
      <rect x={x - 2} y={y - 3} width={w + 4} height={h + 3} rx={1.5} fill="none" stroke={C.steelDark} strokeWidth={1.6} />
      <line x1={x + 3} x2={x + 3} y1={y - 2} y2={y + h} stroke={C.steel} strokeWidth={1} />
      <line x1={x + w - 3} x2={x + w - 3} y1={y - 2} y2={y + h} stroke={C.steel} strokeWidth={1} />
      <rect x={x} y={top - 4 - up} width={w} height={3.2} rx={0.8} fill={C.steelDark} />
      {Array.from({ length: plates }, (_, i) => (
        <rect key={i} x={x} y={top + i * 3.4 - (i < sel ? up : 0)} width={w} height={3} rx={0.6} fill={i < sel ? C.plateDark : C.plate} />
      ))}
      <rect x={x + w - 1} y={top + (sel - 1) * 3.4 + 0.6 - up} width={4.5} height={1.8} rx={0.9} fill={C.pin} />
      <line x1={x + w / 2} x2={x + w / 2} y1={y - 3} y2={top - 4 - up} stroke={C.cable} strokeWidth={1.1} />
    </g>
  );
}

export function Pulley({ c, r = 3 }: { c: Pt; r?: number }) {
  return (
    <g>
      <circle cx={c.x} cy={c.y} r={r} fill={C.steel} stroke={C.steelDark} strokeWidth={1} />
      <circle cx={c.x} cy={c.y} r={0.9} fill={C.steelDark} />
    </g>
  );
}

export function Cable({ d }: { d: string }) {
  return <path d={d} fill="none" stroke={C.cable} strokeWidth={1.1} strokeLinecap="round" />;
}

/** Grip/handle as a short dark capsule. */
export function Grip({ a, b, w = 1.8 }: { a: Pt; b: Pt; w?: number }) {
  return <path d={capsule(a, b, w, w)} fill={C.pad} />;
}

/** Soft floor shadow. */
export function Shadow({ cx, w }: { cx: number; w: number }) {
  return <ellipse cx={cx} cy={88.6} rx={w / 2} ry={2.2} fill="#2E3A59" opacity={0.1} />;
}

/** Movement arrow (pink). `markerId` must be unique per SVG. */
export function Arrow({ d, markerId }: { d: string; markerId: string }) {
  return (
    <path
      d={d}
      fill="none"
      stroke={C.arrow}
      strokeWidth={1.8}
      strokeLinecap="round"
      markerEnd={`url(#${markerId})`}
    />
  );
}

/* ───────────── Motion helpers ───────────── */

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const lerpPt = (a: Pt, b: Pt, t: number): Pt => ({ x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t) });
const deg = (r: number) => (r * 180) / Math.PI;

/**
 * Two-bone inverse kinematics: angles for upper/lower segments so the end
 * (hand/ankle) reaches `target` from `root`. bend = 1 puts the middle joint
 * clockwise of the root→target line (below it when reaching right).
 */
export function ik(root: Pt, target: Pt, l1: number, l2: number, bend: 1 | -1): { a: number; b: number } {
  const dx = target.x - root.x;
  const dy = target.y - root.y;
  const d = Math.min(l1 + l2 - 0.01, Math.max(Math.abs(l1 - l2) + 0.01, Math.hypot(dx, dy)));
  const base = Math.atan2(dy, dx);
  const ang = Math.acos(Math.min(1, Math.max(-1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d))));
  const a = base + bend * ang;
  const mid = { x: root.x + Math.cos(a) * l1, y: root.y + Math.sin(a) * l1 };
  const b = Math.atan2(target.y - mid.y, target.x - mid.x);
  return { a: deg(a), b: deg(b) };
}

/** Arm angles so the hand reaches `hand` (side view). */
export function armTo(hip: Pt, torso: number, hand: Pt, bend: 1 | -1 = 1): Limb {
  const sh = add(hip, dir(torso), L.torso);
  const r = ik(sh, hand, L.upper, L.fore, bend);
  return { upper: r.a, fore: r.b };
}

/** Leg angles so the ankle reaches `ankle` (side view). */
export function legTo(hip: Pt, ankle: Pt, bend: 1 | -1 = -1, foot?: number): Leg {
  const r = ik(hip, ankle, L.thigh, L.shin, bend);
  return { thigh: r.a, shin: r.b, foot };
}

/** Smooth ping-pong 0→1→0 with holds at each end; period in ms. */
export function pingPong(ms: number, period = 2600): number {
  const p = (ms % period) / period;
  const hold = 0.14;
  const move = (1 - 2 * hold) / 2;
  const ease = (x: number) => (x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2);
  if (p < move) return ease(p / move);
  if (p < move + hold) return 1;
  if (p < 2 * move + hold) return 1 - ease((p - move - hold) / move);
  return 0;
}
