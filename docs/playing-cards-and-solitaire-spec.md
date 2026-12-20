# Playing Card Architecture & Wave 1 Solitaire Specification

**Status:** Draft for Review  
**Related ADRs:** [BASE-01–BASE-15](adr/architecture-decision-records.md), [ADR-0004: Medals](adr/0004-medals-and-achievements.md), [ADR-0005: Standard Game Contract](adr/0005-standard-game-contract.md), [ADR-0006: 3-Tier Layouts](adr/0006-explicit-layout-and-template-hierarchy.md), [ADR-0008: Game Shell & Subsystems](adr/0008-game-shell-and-subsystem-contract.md), [ADR-0009: Game Taxonomy](adr/0009-game-taxonomy-and-metadata-architecture.md), [ADR-0011: Multiplayer Architecture](adr/0011-multiplayer-architecture.md)

This document specifies the shared architecture for playing card games in **absolutholz Arcade**, the Wave 1 single-player solitaire lineup (**FreeCell**, **Klondike**, **Spider**, **TriPeaks**), future extensibility for non-standard and multiplayer card games (**Uno**, **Schafkopf**, **Euchre**), and the complete Phase 2 implementation specification for our first vertical slice: **FreeCell (`@arcade/freecell`)**.

---

## 1. Finalized Product & Architectural Decisions

1. **Standalone App Topology (`BASE-01`):** Every card game is a standalone package under `apps/<gameId>` (never bundled into a monolithic `/solitaire` app), giving each title first-class Hub discovery under `'card-board'`, isolated PWA caching, dedicated rules, per-game stats (`arcade::<gameId>::stats`), and tailored medals.
2. **Wave 1 Lineup & Execution Order:**
   - **Slice 1 (Reference Vertical Slice):** `@arcade/freecell` (`/freecell`), built alongside `@arcade/lib-cards` and `@arcade/lib-ui` playing card primitives.
   - **Slice 2:** `@arcade/klondike` (`/klondike`).
   - **Slice 3:** `@arcade/spider` (`/spider`).
   - **Slice 4:** `@arcade/tripeaks` (`/tripeaks`).
3. **Multi-Deck Future-Proofing (Zero Wave-1 Bloat):** Shared card domain types and UI components must cleanly decouple **generic card/deck mechanics and physical card surfaces** from **French 52-card suit/rank definitions**, enabling future stripped decks (**Euchre** 24-card, **Skat** 32-card), regional suit systems (**Schafkopf** Bavarian/German-suited 32- or 24-card decks), and custom color/action decks (**Uno** 108-card shedding decks).
4. **Real-World Card Index Localization (`BASE-07`):** Visual card corner indices follow authentic physical playing card conventions per language (`en`: `A/J/Q/K`, `de`: `A/B/D/K`, `fr`: `A/V/D/R`, `pt`: `A/J/Q/K` matching physical Brazilian Copag decks), while screen-reader announcements (`aria-label`, `aria-live`) and rules prose always use full localized rank and suit names across `en`, `de`, `fr`, and `pt`.
5. **Outcome Model (`ADR-0008`):** All four Wave 1 solitaire titles use `statsOutcomeModel: 'win-loss'`, surfacing **Win Rate %** and **Current / Best Streaks** on `<GameStatsDashboard />`:
   - Inspecting a deal and starting a new deal/restarting with **0 moves played** records nothing.
   - Hitting a rule deadlock **or** abandoning/restarting/starting a new deal after making **`>= 1` move** records `won: false`.
6. **Scoring & Leaderboards:** Arcade point scoring is deferred (`score` omitted in Wave 1). `/[lang]/stats` enables **`showFastestRuns`** and **`showFewestMoves`** Top 10 leaderboards.

---

## 2. Shared Card Platform Architecture

Following the monorepo precedent established by `@arcade/lib-dice` (headless RNG/domain models) + `@arcade/lib-ui` (`Die`, `DiceTray` visual components), card capabilities are split strictly between `@arcade/lib-cards` and `@arcade/lib-ui`.

```mermaid
flowchart TD
    subgraph Libraries["Shared Workspace Libraries (libraries/*)"]
        LC_CORE["@arcade/lib-cards/core\n(BaseCard, Seeded PRNG, Fisher-Yates, Deck Filtering)"]
        LC_FR["@arcade/lib-cards/french\n(52-Card, Multi-Deck Spider, Stripped Euchre/Skat)"]
        LC_FUT["Future Subpaths (Not Bundled in Wave 1)\n@arcade/lib-cards/german (Schafkopf)\n@arcade/lib-cards/color-action (Uno)"]
        LUI["@arcade/lib-ui\n(PlayingCard, PlayingCardSlot, PlayingCardCascade)"]
        LI18N["@arcade/lib-i18n\n(Localized Rank Indices & Spoken Card Labels)"]
    end

    subgraph Apps["Standalone Game Apps (apps/*)"]
        FC["@arcade/freecell\nsrc/engine/* + 6-Route Astro Shell"]
        KL["@arcade/klondike"]
        SP["@arcade/spider"]
        TP["@arcade/tripeaks"]
    end

    LC_CORE --> LC_FR
    LC_CORE -.-> LC_FUT
    LI18N --> LUI
    LC_FR --> FC & KL & SP & TP
    LUI --> FC & KL & SP & TP
```

### 2.1 Headless Card Domain Library: `@arcade/lib-cards` (`libraries/cards`)

- **Constraints:** Zero runtime dependencies, zero React/DOM imports, strict explicit file/subpath exports (no root barrel file per [`.ai/skills/codebase-structure/SKILL.md`](../.ai/skills/codebase-structure/SKILL.md)).
- **Subpath Exports (`libraries/cards/package.json`):**
  1. **`@arcade/lib-cards/rng` (`src/rng.ts`):**
     - Deterministic 32-bit `Mulberry32` PRNG (`createSeededRng(seed: number): RandomGenerator`).
     - Human-readable deal number generation, normalization, and URL-safe seed parsing (`generateDealSeed()`, `parseDealSeed(input)`).
  2. **`@arcade/lib-cards/deck` (`src/deck.ts`):**
     - Generic `BaseCard<TKind extends string = string>`:
       ```ts
       export interface BaseCard<TKind extends string = string> {
         readonly id: string;
         readonly kind: TKind;
         readonly faceUp: boolean;
         readonly deckIndex: number;
       }
       ```
     - Generic deck operations usable by **any** card system (Solitaire, Uno, Schafkopf, Euchre):
       - `shuffleCards<T>(cards: readonly T[], rng: RandomGenerator): T[]` (unbiased Fisher-Yates).
       - `filterDeck<T>(cards: readonly T[], predicate: (card: T) => boolean): T[]` (supports stripped decks such as Euchre `9..A` or Kurzes Schafkopf).
       - `flipCard<T extends BaseCard>(card: T, faceUp?: boolean): T`.
  3. **`@arcade/lib-cards/french` (`src/french.ts`):**
     - `FRENCH_SUITS = ['spades', 'hearts', 'diamonds', 'clubs'] as const` (`FrenchSuit`).
     - `FRENCH_RANKS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13] as const` (`FrenchRank`, where `1 = Ace`, `11 = Jack`, `12 = Queen`, `13 = King`).
     - `FrenchColor = 'black' | 'red'`.
     - `FrenchCard extends BaseCard<'french'>` (`suit: FrenchSuit`, `rank: FrenchRank`).
     - `createFrenchDeck(options?: FrenchDeckOptions): FrenchCard[]`:
       ```ts
       export interface FrenchDeckOptions {
         /** Copies of each included suit (default: 1 -> 52 cards; Spider 1-suit uses suits: ['spades'], copiesPerSuit: 8 -> 104 cards) */
         readonly copiesPerSuit?: number;
         /** Subset of suits (default: all 4 French suits) */
         readonly suits?: readonly FrenchSuit[];
         /** Subset of ranks (default: 1..13; e.g., Euchre passes [9, 10, 11, 12, 13, 1] -> 24 cards) */
         readonly ranks?: readonly FrenchRank[];
         /** Optional jokers count for future trick-taking / rummy variants (default: 0) */
         readonly jokers?: number;
         /** Initial faceUp state (default: false) */
         readonly faceUp?: boolean;
       }
       ```
     - Pure French-card predicates: `getFrenchSuitColor(suit)`, `isAlternatingFrenchColor(a, b)`, `isSameFrenchSuit(a, b)`, `isRankStep(lower, higher, step = 1, allowWrap = false)`, `isValidFrenchRun(cards, rule: 'alternating-color' | 'same-suit' | 'any-suit')`.
  4. **Documented Future Extension Subpaths (Not Implemented in Wave 1):**
     - `@arcade/lib-cards/german`: Bavarian/German suits (`'acorns' | 'leaves' | 'hearts' | 'bells'`) and ranks (`7..10`, `'unter'`, `'ober'`, `'koenig'`, `'ass'`) for **Schafkopf** (`Langes Blatt` 32 cards / `Kurzes Blatt` 24 cards).
     - `@arcade/lib-cards/color-action`: Color families (`'red' | 'blue' | 'green' | 'yellow' | 'wild'`) and values (`0..9`, `'skip'`, `'reverse'`, `'draw-two'`, `'wild'`, `'wild-draw-four'`) for **Uno**-style games, integrating with `@arcade/lib-multiplayer` ([ADR-0011](adr/0011-multiplayer-architecture.md) — noting hidden-information hand projection rules in Firestore rooms when multiplayer card games are designed).

---

### 2.2 Visual Card Primitives in `@arcade/lib-ui` (`libraries/ui/src/components/`)

All components adhere strictly to [`libraries/ui/AGENTS.md`](../libraries/ui/AGENTS.md) and [`component-development`](../libraries/ui/.ai/skills/component-development/SKILL.md):
- Isolated `src/components/<ComponentName>/` directory with `_ComponentName.{tsx,styles.ts,types.ts,constants.ts,stories.tsx}` and minimal `index.ts`.
- Zero-runtime Linaria CSS (`rem` units, static `&[data-*]` attribute selectors, `Omit<..., 'style'>`, `< 200` lines per view file, zero hardcoded strings).
- Exclusive use of `themeColor()` tokens (`surface`, `container-1`, `container-2`, `text-1..3`, `accent`, `status-*`, `rainbow-*`) — zero raw hex or `oklch()` literals.

#### A. `PlayingCard` (`@arcade/lib-ui/components/PlayingCard`)
- **Purpose:** Universal physical card surface supporting face-down backs, standard French faces, and custom/future deck faces via structured props rather than locking the component exclusively to 52-card solitaire.
- **Key Props:**
  - `faceUp: boolean`
  - `rankLabel?: string` (localized corner index, e.g., `'A'`, `'10'`, `'D'`, `'V'`, or future `'O'`/`'+2'`)
  - `suit?: 'spades' | 'hearts' | 'diamonds' | 'clubs'` (renders canonical high-clarity inline SVG suit pip in corners and center; future `emblem?: ReactNode` prop allows German-suit or Uno action glyphs to reuse the exact same card shell)
  - `tone?: 'neutral' | 'danger' | 'info' | 'success' | 'warning' | 'accent'` (derived automatically for French suits from `colorMode="two-color" | "four-color"`, and directly usable by future 4-color Uno cards!)
  - `colorMode?: 'two-color' | 'four-color'`
  - `size?: 'sm' | 'md' | 'lg' | 'fluid'` (`aspect-ratio: 5 / 7` in `rem` / fluid grid width)
  - Interactive state flags mapped to `data-*` selectors: `selected?: boolean`, `hinted?: boolean`, `playable?: boolean`, `disabled?: boolean`
  - Polymorphic interaction: `as?: 'button' | 'div'`, `ariaLabel: string`, `tabIndex?: number`, pointer & keyboard handlers.
- **Theme Token & Non-Color Cue Mapping:**
  - **2-Color Standard (`data-color-mode='two-color'`):**
    - Spades (`♠`) & Clubs (`♣`) → `themeColor('text-1')` on elevated `themeColor('surface')` card face.
    - Hearts (`♥`) & Diamonds (`♦`) → `themeColor('status-danger')` (`>= 4.5:1` contrast across light/dark themesets).
  - **4-Color Accessible Deck (`data-color-mode='four-color'`):**
    - Spades (`♠`) → `themeColor('text-1')` (Black/High-contrast ink)
    - Hearts (`♥`) → `themeColor('status-danger')` (Red)
    - Diamonds (`♦`) → `themeColor('status-info')` (Blue)
    - Clubs (`♣`) → `themeColor('status-success')` (Green)
  - **Face-Down Back (`data-face-up='false'`):** Inner geometric SVG lattice framed by `themeColor('surface')` border and `themeColor('accent')` tint so adjacent overlapped face-down cards remain individually countable.
  - **Forced Colors Mode (`@media (forced-colors: active)`):** Explicit `1px solid CanvasText` card border; `2px solid Highlight` + top-right selection check indicator when `data-selected='true'`; `dashed ButtonBorder` when `data-hinted='true'`.

#### B. `PlayingCardSlot` (`@arcade/lib-ui/components/PlayingCardSlot`)
- **Purpose:** Empty pile well / placeholder target (Foundation suit target, FreeCell slot, empty Tableau column, or Stock recycle trigger).
- **Key Props:** `as?: 'button' | 'div'`, `ariaLabel: string`, `suitWatermark?: 'spades' | 'hearts' | 'diamonds' | 'clubs'`, `label?: string`, `highlighted?: boolean`, `disabled?: boolean`, `size?: 'sm' | 'md' | 'lg' | 'fluid'`.
- **Styling:** `aspect-ratio: 5 / 7`, `2px dashed ${themeColor('container-2')}` (`>= 3:1` graphical boundary), subtle `container-1` well background, and `Highlight` outline when `data-highlighted='true'` (valid drop/place destination).

#### C. `PlayingCardCascade` (`@arcade/lib-ui/components/PlayingCardCascade`)
- **Purpose:** Overlap layout primitive for stacked piles (`orientation: 'flat' | 'vertical' | 'horizontal'`).
- **Viewport & Touch Target Invariant:** Uses static `data-density="comfortable" | "compact" | "tight"` tiers calculated from pile length so deep cascades (up to 19 cards in Klondike/Spider) fit within `GameLayout`'s zero-window-scroll playfield while guaranteeing every exposed interactive face-up card header maintains at least **24×24 CSS pixels** (`>= 1.5rem` vertical step) for WCAG 2.2 AA touch/pointer compliance and unobscured corner indices.
- *(Note: Future hand-based games like Uno, Schafkopf, and Euchre will add a sibling `CardHand` fanned-arc/row component in `@arcade/lib-ui` without complicating `PlayingCardCascade`.)*

---

### 2.3 Real-World Localization Schema (`@arcade/lib-i18n`)

Following [`localization-engineering`](../.ai/skills/localization-engineering/SKILL.md), shared card terminology is added to `commonSchema` (`libraries/i18n/src/schemas/common.schema.ts`) and implemented with `satisfies` across all four locales (`fallbackLng: false`):

| Key Concept | `en` (Anglo-American) | `de` (ASS Altenburger) | `fr` (Portrait Français) | `pt` (Copag Brazil / PT) |
| :--- | :--- | :--- | :--- | :--- |
| **Visual Corner Indices (`1, 11, 12, 13`)** | `A`, `J`, `Q`, `K` | `A`, `B`, `D`, `K` | `A`, `V`, `D`, `R` | `A`, `J`, `Q`, `K` |
| **Spoken Rank Names (`1, 11, 12, 13`)** | Ace, Jack, Queen, King | Ass, Bube, Dame, König | As, Valet, Dame, Roi | Ás, Valete, Dama, Rei |
| **Spoken Suit Names (`♠, ♥, ♦, ♣`)** | Spades, Hearts, Diamonds, Clubs | Pik, Herz, Karo, Kreuz | Pique, Cœur, Carreau, Trèfle | Espadas, Copas, Ouros, Paus |
| **Accessible Card Label** | `"{{rank}} of {{suit}}"` | `"{{suit}} {{rank}}"` *(e.g. Herz Dame)* | `"{{rank}} de {{suit}}"` *(e.g. Dame de Cœur)* | `"{{rank}} de {{suit}}"` *(e.g. Dama de Copas)* |

---

### 2.4 Synthesized Audio & Haptics (`@arcade/lib-audio`)

Card games wire directly into `@arcade/lib-audio` (respecting global audio/haptics settings and privacy consent):
- **Select / Lift Card:** `playPickup()` + light haptic tap.
- **Place on Tableau / FreeCell:** `playDrop()`.
- **Send to Foundation / Combo Chain:** `playProgress(step)` (ascending pentatonic notes as consecutive cards cascade home or chain in TriPeaks).
- **Illegal Move Attempt:** `playRegression()`.
- **Deal / Stock Flip:** Add a lightweight zero-dependency `playCardFlip()` soft filtered-envelope pulse (35ms) to `libraries/audio/src/sfx.ts`.
- **Victory:** `playVictoryFanfare()`.

---

## 3. Wave 1 Solitaire Lineup Overview

All four Wave 1 apps share `mode: 'singleplayer'`, `statsOutcomeModel: 'win-loss'`, `showFastestRuns`, `showFewestMoves`, and the standard 6-route Astro shell (`index`, `game`, `rules`, `settings`, `stats`, `medals`).

| `gameId` | Icon | Primary / Secondary Category | `easy` | `medium` | `hard` | `expert` |
| :--- | :---: | :--- | :--- | :--- | :--- | :--- |
| **`freecell`** | `♠️` | `card-board` / `logic-deduction` | **Relaxed** (4 cells, low-depth solver deals) | **Classic** (4 cells, standard solver deals) | **Challenge** (4 cells, buried-low-card solver deals) | **Tight Cells** (**2 free cells**, solver-verified solvable) |
| **`klondike`** | `🃏` | `card-board` / `casual-sorting` | **Draw 1 (Winnable)** (unlimited passes, solver deal) | **Draw 1 (Classic)** (unlimited passes, random seed) | **Draw 3 (Winnable)** (unlimited passes, solver deal) | **Draw 3 (Strict)** (max 3 passes, random seed) |
| **`spider`** | `🕷️` | `card-board` / `casual-sorting` | **1 Suit** (104 cards, Spades) | **2 Suits** (104 cards, `♠` + `♥`) | **4 Suits (Winnable)** (104 cards, verified solvable) | **4 Suits (Classic)** (104 cards, pure random shuffle) |
| **`tripeaks`** | `⛰️` | `card-board` / `casual-sorting` | **Open Peaks** (K↔A wrap, generous seed) | **Classic Wrap** (standard peaks, K↔A wrap) | **Strict No-Wrap** (A & K do not wrap) | **Razor Margin** (no-wrap, tight stock solver deal) |

---

## 4. Phase 2 Detailed Specification: Slice 1 — FreeCell (`@arcade/freecell`)

Per [`new-game/SKILL.md`](../.ai/skills/new-game/SKILL.md) Phase 2, the complete specification for `@arcade/freecell` is locked in below.

### 4.1 Game Metadata & Taxonomy (`ADR-0009`)
- **`id` / `i18nNamespace`:** `'freecell'` (package `@arcade/freecell`, route `'/freecell'`).
- **`assets.icon`:** `'♠️'`.
- **`mode`:** `'singleplayer'`.
- **`statsOutcomeModel`:** `'win-loss'`.
- **`category`:** `{ primary: 'card-board', secondary: 'logic-deduction' }`.
- **`tags`:**
  - `mechanics`: `['sorting', 'deduction', 'number-logic', 'hand-management']`
  - `inputs`: `['touch-optimized', 'keyboard-controls', 'tap-only', 'drag-and-drop']`
  - `pacing`: `['speedrun-timer', 'undo-friendly', 'move-efficiency']`
  - `modes`: `['single-player', 'procedural-endless']`
  - `sessionLength`: `['standard-5-10m', 'deep-15m-plus']`

### 4.2 Core Rules & Mathematical Invariants (`apps/freecell/src/engine/`)
1. **Board Representation:**
   - **Deck:** 1 standard 52-card French deck, **100% dealt face-up** at round start (`card.faceUp === true` invariant across all piles).
   - **Cascades (`cascades: readonly (readonly FrenchCard[])[]`):** 8 tableau columns. Columns `0..3` receive 7 cards; columns `4..7` receive 6 cards ($4 \times 7 + 4 \times 6 = 52$).
   - **Free Cells (`freeCells: readonly (FrenchCard | null)[]`):** Length `4` on `easy`/`medium`/`hard`; length `2` on `expert`. Each cell holds at most 1 card.
   - **Foundations (`foundations: Readonly<Record<FrenchSuit, readonly FrenchCard[]>>`):** 4 piles (one per suit), built ascending from Ace (`1`) to King (`13`) by matching suit.
2. **Single-Card & Supermove Capacity Invariants:**
   - A contiguous bottom suffix of a cascade `S = [c_0, ..., c_{k-1}]` is movable as a unit if and only if:
     1. Every adjacent pair satisfies `getFrenchSuitColor(c_i.suit) !== getFrenchSuitColor(c_{i+1}.suit)` and `c_i.rank === c_{i+1}.rank + 1`.
     2. If moving to a **non-empty** target cascade whose bottom card is `t`, `getFrenchSuitColor(t.suit) !== getFrenchSuitColor(c_0.suit)` and `t.rank === c_0.rank + 1`.
     3. The substack size $k = |S|$ does not exceed the **Supermove Capacity**:
        $$M = (1 + F_{\text{empty}}) \times 2^{C_{\text{empty}}^{\ast}}$$
        where $F_{\text{empty}}$ is the number of empty free cells, and $C_{\text{empty}}^{\ast}$ is the number of empty cascades **excluding the destination cascade** (if the destination cascade itself is empty).
3. **Safe Auto-Foundation Invariant ("Safe Sweep"):**
   - When `autoMoveToFoundation` is enabled, a face-up exposed card `c` is automatically promoted to its suit foundation **only** when doing so cannot strand opposite-color cards on the tableau:
     - Aces (`rank === 1`) and Twos (`rank === 2`) are always safe.
     - A card of `rank >= 3` is safe if both **opposite-color** foundations have already reached at least `c.rank - 1` (standard WKR/Horne safe-autoplay rule).
4. **Win, Deadlock & Loss Criteria:**
   - **Win:** All 4 foundations reach length `13` (`totalFoundationCards === 52`).
   - **Auto-Complete Trigger:** Once every cascade is strictly non-increasing in rank from top to bottom (no lower-ranked card trapped beneath a higher-ranked card), offer/execute animated rapid foundation sweep.
   - **Deadlock Detection:** Zero legal moves exist across all cascades, free cells, and foundations (`hasAnyLegalMove(state) === false`). Triggers an in-game deadlock notice allowing **Undo** (to recover without penalty) or **End Deal / New Deal** (recording `won: false`).
   - **Abandon Penalty Rule:** Starting a new deal or restarting an active deal when `moveCount >= 1` and `status === 'playing'` records `won: false` via `recordGameStats` and `recordGameResult` before resetting.

### 4.3 Difficulty Tiers & Solver-Backed Deal Generator
A lightweight headless A* / bounded-BFS FreeCell solver (`src/engine/solver.ts`, capped node budget ~15,000 states with heuristic $h = 52 - \text{foundationCards} + \text{buriedPenalty}$) verifies solvability and grades deal difficulty:
- **`easy`:** 4 free cells; solver solves within low node expansions and >= 2 Aces/Twos start near cascade bottoms.
- **`medium`:** 4 free cells; standard solver-verified solvable deal with moderate branching.
- **`hard`:** 4 free cells; solver-verified solvable deal with high search depth / buried Aces & Kings blocking early columns.
- **`expert`:** **2 active free cells** (`maxFreeCells = 2`); solver-verified solvable under the 2-cell capacity constraint.

### 4.4 Achievement & Medal Catalog (`libraries/medals/src/definitions/freecell.ts`)

| Medal ID | Mode | Criteria & Tier Thresholds (`bronze` / `silver` / `gold`) |
| :--- | :--- | :--- |
| `freecell_first_win` | Standalone (`bronze`) | Clear your first FreeCell deal on any difficulty. |
| `freecell_victories` | Progressive | Total deals won: **5** / **25** / **100**. |
| `freecell_streaks` | Progressive | Consecutive win streak: **3** / **7** / **15**. |
| `freecell_speedrun` | Progressive | Win a deal in under **300s (5m)** / **180s (3m)** / **120s (2m)**. |
| `freecell_flawless` | Standalone (`gold`) | Win a deal on `medium` or higher with **0 Undos** (`isFlawless: true`). |
| `freecell_minimalist` | Standalone (`silver`) | Win a `classic` (`medium`+) 4-cell deal without ever occupying more than **2 free cells** simultaneously (`maxFreeCellsUsed <= 2`). |
| `freecell_tight_master` | Standalone (`gold`) | Win a deal on **`expert`** (2 Free Cells mode). |

### 4.5 Settings, Telemetry & Accessibility Contract
- **Declarative Settings (`apps/freecell/src/config/settings.ts`):**
  1. `fourColorDeck` (`boolean`, default `false`, `availableInGame: true`): Use 4 distinct suit colors (`♠` ink, `♥` red, `♦` blue, `♣` green).
  2. `autoMoveToFoundation` (`boolean`, default `true`, `availableInGame: true`): Automatically promote safe cards to foundations.
  3. `tapToAutoMove` (`boolean`, default `false`, `availableInGame: true`): Single-tap/click immediately moves a card/substack to its best legal target (when `false`, uses explicit two-step select → destination tap alongside drag-and-drop and double-tap auto-move).
  4. `confirmDealAbandon` (`boolean`, default `true`, `availableInGame: false`): Confirm before abandoning an in-progress deal that will count as a loss.
- **Telemetry (`arcade::freecell::stats`):**
  - Records `won`, `bucketKey: difficulty`, `playTimeSeconds`, `moves`, `isFlawless: undoCount === 0 && won`, and `customMetrics: { cardsToFoundation, supermovesExecuted }`.
  - `/[lang]/stats.astro` mounts `<GameStatsDashboard gameId="freecell" showFastestRuns showFewestMoves ... />` (with win rate and streaks visible per `'win-loss'`).
- **Lobby (`FreeCellLobby.tsx`):**
  - Uses `<GameLandingTemplate offlineGameId="freecell">` with `resumeState` banner, top `<QuickPlayCard>`, and 4 `<GameSelectionCard>` difficulty cards displaying games won, win rate %, best time, and fewest moves.
- **Keyboard, Pointer & Screen-Reader Interaction:**
  - **2-Zone Roving Focus:** Top Row (`FreeCell 1..N`, `Foundation ♠ ♥ ♦ ♣`) and Bottom Row (`Cascade 1..8`).
  - `ArrowLeft` / `ArrowRight`: Move across columns/slots within the active row.
  - `ArrowUp` / `ArrowDown`: Move up/down individual cards in a valid movable cascade suffix to select a multi-card substack, or transition between Top Row and Cascades.
  - `Enter` / `Space`: Pick up focused card/substack, then place on focused target slot/column (`Escape` cancels selection).
  - Shortcuts: `1`–`8` jump directly to Cascade 1–8; `A` or `Shift+Enter` smart-moves focused card to foundation/free cell; `H` highlights a legal hint; `Ctrl/Cmd+Z` / `Ctrl/Cmd+Shift+Z` Undo/Redo; `P` Pause.
  - `<div aria-live="polite">` announces moves, safe auto-foundation promotions, invalid supermove capacity warnings (e.g., *"Cannot move 4 cards; current capacity is 3"*), deadlocks, and victory.

---

## 5. Phased Implementation Plan

1. **Step 1 — Shared Headless Card Package (`@arcade/lib-cards`):**
   - Scaffold `libraries/cards` (`rng.ts`, `deck.ts`, `french.ts`) + comprehensive unit tests (`pnpm --filter @arcade/lib-cards test` & `typecheck`).
2. **Step 2 — Shared i18n, Audio & UI Card Primitives (`@arcade/lib-i18n`, `@arcade/lib-audio`, `@arcade/lib-ui`):**
   - Add localized card rank/suit schemas across `en`, `de`, `fr`, `pt`.
   - Add `playCardFlip` to `@arcade/lib-audio`.
   - Build `PlayingCard`, `PlayingCardSlot`, and `PlayingCardCascade` in `@arcade/lib-ui` with Storybook stories and update `libraries/ui/CATALOG.md`.
3. **Step 3 — FreeCell Headless Engine (`apps/freecell/src/engine/`):**
   - Implement `types.ts`, `validator.ts` (supermove math + Horne safe-autoplay), `solver.ts`, `generator.ts`, `history.ts`, `storage.ts`, and unit tests.
4. **Step 4 — Shared Registry Types, Medals & FreeCell 6-Route App (`apps/freecell`):**
   - Register `'freecell'` types/i18n/medals, build `FreeCellLobby` + `FreeCellGame` + 6 Astro routes + localized `rules.md` (`en`, `de`, `fr`, `pt`), `README.md`, and `AGENTS.md`.
5. **Step 5 — Conformance, Accessibility & Hub Activation:**
   - Verify `biome check`, `typecheck`, unit tests, `tests/architecture/game-structure.test.ts` (updating expected count `21 -> 22`), register in `GAME_REGISTRY` and `.github/workflows/deploy.yml`.
6. **Step 6 — Subsequent Wave 1 Titles:**
   - Implement `@arcade/klondike`, `@arcade/spider`, and `@arcade/tripeaks` sequentially against the proven shared card foundation.
