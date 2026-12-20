# Spider Solitaire (`apps/spider`) — Agent Notes

## Architecture Boundaries

- **Headless Engine (`src/engine/`):** Pure TypeScript with zero React or DOM imports. Uses `@arcade/lib-cards/rng`, `@arcade/lib-cards/deck`, and `@arcade/lib-cards/french` exclusively.
- **Storage (`src/engine/storage.ts`):** All persistence routes through `createGameStorage('spider')` (`arcade::spider::*`) and `recordGameStats`. Restarting the same deal resets to move 0 without recording a loss; abandoning for a new deal with `moveCount >= 1` records `won: false`.
- **UI (`src/components/`):** Uses `@arcade/lib-ui` primitives exclusively (`PlayingCard`, `PlayingCardSlot`, `PlayingCardCascade`, `GameLayout`, `GameHeader`, `GameStatusStrip`, `GameControlStrip`, `GameControlButton`, `GameLandingTemplate`, `GameSelectionCard`, `Dialog`, `VictoryDialog`, `PauseDialog`, `GameRulesDialog`, `GameSettingsDialog`).
- **6-Route Astro Shell (`src/pages/[lang]/`):** Canonical `index`, `game`, `rules`, `settings`, `stats`, and `medals` routes with build-time Markdown rules injection from `src/content/pages/[lang]/rules.md`.
