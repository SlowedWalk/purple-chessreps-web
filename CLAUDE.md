# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Build & Development Commands

Package manager: **pnpm**

| Command | Purpose |
|---------|---------|
| `pnpm start` | Dev server (ng serve) |
| `pnpm run build` | Production build → `dist/purple-chessreps-web` |
| `pnpm test` | Unit tests (Karma + Jasmine, Chrome) |
| `pnpm run watch` | Dev build in watch mode |

No separate lint or e2e scripts are configured yet.

## Architecture

Angular 19 standalone-components SPA for chess opening training/repertoire management. No NgModules — everything uses standalone components with signal-based reactivity.

### Key Layout

```
src/app/
  core/services/       – Singleton services (ChessEngineService, OpeningService, TrainingService)
  core/interceptors/   – HTTP mock interceptors for dev (mock-data, mock-training)
  domain/models/       – Business types: chess.model, opening.model, position.model, training.model
  features/            – Feature areas: board, dashboard, openings, training, analysis (stub)
  shared/              – (empty, reserved for shared components)
```

### Routing (`app.routes.ts`)

- `/dashboard` — main landing (default redirect from `/`)
- `/openings` — browse/select openings
- `/training/:lineId?mode=` — active training session
- `/training/summary` — post-session results
- `**` → `/dashboard`

### State Management

No external state library. Services use **Angular signals** (`signal()`, `computed()`) for shared reactive state. Key state holders:
- `TrainingService` — `currentSession`, `currentLine`, `currentPosition` signals
- `OpeningService` — `openings`, `selectedOpening` signals

### Chess Integration

- **chess.js** — move validation, game logic (wrapped by `ChessEngineService`)
- **cm-chessboard** — interactive board UI component. Assets are copied to `/assets/chessboard` via angular.json glob config. Custom type declarations in `src/typings.d.ts`.

### Mock Data / HTTP Strategy

- `environment.development.ts` sets `useMockData: true`
- HTTP interceptors (`mock-data.interceptor.ts`, `mock-training.interceptor.ts`) intercept `/api` calls and return mock JSON
- Production expects a real backend at `/api` endpoints

### Styling

Tailwind CSS 4 + PrimeNG (Aura theme). Global styles in `src/styles.css` import cm-chessboard CSS, Tailwind, and define custom component classes (`.btn-primary`, `.card`, etc.). Components use scoped CSS files.

### Path Aliases

`@/*` → `src/app/*` (configured in tsconfig.json)

## Training Modes

Defined in `training.model.ts`: LEARN (guided), PRACTICE (standard), DRILL (strict/reset on error). TIME, PUZZLE, ARENA are stubs for future work.