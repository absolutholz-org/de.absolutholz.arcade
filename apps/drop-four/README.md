# @arcade/drop-four

Two-player **Drop Four** (7×6 gravity four-in-a-row) built as an Astro SSG + React island application inside the Arcade monorepo.

## Overview

- **Grid:** 7 columns × 6 rows (`COLS = 7`, `ROWS = 6`, 42 total cells).
- **Modes:**
  - **Pass & Play:** Strictly 2-player local mode (`useLocalDropFour`) with zero network overhead and session resume support.
  - **Online:** Turn-based Cloud Firestore multiplayer via `@arcade/lib-multiplayer` (`useCloudRoom`, `useActiveRooms`, `?room=` deep links, grouped lobby match cards, and mutual rematch with alternating starting discs).
- **Accessibility:** Keyboard-accessible column controls (`ArrowLeft`/`ArrowRight`, `Home`/`End`, `Enter`/`Space`), polite `aria-live` announcements, `forced-colors: active` borders, `prefers-reduced-motion` safe animations, and optional geometric **Disc Symbols** toggle (`showSymbols`).

## Architecture

- `src/engine/types.ts` — Pure domain types (flat 42-cell array for Firestore compatibility).
- `src/engine/dropFourEngine.ts` — Pure deterministic gravity drop, 4-axis win detection, draw detection, and rematch starting-player alternation.
- `src/engine/dropFourEngine.test.ts` — Node test suite covering all engine invariants.
- `src/engine/storage.ts` — Scoped storage adapter (`createGameStorage('drop-four')`) and ADR 0008 stats recording.
- `src/hooks/useLocalDropFour.ts` — Local Pass & Play state management hook.
- `src/components/DropFourBoard/` — Interactive 7×6 column-based board with ghost-disc preview and CSS drop animation.
- `src/components/DropFourLobby/` — Mode switcher, collapsible room code entry, and grouped online match cards.
- `src/components/DropFourGame/` — Full game session shell integrating audio, haptics, settings, medals, and online/local flows.

## Development Commands

```bash
pnpm dev:drop-four
pnpm --filter @arcade/drop-four test
pnpm --filter @arcade/drop-four typecheck
pnpm --filter @arcade/drop-four build
```
