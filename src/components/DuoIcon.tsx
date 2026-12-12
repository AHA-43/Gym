import type { ReactNode } from 'react';
const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ');

/**
 * «خطتي» duotone icon set — hand-drawn style: a soft colour shape behind a
 * navy line drawing. One consistent family used across the whole app
 * (instead of generic emoji). 24×24, stroke 1.8, round joins.
 */
export type DuoName =
  | 'dumbbell'
  | 'water'
  | 'protein'
  | 'sneaker'
  | 'sleep'
  | 'heart'
  | 'flame'
  | 'trophy'
  | 'medal'
  | 'calendar'
  | 'timer'
  | 'scale'
  | 'tape'
  | 'camera'
  | 'bell'
  | 'sparkle'
  | 'flower'
  | 'apple'
  | 'bowl'
  | 'bag'
  | 'shirt'
  | 'target'
  | 'crown'
  | 'bolt'
  | 'sun'
  | 'cup'
  | 'leaf'
  | 'book'
  | 'chart'
  | 'shield'
  | 'checklist'
  | 'bread'
  | 'avocado'
  | 'headphones'
  | 'smile'
  | 'battery'
  | 'gift'
  | 'mirror'
  | 'towel'
  | 'phone'
  | 'card'
  | 'jacket'
  | 'sock'
  | 'tissue'
  | 'banana'
  | 'hairtie'
  | 'deodorant'
  | 'run'
  | 'muscle'
  | 'video'
  | 'gear'
  | 'lock'
  | 'map'
  | 'egg'
  | 'moonStars'
  | 'palm';

type Art = { a: ReactNode; s: ReactNode };

const ART: Record<DuoName, Art> = {
  dumbbell: {
    a: (
      <>
        <rect x="3" y="7.5" width="4" height="9" rx="1.6" />
        <rect x="17" y="7.5" width="4" height="9" rx="1.6" />
      </>
    ),
    s: <path d="M7 12h10M3 9.2v5.6M7 7.5v9M17 7.5v9M21 9.2v5.6M1.8 11v2M22.2 11v2" />,
  },
  water: {
    a: <path d="M6.3 14h11.4a5.7 5.7 0 0 1-11.4 0z" />,
    s: (
      <>
        <path d="M12 3.5s6 6.6 6 10.5a6 6 0 0 1-12 0c0-3.9 6-10.5 6-10.5z" />
        <path d="M9.2 15.5a2.8 2.8 0 0 0 2.3 2.3" />
      </>
    ),
  },
  protein: {
    a: <ellipse cx="14.5" cy="9.5" rx="5" ry="4.6" transform="rotate(-40 14.5 9.5)" />,
    s: (
      <>
        <path d="M10.6 13.4l-3.3 3.3M7.3 16.7a1.6 1.6 0 1 0-2.2 2.2 1.6 1.6 0 1 0 2.2-2.2z" />
        <path d="M10.6 13.4c-1.7-1.7-1.8-4.7.4-6.9 2.2-2.2 5.6-2.4 7.4-.6 1.8 1.8 1.6 5.2-.6 7.4-2.2 2.2-5.2 2.1-6.9.4z" />
      </>
    ),
  },
  sneaker: {
    a: <path d="M3 16.5h18v1.2a1.3 1.3 0 0 1-1.3 1.3H4.3A1.3 1.3 0 0 1 3 17.7z" />,
    s: (
      <>
        <path d="M3 16.5c0-3.5.8-7 2-8.5l3 1.3c.8 1.6 2.3 2.4 4 2.6l3.4.4c3 .4 5.6 1.8 5.6 4.2H3z" />
        <path d="M9.5 11.5l1.2-1.4M12 12.1l1.1-1.4" />
      </>
    ),
  },
  sleep: {
    a: <path d="M17.5 14.5A6.5 6.5 0 0 1 9.5 6.5a6.5 6.5 0 1 0 8 8z" />,
    s: (
      <>
        <path d="M18.5 14.6A7.5 7.5 0 0 1 9.4 5.5a7.5 7.5 0 1 0 9.1 9.1z" />
        <path d="M15 4h3l-3 3h3" />
      </>
    ),
  },
  heart: {
    a: <path d="M12 19s-6.5-4-6.5-9a3.7 3.7 0 0 1 6.5-2.4A3.7 3.7 0 0 1 18.5 10c0 5-6.5 9-6.5 9z" />,
    s: <path d="M12 20s-7.5-4.6-7.5-10.3a4.3 4.3 0 0 1 7.5-2.8 4.3 4.3 0 0 1 7.5 2.8C19.5 15.4 12 20 12 20z" />,
  },
  flame: {
    a: <path d="M12 20a4 4 0 0 1-4-4c0-2.4 2.2-3.4 2.6-5.6C12.8 12 16 13.4 16 16a4 4 0 0 1-4 4z" />,
    s: <path d="M12 21a6 6 0 0 1-6-6c0-4.4 4.2-6.2 4.5-11 2.4 1.8 3.8 4 4 6.4.8-.6 1.4-1.5 1.6-2.6C17.5 9.6 18 12 18 15a6 6 0 0 1-6 6z" />,
  },
  trophy: {
    a: <path d="M8 4h8v5a4 4 0 0 1-8 0z" />,
    s: (
      <>
        <path d="M7.5 3.5h9v5.8a4.5 4.5 0 0 1-9 0z" />
        <path d="M7.5 5.5H4.8a3 3 0 0 0 3.2 4.3M16.5 5.5h2.7a3 3 0 0 1-3.2 4.3M12 13.8v3.4M8.5 20.5h7M9.8 17.2h4.4" />
      </>
    ),
  },
  medal: {
    a: <circle cx="12" cy="15" r="4.2" />,
    s: (
      <>
        <circle cx="12" cy="15" r="5" />
        <path d="M8.6 11.3L5.8 3.5h4l2.2 6M15.4 11.3l2.8-7.8h-4L12 9.5" />
        <path d="M12 13v4" />
      </>
    ),
  },
  calendar: {
    a: <path d="M4 6.5a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2V9H4z" />,
    s: (
      <>
        <rect x="3.5" y="4.5" width="17" height="16" rx="2.5" />
        <path d="M3.5 9.5h17M8 2.8v3.4M16 2.8v3.4M8 13.5h2M14 13.5h2M8 17h2" />
      </>
    ),
  },
  timer: {
    a: <circle cx="12" cy="13.5" r="6" />,
    s: (
      <>
        <circle cx="12" cy="13.5" r="7" />
        <path d="M12 13.5V10M10 3h4M18.5 6.5l1.4-1.4" />
      </>
    ),
  },
  scale: {
    a: <rect x="8.5" y="7" width="7" height="3.4" rx="1" />,
    s: (
      <>
        <rect x="3.5" y="3.5" width="17" height="17" rx="4" />
        <rect x="8.5" y="7" width="7" height="3.4" rx="1" />
        <path d="M12 7.2v1.6M8 17h8" />
      </>
    ),
  },
  tape: {
    a: <circle cx="10" cy="11" r="5.5" />,
    s: (
      <>
        <circle cx="10" cy="11" r="6.5" />
        <circle cx="10" cy="11" r="1.8" />
        <path d="M16.5 11v6.5h4.5M18.5 15.5v2M14.5 17.5h2" />
      </>
    ),
  },
  camera: {
    a: <circle cx="12" cy="13" r="3.6" />,
    s: (
      <>
        <path d="M4 8h3l1.7-2.5h6.6L17 8h3a1 1 0 0 1 1 1v9.5a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z" />
        <circle cx="12" cy="13" r="3.6" />
        <path d="M17.5 10.5h.01" />
      </>
    ),
  },
  bell: {
    a: <path d="M7 16.5V11a5 5 0 0 1 10 0v5.5z" />,
    s: (
      <>
        <path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 1.5h-15z" />
        <path d="M10 20.5a2.2 2.2 0 0 0 4 0" />
      </>
    ),
  },
  sparkle: {
    a: <path d="M11 4l1.8 5.2L18 11l-5.2 1.8L11 18l-1.8-5.2L4 11l5.2-1.8z" />,
    s: (
      <>
        <path d="M11 3l2 5.9 6 2.1-6 2.1L11 19l-2-5.9L3 11l6-2.1z" />
        <path d="M19 3.5v3M17.5 5h3" />
      </>
    ),
  },
  flower: {
    a: (
      <>
        <circle cx="12" cy="7" r="3" />
        <circle cx="17" cy="11" r="3" />
        <circle cx="7" cy="11" r="3" />
        <circle cx="9.5" cy="16" r="3" />
        <circle cx="14.5" cy="16" r="3" />
      </>
    ),
    s: (
      <>
        <circle cx="12" cy="12" r="2.2" />
        <path d="M12 9.8c-2.4-3.6 2.4-6.3 3.2-2.6M14.2 12.6c4.2.6 3.3 6 .2 4.4M9.8 12.6c-4.2.6-3.3 6-.2 4.4M10 10.6C6.2 9 7.6 4.5 10.4 7" />
      </>
    ),
  },
  apple: {
    a: <path d="M12 8.5c-3-2-7-.6-7 4 0 4.2 3 8 5 7.4 1.2-.4 2-.4 4 0 2 .6 5-3.2 5-7.4 0-4.6-4-6-7-4z" />,
    s: (
      <>
        <path d="M12 7.5c-3.5-2.4-8-.8-8 4.6 0 4.8 3.4 9.2 5.8 8.5 1.3-.4 3.1-.4 4.4 0 2.4.7 5.8-3.7 5.8-8.5 0-5.4-4.5-7-8-4.6z" />
        <path d="M12 7.5c0-2 1-3.6 3-4.2" />
      </>
    ),
  },
  bowl: {
    a: <path d="M4 11.5h16a8 8 0 0 1-16 0z" />,
    s: (
      <>
        <path d="M3 11.5h18a9 9 0 0 1-18 0zM8.5 20.5h7" />
        <path d="M8 8.5c0-1.5 1.5-1.5 1.5-3M12 8.5c0-1.5 1.5-1.5 1.5-3M16 8.5c0-1.5 1.5-1.5 1.5-3" />
      </>
    ),
  },
  bag: {
    a: <rect x="4" y="9" width="16" height="11" rx="3" />,
    s: (
      <>
        <rect x="3.5" y="8.5" width="17" height="12" rx="3" />
        <path d="M8.5 8.5V6.5a3.5 3.5 0 0 1 7 0v2M3.5 13h17M11 13v2h2v-2" />
      </>
    ),
  },
  shirt: {
    a: <path d="M9 4.5l3 2 3-2 5 3-1.6 3.4L16 10v10H8V10l-2.4.9L4 7.5z" />,
    s: <path d="M9 4l3 2 3-2 5.5 3.2-2 4.1L16 10.4V20.5H8V10.4l-2.5.9-2-4.1z" />,
  },
  target: {
    a: <circle cx="12" cy="12" r="5.5" />,
    s: (
      <>
        <circle cx="12" cy="12" r="8.5" />
        <circle cx="12" cy="12" r="5" />
        <circle cx="12" cy="12" r="1.5" />
        <path d="M12 12l6-6M16 6h2v2" />
      </>
    ),
  },
  crown: {
    a: <path d="M5 17l-1-9 5 4 3-6 3 6 5-4-1 9z" />,
    s: (
      <>
        <path d="M4.5 17.5L3 7.5l5.5 4.2L12 5l3.5 6.7L21 7.5l-1.5 10z" />
        <path d="M5 20.5h14" />
      </>
    ),
  },
  bolt: { a: <path d="M13 3L6 13.5h5L10 21l8-11h-5z" />, s: <path d="M13.5 2.5L5.5 13.5h5.5L10 21.5l8.5-11.5H13z" /> },
  sun: {
    a: <circle cx="12" cy="12" r="4.4" />,
    s: (
      <>
        <circle cx="12" cy="12" r="4.4" />
        <path d="M12 2.8v2M12 19.2v2M2.8 12h2M19.2 12h2M5.5 5.5l1.4 1.4M17.1 17.1l1.4 1.4M5.5 18.5l1.4-1.4M17.1 6.9l1.4-1.4" />
      </>
    ),
  },
  cup: {
    a: <path d="M5 9h11v6a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5z" />,
    s: (
      <>
        <path d="M4.5 8.5h12v6.5a5.5 5.5 0 0 1-5.5 5.5h-1a5.5 5.5 0 0 1-5.5-5.5z" />
        <path d="M16.5 10.5h1.5a2.5 2.5 0 0 1 0 5h-1.7M8 3.5c0 1.5 1.5 1.5 1.5 3M12 3.5c0 1.5 1.5 1.5 1.5 3" />
      </>
    ),
  },
  leaf: {
    a: <path d="M5 19C5 10 10 5 19 5c0 9-5 14-14 14z" />,
    s: (
      <>
        <path d="M4.5 19.5C4.5 9.5 9.5 4.5 19.5 4.5c0 10-5 15-15 15z" />
        <path d="M4.5 19.5L14 10" />
      </>
    ),
  },
  book: {
    a: <path d="M4 5.5c3-1 6-.5 8 1.5v13c-2-2-5-2.5-8-1.5z" />,
    s: (
      <>
        <path d="M12 7c-2-2-5-2.5-8.5-1.5v13C7 17.5 10 18 12 20c2-2 5-2.5 8.5-1.5v-13C17 4.5 14 5 12 7zM12 7v13" />
      </>
    ),
  },
  chart: {
    a: (
      <>
        <rect x="5" y="13" width="3.5" height="6" rx="1" />
        <rect x="10.3" y="9" width="3.5" height="10" rx="1" />
        <rect x="15.6" y="6" width="3.5" height="13" rx="1" />
      </>
    ),
    s: (
      <>
        <path d="M3.5 20.5h17" />
        <rect x="5" y="13" width="3.5" height="6" rx="1" />
        <rect x="10.3" y="9" width="3.5" height="10" rx="1" />
        <rect x="15.6" y="6" width="3.5" height="13" rx="1" />
      </>
    ),
  },
  shield: {
    a: <path d="M12 3.5l7 2.6v5.4c0 4.4-3 7.6-7 9-4-1.4-7-4.6-7-9V6.1z" />,
    s: (
      <>
        <path d="M12 3l7.5 2.8v5.7c0 4.7-3.2 8.2-7.5 9.6-4.3-1.4-7.5-4.9-7.5-9.6V5.8z" />
        <path d="M9 12l2.2 2.2L15.5 10" />
      </>
    ),
  },
  checklist: {
    a: <rect x="4" y="3.5" width="16" height="17" rx="3" />,
    s: (
      <>
        <rect x="4" y="3.5" width="16" height="17" rx="3" />
        <path d="M7.5 8.5l1.2 1.2L11 7.5M7.5 14.5l1.2 1.2L11 13.5M13.5 8.5h3M13.5 14.5h3" />
      </>
    ),
  },
  bread: {
    a: <path d="M5 10.5a7 4.5 0 0 1 14 0V19H5z" />,
    s: (
      <>
        <path d="M4.5 19.5V11a3.5 3.5 0 0 1-.5-1.8C4 6.3 7.6 4.5 12 4.5s8 1.8 8 4.7c0 .7-.2 1.3-.5 1.8v8.5z" />
        <path d="M9 10l1.5 1.5M13 9l1.5 1.5" />
      </>
    ),
  },
  avocado: {
    a: <circle cx="12" cy="14.5" r="3" />,
    s: (
      <>
        <path d="M12 3c-3 0-5 4.5-6 8.5-1 4 1.5 9.5 6 9.5s7-5.5 6-9.5C17 7.5 15 3 12 3z" />
        <circle cx="12" cy="14.5" r="3" />
      </>
    ),
  },
  headphones: {
    a: (
      <>
        <rect x="3.5" y="13" width="4.5" height="7" rx="2" />
        <rect x="16" y="13" width="4.5" height="7" rx="2" />
      </>
    ),
    s: (
      <>
        <path d="M3.5 17v-4a8.5 8.5 0 0 1 17 0v4" />
        <rect x="3.5" y="13" width="4.5" height="7" rx="2" />
        <rect x="16" y="13" width="4.5" height="7" rx="2" />
      </>
    ),
  },
  smile: {
    a: <circle cx="12" cy="12" r="8" />,
    s: (
      <>
        <circle cx="12" cy="12" r="8.5" />
        <path d="M8.5 14a4.2 4.2 0 0 0 7 0M9 9.5h.01M15 9.5h.01" />
      </>
    ),
  },
  battery: {
    a: <rect x="5" y="8.5" width="10" height="7" rx="1.2" />,
    s: (
      <>
        <rect x="3.5" y="7" width="15.5" height="10" rx="2.5" />
        <path d="M21 10.5v3" />
      </>
    ),
  },
  gift: {
    a: <rect x="4.5" y="10.5" width="15" height="9.5" rx="1.5" />,
    s: (
      <>
        <rect x="3.5" y="7.5" width="17" height="4" rx="1" />
        <path d="M5 11.5v8.5h14v-8.5M12 7.5V20M12 7.5c-2.5 0-4-1-4-2.5S10 3 12 7.5zM12 7.5c2.5 0 4-1 4-2.5S14 3 12 7.5z" />
      </>
    ),
  },
  mirror: {
    a: <ellipse cx="12" cy="9.5" rx="5" ry="6" />,
    s: (
      <>
        <ellipse cx="12" cy="9.5" rx="6" ry="7" />
        <path d="M12 16.5v4.5M9 21h6M9.5 7.5l2-2" />
      </>
    ),
  },
  towel: {
    a: <rect x="6" y="4" width="12" height="16" rx="2" />,
    s: (
      <>
        <rect x="5.5" y="3.5" width="13" height="17" rx="2" />
        <path d="M5.5 15.5h13M5.5 17.5h13" />
      </>
    ),
  },
  phone: {
    a: <rect x="7" y="3" width="10" height="18" rx="2.5" />,
    s: (
      <>
        <rect x="6.5" y="2.5" width="11" height="19" rx="2.5" />
        <path d="M10.5 18.5h3" />
      </>
    ),
  },
  card: {
    a: <rect x="3" y="6" width="18" height="12" rx="2.5" />,
    s: (
      <>
        <rect x="2.5" y="5.5" width="19" height="13" rx="2.5" />
        <path d="M2.5 9.5h19M6 14.5h4" />
      </>
    ),
  },
  jacket: {
    a: <path d="M8 4.5l4 3 4-3 4 3V20h-5v-6h-6v6H4V7.5z" />,
    s: (
      <>
        <path d="M8 4l4 3 4-3 4.5 3.2V20.5h-5V14h-7v6.5h-5V7.2z" />
        <path d="M12 7v7" />
      </>
    ),
  },
  sock: {
    a: <path d="M9 3.5h6V12l2.8 3.3a2.6 2.6 0 0 1-4 3.4L9 14z" />,
    s: (
      <>
        <path d="M8.5 3h6.5v8.8l3 3.5a2.9 2.9 0 0 1-4.4 3.8L8.5 14z" />
        <path d="M8.5 6.5H15" />
      </>
    ),
  },
  tissue: {
    a: <rect x="4" y="10" width="16" height="10" rx="2" />,
    s: (
      <>
        <rect x="3.5" y="9.5" width="17" height="11" rx="2" />
        <path d="M9 9.5c0-2 1-4 3-5.5 2 1.5 3 3.5 3 5.5" />
      </>
    ),
  },
  banana: {
    a: <path d="M5 13c3 4 9 5 14-2-2 7-10 9-14 2z" />,
    s: (
      <>
        <path d="M4.5 12.5c3.5 5 10 6 15-2.5-1.5 8.5-11 11.5-15 2.5z" />
        <path d="M18.5 9.5l1-2" />
      </>
    ),
  },
  hairtie: {
    a: <circle cx="12" cy="12" r="6" />,
    s: (
      <>
        <circle cx="12" cy="12" r="7.5" />
        <circle cx="12" cy="12" r="4.5" />
      </>
    ),
  },
  deodorant: {
    a: <rect x="8" y="9" width="8" height="12" rx="2" />,
    s: (
      <>
        <rect x="7.5" y="8.5" width="9" height="13" rx="2" />
        <path d="M9 8.5V5.5a3 3 0 0 1 6 0v3M10.5 13h3" />
      </>
    ),
  },
  run: {
    a: <circle cx="14.5" cy="4.5" r="2" />,
    s: (
      <>
        <circle cx="14.5" cy="4.5" r="2" />
        <path d="M7 21l3-5.5 3 2.5V22M8.5 10.5l3-2.5 3 2 2 3 3 .5M11.5 8l-1 5.5 3 2.5" />
      </>
    ),
  },
  muscle: {
    a: <path d="M5 17c1-6 3-9 6-9 2 0 3 2 2 4 3-1 6 1 6 4 0 3-3 4-6 4H6z" />,
    s: (
      <>
        <path d="M4.5 18c1.2-7 3.6-10.5 7-10.5 2.4 0 3.4 2.2 2.3 4.6 3.3-1.2 6.7.9 6.7 4.4 0 3.4-3.4 4.5-7 4.5H5.5z" />
        <path d="M8 7.5l1-3h3l.5 2" />
      </>
    ),
  },
  video: {
    a: <rect x="3" y="6" width="13" height="12" rx="2.5" />,
    s: (
      <>
        <rect x="2.5" y="5.5" width="14" height="13" rx="2.5" />
        <path d="M16.5 10l5-3v10l-5-3M8 9.5v5l4-2.5z" />
      </>
    ),
  },
  gear: {
    a: <circle cx="12" cy="12" r="5" />,
    s: (
      <>
        <circle cx="12" cy="12" r="3" />
        <path d="M12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M5.6 18.4l1.8-1.8M16.6 7.4l1.8-1.8" />
        <circle cx="12" cy="12" r="6.5" />
      </>
    ),
  },
  lock: {
    a: <rect x="5" y="10.5" width="14" height="10" rx="2.5" />,
    s: (
      <>
        <rect x="4.5" y="10" width="15" height="11" rx="2.5" />
        <path d="M8 10V7.5a4 4 0 0 1 8 0V10M12 14.5v2.5" />
      </>
    ),
  },
  map: {
    a: <path d="M9 4.5l6 2.5v13l-6-2.5z" />,
    s: (
      <>
        <path d="M3.5 6.5L9 4l6 2.5 5.5-2.5v13.5L15 20l-6-2.5-5.5 2.5zM9 4v13.5M15 6.5V20" />
      </>
    ),
  },
  egg: { a: <circle cx="12" cy="14" r="3.2" />, s: <path d="M12 3c-3.6 0-6.5 6.2-6.5 10.5a6.5 6.5 0 0 0 13 0C18.5 9.2 15.6 3 12 3z" /> },
  moonStars: {
    a: <path d="M16.5 15A6.5 6.5 0 0 1 9 7.5a6.5 6.5 0 1 0 7.5 7.5z" />,
    s: (
      <>
        <path d="M17.5 15.2A7.3 7.3 0 0 1 8.8 6.5a7.3 7.3 0 1 0 8.7 8.7z" />
        <path d="M17 3.5v3M15.5 5h3M20 8.5v2M19 9.5h2" />
      </>
    ),
  },
  palm: {
    a: (
      <path d="M7 11V6.5a1.5 1.5 0 0 1 3 0V11 5a1.5 1.5 0 0 1 3 0v6-4.5a1.5 1.5 0 0 1 3 0V14c0 4-2.5 6.5-6 6.5S5.5 18 4.5 15.5L3.5 13a1.5 1.5 0 0 1 2.6-1.5L7 13z" />
    ),
    s: (
      <path d="M7 12V6.5a1.5 1.5 0 0 1 3 0V11V5a1.5 1.5 0 0 1 3 0v6V6.5a1.5 1.5 0 0 1 3 0V14c0 4-2.5 6.5-6 6.5S5.5 18 4.5 15.5L3.4 12.8a1.5 1.5 0 0 1 2.6-1.4L7 13" />
    ),
  },
};

export type DuoTone = 'pink' | 'blue' | 'mint' | 'sun';

const TONE: Record<DuoTone, string> = {
  pink: 'rgb(var(--c-pink-400) / 0.7)',
  blue: 'rgb(var(--c-blue-500) / 0.6)',
  mint: 'rgb(126 217 168 / 0.7)',
  sun: 'rgb(246 196 83 / 0.75)',
};

export function DuoIcon({
  name,
  size = 24,
  tone = 'pink',
  className,
}: {
  name: DuoName;
  size?: number;
  tone?: DuoTone;
  className?: string;
}) {
  const art = ART[name];
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" focusable="false" className={cx('duo shrink-0', className)}>
      <g fill={TONE[tone]} stroke="none">
        {art.a}
      </g>
      <g fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
        {art.s}
      </g>
    </svg>
  );
}

/** Icon inside a soft rounded tile (lists, stats, headers). */
export function DuoTile({ name, tone = 'pink', size = 'md' }: { name: DuoName; tone?: DuoTone; size?: 'sm' | 'md' | 'lg' }) {
  const box = size === 'lg' ? 'h-14 w-14' : size === 'sm' ? 'h-9 w-9' : 'h-11 w-11';
  const bg = tone === 'blue' ? 'bg-blue-100' : tone === 'mint' ? 'bg-success-bg' : tone === 'sun' ? 'bg-warning-bg' : 'bg-pink-100';
  return (
    <span className={cx('duo-tile inline-flex shrink-0 items-center justify-center rounded-2xl text-navy', box, bg)}>
      <DuoIcon name={name} tone={tone} size={size === 'lg' ? 30 : size === 'sm' ? 20 : 24} />
    </span>
  );
}

export const ALL_DUO = Object.keys(ART) as DuoName[];
