# @arcade/drop-four — Local Agent Invariants

- **Deterministic Engine (`src/engine/`):** Pure 7×6 state transitions via `dropFourEngine.ts` with flat 42-cell board representation (Firestore-safe), gravity drop (`getDropRow`), 4-axis win detection (`horizontal`, `vertical`, `diagonal-down`, `diagonal-up`), 42-disc draw detection, and alternating starting disc color on `RESET_GAME` (`red` ↔ `yellow`). Zero React/DOM imports in `src/engine/`.
- **Local vs. Online Separation:** Local mode uses `useLocalDropFour.ts` (strictly 2-player Pass & Play, no AI/bot mode). Online mode uses `@arcade/lib-multiplayer` (`useCloudRoom`, `useActiveRooms`) with mutual rematch (`requestRematch` / `acceptRematch`). Never render `<TurnDialog>` when `isOnlineMode === true`.
- **Accessibility & Controls:** Keyboard-accessible column buttons (`ArrowLeft`/`ArrowRight`, `Home`/`End`, `Enter`/`Space`), polite `aria-live` announcements, `forced-colors: active` borders, `prefers-reduced-motion` safe animations, and optional geometric `showSymbols` disc marks.
- **Namespaces:** i18n `drop-four`; storage `createGameStorage('drop-four')`.
