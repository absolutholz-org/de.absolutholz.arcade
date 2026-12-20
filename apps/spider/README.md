# Spider Solitaire (`@arcade/spider`)

Standalone **Spider Solitaire** web app for **absolutholz Arcade** (`/spider`), built with Astro (SSG), React (`client:only="react"`), Linaria, and a zero-DOM headless TypeScript engine powered by `@arcade/lib-cards`.

## Features

- **4 Difficulty Tiers:**
  - `easy`: **1 Suit** (104 Spades)
  - `medium`: **2 Suits** (104 cards: Spades + Hearts)
  - `hard`: **4 Suits (Winnable)** (104 cards, rollout-graded playable deals)
  - `expert`: **4 Suits (Classic)** (104 cards, pure random shuffle)
- **Complete Spider Rules:** 104-card deck (54 tableau + 50 stock in 5 deals of 10), any-suit rank+1 stacking, same-suit-only run pickup, automatic 13-card K→A extraction, empty-column deal blocking toggle, deadlock detection, hints, and immutable Undo/Redo.
- **Full Accessibility & Localization:** Responsive 10-column playfield, roving keyboard navigation, `aria-live="polite"` announcements, synthesized audio/haptics, and localized UI + rules across `en`, `de`, `fr`, and `pt`.

## Development

```bash
pnpm dev:spider
pnpm --filter @arcade/spider test
pnpm --filter @arcade/spider typecheck
pnpm biome check apps/spider
```
