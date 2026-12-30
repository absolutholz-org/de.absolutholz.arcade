# War (`@arcade/war`)

Local-only face-to-face 2-player classic card duel built on `@arcade/lib-cards`, `@arcade/lib-ui`, and Astro + React islands.

## Overview

- **Route:** `/war`
- **Mode:** Local 2-player face-to-face tabletop (`pass-and-play`, zero cloud multiplayer)
- **Deck:** Standard 52-card French deck dealt evenly (26 / 26) using deterministic Mulberry32 PRNG (`@arcade/lib-cards/rng`)

## Configurable Rules (`WarConfig`)

- **Ace Value (`acesHigh`):** `true` (default, Aces beat Kings) or `false` (Aces low)
- **War Burn Cards (`warBurnCount`):** `3` (default) or `1` face-down burn cards per War
- **Short Deck Rule (`shortDeckRule`):** `'all-in'` (default, play last remaining card face-up) or `'lose'` (forfeit immediately when short)
- **Collection Order (`collectionOrder`):** `'shuffled'` (default, prevents infinite loops) or `'fixed'`
- **Match Length (`endCondition`):** `'classic'` (capture all 52 cards), `'round-limit'` (50 rounds), or `'card-target'` (first to 36 cards)

## Controls & Accessibility

- **Multi-Touch Hold & Lift:** Player 2 (top, rotated `180deg`) and Player 1 (bottom) press and hold their Ready zones simultaneously to lock in (with haptic pulse), then lift to flip both cards together.
- **Dual-Key Parity:** `A` (Player 1) and `L` (Player 2) support simultaneous dual-key hold & lift on keyboards.
- **Split-Screen War Overlay:** Ties launch a full-screen mirrored overlay with a `3…2…1` countdown, one-by-one burn dealing, simultaneous Hold-to-Flip deciding cards, and corner-archived piles on chained Wars.
- **WCAG 2.2 AA:** Polite `aria-live` announcements, `prefers-reduced-motion: reduce`, `forced-colors: active`, and optional four-color deck setting.

## Development Commands

```bash
pnpm dev:war
pnpm --filter @arcade/war test
pnpm --filter @arcade/war typecheck
pnpm --filter @arcade/war build
```
