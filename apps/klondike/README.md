# @arcade/klondike

Classic **Klondike Solitaire** for **absolutholz Arcade**, built on `@arcade/lib-cards`, `@arcade/lib-ui`, `@arcade/lib-i18n`, `@arcade/lib-storage`, `@arcade/lib-audio`, and `@arcade/lib-medals`.

## Difficulty Tiers

| Tier | Mode | Stock Passes | Deal Generation |
| :--- | :--- | :--- | :--- |
| `easy` | Draw 1 (Winnable) | Unlimited | Solver-verified winnable deal |
| `medium` | Draw 1 (Classic) | Unlimited | Pure random seeded deal |
| `hard` | Draw 3 (Winnable) | Unlimited | Solver-verified winnable deal |
| `expert` | Draw 3 (Strict) | Max 3 passes | Pure random seeded deal |

## Scripts

- `pnpm dev:klondike` — Start local Astro dev server on port `4346`
- `pnpm --filter @arcade/klondike test` — Run headless engine Vitest suite
- `pnpm --filter @arcade/klondike typecheck` — Run `astro sync` + `tsc --noEmit`
- `pnpm build:klondike` — Build production static bundle (`base: '/klondike'`)
