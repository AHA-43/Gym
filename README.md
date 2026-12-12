# خطتي — Khotati

Khotati is an offline-first Arabic (RTL) gym companion for a 12-week training plan. It turns a static exercise guide into a daily workflow for following sessions, logging workouts and reviewing progress on a phone.

The core training experience stores records on the device via IndexedDB. The app includes backup and restore controls and supports optional web push reminders through Vercel Functions.

- **Stack:** React 18 + Vite 5 + TypeScript (strict) + Tailwind 3, Dexie (IndexedDB), React Router 6, vite-plugin-pwa (Workbox).
- **Privacy:** workout records are stored locally. Optional web push uses a server to manage subscriptions and deliver reminders.

## Commands

```bash
npm install
npm run dev          # http://localhost:5173  (add ?date=2026-11-29 to preview another day)
npm test             # Vitest unit tests (logic, repo, backup, bidi)
npm run build        # typecheck + production build to dist/
npm run preview      # serve dist on :4173
npm run e2e          # Playwright (run build first) — flows, axe, 200% zoom, offline
npm run lint
node scripts/screens.mjs <outDir>   # screenshot tour (preview must be running)
node scripts/gen-icons.mjs          # regenerate PWA icons + iOS splash screens
```

## Folders

```
src/data/       PDF content as typed data (exercises, days, program, InBody, nutrition, guide)
src/logic/      Pure coaching logic + tests (phases, progression, honesty test, stats, session model)
src/db/         Dexie schema (versioned), repository layer, backup/import
src/components/ Design system (ui.tsx, Stepper, BottomSheet, Toast, Ring, Chart, Illustration, figure kit)
src/screens/    Today, Train, Workout, Cardio, Summary, Progress, Habits, More, InfoPage, Settings, Onboarding, Styleguide
tests/          Playwright e2e + accessibility
docs/           Discovery, decisions, design/HCI notes, Arabic user guide
```

## Common changes

- **Change a weight, rep range or text:** edit `src/data/*.ts`. Tests in `src/data/data.test.ts` guard integrity.
- **Change a progression rule:** edit `src/logic/progression.ts` and add a case in `progression.test.ts`.
- **Change the data schema:** add `this.version(2).stores({...}).upgrade(...)` in `src/db/schema.ts`. Never edit version 1.
- **Add a cloud sync later:** wrap the functions in `src/db/repo.ts`. Screens only use the repository.
- **Add an exercise illustration:** add a key to `IllustrationKey` and a scene in `src/archive/Illustration.tsx`, posed with `SideFigure` / `FrontFigure`.

## Font licence

Thmanyah Sans is used with the owner's permission (licence: `src/assets/fonts/THMANYAH-LICENSE.pdf`).

- It may only ship inside the compiled app.
- Keep this repository **private**.
- Never publish or share the font files on their own.

## Deploy (Vercel)

The project `khotati` is linked to this repo and deploys on every push to the production branch (`claude/khotati-gym-pwa-f0da12`). Settings are in `vercel.json`.

To set it up again from scratch:

1. Go to vercel.com → **Add New… → Project** → import `AHA-43/Gym`.
2. Set Framework to **Vite**, Build to `npm run build`, Output to `dist`. These are read from `vercel.json`.
3. Click **Deploy**.
4. Optional: set a nicer domain in **Settings → Domains**.

**Live URL:** https://khotati-gamma.vercel.app

**Guide PDF for Asmaa:** `docs/khotati-guide.pdf` (regenerate: `node scripts/guide-shots.mjs && node scripts/gen-guide-pdf.mjs`).

Docs: `docs/01-discovery.md`, `docs/02-content-and-coach-decisions.md`, `docs/03-design-ux-a11y.md`, `docs/how-to-ar.md` (the guide to send to Asmaa).

## Daily reminders (Web Push)

- **Client:** `src/lib/push.ts`, `src/components/Reminders.tsx`; push handlers are in `public/push-sw.js` (imported into the Workbox SW).
- **Server (Vercel Functions):**
  - `api/push/key`, `subscribe`, `unsubscribe`, `done` (skip today after training), `test`.
  - `api/cron/reminders`, triggered by 24 daily Vercel Cron schedules (the Hobby plan only allows daily crons). It sends each due reminder once, in the chosen hour (or up to 2 h late).
- **Messages and timing logic:** `api/_lib/reminders.ts` (unit-tested via `src/shared/reminders.test.ts`).
- **Storage:** private Vercel Blob store `khotati-reminders`, holding only subscription, hour, time zone, days and first name.
- **Env vars (Vercel):** `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`, `CRON_SECRET`, `BLOB_READ_WRITE_TOKEN`. Never commit them.
- **iPhone:** notifications work only when the app is added to the home screen (iOS 16.4+).
