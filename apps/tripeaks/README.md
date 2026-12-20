# TriPeaks Solitaire (`@arcade/tripeaks`)

Standalone **TriPeaks Solitaire** application for **absolutholz Arcade** (`/tripeaks`), built on Astro SSG + React islands (`client:only="react"`), `@arcade/lib-cards`, and `@arcade/lib-ui`.

## Features

- **4 Difficulty Tiers:**
  - `easy` (**Open Peaks**): K↔A wrap enabled on a solver-verified generous deal.
  - `medium` (**Classic Wrap**): Standard 3-peak deal with K↔A wrap enabled.
  - `hard` (**Strict No-Wrap**): A and K do not wrap.
  - `expert` (**Razor Margin**): No-wrap rules on a tight solver-verified deal.
- **Pure Headless Engine (`src/engine/`):** Zero React/DOM imports, deterministic seeded deals (`dealFromSeed`), bounded bitmask-memoized DFS solver (`solveTriPeaks`), immutable Undo/Redo history, and `arcade::tripeaks::*` storage persistence.
- **6 Canonical Localized Routes (`en`, `de`, `fr`, `pt`):** Lobby (`/`), Game (`/game`), Rules (`/rules`), Settings (`/settings`), Statistics (`/stats`), and Medals (`/medals`).

## Development

```bash
pnpm dev:tripeaks
pnpm --filter @arcade/tripeaks test
pnpm --filter @arcade/tripeaks typecheck
pnpm --filter @arcade/tripeaks build
```
