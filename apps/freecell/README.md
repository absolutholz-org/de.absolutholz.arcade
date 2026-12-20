# `@arcade/freecell`

Standalone FreeCell solitaire application for **absolutholz Arcade** (`/freecell`).

## Features

- **Pure Headless Engine (`src/engine/`):** Zero React/DOM dependencies with full supermove capacity calculation $M = (1 + F_{\text{empty}}) \times 2^{C_{\text{empty}}^{\ast}}$, Horne safe auto-foundation sweep, auto-complete readiness, deadlock detection, and a bounded weighted A* solver.
- **4 Solver-Verified Difficulty Tiers:** Relaxed (`easy`), Classic (`medium`), Challenge (`hard`), and **Tight Cells (`expert`, 2 free cells)**.
- **Accessible Playing Card UI:** Built exclusively with `@arcade/lib-ui` primitives (`PlayingCard`, `PlayingCardSlot`, `PlayingCardCascade`, `GameLayout`, `GameControlStrip`), four-color deck option, Forced Colors support, and full 2-zone roving-focus keyboard play.
- **Restart vs. New Deal Outcome Model:** `win-loss` stats (`arcade::freecell::stats`) with Fastest Runs and Fewest Moves leaderboards. Restarting the same deal resets to move 0 without recording a loss; abandoning for a new deal after `>= 1` move records `won: false`.

## Scripts

```bash
pnpm --filter @arcade/freecell dev        # Local dev server (port 4345)
pnpm --filter @arcade/freecell test       # Headless engine unit tests (Vitest)
pnpm --filter @arcade/freecell typecheck  # Astro sync + TypeScript strict check
pnpm --filter @arcade/freecell build      # Static Astro SSG build
```
