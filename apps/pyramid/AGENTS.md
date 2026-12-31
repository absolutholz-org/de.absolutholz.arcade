# `@arcade/pyramid` — Package Agent Instructions

## Architecture & Boundaries

- **Headless Engine (`src/engine/`):** Pure TypeScript with zero React/DOM imports (`types.ts`, `validator.ts`, `generator.ts`, `history.ts`, `storage.ts`). All card primitives come from `@arcade/lib-cards`.
- **Storage Namespacing:** All persistence routes through `@arcade/lib-storage` (`createGameStorage('pyramid')`, keys `arcade::pyramid::*`). Enforce the Restart vs. New Deal rule: restarting the same deal resets to move 0 without recording a loss; abandoning for a new deal with `moveCount >= 1` records `won: false`.
- **UI & Styling:** Consume `@arcade/lib-ui` primitives exclusively (`PlayingCard`, `PlayingCardSlot`, `GameLayout`, `GameHeader`, `GameStatusStrip`, `GameControlStrip`, `GameLandingTemplate`, `GameSelectionCard`, `Dialog`, `PauseDialog`, `VictoryDialog`). Use Linaria with `themeColor()` tokens, `rem` units, and static `data-*` selectors.
- **Localization:** All interactive UI strings live under the `pyramid` namespace in `@arcade/lib-i18n` across `en`, `de`, `fr`, and `pt`. Rules prose lives in `src/content/pages/[lang]/rules.md`.
