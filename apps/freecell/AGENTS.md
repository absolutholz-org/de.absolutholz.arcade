# `@arcade/freecell` — Package Agent Instructions

## Architectural Boundaries

- **Headless Engine (`src/engine/`):** Must remain 100% pure TypeScript with zero React, DOM, or browser storage globals. All persistence flows through `@arcade/lib-storage` (`createGameStorage('freecell')`).
- **UI Primitives:** Consume `@arcade/lib-ui` (`PlayingCard`, `PlayingCardSlot`, `PlayingCardCascade`, `GameLayout`, `GameHeader`, `GameStatusStrip`, `GameControlStrip`, `Dialog`, `PauseDialog`, `VictoryDialog`, `GameSettingsDialog`, `GameRulesDialog`) exclusively. Never introduce raw color literals or OS emojis in action controls/card faces.
- **Restart vs. New Deal Invariant:**
  - `0` moves made: neither Restart nor New Deal records a result.
  - `>= 1` move made + **Restart Same Deal**: resets current deal to move 0 **without** recording a loss.
  - `>= 1` move made + **New Deal** (abandon): prompts when `confirmDealAbandon` is enabled and records `won: false`.
- **Verification Commands:**
  - `pnpm --filter @arcade/freecell typecheck`
  - `pnpm --filter @arcade/freecell test`
  - `pnpm biome check apps/freecell`
