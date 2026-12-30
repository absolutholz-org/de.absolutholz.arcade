# `@arcade/war` — Local Agent Instructions

- **Strict Local-Only Scope:** Never import `@arcade/lib-multiplayer` or Firestore in `apps/war`.
- **Headless Engine Isolation:** `src/engine/` (`types.ts`, `warEngine.ts`, `warEngine.test.ts`) must contain zero React/DOM imports and reuse `@arcade/lib-cards` (`./rng`, `./deck`, `./french`).
- **Storage Namespace:** Persist all settings and active snapshots exclusively through `createGameStorage('war')` (`arcade::war::*`) and `recordGameStats` in `src/engine/storage.ts`.
- **UI Primitives:** Render cards with `@arcade/lib-ui`'s `PlayingCard` and `PlayingCardSlot` (honoring `fourColor`), wrap the gameplay screen in `GameLayout`, and use `VictoryDialog` for match completion.
- **Multi-Touch & A11y:** Maintain Pointer Events hold-and-lift (`touch-action: none`, `>= 48px` ready zones), `Space`/`Enter` + center **Flip Both** fallback, `A`/`L` player hold keys, polite `aria-live` announcements, `prefers-reduced-motion: reduce`, and `forced-colors: active`.
