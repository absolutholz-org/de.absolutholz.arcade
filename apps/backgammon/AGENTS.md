# @arcade/backgammon — Local Agent Invariants

- **Deterministic Engine (`src/engine/`):** Zero React/DOM imports. All Backgammon rules (bar entry priority, mandatory full-die and higher-die usage, doubles, bearing off, gammon/backgammon detection, doubling cube, intra-turn undo) live in `backgammonEngine.ts` and are covered by `backgammonEngine.test.ts`.
- **Responsive Orientation & Face-to-Face:** Portrait viewports render vertically (top-to-bottom with horizontal center bar); local portrait rotates Player 2 controls `180deg`. Landscape/desktop renders horizontally (left-to-right).
- **Accessibility:** Native `<button type="button">` points/bar/bear-off targets, arrow-key navigation, `aria-live="polite"` announcements, `checkerSymbols` setting for non-color differentiation, and `forced-colors: active` support.
- **Namespaces:** i18n `backgammon`; storage `createGameStorage('backgammon')`.
