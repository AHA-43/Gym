import { useEffect, useId, useState, type ReactNode } from 'react';
import type { IllustrationKey } from '../data/types';
import { colors } from '../styles/tokens';
import { EXERCISE_MUSCLES, HOME_MUSCLES } from '../data/muscles';
import {
  Arrow,
  C,
  Cable,
  FrontFigure,
  HL_COLOR,
  HighlightCtx,
  type Highlight,
  Grip,
  Pad,
  Pulley,
  Roller,
  Shadow,
  SideFigure,
  Stack,
  Tube,
  add,
  armTo,
  dir,
  fk,
  legTo,
  lerp,
  lerpPt,
  pingPong,
  frontJoints,
  ik,
  p,
  type FrontPose,
  type Leg,
  L,
  type SidePose,
} from '../components/figure';

/**
 * Realistic-leaning exercise illustrations: a proportioned woman figure on
 * detailed machines (frame, upholstery, weight stack with pin, pulleys,
 * cables) and a pink arrow showing the movement. One style for all.
 */
/** t: motion progress, 0 = start position, 1 = end position (the static look). */
type Scene = (m: string, t: number) => ReactNode;

/* Reusable seated pose (facing right). */
const seated = (o: Partial<SidePose> & Pick<SidePose, 'arm'>): SidePose => ({
  hip: p(56, 70),
  torso: -90,
  face: 1,
  leg: { thigh: 0, shin: 90 },
  ...o,
});

const SeatWithBack = ({ x = 44, back = true }: { x?: number; back?: boolean }) => (
  <g>
    <Tube d={`M${x + 12},77 V88 M${x + 2},88 H${x + 22}`} />
    <Pad x={x} y={72.5} w={26} h={4.6} />
    {back && <Pad x={x - 1} y={37} w={5.6} h={35} />}
  </g>
);

const lerp2 = lerpPt;

/** Exercise mat on the floor. */
const Mat = () => <rect x="14" y="86" width="132" height="2.8" rx="1.4" fill={C.top} opacity={0.55} />;

const SCENES: Record<IllustrationKey, Scene> = {
  'hip-thrust': (m, t) => {
    const hip = p(72, lerp(76, 68.5, t));
    const pose: SidePose = {
      hip,
      torso: lerp(195, 180, t),
      head: 176,
      face: 1,
      arm: { upper: lerp(20, 4, t), fore: -32 },
      leg: legTo(hip, p(90, 85.5), -1, 0),
    };
    return (
      <>
        <Shadow cx={80} w={96} />
        <Tube d="M112,88 V26 H134 M100,88 H150" />
        <Pulley c={p(131.5, 26)} />
        <Stack x={124} y={42} h={44} lift={t} />
        <Tube d="M36,78 V88 M50,78 V88" />
        <Pad x={30} y={73.5} w={24} h={5} />
        <Tube d={`M76,${hip.y - 8.5} L112,36`} w={3.6} />
        <SideFigure pose={pose} front={<Pad x={64} y={hip.y - 10} w={16} h={5} r={2.4} />} />
        <Arrow markerId={m} d="M72,52 V40" />
      </>
    );
  },
  'leg-curl': (m, t) => {
    const shin = lerp(-4, -55, t);
    const pose: SidePose = { hip: p(80, 56), torso: 180, head: 186, face: -1, arm: { upper: 110, fore: 180 }, leg: { thigh: 0, shin } };
    const j = fk(pose);
    const roll = add(j.an, dir(shin - 90), 4.6);
    return (
      <>
        <Shadow cx={78} w={90} />
        <Tube d="M118,88 V30 H134 M44,66 V88 M92,66 V88 M100,64 H118" />
        <Pulley c={p(131.5, 30)} />
        <Stack x={124} y={44} h={42} lift={t} />
        <Pad x={34} y={61.5} w={68} h={5} />
        <Tube d={`M100,64 L${roll.x},${roll.y}`} w={3.4} />
        <SideFigure pose={pose} front={<Roller c={roll} />} />
        <Arrow markerId={m} d="M120,58 Q122,46 113,37" />
      </>
    );
  },
  'lat-pulldown': (m, t) => {
    const hip = p(60, 70);
    const hand = lerpPt(p(57.8, 24.1), p(58.5, 47), 1 - t);
    const pose = seated({ hip, torso: -92, arm: armTo(hip, -92, hand, -1), farArm: armTo(hip, -92, add(hand, p(4, 0)), -1) });
    const j = fk(pose);
    return (
      <>
        <Shadow cx={80} w={90} />
        <Tube d="M100,88 V9 M50,9 H120 M90,88 H122" />
        <Pulley c={p(58, 12)} />
        <Pulley c={p(113.5, 12)} />
        <Cable d={`M58,15 V${hand.y - 2} M58,9 H113.5 M113.5,15 V${39 - (1 - t) * 9}`} />
        <Stack x={106} y={42} h={44} lift={1 - t} />
        <SeatWithBack x={48} back={false} />
        <Tube d="M86,62 H100" w={3.4} />
        <Pad x={72} y={59.5} w={15} h={4.4} />
        <SideFigure pose={pose} front={<Grip a={p(hand.x - 12, hand.y + 0.5)} b={p(hand.x + 12, hand.y - 4)} w={1.5} />} />
        <Arrow markerId={m} d={`M${j.ha.x + 14},22 V38`} />
      </>
    );
  },
  'close-grip-pulldown': (m, t) => {
    const hip = p(60, 70);
    const hand = lerpPt(p(63, 24.5), p(63, 45), 1 - t);
    const pose = seated({ hip, torso: -92, arm: armTo(hip, -92, hand, -1) });
    const j = fk(pose);
    return (
      <>
        <Shadow cx={80} w={90} />
        <Tube d="M100,88 V9 M50,9 H120 M90,88 H122" />
        <Pulley c={p(58, 12)} />
        <Pulley c={p(113.5, 12)} />
        <Cable d={`M58,15 L${hand.x},${hand.y - 5} M58,9 H113.5 M113.5,15 V${39 - (1 - t) * 9}`} />
        <Stack x={106} y={42} h={44} lift={1 - t} />
        <SeatWithBack x={48} back={false} />
        <Tube d="M86,62 H100" w={3.4} />
        <Pad x={72} y={59.5} w={15} h={4.4} />
        <SideFigure
          pose={pose}
          front={
            <path
              d={`M${j.ha.x - 3.5},${j.ha.y + 1} L${j.ha.x},${j.ha.y - 5} L${j.ha.x + 3.5},${j.ha.y + 1}`}
              fill="none"
              stroke={C.pad}
              strokeWidth={2.2}
              strokeLinejoin="round"
            />
          }
        />
        <Arrow markerId={m} d="M74,22 V38" />
      </>
    );
  },
  'chest-press': (m, t) => {
    const hand = lerpPt(p(62, 51), p(80.4, 49.4), t);
    const pose = seated({ arm: armTo(p(56, 70), -90, hand, 1) });
    const j = fk(pose);
    return (
      <>
        <Shadow cx={82} w={92} />
        <Tube d="M100,88 V18 H118 M92,88 H126" />
        <Pulley c={p(115.5, 18)} />
        <Stack x={108} y={42} h={44} lift={t} />
        <SeatWithBack />
        <Tube d={`M${j.ha.x + 2},${j.ha.y - 2} L98,24`} w={3.4} />
        <SideFigure pose={pose} front={<Grip a={p(j.ha.x + 1.5, j.ha.y - 6)} b={p(j.ha.x + 1.5, j.ha.y + 5)} />} />
        <Arrow markerId={m} d="M84,62 H98" />
      </>
    );
  },
  'shoulder-press': (m, t) => {
    const hand = lerpPt(p(66, 44), p(68.2, 26.5), t);
    const pose = seated({ arm: armTo(p(56, 70), -90, hand, 1) });
    const j = fk(pose);
    return (
      <>
        <Shadow cx={64} w={100} />
        <Tube d="M38,88 V18 H20 M14,88 H44" />
        <Pulley c={p(21.5, 18)} />
        <Stack x={14} y={42} h={44} lift={t} />
        <SeatWithBack />
        <Tube d={`M38,32 L${j.ha.x},${j.ha.y}`} w={3.4} />
        <SideFigure pose={pose} front={<Grip a={p(j.ha.x - 4, j.ha.y)} b={p(j.ha.x + 4, j.ha.y)} />} />
        <Arrow markerId={m} d="M78,36 V20" />
      </>
    );
  },
  'triceps-pushdown': (m, t) => {
    const pose: SidePose = {
      hip: p(64, 50.5),
      torso: -84,
      face: 1,
      arm: { upper: 95, fore: lerp(-35, 60, t) },
      leg: { thigh: 92, shin: 90 },
      farLeg: { thigh: 84, shin: 93 },
    };
    const j = fk(pose);
    return (
      <>
        <Shadow cx={86} w={80} />
        <Tube d="M98,88 V8 H113 M90,88 H122" />
        <Pulley c={p(94.5, 11)} />
        <Pulley c={p(109.5, 8)} />
        <Stack x={102} y={42} h={44} lift={t} />
        <Cable d={`M94,13 L${j.ha.x + 1},${j.ha.y - 2}`} />
        <SideFigure pose={pose} front={<Grip a={p(j.ha.x - 1, j.ha.y - 2)} b={p(j.ha.x + 2.5, j.ha.y + 2.5)} w={1.4} />} />
        <Arrow markerId={m} d={`M${j.ha.x + 7},${j.ha.y - 8} Q${j.ha.x + 9},${j.ha.y + 2} ${j.ha.x + 4},${j.ha.y + 10}`} />
      </>
    );
  },
  'seated-cable-row': (m, t) => {
    const hand = lerpPt(p(78, 60), p(54.5, 61.5), t);
    const pose: SidePose = {
      hip: p(48, 72),
      torso: lerp(-74, -86, t),
      face: 1,
      arm: armTo(p(48, 72), lerp(-74, -86, t), hand, 1),
      leg: { thigh: -14, shin: 18 },
    };
    const j = fk(pose);
    return (
      <>
        <Shadow cx={74} w={100} />
        <Tube d="M30,80 V88 M60,80 V88 M100,88 V18 H118 M92,88 H124 M90,64 V86" />
        <Pulley c={p(115.5, 18)} />
        <Stack x={108} y={22} h={38} lift={t} />
        <Pad x={24} y={76} w={42} h={4.6} />
        <Pad x={86} y={62} w={4.6} h={20} />
        <Pulley c={p(96, 66)} />
        <Cable d={`M${j.ha.x + 2},${j.ha.y} L96,66 H115.5 V60`} />
        <SideFigure pose={pose} front={<Grip a={p(j.ha.x, j.ha.y - 3)} b={p(j.ha.x + 3, j.ha.y + 2)} />} />
        <Arrow markerId={m} d="M74,54 H60" />
      </>
    );
  },
  'lateral-raise': (m, t) => {
    const pose: FrontPose = {
      cx: 80,
      hipY: 66,
      left: { upper: lerp(105, 182, t), fore: lerp(95, 125, t) },
      right: { upper: lerp(75, -2, t), fore: lerp(85, 55, t) },
      legL: { thigh: 100, shin: 92, thighLen: 6, shinLen: 15 },
      legR: { thigh: 80, shin: 88, thighLen: 6, shinLen: 15 },
    };
    const j = frontJoints(pose);
    return (
      <>
        <Shadow cx={80} w={60} />
        <Tube d="M80,88 V22 H136 M70,88 H90 M128,88 H150" />
        <Pulley c={p(135.5, 22)} />
        <Stack x={128} y={42} h={44} lift={t} />
        <Pad x={66} y={66} w={28} h={5} />
        <Pad x={72} y={36} w={16} h={30} />
        <Tube d={`M${j.shL.x},${j.shL.y - 2} L${j.elL.x},${j.elL.y - 4} M${j.shR.x},${j.shR.y - 2} L${j.elR.x},${j.elR.y - 4}`} w={3.2} />
        <FrontFigure
          pose={pose}
          front={
            <>
              <Pad x={j.elL.x - 3} y={j.elL.y - 7} w={7} h={8} />
              <Pad x={j.elR.x - 4} y={j.elR.y - 7} w={7} h={8} />
            </>
          }
        />
        <Arrow markerId={m} d={`M${j.elL.x - 6},${j.elL.y + 10} Q${j.elL.x - 10},${j.elL.y + 2} ${j.elL.x - 8},${j.elL.y - 6}`} />
      </>
    );
  },
  'biceps-curl': (m, t) => {
    const pose = seated({ hip: p(52, 70), torso: -82, arm: { upper: 35, fore: lerp(30, -75, t) } });
    const j = fk(pose);
    return (
      <>
        <Shadow cx={78} w={90} />
        <Tube d="M104,88 V24 H120 M96,88 H128 M72,62 V88" />
        <Pulley c={p(119.5, 24)} />
        <Stack x={112} y={42} h={44} lift={t} />
        <SeatWithBack x={40} back={false} />
        <Pad x={58} y={57} w={24} h={5} angle={35} />
        <Tube d={`M${j.el.x + 2},${j.el.y + 3} L${j.ha.x + 2},${j.ha.y}`} w={3} />
        <Cable d={`M${j.el.x + 3},${j.el.y + 3} H104`} />
        <SideFigure pose={pose} front={<Grip a={p(j.ha.x - 2.5, j.ha.y - 1)} b={p(j.ha.x + 3, j.ha.y + 1.5)} />} />
        <Arrow markerId={m} d={`M${j.ha.x + 12},${j.ha.y + 12} Q${j.ha.x + 14},${j.ha.y} ${j.ha.x + 6},${j.ha.y - 7}`} />
      </>
    );
  },
  'leg-press': (m, t) => legPress(m, t, p(62, 58), p(76.7, 63.9)),
  'high-foot-leg-press': (m, t) => legPress(m, t, p(60, 50), p(75.7, 58.3)),
  'hip-abduction': (m, t) => {
    const pose: FrontPose = {
      cx: 80,
      hipY: 66,
      left: { upper: 100, fore: 95 },
      right: { upper: 80, fore: 85 },
      legL: { thigh: lerp(112, 148, t), shin: 96, thighLen: 14, shinLen: 14 },
      legR: { thigh: lerp(68, 32, t), shin: 84, thighLen: 14, shinLen: 14 },
    };
    const j = frontJoints(pose);
    return (
      <>
        <Shadow cx={80} w={70} />
        <Tube d="M80,80 V88 M64,88 H96 M128,88 H150 M135.5,22 V40" />
        <Stack x={128} y={42} h={44} lift={t} />
        <Pad x={72} y={36} w={16} h={30} />
        <Pad x={66} y={66} w={28} h={5} />
        <Tube d={`M${j.knL.x - 6},${j.knL.y + 4} L80,78 L${j.knR.x + 6},${j.knR.y + 4}`} w={3.2} />
        <Cable d="M80,79 H128" />
        <FrontFigure
          pose={pose}
          front={
            <>
              <Pad x={j.knL.x - 8} y={j.knL.y - 6} w={5} h={11} />
              <Pad x={j.knR.x + 3} y={j.knR.y - 6} w={5} h={11} />
            </>
          }
        />
        <Arrow markerId={m} d={`M${j.knL.x - 10},${j.knL.y - 9} H${j.knL.x - 19}`} />
        <Arrow markerId={m} d={`M${j.knR.x + 10},${j.knR.y - 9} H${j.knR.x + 19}`} />
      </>
    );
  },
  'ab-crunch': (m, t) => {
    const torso = lerp(-88, -55, t);
    const pose = seated({ hip: p(58, 70), torso, head: lerp(-82, -38, t), arm: { upper: torso - 57, fore: torso + 73 } });
    const j = fk(pose);
    return (
      <>
        <Shadow cx={64} w={100} />
        <Tube d="M46,88 V22 H28 M20,88 H52" />
        <Pulley c={p(29.5, 22)} />
        <Stack x={22} y={42} h={44} lift={t} />
        <SeatWithBack x={46} back={false} />
        <Tube d={`M46,32 L${j.ha.x},${j.ha.y}`} w={3.2} />
        <Tube d="M80,88 V80" w={3} />
        <Roller c={p(80, 80)} r={3} />
        <SideFigure pose={pose} front={<Pad x={j.sh.x - 2} y={j.sh.y - 7} w={6} h={7} />} />
        <Arrow markerId={m} d={`M${j.head.x + 9},${j.head.y - 4} Q${j.head.x + 15},${j.head.y + 6} ${j.head.x + 10},${j.head.y + 15}`} />
      </>
    );
  },
  /* ───────────── Home (bodyweight) ───────────── */
  'home-glute-bridge': (m, t) => {
    const hip = p(84, lerp(81, 69, t));
    const torso = lerp(180, 151, t);
    const pose: SidePose = { hip, torso, head: 180, face: 1, arm: { upper: 8, fore: 8 }, leg: legTo(hip, p(112, 85.5), -1, 0) };
    return (
      <>
        <Shadow cx={84} w={110} />
        <Mat />
        <SideFigure pose={pose} />
        <Arrow markerId={m} d="M84,56 V45" />
      </>
    );
  },
  'home-squat': (m, t) => {
    const hip = p(lerp(64, 55, t), lerp(50.5, 66, t));
    const torso = lerp(-90, -68, t);
    const pose: SidePose = {
      hip,
      torso,
      head: lerp(-90, -78, t),
      face: 1,
      arm: armTo(hip, torso, p(98, lerp(41, 47, t)), 1),
      leg: legTo(hip, p(80, 85.5), -1),
    };
    return (
      <>
        <Shadow cx={68} w={80} />
        <Tube d="M32,72 V88 M54,72 V88 M30,50 V72" w={3.4} />
        <Pad x={28} y={71} w={30} h={4.4} />
        <Pad x={27} y={47} w={4.4} h={25} />
        <SideFigure pose={pose} />
        <Arrow markerId={m} d="M112,48 V62" />
      </>
    );
  },
  'home-lunge': (m, t) => {
    const hip = p(lerp(80, 70, t), lerp(51, 66, t));
    const front = legTo(hip, p(84, 85.5), -1, 0);
    const back = legTo(hip, lerp2(p(80, 85.5), p(36, 80), t), -1, lerp(0, 75, t));
    const pose: SidePose = { hip, torso: -90, face: 1, arm: armTo(hip, -90, p(hip.x + 15, hip.y - 22), 1), leg: front, farLeg: back };
    return (
      <>
        <Shadow cx={64} w={100} />
        <SideFigure pose={pose} />
        <Arrow markerId={m} d="M30,56 Q24,64 26,74" />
      </>
    );
  },
  'home-leg-raise': (m, t) => {
    const cx = 74;
    const hipY = 51;
    const left = ik(p(cx - 7.5, 31.5), p(48, 49), L.upper, L.fore, 1);
    const pose: FrontPose = {
      cx,
      hipY,
      left: { upper: left.a, fore: left.b },
      right: { upper: 20, fore: 158 },
      legL: { thigh: 90, shin: 90 },
      legR: { thigh: lerp(90, 58, t), shin: lerp(90, 58, t) },
    };
    return (
      <>
        <Shadow cx={74} w={70} />
        <Tube d="M44,50 V88 M36,88 H52" w={3.4} />
        <Pad x={38} y={46} w={14} h={4.4} />
        <FrontFigure pose={pose} />
        <Arrow markerId={m} d="M104,76 Q110,68 110,58" />
      </>
    );
  },
  'home-donkey-kick': (m, t) => {
    const hip = p(52, 67.5);
    const torso = -17;
    const leg: Leg = { thigh: lerp(90, 190, t), shin: lerp(180, 275, t), foot: lerp(90, 190, t) };
    const pose: SidePose = { hip, torso, head: -8, face: 1, arm: { upper: 90, fore: 90 }, leg, farLeg: { thigh: 90, shin: 180 } };
    const j = fk(pose);
    return (
      <>
        <Shadow cx={56} w={90} />
        <Mat />
        <SideFigure pose={pose} />
        <Arrow markerId={m} d={`M${j.an.x - 8},${j.an.y + 4} V${j.an.y - 8}`} />
      </>
    );
  },
  'home-pushup': (m, t) => {
    const A = p(30, 85.5);
    const phi = lerp(-40, -31, t);
    const hip = add(A, dir(phi), 35);
    const hand = p(90, 66.5);
    const pose: SidePose = {
      hip,
      torso: phi,
      head: phi - 4,
      face: 1,
      arm: armTo(hip, phi, hand, 1),
      leg: { thigh: phi + 180, shin: phi + 180, foot: 50 },
    };
    return (
      <>
        <Shadow cx={64} w={110} />
        <Tube d="M88,72 V88 M106,72 V88 M110,46 V72" w={3.4} />
        <Pad x={84} y={67} w={28} h={4.4} />
        <Pad x={108} y={43} w={4.4} h={26} />
        <SideFigure pose={pose} />
        <Arrow markerId={m} d="M70,34 L78,42" />
      </>
    );
  },
  'home-plank': (m, t) => {
    const knee = p(36, 85);
    const phi = lerp(-20.5, -18.5, t);
    const hip = add(knee, dir(phi), 18);
    const pose: SidePose = {
      hip,
      torso: phi,
      head: phi - 6,
      face: 1,
      arm: { upper: 90, fore: 0 },
      leg: { thigh: phi + 180, shin: 180, foot: 170 },
    };
    return (
      <>
        <Shadow cx={58} w={100} />
        <Mat />
        <SideFigure pose={pose} />
        <Arrow markerId={m} d="M60,56 V47" />
      </>
    );
  },
  'home-bird-dog': (m, t) => {
    const hip = p(52, 67.5);
    const torso = -17;
    const sh = add(hip, dir(torso), L.torso);
    const arm = armTo(hip, torso, lerpPt(p(sh.x, 85.6), p(sh.x + 34, sh.y - 6), t), 1);
    const far = legTo(hip, lerpPt(p(35, 85.5), p(17, 67), t), -1, lerp(90, 180, t));
    const pose: SidePose = {
      hip,
      torso,
      head: -8,
      face: 1,
      arm,
      leg: { thigh: 90, shin: 180 },
      farLeg: far,
      farArm: { upper: 90, fore: 90 },
    };
    return (
      <>
        <Shadow cx={56} w={110} />
        <Mat />
        <SideFigure pose={pose} />
        <Arrow markerId={m} d="M118,46 H130" />
      </>
    );
  },
  'home-dead-bug': (m, t) => {
    const hip = p(84, 81);
    const pose: SidePose = {
      hip,
      torso: 180,
      head: 180,
      face: 1,
      arm: { upper: -90, fore: -90 },
      farArm: { upper: lerp(-90, -172, t), fore: lerp(-90, -172, t) },
      leg: { thigh: -90, shin: 0 },
      farLeg: { thigh: lerp(-90, -18, t), shin: lerp(0, -18, t) },
    };
    return (
      <>
        <Shadow cx={84} w={110} />
        <Mat />
        <SideFigure pose={pose} />
        <Arrow markerId={m} d="M124,66 H134" />
      </>
    );
  },
  'home-superman': (m, t) => {
    const hip = p(78, 80);
    const torso = lerp(0, -16, t);
    const pose: SidePose = {
      hip,
      torso,
      head: torso - 4,
      face: 1,
      arm: { upper: torso - 2, fore: torso - 2 },
      leg: { thigh: lerp(180, 194, t), shin: lerp(180, 194, t), foot: 180 },
    };
    return (
      <>
        <Shadow cx={78} w={120} />
        <Mat />
        <SideFigure pose={pose} />
        <Arrow markerId={m} d="M40,60 V50" />
      </>
    );
  },
  'pallof-press': (m, t) => {
    const hip = p(84, 50.5);
    const hand = lerpPt(p(hip.x + 6, 37), p(hip.x + 28, 37), t);
    const pose: SidePose = {
      hip,
      torso: -90,
      face: 1,
      arm: armTo(hip, -90, hand, 1),
      leg: { thigh: 93, shin: 90 },
      farLeg: { thigh: 86, shin: 91 },
    };
    const j = fk(pose);
    return (
      <>
        <Shadow cx={64} w={110} />
        <Tube d="M32,88 V10 M24,88 H60" />
        <Stack x={14} y={44} h={42} />
        <Pulley c={p(32, 37)} />
        <Cable d={`M32,37 L${j.ha.x},${j.ha.y}`} />
        <SideFigure pose={pose} front={<Grip a={p(j.ha.x, j.ha.y - 2.5)} b={p(j.ha.x, j.ha.y + 2.5)} />} />
        <Arrow markerId={m} d={`M${hip.x + 20},${hip.y - 22} H${hip.x + 34}`} />
      </>
    );
  },
  'leg-curl-other': (m, t) => {
    const shin = lerp(8, 72, t);
    const pose = seated({ hip: p(54, 68), torso: -96, arm: { upper: 82, fore: 12 }, leg: { thigh: 0, shin } });
    const j = fk(pose);
    const roll = add(j.an, dir(shin + 90), 4.2);
    return (
      <>
        <Shadow cx={76} w={84} />
        <Tube d="M100,88 V24 H116 M92,88 H124" />
        <Pulley c={p(115.5, 24)} />
        <Stack x={108} y={42} h={44} lift={t} />
        <Tube d="M55,75 V88 M45,88 H65" />
        <Pad x={40} y={70.5} w={30} h={4.6} />
        <Pad x={39} y={35} w={5.6} h={35} />
        <Tube d={`M74,74 L${roll.x},${roll.y} M74,74 H100`} w={3} />
        <SideFigure
          pose={pose}
          front={
            <>
              <Pad x={62} y={57.5} w={15} h={4.4} />
              <Roller c={roll} r={3.2} />
            </>
          }
        />
        <Arrow markerId={m} d="M90,64 Q94,74 86,82" />
      </>
    );
  },
  'seated-row-machine': (m, t) => {
    const hand = lerpPt(p(78, 46), p(52.4, 53.6), t);
    const pose = seated({ hip: p(50, 70), torso: -84, arm: armTo(p(50, 70), -84, hand, 1) });
    const j = fk(pose);
    return (
      <>
        <Shadow cx={78} w={90} />
        <Tube d="M98,88 V22 H114 M90,88 H122 M62,52 H74 V88" />
        <Pulley c={p(111.5, 22)} />
        <Stack x={104} y={42} h={44} lift={t} />
        <SeatWithBack x={38} back={false} />
        <Pad x={58.5} y={38} w={5.6} h={26} />
        <Tube d={`M${j.ha.x + 2},${j.ha.y} L94,30`} w={3.2} />
        <SideFigure pose={pose} front={<Grip a={p(j.ha.x + 1, j.ha.y - 5)} b={p(j.ha.x + 1, j.ha.y + 5)} />} />
        <Arrow markerId={m} d="M84,40 H70" />
      </>
    );
  },
  'pec-deck': (m, t) => pecDeckScene(m, t, false),
  'reverse-pec-deck': (m, t) => pecDeckScene(m, t, true),
  'seated-dip': (m, t) => {
    const hand = lerpPt(p(60, 54), p(55, 72.3), t);
    const pose = seated({ arm: armTo(p(56, 70), -90, hand, -1) });
    const j = fk(pose);
    return (
      <>
        <Shadow cx={62} w={100} />
        <Tube d="M36,88 V22 H20 M14,88 H44" />
        <Pulley c={p(21.5, 22)} />
        <Stack x={14} y={42} h={44} lift={t} />
        <SeatWithBack />
        <Tube d={`M36,56 L${j.ha.x},${j.ha.y}`} w={3.2} />
        <SideFigure pose={pose} front={<Grip a={p(j.ha.x - 4, j.ha.y + 0.5)} b={p(j.ha.x + 4, j.ha.y + 0.5)} />} />
        <Arrow markerId={m} d="M66,56 V70" />
      </>
    );
  },
  'cable-lateral-raise': (m, t) => {
    const pose: FrontPose = {
      cx: 62,
      hipY: 51,
      left: { upper: lerp(100, 182, t), fore: lerp(95, 176, t) },
      right: { upper: 70, fore: 110 },
      legL: { thigh: 96, shin: 90 },
      legR: { thigh: 84, shin: 90 },
    };
    const j = frontJoints(pose);
    return (
      <>
        <Shadow cx={86} w={110} />
        <Tube d="M120,88 V22 M112,88 H150" />
        <Stack x={128} y={44} h={42} lift={t} />
        <Pulley c={p(116, 83)} />
        <FrontFigure pose={pose} />
        <Cable d={`M116,83 L${j.haL.x + 1},${j.haL.y + 1}`} />
        <Arrow markerId={m} d={`M${j.haL.x + 2},${j.haL.y + 18} Q${j.haL.x - 4},${j.haL.y + 10} ${j.haL.x - 2},${j.haL.y + 3}`} />
      </>
    );
  },
  'cable-curl': (m, t) => {
    const pose: SidePose = {
      hip: p(62, 50.5),
      torso: -88,
      face: 1,
      arm: { upper: 92, fore: lerp(86, -58, t) },
      leg: { thigh: 93, shin: 90 },
      farLeg: { thigh: 86, shin: 91 },
    };
    const j = fk(pose);
    return (
      <>
        <Shadow cx={84} w={80} />
        <Tube d="M106,88 V24 M98,88 H136" />
        <Stack x={114} y={44} h={42} lift={t} />
        <Pulley c={p(102, 83)} />
        <Cable d={`M102,83 L${j.ha.x + 1},${j.ha.y + 1}`} />
        <SideFigure pose={pose} front={<Grip a={p(j.ha.x - 1.5, j.ha.y - 2)} b={p(j.ha.x + 1.5, j.ha.y + 2)} />} />
        <Arrow markerId={m} d={`M${j.ha.x + 9},${j.ha.y + 14} Q${j.ha.x + 12},${j.ha.y + 4} ${j.ha.x + 5},${j.ha.y - 5}`} />
      </>
    );
  },
  'leg-extension': (m, t) => {
    const shin = lerp(82, -6, t);
    const pose = seated({ hip: p(54, 68), torso: -94, arm: { upper: 84, fore: 14 }, leg: { thigh: 0, shin } });
    const j = fk(pose);
    const roll = add(j.an, dir(shin + 90), 4.2);
    return (
      <>
        <Shadow cx={74} w={84} />
        <Tube d="M102,88 V24 H118 M94,88 H126" />
        <Pulley c={p(117.5, 24)} />
        <Stack x={110} y={42} h={44} lift={t} />
        <Tube d="M55,75 V88 M45,88 H65" />
        <Pad x={40} y={70.5} w={30} h={4.6} />
        <Pad x={39} y={35} w={5.6} h={35} />
        <Tube d={`M73,75 L${roll.x},${roll.y} M73,75 H102`} w={3} />
        <SideFigure pose={pose} front={<Roller c={roll} r={3.2} />} />
        <Arrow markerId={m} d={`M${j.kn.x + 10},${j.kn.y + 18} Q${j.an.x + 6},${j.an.y + 14} ${j.an.x + 4},${j.an.y + 4}`} />
      </>
    );
  },
  'cable-hip-abduction': (m, t) => {
    const pose: FrontPose = {
      cx: 72,
      hipY: 51,
      left: { upper: 160, fore: 180 },
      right: { upper: 72, fore: 150 },
      legL: { thigh: 92, shin: 90 },
      legR: { thigh: lerp(88, 66, t), shin: lerp(88, 66, t) },
    };
    const j = frontJoints(pose);
    return (
      <>
        <Shadow cx={60} w={100} />
        <Tube d="M34,88 V20 M8,88 H40" />
        <Stack x={12} y={44} h={42} lift={t} />
        <Pulley c={p(38, 84)} />
        <Cable d={`M38,84 L${j.anR.x},${j.anR.y}`} />
        <FrontFigure pose={pose} front={<rect x={j.anR.x - 3} y={j.anR.y - 3} width={6} height={3} rx={1} fill={C.pad} />} />
        <Arrow markerId={m} d={`M${j.anR.x + 4},${j.anR.y - 10} Q${j.anR.x + 12},${j.anR.y - 9} ${j.anR.x + 15},${j.anR.y - 16}`} />
      </>
    );
  },
  treadmill: (m, t) => {
    const pose: SidePose = {
      hip: p(68, 46),
      torso: -86,
      face: 1,
      arm: { upper: lerp(112, 70, t), fore: lerp(78, 10, t) },
      farArm: { upper: lerp(70, 112, t), fore: lerp(10, 78, t) },
      leg: { thigh: lerp(112, 70, t), shin: lerp(118, 102, t) },
      farLeg: { thigh: lerp(70, 112, t), shin: lerp(102, 118, t) },
    };
    return (
      <>
        <Shadow cx={76} w={104} />
        <path d="M26,84 L122,73 L124,79 L28,90 Z" fill={C.steelDark} />
        <path d="M30,82.5 L118,72.5" stroke={C.pad} strokeWidth={3.4} strokeLinecap="round" />
        <Tube d="M116,74 L120,30 H100" />
        <Pad x={110} y={22} w={16} h={8} />
        <SideFigure pose={pose} />
        <Arrow markerId={m} d="M92,62 L104,60" />
      </>
    );
  },
  elliptical: (m, t) => {
    const pose: SidePose = {
      hip: p(70, 45),
      torso: -84,
      face: 1,
      arm: { upper: lerp(62, 38, t), fore: lerp(-20, -42, t) },
      farArm: { upper: lerp(38, 62, t), fore: lerp(-42, -20, t) },
      leg: { thigh: lerp(108, 76, t), shin: lerp(94, 104, t) },
      farLeg: { thigh: lerp(76, 108, t), shin: lerp(104, 94, t) },
    };
    const j = fk(pose);
    return (
      <>
        <Shadow cx={80} w={100} />
        <Tube d="M30,86 H128" />
        <circle cx={118} cy={74} r={10} fill={C.steel} stroke={C.steelDark} strokeWidth={1.4} />
        <circle cx={118} cy={74} r={3} fill={C.steelDark} />
        <Tube
          d={`M40,84 L${j.an.x},${j.an.y + 3} L118,74 M${j.ha.x},${j.ha.y} L104,56 L${j.an.x + 4},${j.an.y + 3} M112,70 L112,28`}
          w={3.4}
        />
        <Pad x={106} y={22} w={14} h={7} />
        <Pad x={j.an.x - 4} y={j.an.y + 2.5} w={14} h={2.6} r={1.2} />
        <Pad x={j.fan.x - 4} y={j.fan.y + 2.5} w={14} h={2.6} r={1.2} />
        <SideFigure pose={pose} />
        <Arrow markerId={m} d="M60,92 A14,5 0 1 1 86,90" />
      </>
    );
  },
  bike: (m, t) => {
    const pose: SidePose = {
      hip: p(60, 48),
      torso: -58,
      head: -52,
      face: 1,
      arm: { upper: -4, fore: 22 },
      leg: { thigh: lerp(14, 36, t), shin: lerp(74, 100, t) },
      farLeg: { thigh: lerp(36, 14, t), shin: lerp(100, 74, t) },
    };
    return (
      <>
        <Shadow cx={82} w={96} />
        <circle cx={112} cy={72} r={11} fill={C.steel} stroke={C.steelDark} strokeWidth={1.4} />
        <circle cx={112} cy={72} r={3} fill={C.steelDark} />
        <Tube d="M40,86 H124 M64,54 L76,80 L108,64 L104,34 M96,32 H110 M76,80 L60,86" />
        <circle cx={80} cy={74} r={5} fill="none" stroke={C.steelDark} strokeWidth={1.6} />
        <Pad x={52} y={48.5} w={16} h={4.2} r={2} />
        <SideFigure pose={pose} />
        <Arrow markerId={m} d="M90,82 A9,9 0 1 0 82,64" />
      </>
    );
  },
};

function pecDeckScene(m: string, t: number, reverse: boolean) {
  const tt = reverse ? 1 - t : t;
  const pose: FrontPose = {
    cx: 80,
    hipY: 66,
    left: { upper: lerp(186, 168, tt), fore: lerp(-94, -62, tt) },
    right: { upper: lerp(-6, 12, tt), fore: lerp(-86, -118, tt) },
    legL: { thigh: 100, shin: 92, thighLen: 6, shinLen: 15 },
    legR: { thigh: 80, shin: 88, thighLen: 6, shinLen: 15 },
  };
  const j = frontJoints(pose);
  return (
    <>
      <Shadow cx={80} w={66} />
      <Tube d="M80,88 V16 H136 M70,88 H90 M128,88 H150" />
      <Pulley c={p(135.5, 16)} />
      <Stack x={128} y={42} h={44} lift={t} />
      <Pad x={66} y={66} w={28} h={5} />
      <Pad x={72} y={36} w={16} h={30} />
      <Tube d={`M74,18 L${j.haL.x},${j.haL.y - 2} M86,18 L${j.haR.x},${j.haR.y - 2}`} w={3} />
      <FrontFigure
        pose={pose}
        front={
          <>
            <Pad x={j.elL.x - 3.5} y={j.haL.y - 4} w={6} h={j.elL.y - j.haL.y + 8} />
            <Pad x={j.elR.x - 2.5} y={j.haR.y - 4} w={6} h={j.elR.y - j.haR.y + 8} />
          </>
        }
      />
      <Arrow
        markerId={m}
        d={reverse ? `M${j.elL.x - 2},${j.elL.y + 8} H${j.elL.x - 10}` : `M${j.elL.x - 10},${j.elL.y + 8} H${j.elL.x - 2}`}
      />
      <Arrow
        markerId={m}
        d={reverse ? `M${j.elR.x + 2},${j.elR.y + 8} H${j.elR.x + 10}` : `M${j.elR.x + 10},${j.elR.y + 8} H${j.elR.x + 2}`}
      />
    </>
  );
}

function legPress(m: string, t: number, bent: { x: number; y: number }, straight: { x: number; y: number }) {
  const hip = p(46, 74);
  const leg = legTo(hip, lerpPt(bent, straight, t), -1);
  const pose: SidePose = {
    hip,
    torso: -120,
    face: 1,
    arm: { upper: 62, fore: 18 },
    leg: { ...leg, foot: leg.shin - 88 },
  };
  const j = fk(pose);
  const plateX = Math.max(j.an.x, j.toe.x) + 3;
  return (
    <>
      <Shadow cx={80} w={104} />
      <Tube d="M28,86 H134 M44,86 V80 M86,82 L140,40 M128,86 V50" />
      <Pad x={38} y={77} w={20} h={4.6} angle={-10} />
      <Pad x={26} y={61} w={28} h={5.6} angle={60} />
      <g>
        <circle cx={110} cy={58} r={9} fill={C.pin} opacity={0.85} />
        <circle cx={110} cy={58} r={6} fill={colors.pink[600]} />
        <circle cx={110} cy={58} r={1.6} fill={C.steelDark} />
      </g>
      <Tube d={`M${plateX + 2},${j.an.y - 4} L110,58`} w={3.4} />
      <Pad x={plateX} y={j.an.y - 18} w={4.6} h={32} angle={-18} r={1.6} />
      <SideFigure pose={pose} front={<Grip a={p(j.ha.x - 1, j.ha.y - 2)} b={p(j.ha.x + 3, j.ha.y + 1)} />} />
      <Arrow markerId={m} d={`M${plateX + 12},${j.an.y - 20} L${plateX + 24},${j.an.y - 30}`} />
    </>
  );
}

export function Illustration({
  name,
  className,
  title,
  animate,
  at,
  muscles,
}: {
  name: IllustrationKey;
  className?: string;
  /** If given, the SVG is announced; otherwise decorative. */
  title?: string;
  /** Play the movement start ↔ end (off under prefers-reduced-motion). */
  animate?: boolean;
  /** Freeze at a motion frame (0 start … 1 end); used by the styleguide. */
  at?: number;
  /** Light up the working muscles on the figure (+ small legend). */
  muscles?: boolean;
}) {
  const uid = useId().replace(/:/g, '');
  const motion = useMotion(!!animate);
  const t = at ?? motion;
  const marker = `m${uid}`;
  const load = muscles ? (EXERCISE_MUSCLES[name] ?? HOME_MUSCLES[name]) : undefined;
  const hl: Highlight = {};
  for (const h of load?.helpers ?? []) hl[h] = 0.5;
  for (const m of load?.primary ?? []) hl[m] = 1;
  const lit = Object.keys(hl).length > 0;
  return (
    <svg
      viewBox="0 0 160 100"
      className={className}
      role={title ? 'img' : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
      preserveAspectRatio="xMidYMid meet"
    >
      <defs>
        <linearGradient id={`g${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={colors.blue[100]} />
          <stop offset="100%" stopColor={colors.pink[100]} />
        </linearGradient>
        <marker id={marker} viewBox="0 0 6 6" refX="3" refY="3" markerWidth="3.6" markerHeight="3.6" orient="auto-start-reverse">
          <path d="M0,0 L6,3 L0,6 Z" fill={C.arrow} />
        </marker>
        <clipPath id={`c${uid}`}>
          <rect width="160" height="100" rx="14" />
        </clipPath>
      </defs>
      <rect width="160" height="100" rx="14" fill={`url(#g${uid})`} />
      <g clipPath={`url(#c${uid})`}>
        <rect x="0" y="88.5" width="160" height="11.5" fill="#FFFFFF" opacity={0.55} />
        <line x1="0" x2="160" y1="88.5" y2="88.5" stroke={colors.blue[300]} strokeWidth={1} />
        <HighlightCtx.Provider value={hl}>{SCENES[name](marker, t)}</HighlightCtx.Provider>
      </g>
      {lit && (
        <g aria-hidden="true">
          <circle cx={150} cy={9} r={2.4} fill={HL_COLOR} opacity={0.6} />
          <text x={145} y={11} textAnchor="end" fontSize={6} fontWeight={700} fill={C.legsShade}>
            العضلة الشغّالة
          </text>
        </g>
      )}
    </svg>
  );
}

/** Motion progress for animated illustrations; static (1) when off or reduced motion. */
function useMotion(on: boolean): number {
  const [t, setT] = useState(1);
  useEffect(() => {
    if (!on) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    let raf = 0;
    const start = performance.now();
    const loop = (now: number) => {
      setT(pingPong(now - start));
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [on]);
  return on ? t : 1;
}
