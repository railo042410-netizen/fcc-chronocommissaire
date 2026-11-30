# AGENTS.md

## Project
- Single-page React 19 + TypeScript + Vite 8 PWA (`FCC ChronoCommissaire Pro`) for Colombian cycling commissaires. UI, comments, notifications, and seed data are Spanish.
- No backend, router, test suite, or CI, and the workspace is not a git repository. `metadata.json`, `.env.example`, and the `express`/`dotenv`/`@google/genai` deps are AI Studio leftovers: no code reads `GEMINI_API_KEY`/`APP_URL` or starts a server.
- Static app: Vite outputs `dist/`; there are no server routes.

## Commands
- Install with `npm install` (README) or `bun install` (`bun.lock` is committed). Do not add a second lockfile.
- Dev: `npm run dev` → http://localhost:3000 (binds `0.0.0.0`).
- Verify in order: `npm run lint` (only `tsc --noEmit`; no ESLint, Prettier, or tests), then `npm run build`. `build` is `vite build` only and does not typecheck, so a successful build can still have type errors.
- `npm run clean` uses `rm -rf` and fails in PowerShell; delete `dist/` manually.
- No Node toolchain is currently on PATH in this workspace (no `node`/`npm`/`bun`, no `node_modules`); install Node.js first if commands are missing.
- PWA service worker is intentionally off in dev (`devOptions.enabled: false`); test install/offline behavior with `npm run build && npm run preview`.

## Deploy
- Vercel project `fcc-chronocommissaire` (production: https://fcc-chronocommissaire.vercel.app). Reuse it; do not create a new project.
- `vercel deploy --prod --project fcc-chronocommissaire` deploys the source and builds remotely. Vercel auto-detects Vite, uses `bun.lock`, and publishes `dist/`.
- Local build is not required for deployment; Vercel runs `bun install && bun run build`.

## Architecture
- Entry: `src/main.tsx` → `src/App.tsx`. App owns shared state, reloads from `storageService`, and passes data/callbacks down; there is no state library or React context.
- Tab navigation is local `useState`, not a router. Only `crono`, `startlist`, `sanciones`, and `boletin` are accepted from `?tab=`; `offline` and `arquitectura` exist in state but not in the nav. `sanciones` and `boletin` both render `SanctionsAndBulletinModule`, whose internal subtab defaults to `sanctions` (so `?tab=boletin` does not open the bulletin).
- `src/services/storageService.ts` is the single data layer. Despite UI/docs claiming IndexedDB, persistence is entirely `localStorage` under `fcc_chrono_*`; IndexedDB is opened but never read/written. `flushSyncQueue()` is simulated (800 ms timeout, then clears the queue), not a server call. Treat the IndexedDB/central-server copy in `ArchitectureModule` and `OfflineSyncModule` as aspirational.
- `src/services/timerEngine.ts` is an in-memory singleton that starts paused in `zero` mode. Timing screens poll it every 30 ms and record `getMasterTimeMs()`; do not substitute `Date.now()` for race times. Format with `formatDuration` (`MM:SS.mmm`) and `formatTimeOfDay` (`HH:MM:SS.mmm`; in `zero` mode this returns a duration, not a time of day). Pause/mode/offset are lost on reload. `recordFinish` measures from `actualStartTimeMs ?? scheduledStartTimeMs` when no start was recorded.
- Demo data is seeded on first load from `src/data/seedData.ts`; `resetToDefaultSeed()` restores it. Types live in `src/types/cycling.ts`; UCI articles and CHF→COP rate in `src/data/uciRegulations.ts`.
- The `@` alias points to the repo root, not `src` (`@/src/...`); existing imports use relative paths.

## Conventions and gotchas
- Keep user-facing strings and domain comments in Spanish; there is no i18n.
- Tailwind v4 via `@tailwindcss/vite`; there is no `tailwind.config.*`. Put theme, custom variants, and print rules in `src/index.css`. Official bulletins print with `window.print()` and `.no-print`/`.print-only`.
- Theme is a hardcoded dark rose palette (`#090A0F`, `#0E121E`, rose-600); `highContrastMode` is threaded through most modules.
- `vite.config.ts` references `favicon.ico`, `apple-touch-icon.png`, `pwa-192x192.png`, and `pwa-512x512.png`, but `public/` contains only `icon.svg`; those PWA assets will 404 until added.
- `vite.config.ts` uses `__dirname`; Vite 8 warns this will break under the future native config loader. Use `import.meta.dirname` if editing that file.
- `npm run lint` must pass; there is no test command to run.
