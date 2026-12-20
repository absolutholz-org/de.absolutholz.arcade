# @arcade/klondike — Agent Instructions

## Package Architecture

- **Headless Engine (`src/engine/`):** Pure TypeScript with zero React/DOM imports (`types.ts`, `validator.ts`, `solver.ts`, `generator.ts`, `history.ts`, `storage.ts`).
- **UI & Islands (`src/components/`):** Uses `@arcade/lib-ui` primitives exclusively (`PlayingCard`, `PlayingCardSlot`, `PlayingCardCascade`, `GameLayout`, `GameHeader`, `GameStatusStrip`, `GameControlStrip`, `GameLandingTemplate`, `GameSelectionCard`, `Dialog`, `PauseDialog`, `VictoryDialog`, `GameRulesDialog`, `GameSettingsDialog`).
- **Storage Namespace:** All state is persisted under `arcade::klondike::*` via `@arcade/lib-storage`.
- **Restart vs. New Deal Rule:** Restarting the same deal resets to move 0 without recording a loss; starting a new deal after `>= 1` move records `won: false`.
- **Routes:** Standard 6-route Astro shell under `src/pages/[lang]/` (`index`, `game`, `rules`, `settings`, `stats`, `medals`) plus `src/pages/index.astro`.

## Validation Commands

- `pnpm --filter @arcade/klondike typecheck`
- `pnpm --filter @arcade/klondike test`
- `pnpm biome check apps/klondike`
