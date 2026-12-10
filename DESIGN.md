# absolutholz Arcade — Design System RFC & Visual Direction (`DESIGN.md`)

> **Dual-Purpose Document**
> 1. **Internal Engineering & Design RFC** for evolving `@arcade/lib-ui`, `@arcade/lib-medals`, `@arcade/lib-storage`, `apps/hub`, and all Arcade game packages from color-only palettes to **Multi-Dimensional, Unlockable Theme Skins**.
> 2. **Constraint & Vision Brief for Google Stitch** — upload this document alongside screenshots of the current app to iterate on visual craft without breaking structural, accessibility, or engineering contracts.

---

## 1. Aesthetic North Star & Brand Positioning

**Target Personality:** **Playful, Tactile, Subtly Futuristic, and All-Ages Welcoming** (equally inviting to a 7-year-old playing Liquid Sort and an adult speed-running Minesweeper).

- **What we are:** A precision-crafted digital game deck—crisp tactile buttons with physical press feedback, cohesive geometric game emblems, clean telemetry (`tabular-nums`), and expressive unlockable themes that reward mastery.
- **What we are NOT:** Generic flat Material boxes, noisy SaaS dashboards, heavy glassmorphic bloat, or cluttered neon casinos.
- **Performance & Motion Philosophy:** 60fps CSS-only interactions (`transform`, `opacity`, `box-shadow`, `clip-path`). Zero runtime JS animation loops for UI chrome. Every motion rule must degrade gracefully under `@media (prefers-reduced-motion: reduce)`.
- **Brand Heritage:** `absolutholz` ("pure wood") anchors our identity with a tactile, crafted sensibility—honored directly in our `<Logo />` bezel and celebrated in our unlockable `tactile-wood` skin, while our default `base` skin bridges that warmth into a clean, modern futuristic deck.

---

## 2. Non-Negotiable Contracts & Accessibility Guardrails

> [!IMPORTANT]
> **For Google Stitch & UI Designers:** Do **not** alter the information architecture, route topology, or component slot contracts below. Visual exploration must transform *surface, typography, geometry, rhythm, iconography, and framing* **within** these exact structural skeletons.

### 2.1 Structural Layout Contracts

#### A. Portal Home (`apps/hub/[lang]/index.astro`)
Wrapped in `BaseLayoutWithSiteHeaderAndSiteFooter` (`hideBrand={true}`, `hasBorder={false}`) → `<PageContainer>`:
1. **`<Hero>`**: `<Logo size="xl" />`, publisher eyebrow, short title, tagline.
2. **`<FavoritesSection>`**: User-bookmarked games (conditional on saved favorites).
3. **`<UserMedalSummaryWidget>`**: Compact trophy/medal progress summary across the Arcade.
4. **`<HubGamesCatalog>`**: Two `<GamesGrid>` sections — **Single-Player** and **Multiplayer** — composed of `<GameCard>` items (category `<Badge>`, optional multiplayer `<Badge>`, favorite toggle).
5. **Tabletop Tools Section**: `<GamesGrid>` of `<GameCard>` items for utility tools (`dice`, `coin`, `table-compass`), mirrored at `/[lang]/tools/`.

#### B. Game Lobby (`GameLandingTemplate`)
Used by every game's `/[lang]/index.astro` (e.g., `minesweeper`, `liquid-sort`, `color-map`):
1. **Hero Zone**: `<Hero>` with game title, eyebrow, tagline, and `<GameActionBar>` (Save Offline, Favorite, Share).
2. **Optional Banner Slot**: Contextual announcements or resume-session callouts (`<Banner>`).
3. **Interactive Lobby Zone (Zone 2)**:
   - Optional board-size or pack `<SegmentedControl>` (e.g., Minesweeper `sm/md/lg/xl`, Liquid Sort color packs).
   - Difficulty tier grid of `<GameSelectionCard>` items (`easy`/`simple` → `medium` → `hard` → `expert`) showing personal best time / win count.
   - Optional `<Collapsible>` drawer for curated puzzle archives or inline "How to Play" rules.
4. **Footer Navigation Zone**: Horizontal subpage links (`Rules`, `Settings`, `Statistics`, `Medals`) separated by a top hairline.

#### C. Active Gameplay Shell (`GameLayout`)
Single-column, mobile-first flex viewport (`min-height: 100dvh`, zero window scrolling during active play):
1. **Header (`<GameHeader>`)**: Back-to-lobby button, game/difficulty title, Rules modal trigger, Settings modal trigger.
2. **Status Zone (`<GameStatusStrip>`)**: Unified HUD bar above the board — semantic status text (`default` | `warning` | `danger` | `solved`) + game-specific counter (e.g., mines remaining, moves) + inline `<Timer>` (`tabular-nums` + pause toggle).
3. **Board Zone (`BoardZone`)**: Centered, responsive playfield (`GameContainer` / game board) with open ambient margins on desktop/tablet viewports (ideal canvas for subtle game watermarks).
4. **Controls & Toolbar Zone (`ControlsZone`)**:
   - Optional game-specific input palette (e.g., `ColorMapPalette`).
   - Standardized `<GameControlStrip>` (`role="toolbar"`): Constructive stepping (`Undo`, `Redo`) + session lifecycle (`Restart`, `New Game`) with confirmation `<Dialog>` when active progress exists.

#### D. Tabletop Tools (`apps/hub/[lang]/tools/*`)
Self-contained interactive utilities (`DiceTray`, `CoinTray`, `TableCompass`) rendered inside `BaseLayoutWithSiteHeaderAndSiteFooter` + `<PageContainer>` with `<Breadcrumb>`, maintaining 44×44px touch targets and audio/haptic toggles.

---

### 2.2 Accessibility & Technical Guardrails

| Requirement | Hard Standard |
| :--- | :--- |
| **Contrast (WCAG 2.2 AA / BITV 2.0 / BFSG)** | `>= 4.5:1` for normal text, `>= 3:1` for large text, borders, icons, focus rings, and interactive graphical states in **both** Light and Dark schemes across **every** Theme Skin. |
| **Touch Targets** | `>= 24×24px` hard WCAG minimum for dense grid cells; `>= 44×44px` standard for all buttons, tabs, header actions, and card controls. |
| **Forced Colors Mode** | Every interactive surface (`Button`, `ClickableCard`, `Dialog`, `Banner`, `GameControlStrip`, `RadioCardGroup`, `Badge`, `Switch`) must define `@media (forced-colors: active)` boundaries using system keywords (`Canvas`, `CanvasText`, `ButtonBorder`, `Highlight`, `Mark`). Decorative watermarks and glows are hidden in Forced Colors Mode. |
| **Non-Color Game Cues** | Game states (Liquid Sort layers, Color Map regions, Minesweeper flags/mines, conflict states) must never rely on color alone—always pair with geometric shapes, SVG hatch patterns, or labels. |
| **Color Engine** | Strictly `OKLCH` + native `light-dark()` at the token layer (`themeset-*.css.ts`), consumed via `themeColor()`. Derived tints/alphas use `oklch(from ...)` or `color-mix(in oklch, ...)`. Zero raw hex/`rgb()`/`rgba()` in components. |
| **Styling Engine** | Zero-runtime **Linaria** (`@linaria/core`, `@linaria/react`) with `rem` units and static `data-*` selectors. No Tailwind, no inline `style={{}}` for static styling, no runtime prop interpolations. |
| **Zero OS Emojis in UI Chrome** | All game cards, tool cards, lobby footer links (`Rules`, `Settings`, `Stats`, `Medals`), status badges, and lock indicators must use bespoke SVG `<Icon>` / `<GameEmblem>` primitives. Unicode emojis are permitted **only** inside `EmojiAvatar` / `EmojiAvatarPicker` for player-chosen avatars. |
| **Motion Safety** | All hover lifts, card tilts, press physics, and glow transitions respect `@media (prefers-reduced-motion: reduce)` (instant state change, zero spatial displacement). |

---

## 3. The 5-Axis Theme Skin Architecture (`data-themeset`)

### 3.1 Evolution Strategy
Currently, `data-themeset` (`arcade::ui::themeset`) lazy-loads `/themes/<id>.css` via `vitePluginArcadeThemes` and overrides only 10 core OKLCH color variables.

To unlock full **Theme Skins** without changing any React component APIs or DOM structure, every `themeset-<id>.css.ts` file will emit CSS custom properties across **five standardized axes** scoped to `:root[data-themeset='<id>'], [data-themeset='<id>']`.

> **Storybook Parity Note:** `libraries/ui/.storybook/StorybookWrappers.tsx` must set `document.documentElement.dataset.themeset = activeThemeset` (in addition to injecting CSS) so all 5-axis selectors preview identically in Storybook and production.

### 3.2 Complete 5-Axis CSS Custom Property Taxonomy

#### Axis 1 — Color, Luminance & Depth
Builds on the existing 29 functional `--color-*` tokens (`surface`, `container-1`, `container-2`, `text-1..3`, `accent`, `accent-contrast`, `accent-secondary`, `accent-secondary-contrast`, `rainbow-1..12`, `status-*`, `medal-*`) and adds **mode-aware depth tokens** to eliminate hardcoded `rgba(0,0,0,...)` shadows and asymmetric dark-mode bevels:

```css
/* Elevated surfaces (Dialogs, Popovers, Toasts, Banners) */
--color-surface-elevated: light-dark(oklch(...), oklch(...));
--color-border-subtle:    light-dark(oklch(...), oklch(...));
--color-border-strong:    light-dark(oklch(...), oklch(...));

/* Mode-aware tactile depth & specular lighting */
--color-bevel-surface:    light-dark(oklch(...), oklch(...)); /* Card / secondary button 3D lip */
--color-bevel-accent:     light-dark(oklch(...), oklch(...)); /* Primary button 3D lip */
--color-specular-top:     light-dark(oklch(... / 0.7), oklch(... / 0.14)); /* Inset 1px top highlight */
--color-shadow-ambient:   light-dark(oklch(0.15 0.02 250 / 0.10), oklch(0.02 0.01 250 / 0.45));
--color-glow-accent:      light-dark(oklch(... / 0.0), oklch(... / 0.35)); /* Optional dark/neon aura */
```

#### Axis 2 — Typography
Replaces the build-time hardcoded `generateFontShorthand()` font stacks and 89 raw `font-weight` declarations with skin-overridable tokens:

```css
--font-display:           'Outfit', system-ui, -apple-system, sans-serif;
--font-body:              system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
--font-mono:              ui-monospace, 'SFMono-Regular', 'JetBrains Mono', Menlo, monospace;

--font-weight-display:    700;
--font-weight-heading:    650;
--font-weight-ui:         600;
--font-weight-body:       400;

--tracking-display:       -0.02em;
--tracking-eyebrow:       0.08em;
--text-transform-eyebrow: uppercase;
```
- **Rule:** All timers, move counters, scores, and best-time readouts enforce `font-variant-numeric: tabular-nums` via `--font-mono` or numeric body styling.
- **Webfont Discipline:** System stacks and self-hosted subset `.woff2` fonts (loaded only inside a skin's lazy `/themes/<id>.css` `@font-face` block with `font-display: swap`) ensure zero impact on `base` LCP.

#### Axis 3 — Shape, Borders & Geometry
Migrates `--radius-*` from `px` to `rem` and unlocks chamfered, pixel-stepped, or rounded silhouettes:

```css
--radius-sm:              0.25rem;
--radius-md:              0.5rem;
--radius-lg:              0.75rem;
--radius-xl:              1rem;
--radius-xxl:             1.5rem;
--radius-pill:            999rem;

--border-width-hairline:  1px;
--border-width-control:   1px;
--border-width-strong:    2px;
--border-style-frame:     solid; /* e.g., solid | dashed | double */

/* Optional geometric silhouette override for cards & panels */
--card-clip-path:         none;  /* e.g., polygon(...) for chamfered/stepped corners */
--button-clip-path:       none;
```

#### Axis 4 — Spacing & Tactile Motion Physics
Controls density rhythm and physical press/hover feel from a single token layer:

```css
--space-scale:            1;      /* 0.92 (compact arcade) to 1.08 (airy tabletop) */
--bevel-depth:            0.25rem;/* Resting 3D lip height (0rem for flat/cyber skins) */
--bevel-hover-depth:      0.375rem;
--hover-lift-y:           -0.125rem;
--press-offset-y:         0.1875rem;
--press-scale:            0.99;

--duration-fast:          120ms;
--duration-normal:        180ms;
--ease-tactile:           cubic-bezier(0.2, 0.8, 0.2, 1);
```
- **Component formula:** `ClickableCard` and `Button` consume `--bevel-depth`, `--hover-lift-y`, `--press-offset-y`, and `--color-specular-top`, allowing a single `data-themeset` to switch between **tactile 3D keycaps**, **chunky offset retro blocks**, or **razor-thin glowing HUD frames**.

#### Axis 5 — Iconography & Ambient Watermarks
Connects `<Icon>`, `<GameEmblem>`, and `<BoardWatermark>` directly to the active Theme Skin:

```css
--icon-stroke-width:      1.75;   /* 1.5 (cyber) | 1.75 (base) | 2.25 (retro) */
--icon-linecap:           round;  /* round | square */
--icon-linejoin:          round;  /* round | miter | bevel */
--icon-duotone-opacity:   0.18;   /* Secondary geometric fill opacity inside emblems */

--watermark-opacity:      0.045;  /* Strictly clamped between 0.03 and 0.06 */
--watermark-rotation:     -14deg;
--watermark-scale:        1;
```

---

### 3.3 Unlockable Theme Skin Integration (`@arcade/lib-medals` + `@arcade/lib-storage`)

Theme Skins reward exploration and mastery across the Arcade without paywalls or dark patterns:

1. **Persistence (`@arcade/lib-storage`):**
   - Active skin remains `arcade::ui::themeset` (existing `STORAGE_KEYS.THEMESET`).
   - Skin unlock cache / "newly unlocked" badge state lives under `arcade::ui::skin-unlocks` (derived from medal state, synced via existing user tier).
2. **Unlock Evaluation (`@arcade/lib-medals`):**
   - Evaluates against `getGameMedalState(gameId)` across `GAME_IDS` (reading `unlockedMedals` and `medalProgress.{bronzeUnlocked, silverUnlocked, goldUnlocked}`).
   - Listens reactively to `subscribeToMedalUnlocked` and `subscribeToMedalsReconciled` to celebrate skin unlocks via `<Toast>` (`toast.achievement(...)`).
3. **Preview & Switching (`ThemeSelector`):**
   - Upgrade `/themes/preview.css` so each `[data-themeset-swatch][data-themeset='<id>']` previews **color + radius + border style + display font sample** (miniature tactile tile instead of 4 flat dots).
   - Locked skins display their unlock requirement clearly (e.g., *"Unlock by earning 5 Bronze Medals across any games"*) with a live preview button and accessible disabled/locked semantics.

---

### 3.4 Showcase Theme Skin Briefs

#### 1. `base` — **Playful Futuristic Deck** *(Default — Unlocked)*
- **Mood:** Crisp, inviting, tactile hardware deck — bridges Light and Dark modes seamlessly by unifying hue temperature and surface craft.
- **Color & Luminance:**
  - *Light Mode:* Crisp ceramic cool-white (`L=0.985 C=0.004 H=250`), soft porcelain cards (`L=0.955`), crisp `1px` specular top edge, cobalt-azure primary accent (`H=250`) paired with playful electric-violet secondary (`H=285`). Fixes the "cold flat box" feel with subtle luminous top highlights and calibrated soft bevels.
  - *Dark Mode:* Luminous deep space-slate (`L=0.13 C=0.018 H=250`), elevated slate cards (`L=0.19 C=0.022 H=250`), elevated dialogs (`L=0.22`), bright top specular hairline (`oklch(0.95 0.01 250 / 0.12)`), and subtle bottom bevel that stays perceptibly lighter/darker rather than vanishing into the canvas.
- **Typography:** Geometric humanist display (`Outfit` / rounded geometric sans, `-0.02em` tracking) + crisp system UI sans + `tabular-nums` mono telemetry.
- **Geometry & Rhythm:** Friendly `0.75rem`–`1rem` radii, `0.25rem` tactile 3D bottom lip on primary actions and cards, snappy `140ms` lift-on-hover and depress-on-active.
- **Iconography:** `1.75` round stroke with soft `18%` duotone accent fills; `4.5%` rotated emblem watermark in board margins.

#### 2. `retro-cabinet` — **80s/90s Arcade Cabinet** *(Unlock: Earn 5 Bronze Medals)*
- **Mood:** Joyful coin-op nostalgia — crisp, legible, playful without sacrificing readability.
- **Color & Luminance:**
  - *Light Mode:* Warm arcade-manual cream (`L=0.96 C=0.015 H=85`), crisp ink-black borders, arcade-red (`H=25`) and coin-gold (`H=82`) accents.
  - *Dark Mode:* Deep CRT indigo-black (`L=0.11 C=0.03 H=265`), phosphor-cyan (`H=200`) and arcade-magenta (`H=335`) accents.
- **Typography:** Pixel/blocky arcade display header font (loaded lazily in `/themes/retro-cabinet.css`, e.g., `Silkscreen` or `Chakra Petch` bold uppercase, `+0.04em` tracking) paired with clean high-legibility sans body text so rules and lobbies remain effortless to read.
- **Geometry & Rhythm:** Tight stepped radii (`--radius-sm: 0rem`, `--radius-lg: 0.25rem`), `--border-width-control: 2px`, hard-edged `0.25rem` solid offset shadows (zero blur), snappier `80ms` step-like press transitions (`--space-scale: 0.96`).
- **Iconography:** Chunkier `2.25` square-cap/miter-join strokes; subtle pixel-grid emblem watermark (`5%` opacity).

#### 3. `cyber-grid` — **Neon Vector** *(Unlock: Earn 3 Silver Medals)*
- **Mood:** Sleek, precision sci-fi HUD inspired by vector arcade monitors and modern flight decks.
- **Color & Luminance:**
  - *Dark Mode (Signature):* Obsidian void (`L=0.09 C=0.015 H=240`), smoked glass-slate panels (`L=0.15`), electric cyan (`H=195`) + laser lime (`H=145`) accents, controlled `0 0 12px` accent glow on focus/hover.
  - *Light Mode (Blueprint):* Crisp architectural ice-white (`L=0.97 C=0.008 H=215`), technical blueprint ink (`L=0.22 C=0.04 H=235`), deep electric teal accents maintaining `>= 4.5:1` contrast.
- **Typography:** Technical wide-set display (`Space Grotesk` / `Chakra Petch` / `Oxanium`, uppercase eyebrows at `+0.12em` tracking) + monospace telemetry everywhere in the HUD.
- **Geometry & Rhythm:** Chamfered corners via `--card-clip-path: polygon(0 0, calc(100% - 0.75rem) 0, 100% 0.75rem, 100% 100%, 0.75rem 100%, 0 calc(100% - 0.75rem))`, flat `--bevel-depth: 0rem` replaced by glowing `1px` edge highlights and crisp `scale(0.985)` press physics.
- **Iconography:** Razor-thin `1.5` miter-join wireframe strokes; faint blueprint-style rotated watermark (`3.5%` opacity).

#### 4. `tactile-wood` — **Artisan Tabletop** *(Unlock: Earn 1 Gold Medal or complete 3 different games)*
- **Mood:** Warm, handcrafted board-game parlor — a direct love letter to the **absolutholz** brand mark.
- **Color & Luminance:**
  - *Light Mode:* Warm linen/birch (`L=0.96 C=0.014 H=78`), maple card surfaces (`L=0.92 C=0.022 H=75`), walnut ink (`L=0.24 C=0.03 H=55`), burnished forest-green (`H=152`) and brass (`H=75`) accents.
  - *Dark Mode:* Rich smoked walnut (`L=0.15 C=0.022 H=55`), oiled oak cards (`L=0.21 C=0.026 H=58`), warm parchment text (`L=0.94 C=0.012 H=80`), warm amber-brass (`H=78`) accents.
- **Typography:** Warm humanist/editorial serif display (`Fraunces` / `Newsreader` / `Georgia` fallback) paired with friendly humanist sans body.
- **Geometry & Rhythm:** Soft organic radii (`--radius-lg: 1rem`), double-edged subtle inset bevels reminiscent of carved wooden tiles, slightly airier `--space-scale: 1.04`, weighted `200ms` tactile ease.
- **Iconography:** Rounded `2.0` carved-stamp feel with warm brass duotone fills; subtle woodblock-stamp watermark (`5%` opacity).

#### 5. Seasonal Skins — `halloween` & `christmas` *(Upgraded to 5-Axis)*
- **`halloween` (Midnight Lantern):** Retains existing pumpkin/amethyst OKLCH palette, upgraded with gothic-playful display weight, subtle notched card borders, warm lantern-glow dark shadows, and `2.0` bold strokes.
- **`christmas` (Winter Hearth):** Retains pine/crimson/gold OKLCH palette, upgraded with warm festive serif display headers, brass-tinted borders, gentle snow-bright light surfaces, and cozy `1.04` spacing rhythm.

---

## 4. Bespoke SVG Emblem & Watermark Specification

To eliminate the visual dissonance between OS-dependent system emojis (`💣`, `🎨`, `🎲`, `📖`, `⚙️`) and our crisp monochrome stroke icons, all games and tabletop tools adopt a unified **Bespoke Geometric SVG Emblem System**.

### 4.1 Construction Grid & Token Rules
- **Game & Tool Emblems (`<GameEmblem name="..." />`):**
  - `viewBox="0 0 48 48"`, live area `40×40` (`4px` optical safe padding).
  - **Two-Tone Token Architecture:**
    1. **Primary Structure:** `stroke="currentColor"`, `stroke-width="var(--icon-stroke-width, 1.75)"`, `stroke-linecap="var(--icon-linecap, round)"`, `stroke-linejoin="var(--icon-linejoin, round)"`, `fill="none"`.
    2. **Secondary Geometric Fill (Duotone Accent):** `fill="var(--icon-accent, var(--color-accent))"` at `fill-opacity="var(--icon-duotone-opacity, 0.18)"` (or solid accent highlight dots/shapes).
  - **Examples:**
    - *Minesweeper:* Geometric 8-spike sea mine with central specular ring + mini flag silhouette.
    - *Liquid Sort:* 2 tilted laboratory test tubes with layered geometric liquid bands (matching colorblind patterns).
    - *Color Map:* Interlocking 4-region Voronoi/hexagonal tile cluster with subtle hatched accent facet.
    - *Dice / Coin / Table Compass:* Clean isometric die, embossed star coin, and 4-point cardinal rose.
- **UI Chrome Icons (`<Icon name="..." />`):**
  - `viewBox="0 0 24 24"`, migrating all hardcoded `strokeWidth={2}` in `_Icon.constants.tsx` to `strokeWidth="var(--icon-stroke-width, 2)"`.
  - Replaces every remaining OS emoji in `GameLandingTemplate` footer nav (`📖`, `⚙️`, `📊`, `🏅`), `HubGamesCatalog` multiplayer badge (`👥`), `Die` held state (`🔒`), `OfflineToggle`, `HeaderUserMenu`, and `PlayerProfileView`.

### 4.2 Portal Card Emblem Interaction
- Inside `<GameCard>`, the emblem sits in a subtle geometric badge well (`3.25rem × 3.25rem`, tinted via `color-mix(in oklch, var(--color-accent) 10%, var(--color-container-2))`).
- **Hover / Focus-Visible Motion:** Emblem gently lifts and tilts (`transform: translateY(-2px) rotate(-6deg) scale(1.06)`) with `transition: transform var(--duration-normal) var(--ease-tactile)`.
- **Reduced Motion:** Under `@media (prefers-reduced-motion: reduce)`, tilt/scale is disabled; only border/accent luminance shifts.

### 4.3 Ambient Board Watermark Specification
On active game screens (`GameLayout`), desktop and tablet viewports naturally leave open margin space flanking the centered gameboard.
- **Placement:** Rendered inside `BoardZone` as a decorative background layer (`position: absolute; inset: 0; overflow: hidden; pointer-events: none; z-index: 0; aria-hidden="true"`), positioning a large (`clamp(14rem, 28vw, 24rem)`) emblem anchored subtly off-axis in the bottom-right or flanking margin.
- **Visual Calibration:**
  - `opacity: var(--watermark-opacity, 0.045)` (strictly `3%–6%` so it **never** competes with board contrast or causes visual fatigue).
  - `transform: rotate(var(--watermark-rotation, -14deg)) scale(var(--watermark-scale, 1))`.
  - Uses `currentColor` (`--color-text-1`) with hairline `1.25` stroke and zero heavy fills.
- **Safety:** Hidden (`display: none`) on compact mobile viewports (`< 768px`) where margins don't exist, and hidden under `@media (forced-colors: active)` and `@media (prefers-contrast: more)`.

---

## 5. Google Stitch Iteration Prompts

Copy and paste these prompts directly into **Google Stitch** alongside screenshots of the current app and this `DESIGN.md` file.

### Prompt A — Portal Home (`apps/hub`)
> Redesign the **absolutholz Arcade Portal Home** using the attached `DESIGN.md` and current screenshot. Preserve the exact vertical section order (`Hero` with `absolutholz` wood-bezel logo → `Favorites` → `Medal Summary` → `Single-Player` & `Multiplayer` `GamesGrid` → `Tabletop Tools`). Upgrade the visual craft to our **Playful Futuristic Deck (`base`)** aesthetic in **both Light (crisp ceramic) and Dark (luminous space-slate)** modes:
> - Replace all OS emojis on game and tool cards with cohesive 48×48 geometric two-tone SVG emblems seated in subtle tinted icon wells that tilt slightly on hover.
> - Give `<GameCard>` tiles a refined silhouette with subtle top specular hairlines, calibrated 3D tactile bottom bevels that read clearly in both light and dark modes, clean category/multiplayer `<Badge>` pills, and strong typographic hierarchy.
> - Ensure `WCAG 2.2 AA` contrast (`>= 4.5:1`), `44×44px` touch targets, and zero visual clutter.

### Prompt B — Game Lobby (`GameLandingTemplate`)
> Redesign the **Game Lobby** (using Minesweeper or Liquid Sort as the reference screen) strictly inside our `GameLandingTemplate` skeleton (`Hero` + `GameActionBar` [Save Offline / Favorite / Share] → optional board-size `SegmentedControl` → 4-tier difficulty `GameSelectionCard` grid → Footer subpage links).
> - Differentiate the 4 difficulty tiers (`Easy`, `Medium`, `Hard`, `Expert`) through subtle progressive visual cues (e.g., 1-to-4 geometric pip indicators or accent intensity strips + crisp `tabular-nums` best-time/win badges) without adding extra clicks or clutter.
> - Replace all OS emojis in the bottom navigation (`Rules`, `Settings`, `Statistics`, `Medals`) with clean monochrome stroke icons.
> - Show how the lobby maintains warmth and tactile polish across both Light and Dark schemes while staying minimal and immediately scannable for kids and adults alike.

### Prompt C — Active Game Screen & Unlockable Theme Skin Switcher (`GameLayout`)
> Redesign the **Active Gameplay Screen** (`GameLayout`: `GameHeader` → unified `GameStatusStrip` with `tabular-nums` timer → centered `BoardZone` → `GameControlStrip` toolbar) **plus** an interactive **Theme Skin Switcher** preview showing our 5-axis `data-themeset` system:
> - Frame the active board cleanly with a subtle, rotated (`-14deg`, `4%` opacity) geometric SVG emblem watermark in the open desktop margins so empty space feels intentional without distracting from gameplay.
> - Unify the `GameControlStrip` (`Undo`, `Redo`, `Restart`, `New Game`) with our tactile `<Button>` press physics and clear visual separation between constructive actions and destructive session resets.
> - Design a compact **Theme Skin Picker** card grid showcasing 4 distinct 5-axis skins (`Playful Futuristic Deck`, `80s/90s Arcade Cabinet`, `Neon Vector`, `Artisan Tabletop`) where each preview card visually demonstrates its color palette, border geometry, corner treatment, and display typography—including clear Medal unlock progress badges for locked skins.
