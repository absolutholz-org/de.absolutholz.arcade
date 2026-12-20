# Card Deck — Local Agent Instructions

## 1. Package Scope & Invariants

- **Category:** Standalone tabletop utility tool (`TOOL_REGISTRY['card-deck']`, route `/tools/card-deck`), mounted both standalone (`apps/card-deck`) and inside `apps/hub` (`apps/hub/src/pages/[lang]/tools/card-deck.astro`).
- **Engine Purity (`src/engine/`):** Zero React or DOM imports. All deck presets, deterministic seeded shuffling, draw-without-replacement, deal-hand, and peek transitions must remain pure functions powered by `@arcade/lib-cards/french`, `@arcade/lib-cards/deck`, and `@arcade/lib-cards/rng`.
- **Storage Namespace:** Persist shoe state and preferences strictly through `createGameStorage('card-deck')` (`arcade::card-deck::shoeState`). Never call raw `localStorage` or `sessionStorage`.
- **UI & Styling:** Consume `@arcade/lib-ui` primitives exclusively (`GameLayout`, `GameHeader`, `PlayingCard`, `PlayingCardSlot`, `PlayingCardCascade`, `Button`, `SegmentedControl`, `Badge`, `Switch`, `Dialog`, `GameSettingsDialog`, `GameRulesDialog`). Use `themeColor()` tokens only; zero raw colors or OS system emojis in action buttons or card faces.
- **Accessibility:** Maintain `Space` / `Enter` draw on the shoe button, `44×44px` minimum touch targets, `aria-live="polite"` draw announcements, `forced-colors: active` borders, and `prefers-reduced-motion: reduce` safety.
- **Localization:** All user-facing strings live under `tools['card-deck']` and `cards.*` in `@arcade/lib-i18n` (`en`, `de`, `fr`, `pt`), with rules prose in `src/content/pages/[lang]/rules.md`.
