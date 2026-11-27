import type { SVGProps } from 'react';

/**
 * Inline icon set (stroke icons, 24×24).
 * RTL: directional icons are drawn for RTL — "next" points LEFT, "back" points RIGHT.
 * Media (play), clocks and checkmarks are NOT mirrored.
 */
export type IconName =
  | 'next'
  | 'back'
  | 'check'
  | 'play'
  | 'close'
  | 'plus'
  | 'minus'
  | 'clock'
  | 'info'
  | 'alert'
  | 'list'
  | 'settings'
  | 'home'
  | 'lift'
  | 'chart'
  | 'habits'
  | 'more'
  | 'swap'
  | 'later'
  | 'feather'
  | 'steps'
  | 'sound'
  | 'mute'
  | 'share'
  | 'addSquare'
  | 'lock'
  | 'heart'
  | 'trophy'
  | 'star'
  | 'camera'
  | 'download'
  | 'upload'
  | 'trash'
  | 'undo'
  | 'up'
  | 'down'
  | 'ruler'
  | 'water'
  | 'moon'
  | 'protein'
  | 'external';

const P: Record<IconName, JSX.Element> = {
  next: <path d="M15 5l-7 7 7 7" />,
  back: <path d="M9 5l7 7-7 7" />,
  check: <path d="M5 12.5l4.5 4.5L19 7.5" />,
  play: <path d="M8 5.5v13l11-6.5-11-6.5z" fill="currentColor" stroke="none" />,
  close: <path d="M6 6l12 12M18 6L6 18" />,
  plus: <path d="M12 5v14M5 12h14" />,
  minus: <path d="M5 12h14" />,
  clock: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </>
  ),
  info: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 11v5M12 8h.01" />
    </>
  ),
  alert: (
    <>
      <path d="M12 3.5l9 16H3l9-16z" />
      <path d="M12 10v4M12 17h.01" />
    </>
  ),
  list: <path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01" />,
  settings: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M19 12a7 7 0 0 0-.1-1.2l2-1.5-2-3.4-2.3 1a7 7 0 0 0-2-1.2L14.3 3h-4l-.4 2.6a7 7 0 0 0-2 1.2l-2.3-1-2 3.4 2 1.5a7 7 0 0 0 0 2.4l-2 1.5 2 3.4 2.3-1a7 7 0 0 0 2 1.2l.4 2.6h4l.4-2.6a7 7 0 0 0 2-1.2l2.3 1 2-3.4-2-1.5c.1-.4.1-.8.1-1.2z" />
    </>
  ),
  home: <path d="M4 11l8-6.5 8 6.5V20h-5v-5H9v5H4z" />,
  lift: <path d="M3 9v6M6 7v10M18 7v10M21 9v6M6 12h12" />,
  chart: <path d="M4 19h16M6 16l4-5 3 3 5-7" />,
  habits: (
    <>
      <rect x="4" y="4" width="16" height="16" rx="4" />
      <path d="M8 12l3 3 5-6" />
    </>
  ),
  more: <path d="M5 12h.01M12 12h.01M19 12h.01" strokeWidth="3" />,
  swap: <path d="M17 4l3 3-3 3M20 7H8M7 20l-3-3 3-3M4 17h12" />,
  later: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12h4" />
    </>
  ),
  feather: <path d="M6 18c4-1 8-5 10-11-6 2-10 6-11 10l-1 3 2-2zM9 15h5" />,
  steps: <path d="M8 4c2 0 3 2 3 5s-1 5-3 5-3-2-3-5 1-5 3-5zM16 10c2 0 3 2 3 5s-1 5-3 5-3-2-3-5 1-5 3-5zM6 17h4M14 7h4" />,
  sound: <path d="M4 10v4h4l5 4V6L8 10H4zM16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11" />,
  mute: <path d="M4 10v4h4l5 4V6L8 10H4zM17 10l4 4M21 10l-4 4" />,
  share: <path d="M12 3v12M8 7l4-4 4 4M5 12v7h14v-7" />,
  addSquare: (
    <>
      <rect x="4" y="4" width="16" height="16" rx="4" />
      <path d="M12 8v8M8 12h8" />
    </>
  ),
  lock: (
    <>
      <rect x="5" y="10.5" width="14" height="10" rx="3" />
      <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" />
    </>
  ),
  heart: <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" />,
  trophy: <path d="M8 4h8v5a4 4 0 0 1-8 0V4zM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8.5 20h7M10 17h4" />,
  star: <path d="M12 4l2.4 5 5.4.6-4 3.7 1.1 5.4L12 16l-4.9 2.7 1.1-5.4-4-3.7 5.4-.6z" />,
  camera: (
    <>
      <path d="M4 8h3l2-2.5h6L17 8h3v11H4z" />
      <circle cx="12" cy="13" r="3.5" />
    </>
  ),
  download: <path d="M12 4v11M8 11l4 4 4-4M5 19h14" />,
  upload: <path d="M12 15V4M8 8l4-4 4 4M5 19h14" />,
  trash: <path d="M5 7h14M10 7V5h4v2M7 7l1 13h8l1-13" />,
  undo: <path d="M9 7H4V2M4.5 7A8 8 0 1 1 6 17" />,
  up: <path d="M6 15l6-6 6 6" />,
  down: <path d="M6 9l6 6 6-6" />,
  ruler: <path d="M4 15l11-11 5 5-11 11zM8 11l2 2M11 8l2 2" />,
  water: <path d="M12 4s6 6.5 6 10.5a6 6 0 0 1-12 0C6 10.5 12 4 12 4z" />,
  moon: <path d="M19 14.5A7.5 7.5 0 0 1 9.5 5 7.5 7.5 0 1 0 19 14.5z" />,
  protein: <path d="M7 14c0-4 3-9 8-10 1 5-2 10-6 11M7 14l-3 3M7 14l2 2" />,
  external: <path d="M14 5h5v5M19 5l-8 8M17 14v5H5V7h5" />,
};

export function Icon({ name, size = 24, ...rest }: { name: IconName; size?: number } & SVGProps<SVGSVGElement>) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...rest}
    >
      {P[name]}
    </svg>
  );
}
