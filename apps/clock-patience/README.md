# Clock Patience (`@arcade/clock-patience`)

Classic 12-hour Clock Patience for the **absolutholz Arcade** monorepo.

## Features

- **Pure Headless Engine (`src/engine/`):** Zero React/DOM imports; deterministic seeded deals via `@arcade/lib-cards`, immutable transitions, single-use Grace-mode 4th-King rescue, and `arcade::clock-patience::*` storage persistence.
- **Circular Clock Layout:** 12 outer hour piles (`A`–`Q`) positioned around a responsive square clock face using native CSS `sin()`/`cos()` polar coordinates, with the center Kings (`K`) pile.
- **Four Difficulty Modes:** Grace (`easy`), Classic (`medium`), Manual (`hard`), and Strict (`expert`).
- **Accessibility & Localization:** Full keyboard play (`1`–`9`, `0`, `A`, `J`, `Q`, `K`, Arrow keys, `H`, `R`, `P`), `aria-live="polite"` announcements, Forced Colors Mode support, and complete `en`, `de`, `fr`, `pt` translations.

## Development

```bash
pnpm dev:clock-patience
pnpm --filter @arcade/clock-patience test
pnpm --filter @arcade/clock-patience typecheck
```
