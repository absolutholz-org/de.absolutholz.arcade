# @arcade/card-deck

Virtual tabletop playing card shoe utility for **absolutholz Arcade**.

## Features

- **5 Deck Presets:** Standard 52, 54 + Jokers, 2-Deck Shoe (104), Skat (32), and Euchre (24).
- **Draw Without Replacement:** Draw 1 card or deal a hand spread of 2–7 cards (Face Up or Face Down — Tap to Peek).
- **Discard History & Persistence:** Scrollable discard strip, 4-color deck toggle, and local persistence via `@arcade/lib-storage` (`arcade::card-deck::shoeState`).
- **Accessible & Localized:** WCAG 2.2 AA / BITV 2.0 compliant (`Space`/`Enter` draw, `aria-live="polite"` announcements, `forced-colors` & `prefers-reduced-motion` support) across `en`, `de`, `fr`, and `pt`.

## Development

```bash
pnpm dev:card-deck
pnpm --filter @arcade/card-deck test
pnpm --filter @arcade/card-deck typecheck
pnpm --filter @arcade/card-deck build
```
