# Pyramid Solitaire (`@arcade/pyramid`)

Classic 7-row Pyramid Solitaire built for the **absolutholz Arcade** monorepo (`arcade.absolutholz.de/pyramid`).

## Overview

- **Objective:** Clear all 28 face-up cards in the 7-row pyramid by pairing exposed cards summing to 13 (or removing exposed Kings alone).
- **Difficulty Tiers:**
  - `easy` (Relaxed): Unlimited stock recycles.
  - `medium` (Classic): 2 stock recycles (3 total passes).
  - `hard` (Tight): 1 stock recycle (2 total passes).
  - `expert` (Single Pass): 0 stock recycles.
- **Architecture:** 100% pure TypeScript headless engine (`src/engine/`) with deterministic seeded deals (`@arcade/lib-cards`), immutable Undo/Redo history, namespaced persistence (`arcade::pyramid::*`), and the canonical 6-route Astro + React island shell (ADR 0008).

## Commands

```bash
pnpm dev:pyramid                     # Local dev server on http://localhost:4349/pyramid
pnpm --filter @arcade/pyramid test   # Run Vitest engine tests
pnpm --filter @arcade/pyramid typecheck
pnpm --filter @arcade/pyramid build
```
