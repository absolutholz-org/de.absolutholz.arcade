# `@arcade/tripeaks` — Agent Instructions

## Package Architecture

- **Headless Engine (`src/engine/`):** Pure TypeScript with zero React or DOM imports.
  - `types.ts`: 4 difficulty tiers, static 28-slot `TRIPEAKS_LAYOUT` (half-column coordinates `0..18` & `coveredBy` dependency graph), board/move/session types.
  - `validator.ts`: `isSlotUncovered`, auto-flip on full uncover, `±1` rank matching (`allowWrap`), streak & peak tracking, win/deadlock detection, and `findHintMove`.
  - `generator.ts`: deterministic `dealFromSeed` (28 tableau / 1 waste / 23 stock), bitmask-memoized `solveTriPeaks`, and `generateDeal` grading for `easy` and `expert`.
  - `history.ts`: pure immutable Undo/Redo stack tracking `undoCount` for `isFlawlessRun`.
  - `storage.ts`: `createGameStorage('tripeaks')` persistence and Restart vs. New Deal loss rule (`0` moves = no result; `>= 1` move + New Deal = `won: false`; `>= 1` move + Restart Same Deal = resets to move 0 without recording a loss).
- **UI & Shell (`src/components/`, `src/pages/`):**
  - Strictly consumes `@arcade/lib-ui` primitives (`PlayingCard`, `PlayingCardSlot`, `GameLayout`, `GameHeader`, `GameStatusStrip`, `GameControlStrip`, `GameControlButton`, `GameLandingTemplate`, `GameSelectionCard`, dialogs).
  - Uses static `data-row` / `data-col` Linaria selectors for the 20-track half-column pyramid grid (zero inline `style={{}}`).
  - Uses `<GameControlButton data-collapse-mobile="true">` for Hint and Draw controls.

## Validation

```bash
pnpm --filter @arcade/tripeaks typecheck
pnpm --filter @arcade/tripeaks test
pnpm biome check apps/tripeaks
```
