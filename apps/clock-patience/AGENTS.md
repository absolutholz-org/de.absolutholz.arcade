# Clock Patience (`@arcade/clock-patience`) — Agent Instructions

## Package Scope

- **App ID:** `clock-patience`
- **Route Base:** `/clock-patience`
- **Dev Port:** `4350`
- **Storage Namespace:** `arcade::clock-patience::*` (strictly via `@arcade/lib-storage`)

## Architectural Invariants

1. **Headless Engine (`src/engine/`):** Must remain 100% pure TypeScript with zero React, DOM, or Astro imports. All card primitives come from `@arcade/lib-cards`.
2. **Restart vs. New Deal Rule:**
   - Restarting the same deal resets to move 0 without recording a loss.
   - Abandoning an active `'playing'` deal (`moveCount >= 1`) for a New Deal records `won: false`.
3. **Victory vs. Loss Separation:** `VictoryDialog` + confetti is reserved exclusively for `phase === 'won'` (all 4 Kings placed and `totalFaceDown === 0`). A 4th-King loss (`phase === 'lost'`) renders a non-celebratory `<Dialog>`.
4. **Styling:** Linaria with `themeColor()` tokens and static `data-*` selectors (including `data-hour="0..12"` CSS polar coordinates). Never use inline `style={{}}` or raw color literals.
5. **Validation:** Run `pnpm --filter @arcade/clock-patience typecheck`, `pnpm --filter @arcade/clock-patience test`, and `pnpm biome check apps/clock-patience`.
