# @arcade/backgammon

Classic two-player tabletop **Backgammon** built for the absolutholz Arcade monorepo (base route `/backgammon`).

## Features

- **Pure Deterministic Engine (`src/engine/backgammonEngine.ts`):**
  - Standard 24-point setup with 15 checkers per player.
  - Opening roll (no ties), mandatory bar entry first, hitting blots, doubles (4 moves), mandatory full-die usage & higher-die rule, exact and overshoot bearing off.
  - Standard (1×), Gammon (2×), and Backgammon (3×) scoring.
  - Optional Doubling Cube (`1×` to `64×`) and multi-point matches (`Single Game`, `First to 3 / 5 / 7`).
  - Intra-turn **Undo** stack before confirming a turn.
- **Responsive Board & Tabletop Orientation:**
  - Landscape/Desktop: classic horizontal left-to-right 24-point layout.
  - Portrait/Phone: vertical top-to-bottom layout with horizontal center bar and optional 180° rotated Player 2 controls for face-to-face Pass & Play.
- **Local Pass & Play + Online Multiplayer (`@arcade/lib-multiplayer`):**
  - Shared room codes, `?room=` deep links, turn notifications, and rematch flow with alternating starting player.
- **Accessibility (WCAG 2.2 AA):**
  - Keyboard navigation, `aria-live="polite"` move/dice announcements, optional geometric `checkerSymbols` for colorblind users, `prefers-reduced-motion: reduce`, and `forced-colors: active`.

## Development

```bash
pnpm dev:backgammon
pnpm --filter @arcade/backgammon test
pnpm --filter @arcade/backgammon typecheck
pnpm build:backgammon
```
