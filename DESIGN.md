# absolutholz Arcade — Visual Design System & Creative Direction (`DESIGN.md`)

> **Target Domain:** `arcade.absolutholz.de`  
> **Intended Audience:** Google Stitch, UI/UX designers, and frontend engineers evolving `@arcade/lib-ui` and `apps/*`.  
> **Scope:** Visual redesign parameters, non-negotiable UX/layout contracts, and ready-to-paste screen briefs. **Zero UX regressions** — preserve 1-tap quick-play launches, zero-scroll gameplay shells, and WCAG 2.2 AA / BITV 2.0 accessibility.

---

## 1. Brand & Aesthetic Goals

### Brand Personality
**absolutholz Arcade** is a curated, ad-free collection of 21 logic, spatial, word, and party puzzle games plus 3 tabletop utilities. The visual identity must feel:
- **Playful & Tactile:** Interactive controls should feel like physical arcade buttons, ceramic tiles, and finely crafted wooden/acrylic tabletop pieces — rewarding to hover, press, and tap.
- **Subtly Futuristic:** Clean geometric precision, crisp luminous accents on dark decks, and airy ceramic surfaces in light mode.
- **All-Ages Welcoming:** Approachable and legible for kids, casual players, and seasoned puzzle veterans alike. Move decisively away from cold, utilitarian "MUI chocolate boxes" (uniform flat grey rectangles with generic borders) **without** introducing visual clutter, neon overload, or noisy backgrounds that compete with puzzle boards.
- **Board-First Focus:** During active gameplay, chrome recedes so the puzzle board and its color/shape cues remain the undisputed focal point.

### Non-Negotiable Accessibility & Color Architecture
All visual iterations and generated screens **must** uphold:
1. **WCAG 2.2 Level AA & BITV 2.0 / BFSG Compliance:**
   - Normal text contrast $\ge 4.5:1$; large text, UI component borders, and graphical objects $\ge 3:1$.
   - Minimum interactive touch/click target size of **44×44px** (`2.75rem × 2.75rem`) across cards, buttons, toggles, and toolbar controls.
   - Distinct `:focus-visible` rings (`2px solid var(--color-accent)` with `2px–3px` offset).
2. **OKLCH & Native `light-dark()` Architecture:**
   - All colors are defined in perceptual `oklch(L C H)` and switched natively via CSS `light-dark(lightValue, darkValue)` driven by `color-scheme: light dark`.
   - Tints, borders, bevels, and hover states are derived in CSS using relative color syntax (`oklch(from var(--color-...) ...)`) and `color-mix(in oklch, ...)`. Never hardcode raw hex/RGB colors in components.
3. **Motion & High-Contrast Safety:**
   - Every spring animation, tilt, hover lift, and glow transition **must** respect `@media (prefers-reduced-motion: reduce)` (disable transforms/springs, fall back to instant or `50ms` opacity transitions).
   - Components **must** remain legible under Windows High Contrast (`@media (forced-colors: active)`) using system keywords (`Canvas`, `CanvasText`, `Highlight`, `ButtonFace`) and non-color state cues (borders, patterns, geometric shapes, icons).

---

## 2. Current Token & Component Contracts (What Stitch Must Preserve)

The monorepo styling layer lives in `libraries/ui` (`@arcade/lib-ui`) and uses **Linaria** (zero-runtime CSS-in-JS) with `rem` units and static `data-*` selectors.

### 2.1 Existing CSS Custom Property Contracts

| Category | Current Tokens | Values / Behavior |
| :--- | :--- | :--- |
| **Surfaces & Text** | `--color-surface`, `--color-container-1`, `--color-container-2`, `--color-text-1`, `--color-text-2`, `--color-text-3` | Tier-2 functional variables mapped from active `--theme-{primary\|secondary\|contrast\|accent}-*` Tier-1 tokens. |
| **Brand Accents** | `--color-accent`, `--color-accent-contrast`, `--color-accent-secondary`, `--color-accent-secondary-contrast` | Primary interactive highlight + guaranteed contrast foreground pair. |
| **Semantic Status** | `--color-status-success`, `--color-status-warning`, `--color-status-danger`, `--color-status-info` | Inherited from `base` across all themesets; tuned in OKLCH for both Light and Dark modes. |
| **Gameplay Palette** | `--color-rainbow-1` through `--color-rainbow-12` | 12 perceptually separated OKLCH hues for puzzle boards (Liquid Sort, Color Map, Color Flood, etc.). |
| **Medals** | `--color-medal-gold`, `--color-medal-silver`, `--color-medal-bronze` | Tiered achievement metals. |
| **Spacing Scale** | `--space-none` (`0`) → `--space-4xl` (`3rem` mobile / `5rem` desktop) | Responsive expansion at `@media (min-width: 1024px) and (min-height: 800px)`. |
| **Border Radii** | `--radius-sm` (`4px`), `--radius-md` (`8px`), `--radius-lg` (`12px`), `--radius-xl` (`16px`), `--radius-xxl` (`24px`), `--radius-pill` (`calc(infinity * 1px)`) | Currently static across themesets; target system makes these themeset-overridable. |
| **Container Widths** | `slim` (`50rem`), `standard` (`69rem`), `wide` (`80rem`), `extraWide` (`96rem`), `full` (`none`) | Controlled via `<PageContainer variant="...">` and `GameLayout` `containerWidth`. |
| **Typography Scale** | `small` (`0.875rem`), `base` (`1rem`), `h3` (`1.125→1.25rem`), `h2` (`1.4→1.75rem`), `h1` (`2→2.5rem`), `display` (`2.75→3.75rem`) | Two-step responsive scale (`compact` default, `expanded` at `1024×800+`). |

### 2.2 Layout & UX Flow Contracts (Do Not Alter Click Depth)

#### Archetype A: Portal Hub (`apps/hub/src/pages/[lang]/index.astro`)
1. **`SiteHeader`:** `hideBrand={true}`, `hasBorder={false}`, right-aligned `HeaderActions` (Scheme Switcher, Language Selector, `HeaderUserMenu` avatar popover).
2. **`Hero`:** Publisher eyebrow (`absolutholz`), Display title (`Arcade`), tagline, and `<Logo size="xl" />` brand emblem.
3. **`FavoritesSection`:** Conditional horizontal/grid shelf of bookmarked games (renders only when user has favorites).
4. **`UserMedalSummaryWidget`:** Compact player achievement progress strip linking to `/[lang]/medals`.
5. **`HubGamesCatalog`:**
   - **Single Player Games** section (`h2` + responsive `GamesGrid` of `GameCard`s).
   - **Multiplayer Games** section (`h2` + responsive `GamesGrid` of `GameCard`s with multiplayer player-count pill badge).
   - Each `GameCard` has: top-right floating 44×44px `FavoriteButton`, game emblem + title header, 1–2 line description, bottom category/mode `Badge` row, and **1-tap direct navigation** to the game lobby.
6. **Tabletop Tools Section:** `h2` + `GamesGrid` of 3 `GameCard`s (Dice Roller, Coin Flipper, Table Compass).
7. **`SiteFooter`:** 2-tier landmark footer (4-column link grid + legal/copyright/version utility bar).

#### Archetype B: Quick-Play Game Lobby (`GameLandingTemplate`)
Used by all 21 game apps (e.g., `MinesweeperLobby`, `LiquidSortLobby`, `ColorMapLobby`).
1. **Zone 1 — Header / Intro (`PageContainer`):**
   - `Hero` with category eyebrow, `h1` game title, concise tagline, mechanics/pacing `Badge` pills, optional game emblem (`logo`), and `GameActionBar` (**Save Offline**, **Favorite**, **Share**).
   - Conditional **Resume Banner** (`<Banner variant="info">` with active progress summary + primary **Resume** button) when an unfinished session exists in storage.
2. **Zone 2 — Main Launch Area (`PageContainer`):**
   - **1-Tap Quick-Play Grid:** Optional board-size `SegmentedControl` (e.g., Minesweeper `S / M / L`) directly above a grid of `GameSelectionCard`s (e.g., Easy, Medium, Hard, Expert). Clicking any difficulty card **immediately launches gameplay in 1 tap** — never add a separate "Start" confirmation step. Each card shows difficulty title, short description, and personal stats (`gamesWon`, `bestTime`).
   - **Collapsible Drawers (below Quick-Play):**
     - **Curated Puzzles Drawer** (`<Collapsible>` with puzzle count badge, closed by default unless `?puzzle=` is present): Contains difficulty `SegmentedControl` + grid of numbered preset `GameSelectionCard`s with completion state and best time (e.g., `LiquidSortLobby`).
     - **How to Play Drawer** (`<Collapsible variant="card">`, optional on some games like `ColorMapLobby`): Inline localized rules markdown.
3. **Zone 3 — Game Subpage Footer (`FooterZone`):**
   - Centered horizontal nav strip linking to the 4 sibling subpages: **Rules**, **Settings**, **Statistics**, **Medals**.

#### Archetype C: Active Gameplay Screen (`GameLayout`)
100dvh, zero-window-scroll flex shell prioritizing the puzzle canvas.
1. **`HeaderZone` (`GameHeader`):** `3.5rem` (+ safe-area-top) 3-column CSS Grid (`minmax(0, 1fr) auto minmax(0, 1fr)`):
   - **Left:** Back-to-Lobby icon button (`arrow-left`) + truncated active difficulty label.
   - **Center:** Mathematically centered slot (optional timer or turn indicator).
   - **Right:** Optional `FavoriteButton`, optional `SchemeSwitcher`, Rules modal trigger (`info`), Settings modal trigger (`settings`).
2. **`StatusZone` (`GameStatusStrip`):** Centered flex strip directly above the board showing semantic live metrics (e.g., mines remaining, moves count, regions remaining / conflict danger state) + inline `<Timer>` with pause/resume toggle + optional board-fit toggle.
3. **Main Canvas (`boardArea`):** Centered responsive puzzle board (`MinesweeperBoard`, `LiquidSortBoard`, `ColorMapBoard`) + optional game-specific input control directly below the board (e.g., Reveal/Flag `SegmentedControl` in Minesweeper, 4-color + Eraser + Pencil `ColorMapPalette` in Color Map).
4. **`ToolbarZone` (`GameControlStrip`):** Centered WAI-ARIA `role="toolbar"` (`max-width: 36rem`) with:
   - **Constructive Group:** `Undo`, `Redo` (subtle outlined buttons; collapse to 44×44px icon-only below `640px`).
   - **Vertical Divider** (`1px × 1.5rem`).
   - **Destructive / Session Group:** `Restart`, `New Game` (triggers shared confirmation `Dialog` if active progress exists).
5. **In-Game Modals (preserved verbatim):** `PauseDialog`, `GameRulesDialog`, `GameSettingsDialog` (compact mode), `VictoryDialog` (with `Confetti` + stats + Next Puzzle / Play Again + footer links), and game-specific `DefeatDialog` / `DeadlockDialog`.

#### Archetype D: Tabletop Tools (`apps/hub` & `apps/table-compass`)
1. **Dice Roller (`/tools/dice`):**
   - Top utility strip: `ShakeToggle` + `WakeLockToggleButton`.
   - Center `DiceTray`: 1–6 interactive 3D CSS D6 dice (tap individual die to Hold with non-color held badge), count stepper (`− / +`), primary **Roll** button.
   - Bottom Roll History strip: Horizontal scrollable `Badge` chips (tabular totals) + **Clear** ghost button.
2. **Coin Flipper (`/tools/coin`):**
   - Top utility strip: `ShakeToggle` + `WakeLockToggleButton`.
   - Center `CoinTray`: 1–10 animated coins (`token` / `classic` / `minimal` styles), count stepper, primary **Flip** button.
   - Bottom Flip History strip: Tone-coded `Badge` chips (`warning` for Heads, `info` for Tails) + **Clear** ghost button.
3. **Table Compass (`/tools/table-compass`):**
   - Top utility strip: `WakeLockToggleButton`.
   - **Phase 1 (`TouchArena`):** Full-area multi-touch surface where seated players place fingers simultaneously; app randomly picks the starting player and computes radial seat angles.
   - **Phase 1.5 (`PlayerNamingDialog`):** Optional quick modal to label seats.
   - **Phase 2 (`CompassView`):** Radial tabletop pointer highlighting the active player's seat, turn count, CW/CCW direction indicator, and action bar (Next Turn, Skip, Previous, Reverse Direction, Edit Names, Re-Pick) + turn history.

---

## 3. Target Visual System Parameters (Creative Direction for Stitch)

### 3.1 Bespoke Vector Game Emblems & Giant Background Watermarks
**Problem Today:** All 21 games and 3 tools in `libraries/games/src/registry.ts` use OS system emojis (`💣`, `🧪`, `🗺️`, `🔢`, `🎲`, `🧭`, etc.), and lobby footer links use raw emojis (`📖`, `⚙️`, `📊`, `🏅`). System emojis render inconsistently across macOS, Windows, Android, and Linux and clash with a cohesive arcade brand.

**Target Design:**
1. **Unified Geometric Vector Emblems:**
   - Replace every game and tool emoji with a bespoke **duotone geometric SVG emblem** (`viewBox="0 0 48 48"`).
   - Construction language: `2px–2.5px` crisp structural strokes (`currentColor` / `--color-text-1`) paired with bold geometric fills using `--color-accent` and `--color-accent-secondary` (or game-signature OKLCH accents).
   - Replace all UI/navigation emojis (`📖`, `⚙️`, `📊`, `🏅`, `👥`) with `@arcade/lib-ui` `<Icon>` SVGs.
2. **Portal Card Emblem Interaction:**
   - On `GameCard`, render the emblem inside a subtle recessed/tinted badge frame (`3rem × 3rem`) tilted playfully at **`-6deg` to `-8deg`**.
   - On card hover/focus-visible (when `prefers-reduced-motion: no-preference`), the emblem **snaps upright to `0deg` and scales to `1.08`** with a springy overshoot curve, creating immediate tactile delight.
3. **Giant Background Watermarks on Active Game Screens:**
   - In `GameLayout`, render the active game's vector emblem as a **giant, ambient background watermark** anchored in the open canvas margins (e.g., bottom-right or flanking corner behind the playfield).
   - Styling: `width: clamp(18rem, 36vw, 32rem)`, rotated **`-14deg` to `-18deg`**, monochrome stroke/fill using `var(--color-text-1)` or `var(--color-accent)` at **`3%–6%` opacity in Light mode** and **`4%–8%` opacity in Dark mode**.
   - Must be `position: fixed` or `absolute` inside the shell with `pointer-events: none`, `user-select: none`, `aria-hidden="true"`, and `z-index: 0` (below board content) so it adds unmistakable spatial identity to desktop/tablet margins without ever distracting from puzzle cells.

### 3.2 Expressive `data-themeset` Architecture
**Current State:** `data-themeset` on `<html>` currently loads `/themes/<id>.css` and **only overrides color custom properties** (10 themesets: `base`, `christmas`, `easter`, `fast-food-fun`, `july4th`, `stpatricks`, `cleveland-gridiron`, `buckeye-pride`, `germany`, `halloween`). Typography, radii, shadows, and icon stroke styles are identical across all themesets.

**Target Evolution:** Expand `data-themeset` to control **5 expressive visual axes** via CSS custom properties, so switching themes transforms the tactile personality of the arcade while preserving layout geometry and WCAG AA contrast:

| Themeset Axis | CSS Custom Properties | `base` (Playful Futuristic Arcade) | `retro` (Classic 80s/90s Cabinet) | `halloween` (Spooky Arcade Night) | `christmas` (Cozy Festive Workshop) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Palette Mood** | `--theme-*-surface`, `container-1/2`, `accent`, `accent-secondary` | **Light:** Crisp warm-cool ceramic (`L 0.985`, subtle slate/cobalt tint) + vibrant electric cobalt & violet accents.<br>**Dark:** Deep luminous obsidian deck (`L 0.13`, subtle indigo chroma) + glowing cyan-blue & magenta-violet accents. | **Light:** Warm CRT cream/putty (`L 0.96`, hue `90`) + arcade crimson & arcade blue.<br>**Dark:** Deep cabinet phosphor black (`L 0.10`, hue `270`) + neon amber/gold & electric magenta/cyan. | **Light:** Parchment cream (`L 0.97`, hue `45`) + pumpkin orange & witch violet.<br>**Dark:** Midnight plum (`L 0.12`, hue `300`) + glowing jack-o'-lantern amber & eerie ectoplasm violet. | **Light:** Frosted pine snow (`L 0.97`, hue `140`) + berry crimson & evergreen.<br>**Dark:** Deep fir night (`L 0.14`, hue `145`) + warm gold & festive crimson. |
| **Typography Pairing** | `--font-display`, `--font-body`, `--font-mono`, `--letter-spacing-display` | **Display:** Geometric rounded sans (e.g., *Plus Jakarta Sans* / *Fredoka* / *Space Grotesk* tight tracking `-0.02em`).<br>**Body:** Clean humanist sans (`system-ui` fallback).<br>**Mono:** Tabular geometric mono for timers/scores. | **Display:** Bold pixel/arcade-geometric display (e.g., *Silkscreen* / *Chakra Petch* / *Press Start 2P* for headers, uppercase eyebrows, `+0.04em` tracking).<br>**Body:** Crisp monospace-tinged sans (*Space Grotesk* / *IBM Plex Sans*). | **Display:** Playful sharp-serif or quirky display (*Syne* / *Fraunces* bold) for headings.<br>**Body:** Clean geometric sans for puzzle legibility. | **Display:** Friendly rounded display (*Fredoka* / *Outfit* bold) with warm curves.<br>**Body:** Clean humanist sans. |
| **Corner Geometry & Borders** | `--radius-card`, `--radius-button`, `--radius-control`, `--border-width-card`, `--card-clip-path` | Generous soft-futuristic radii (`card: 16px`, `button: 12px`, `control: 10px`), `1px` luminous hairline border (`color-mix` highlight top edge). | Crisp stepped/chamfered or tight corners (`card: 4px`, `button: 2px`, optional `2px` solid high-contrast borders, subtle 45° chamfered corners via `clip-path` on hero/badges). | Slightly organic / asymmetric feel (`card: 14px`, `button: 10px`, `1.5px` crisp borders). | Plush, inviting curves (`card: 20px`, `button: 14px`, `pill` badges, soft frosted border). |
| **Shadow, Bevel & Glow Depth** | `--bevel-depth`, `--shadow-card`, `--shadow-card-hover`, `--accent-glow` | **Tactile 3D Bevel + Soft Ambient Glow:** `4px` bottom solid OKLCH bevel + soft diffused drop shadow; Dark mode adds subtle `0 0 20px oklch(from var(--color-accent) l c h / 0.18)` on active/hover states. | **Hard Offset Cabinet Shadow:** Zero blur! Crisp `4px 4px 0` solid offset shadows (`2px 2px 0` on active press) with bold border contrast. | **Lantern Glow:** `4px` bottom bevel + warm amber/violet underglow on hover in dark mode. | **Soft Ceramic Lift:** `4px` warm bottom bevel + gentle diffuse snow-soft shadow and subtle gold shimmer on primary CTAs. |
| **Iconography Style** | `--icon-stroke-width`, `--icon-linecap`, `--icon-accent` | `2px` stroke, `round` caps/joins, duotone `--icon-accent` using `var(--color-accent)`. | `2.5px` stroke, `square`/`miter` caps/joins for crisp arcade pixel geometry. | `2px` stroke, `round` caps, `--icon-accent` mapped to pumpkin amber. | `2px` stroke, `round` caps, `--icon-accent` mapped to festive gold/crimson. |

> **Backward Compatibility Note:** Existing seasonal/regional themesets (`easter`, `fast-food-fun`, `july4th`, `stpatricks`, `cleveland-gridiron`, `buckeye-pride`, `germany`) inherit all `base` typography, geometry, and shadow tokens automatically unless explicitly overridden.

### 3.3 Tactile Micro-Interactions
All transitions are disabled or simplified to instant opacity under `@media (prefers-reduced-motion: reduce)`:
- **Springy Card Hover & Press (`ClickableCard`, `GameCard`, `GameSelectionCard`):**
  - Rest: `4px` bottom bevel (`--bevel-depth`), subtle top inner highlight.
  - Hover: `transform: translateY(-3px)` with `cubic-bezier(0.34, 1.56, 0.64, 1)` (`180ms`), bevel expands to `7px`, ambient/accent glow intensifies, and child game emblem snaps from `-7deg` → `0deg` (`scale(1.08)`).
  - Active/Press: `transform: translateY(2px)` (`80ms` ease-out), bevel compresses to `2px` — physically feeling like depressing a tactile arcade switch.
- **Primary & Secondary Buttons (`Button`):**
  - Full `4px` press travel (`translateY(4px)` collapsing the `4px` bottom bevel to `0px`) with crisp `100ms` actuation.
- **Segmented Control (`SegmentedControl`):**
  - Smooth sliding pill thumb behind the active segment (`transition: transform 220ms cubic-bezier(0.25, 1, 0.5, 1)`) with subtle elevated surface contrast and crisp active label color.
- **Interactive Badges & Favorite Heart:**
  - Heart toggle pops with a quick `scale(1 → 1.22 → 1)` keyframe pulse when favorited.

---

## 4. Screen-by-Screen Prompting Briefs (Ready for Google Stitch)

Copy and paste any of the briefs below directly into Google Stitch to explore visual iterations while preserving every functional contract.

---

### Brief A: Portal Hub (`apps/hub` — `arcade.absolutholz.de`)

```markdown
Design the Portal Hub home page for "absolutholz Arcade" — a playful, tactile, subtly futuristic, ad-free web arcade of 21 logic/puzzle games and 3 tabletop utilities, welcoming to both kids and adults.

AESTHETIC & THEME:
- Show both Light Mode (crisp warm-cool ceramic surface, high-contrast ink, cobalt & violet accents) and Dark Mode (deep luminous obsidian deck, elevated slate cards, glowing electric blue & violet accents).
- Avoid cold, flat "MUI box" aesthetics. Cards must have tactile 3D bottom-bevel depth (4px darker bottom edge), generous 16px rounded corners, crisp 1px top-lit borders, and subtle hover elevation.
- Strict WCAG 2.2 AA contrast (>= 4.5:1 text) and 44x44px minimum touch targets.

EXACT LAYOUT & CONTENT SLOTS (preserve hierarchy, no extra chrome):
1. Minimal Top Bar (no brand logo on left, no bottom border): Right-aligned utility cluster with Color Scheme toggle, Language switcher, and circular Player Avatar menu button.
2. Hero Section: Left-aligned publisher eyebrow ("ABSOLUTHOLZ"), bold geometric display title ("Arcade"), short welcoming tagline, paired with the wooden-bezel vector Arcade brand logo.
3. Compact Player Medals Summary Strip: Subtle elevated bar showing unlocked medal count (Gold/Silver/Bronze triad icon) linking to Medals.
4. Single Player Games Section (h2 + responsive 3-column desktop / 1-column mobile grid):
   - Show 6 representative GameCards: Minesweeper, Liquid Sort, Color Map, Sudoku, Star Battle, Nonogram.
   - ZERO OS system emojis! Each card features a bespoke duotone geometric vector game emblem inside a tinted badge, playfully tilted at -7deg (designed to snap upright on hover), top-right 44x44px Favorite heart button, bold title, concise 1-2 line description, and a bottom category pill badge (e.g., "Logic & Deduction", "Casual Sorting").
5. Multiplayer Games Section (h2 + grid):
   - Show Tic-Tac-Toe with a subtle accent pill badge ("2 Players") using a clean vector user-group icon (no emoji).
6. Tabletop Tools Section (h2 + 3-column grid):
   - Dice Roller, Coin Flipper, Table Compass cards with bespoke geometric vector icons.
7. Clean 2-tier Site Footer (4-column links + legal bar).
```

---

### Brief B: Game Lobby (`GameLandingTemplate` — e.g., Liquid Sort or Minesweeper)

```markdown
Design the Game Lobby landing page for "Liquid Sort" (and adaptable to Minesweeper / Color Map) in "absolutholz Arcade".

AESTHETIC & THEME:
- Playful, tactile, subtly futuristic arcade aesthetic in both Light Ceramic and Dark Luminous Deck modes.
- Generous 16px rounded tactile cards with 4px 3D bottom bevels, crisp OKLCH color contrast (WCAG 2.2 AA), and clean geometric display typography.
- ZERO OS system emojis anywhere — use bespoke duotone geometric vector emblems and clean 2px stroke UI icons.

EXACT LAYOUT & UX CONTRACT (1-tap launch, zero extra clicks):
1. Standard Site Header (left: Arcade logo + title; right: Scheme, Language, User Avatar).
2. Zone 1 — Game Hero:
   - Category eyebrow ("CASUAL SORTING"), bold H1 ("Liquid Sort"), 1-line description, mechanics/pacing pill badges ("Sorting", "Color Matching", "Undo Friendly").
   - Bespoke duotone vector emblem (stylized geometric laboratory test tubes with layered liquid) anchored cleanly in the hero.
   - Horizontal Game Action Bar with 44x44px tactile buttons: Save Offline, Favorite (heart), Share.
   - Conditional "Resume In-Progress Game" Banner directly below Hero: subtle info surface with active run summary ("Medium • Moves: 14 • 01:42") and a tactile primary "Resume" button.
3. Zone 2 — Main Launch Area:
   - Section heading ("Choose Difficulty") + 1-Tap Quick-Play Grid of 4 tactile GameSelectionCards (Easy, Medium, Hard, Expert). Clicking any card immediately starts a game (no separate Play button). Each card shows difficulty title, short descriptor (e.g., "4 colors • 6 tubes"), and subtle personal best metadata ("12 won • Best: 00:48").
   - Below Quick-Play: A clean collapsible drawer ("Curated Puzzles" with count pill "40") shown in its expanded state containing a pill-style SegmentedControl (Easy / Medium / Hard / Expert) and a compact grid of numbered puzzle tiles (#1–#10) with completed checkmark badges and best times.
4. Zone 3 — Game Subpage Footer:
   - Centered horizontal link strip with crisp vector icons (no emojis): Rules, Settings, Statistics, Medals.
```

---

### Brief C: Active Gameplay Screen (`GameLayout` — e.g., Color Map or Minesweeper)

```markdown
Design the Active Gameplay Screen for "Color Map" (a 4-color planar map puzzle) inside "absolutholz Arcade".

AESTHETIC & THEME:
- Board-first, zero-scroll 100dvh layout that keeps cognitive focus squarely on the puzzle while feeling playful, tactile, and unmistakably branded.
- Show both Light Ceramic and Dark Luminous Deck modes (and optionally a "Retro 80s Cabinet" themeset variant with hard 4px offset shadows, crisp 4px corners, and geometric arcade display headings).
- AMBIENT BACKGROUND WATERMARK: Place a giant, faint, monochrome version of the game's bespoke geometric vector emblem (stylized folded map/polygons) anchored in the open bottom-right canvas margin, rotated -16deg at 5% opacity so desktop/tablet margins feel rich without distracting from the board.
- Strict WCAG 2.2 AA contrast, colorblind-safe geometric shape cues on colored map regions, and 44x44px touch targets.

EXACT LAYOUT SLOTS (preserve 100% of functional chrome):
1. Top GameHeader (56px height, 3-column grid):
   - Left: Back-to-Lobby arrow icon button + active difficulty label ("Medium").
   - Center: Clean open/centered slot.
   - Right: Rules (info icon) and Settings (gear icon) ghost buttons.
2. GameStatusStrip (centered directly above the board):
   - Semantic status metric ("7 regions left" — or high-contrast danger state when conflicts exist) + inline tabular digital Timer ("02:14") with integrated Pause button.
3. Center Playfield Canvas:
   - Crisp, tactile SVG planar map board with 12–16 geometric regions colored using accessible OKLCH rainbow tokens, crisp region boundaries, subtle locked-region markers, and optional colorblind shape glyphs.
   - Directly below the board: Compact tactile Color Palette bar (4 color swatches with active ring + Eraser + Pencil/Candidate mode toggle + Conflict highlight toggle).
4. Bottom GameControlStrip (centered role="toolbar", max-width 36rem):
   - Constructive group: Undo, Redo (subtle outlined tactile buttons; collapse to 44x44px icon-only on narrow mobile).
   - Thin vertical divider.
   - Destructive/session group: Restart, New Game (tactile buttons with subtle hover danger accent).
```
