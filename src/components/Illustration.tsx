import { useId, type ReactNode } from 'react';
import type { IllustrationKey } from '../data/types';
import { colors } from '../styles/tokens';

/**
 * One consistent illustration style for every exercise and alternative:
 * navy stick figure · blue machine · pink weights · soft blue→pink tile.
 * Side views in a 160×100 box; floor at y = 88.
 */
const N = colors.navy;
const B = colors.blue[500];
const BL = colors.blue[300];
const PK = colors.pink[400];

const Body = ({ d }: { d: string }) => <path d={d} fill="none" stroke={N} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" />;
const Head = ({ x, y }: { x: number; y: number }) => <circle cx={x} cy={y} r={6.5} fill={N} />;
const Bar = ({ d, w = 5 }: { d: string; w?: number }) => <path d={d} fill="none" stroke={B} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" />;
const Cable = ({ d }: { d: string }) => <path d={d} fill="none" stroke={B} strokeWidth={1.8} strokeDasharray="0" />;
const Box = ({ x, y, w, h, r = 3, fill = B }: { x: number; y: number; w: number; h: number; r?: number; fill?: string }) => (
  <rect x={x} y={y} width={w} height={h} rx={r} fill={fill} />
);
const Pad = ({ x, y, w = 12, h = 8 }: { x: number; y: number; w?: number; h?: number }) => <rect x={x} y={y} width={w} height={h} rx={4} fill={PK} />;
/** Pink weight stack with plates. */
const Stack = ({ x = 138, y = 50, h = 36 }: { x?: number; y?: number; h?: number }) => (
  <g>
    <rect x={x} y={y} width={14} height={h} rx={2} fill={PK} />
    {Array.from({ length: Math.floor(h / 6) - 1 }, (_, i) => (
      <line key={i} x1={x} x2={x + 14} y1={y + 6 * (i + 1)} y2={y + 6 * (i + 1)} stroke="#fff" strokeWidth={1.2} />
    ))}
  </g>
);
const Post = ({ x = 128, y = 10, h = 78 }: { x?: number; y?: number; h?: number }) => <Box x={x} y={y} w={7} h={h} r={2} fill={B} />;
const Seat = ({ x, y, w = 26 }: { x: number; y: number; w?: number }) => (
  <g>
    <Box x={x} y={y} w={w} h={7} />
    <Bar d={`M${x + w / 2},${y + 7} V88`} w={4} />
  </g>
);

const DRAW: Record<IllustrationKey, ReactNode> = {
  'hip-thrust': (
    <>
      <Box x={18} y={50} w={26} h={8} />
      <Bar d="M24,58 V88 M38,58 V88" w={4} />
      <Post />
      <Stack />
      <Bar d="M84,44 L128,30" />
      <Pad x={74} y={42} w={16} h={9} />
      <Head x={30} y={44} />
      <Body d="M40,52 L82,54 L104,56 L104,86" />
      <Body d="M44,53 L58,64" />
    </>
  ),
  'leg-curl': (
    <>
      <Box x={18} y={58} w={98} h={8} />
      <Bar d="M26,66 V88 M108,66 V88" w={4} />
      <Post />
      <Stack />
      <Bar d="M116,40 L128,30" />
      <Pad x={112} y={32} w={10} h={12} />
      <Head x={26} y={50} />
      <Body d="M34,54 L80,54 L106,54 L114,38" />
      <Body d="M38,56 L44,66" />
    </>
  ),
  'lat-pulldown': (
    <>
      <Seat x={58} y={72} />
      <Box x={84} y={60} w={14} h={6} fill={PK} />
      <Post x={126} y={6} h={82} />
      <Stack />
      <Bar d="M40,18 H100" w={4} />
      <Cable d="M70,18 V8 H128" />
      <Head x={68} y={34} />
      <Body d="M68,42 L68,70 L92,70 L92,86" />
      <Body d="M68,46 L54,32 L52,19 M68,46 L84,32 L88,19" />
    </>
  ),
  'chest-press': (
    <>
      <Box x={46} y={36} w={8} h={40} />
      <Seat x={52} y={74} w={24} />
      <Post x={118} />
      <Stack x={130} />
      <Bar d="M94,40 V58 M94,48 L118,38" />
      <Head x={62} y={36} />
      <Body d="M62,44 L62,72 L84,72 L84,86" />
      <Body d="M62,48 L78,52 L92,48" />
    </>
  ),
  'triceps-pushdown': (
    <>
      <Post x={104} y={6} h={82} />
      <Stack x={116} />
      <Box x={98} y={8} w={12} h={8} r={4} fill={BL} />
      <Cable d="M100,14 L88,56" />
      <Head x={68} y={20} />
      <Body d="M68,28 L68,58 L62,88 M68,58 L74,88" />
      <Body d="M68,32 L72,48 L88,58" />
    </>
  ),
  'seated-cable-row': (
    <>
      <Box x={40} y={76} w={70} h={7} />
      <Box x={108} y={62} w={6} h={22} />
      <Post x={124} y={40} h={48} />
      <Stack x={136} y={52} h={34} />
      <Cable d="M76,60 L124,72" />
      <Head x={60} y={38} />
      <Body d="M58,46 L56,74 L84,66 L106,74" />
      <Body d="M58,50 L46,58 L76,60" />
    </>
  ),
  'shoulder-press': (
    <>
      <Box x={46} y={34} w={8} h={42} />
      <Seat x={52} y={74} w={24} />
      <Post x={118} />
      <Stack x={130} />
      <Bar d="M70,20 H84 M84,20 L118,30" />
      <Head x={62} y={36} />
      <Body d="M62,44 L62,72 L84,72 L84,86" />
      <Body d="M62,48 L76,42 L76,22" />
    </>
  ),
  'lateral-raise': (
    <>
      <Seat x={67} y={72} />
      <Box x={76} y={36} w={8} h={36} fill={BL} />
      <Post x={130} y={20} h={68} />
      <Stack x={142} y={52} h={34} />
      <Head x={80} y={24} />
      <Body d="M80,32 L80,70 M80,38 L54,40 M80,38 L106,40" />
      <Pad x={52} y={30} w={14} h={8} />
      <Pad x={94} y={30} w={14} h={8} />
      <Body d="M72,72 L72,86 M88,72 L88,86" />
    </>
  ),
  'biceps-curl': (
    <>
      <Seat x={48} y={74} />
      <path d="M70,52 L98,62 L98,70 L70,60 Z" fill={B} />
      <Post x={124} />
      <Stack x={136} />
      <Bar d="M90,32 L124,40" />
      <Head x={58} y={32} />
      <Body d="M58,40 L60,72 L82,72 L82,86" />
      <Body d="M60,46 L88,56 L88,34" />
    </>
  ),
  'leg-press': (
    <>
      <path d="M30,82 L60,82 L46,50 L34,56 Z" fill={B} />
      <Bar d="M60,82 L136,30" w={4} />
      <Box x={98} y={22} w={8} h={34} r={2} fill={B} />
      <Stack x={140} y={50} h={36} />
      <Head x={36} y={42} />
      <Body d="M40,50 L54,76 L80,52 L98,40" />
      <Body d="M44,58 L58,66" />
    </>
  ),
  'hip-abduction': (
    <>
      <Box x={56} y={64} w={48} h={7} />
      <Bar d="M80,71 V88" w={4} />
      <Box x={76} y={28} w={8} h={36} fill={BL} />
      <Head x={80} y={18} />
      <Body d="M80,26 L80,62 M78,64 L54,68 L50,86 M82,64 L106,68 L110,86" />
      <Body d="M80,34 L68,52 M80,34 L92,52" />
      <Pad x={40} y={62} w={10} h={12} />
      <Pad x={110} y={62} w={10} h={12} />
      <Stack x={140} y={50} h={36} />
    </>
  ),
  'close-grip-pulldown': (
    <>
      <Seat x={58} y={72} />
      <Box x={84} y={60} w={14} h={6} fill={PK} />
      <Post x={126} y={6} h={82} />
      <Stack />
      <path d="M64,24 L70,16 L76,24" fill="none" stroke={B} strokeWidth={4} strokeLinejoin="round" />
      <Cable d="M70,16 V8 H128" />
      <Head x={68} y={36} />
      <Body d="M68,44 L68,70 L92,70 L92,86" />
      <Body d="M68,48 L62,36 L66,25 M68,48 L76,36 L74,25" />
    </>
  ),
  'ab-crunch': (
    <>
      <Seat x={48} y={74} />
      <Box x={40} y={40} w={8} h={36} />
      <Post x={124} />
      <Stack x={136} />
      <Bar d="M84,40 L124,30" />
      <Head x={84} y={42} />
      <Body d="M60,72 Q66,52 78,48 M60,72 L82,72 L82,86" />
      <Body d="M76,50 L84,52" />
      <Pad x={78} y={74} w={12} h={6} />
    </>
  ),
  'pallof-press': (
    <>
      <Post x={128} y={20} h={68} />
      <Stack x={140} y={52} h={34} />
      <Cable d="M96,44 L128,44" />
      <Box x={124} y={40} w={8} h={8} r={4} fill={BL} />
      <Head x={58} y={20} />
      <Body d="M58,28 L58,58 L50,88 M58,58 L66,88" />
      <Body d="M58,36 L78,44 L96,44" />
    </>
  ),
  'high-foot-leg-press': (
    <>
      <path d="M30,82 L60,82 L46,50 L34,56 Z" fill={B} />
      <Bar d="M60,82 L136,30" w={4} />
      <Box x={96} y={14} w={8} h={36} r={2} fill={B} />
      <Stack x={140} y={50} h={36} />
      <Head x={36} y={42} />
      <Body d="M40,50 L54,76 L76,46 L96,22" />
      <Body d="M44,58 L58,66" />
    </>
  ),
  'leg-curl-other': (
    <>
      <Seat x={44} y={70} w={34} />
      <Box x={40} y={36} w={8} h={36} />
      <Bar d="M74,58 H110" w={4} />
      <Pad x={100} y={70} w={10} h={10} />
      <Post x={124} />
      <Stack x={136} />
      <Head x={54} y={34} />
      <Body d="M54,42 L56,68 L90,68 L102,84" />
      <Body d="M56,48 L70,58" />
    </>
  ),
  'seated-row-machine': (
    <>
      <Seat x={40} y={72} />
      <Box x={86} y={38} w={8} h={30} />
      <Post x={124} />
      <Stack x={136} />
      <Bar d="M100,48 L124,40" />
      <Head x={72} y={34} />
      <Body d="M70,42 L54,70 L76,72 L76,86" />
      <Body d="M70,48 L62,54 L98,50" />
    </>
  ),
  'pec-deck': (
    <>
      <Seat x={67} y={72} />
      <Box x={76} y={30} w={8} h={42} fill={BL} />
      <Post x={130} y={20} h={68} />
      <Stack x={142} y={52} h={34} />
      <Head x={80} y={20} />
      <Body d="M80,28 L80,70 M80,36 L62,40 L68,24 M80,36 L98,40 L92,24" />
      <Pad x={56} y={20} w={10} h={16} />
      <Pad x={94} y={20} w={10} h={16} />
      <Body d="M72,72 L72,86 M88,72 L88,86" />
    </>
  ),
  'seated-dip': (
    <>
      <Box x={46} y={36} w={8} h={40} />
      <Seat x={52} y={74} w={24} />
      <Post x={118} />
      <Stack x={130} />
      <Bar d="M70,72 H82 M82,72 L118,50" />
      <Head x={62} y={34} />
      <Body d="M62,42 L62,72 L88,72 L88,86" />
      <Body d="M62,46 L66,58 L72,72" />
    </>
  ),
  'cable-lateral-raise': (
    <>
      <Post x={118} y={30} h={58} />
      <Stack x={130} y={54} h={32} />
      <Box x={114} y={78} w={10} h={8} r={4} fill={BL} />
      <Cable d="M116,82 L100,36" />
      <Head x={72} y={20} />
      <Body d="M72,28 L72,58 L64,88 M72,58 L80,88" />
      <Body d="M72,34 L100,36 M72,34 L66,54" />
    </>
  ),
  'cable-curl': (
    <>
      <Post x={118} y={30} h={58} />
      <Stack x={130} y={54} h={32} />
      <Box x={114} y={78} w={10} h={8} r={4} fill={BL} />
      <Cable d="M116,82 L88,36" />
      <Head x={64} y={20} />
      <Body d="M64,28 L64,58 L56,88 M64,58 L72,88" />
      <Body d="M64,34 L68,52 L86,36" />
      <Bar d="M82,32 L92,40" w={4} />
    </>
  ),
  'leg-extension': (
    <>
      <Seat x={44} y={70} w={30} />
      <Box x={40} y={36} w={8} h={36} />
      <Pad x={98} y={56} w={10} h={10} />
      <Bar d="M74,74 L102,64" w={4} />
      <Post x={124} />
      <Stack x={136} />
      <Head x={54} y={34} />
      <Body d="M54,42 L56,68 L76,68 L104,62" />
      <Body d="M56,48 L68,58" />
    </>
  ),
  'cable-hip-abduction': (
    <>
      <Post x={20} y={30} h={58} />
      <Stack x={6} y={54} h={32} />
      <Box x={24} y={78} w={10} h={8} r={4} fill={BL} />
      <Cable d="M30,84 L98,82" />
      <Head x={72} y={18} />
      <Body d="M72,26 L72,56 L68,88 M72,56 L98,82" />
      <Body d="M72,32 L60,50 M72,32 L50,40" />
      <Box x={42} y={34} w={6} h={54} r={2} fill={B} />
    </>
  ),
  treadmill: (
    <>
      <path d="M30,86 L120,74 L122,80 L32,92 Z" fill={B} />
      <Bar d="M112,74 L118,34 L100,34" w={4} />
      <Head x={72} y={20} />
      <Body d="M72,28 L74,54 L62,80 M74,54 L88,62 L90,76" />
      <Body d="M72,34 L84,44 L98,38 M72,34 L62,46" />
    </>
  ),
  elliptical: (
    <>
      <path d="M36,86 H120" stroke={B} strokeWidth={6} strokeLinecap="round" />
      <circle cx={112} cy={74} r={10} fill="none" stroke={B} strokeWidth={4} />
      <Bar d="M100,24 L106,70 M90,22 L100,24" w={4} />
      <Box x={52} y={72} w={18} h={5} fill={PK} />
      <Box x={82} y={66} w={18} h={5} fill={PK} />
      <Head x={72} y={18} />
      <Body d="M72,26 L72,52 L62,70 M72,52 L88,64" />
      <Body d="M72,32 L86,38 L92,24" />
    </>
  ),
  bike: (
    <>
      <circle cx={110} cy={72} r={12} fill="none" stroke={B} strokeWidth={4} />
      <Bar d="M56,86 H116 M70,86 L74,50 M74,50 L112,60 M108,40 L112,60 M100,40 H114" w={4} />
      <Box x={62} y={46} w={20} h={6} fill={PK} />
      <Head x={84} y={18} />
      <Body d="M82,26 L72,48 L94,58 L92,76" />
      <Body d="M80,30 L98,38 L106,40" />
    </>
  ),
};

export function Illustration({
  name,
  className,
  title,
}: {
  name: IllustrationKey;
  className?: string;
  /** If given, the SVG is announced; otherwise decorative. */
  title?: string;
}) {
  const gid = useId().replace(/:/g, '');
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
        <linearGradient id={`g${gid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={colors.blue[100]} />
          <stop offset="100%" stopColor={colors.pink[100]} />
        </linearGradient>
      </defs>
      <rect width="160" height="100" rx="14" fill={`url(#g${gid})`} />
      <line x1="8" x2="152" y1="88.5" y2="88.5" stroke={BL} strokeWidth={2} strokeLinecap="round" />
      {DRAW[name]}
    </svg>
  );
}
