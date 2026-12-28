# ADR 0002: Selective Offline Game Caching and PWA Architecture

## Status

Accepted (Updated with 3-Tier Cache Topology, `astro:build:done` Manifests, and Automatic Background Updates)

## Context

The Arcade ecosystem is organized as a monorepo consisting of an Astro SSG Hub deployed at the root domain (`/`) and multiple independent games and tabletop companion tools built with React and Astro located at scoped sub-routes (`/[game]/[lang]/` and `/[lang]/tools/[tool]/`).

While [BASE-04](./architecture-decision-records.md#base-04-unified-progressive-web-app-pwa-architecture) established a unified PWA baseline with a root-scoped Service Worker, full offline gameplay across our growing catalog poses critical challenges:

1. **Storage Bloat:** Pre-caching all games, tools, and assets indiscriminately during initial Hub visit would overwhelm client storage budgets on mobile devices.
2. **Instant Offline Startup:** Network-first navigation without strict timeouts causes 10–30s hangs when launching the Hub or an installed game offline or on flaky networks.
3. **Complete Build Asset Coverage:** Vite's client `generateBundle` hook misses Astro-emitted layout and page stylesheets, causing broken offline styling if manifests are generated too early in the build pipeline.
4. **Freshness of Installed Offline Apps:** Because Astro/Vite assets are content-hashed, installed offline games must automatically check for newer manifests when played online and atomically update their cache partitions without stranding users on months-old versions.
5. **Independent App Partitions + Shared Root Resources:** Games and tools must maintain independent offline caches while still sharing root-level themes (`/themes/*.css`), icons, and the PWA manifest so global updates propagate immediately.

## Decision

We adopt a selective, **3-tier partitioned offline PWA architecture** driven by complete post-build manifests, offline-first serving, and atomic background updates:

### 1. Root-Scoped Service Worker with 3-Tier Cache Storage
A single root-scoped Service Worker ([`sw.js`](/apps/hub/public/sw.js), registered with `updateViaCache: 'none'`) is deployed at `/`. Cache Storage is partitioned into three semantic tiers:
- **Tier 1 — Shared Root (`arcade-shared-v<hash>`):** Root-hosted shared resources (`/themes/*.css`, favicons, `site.webmanifest`). Updating them at `/` immediately reflects across the Hub, every game, and every tool.
- **Tier 2 — Hub (`arcade-hub-v<hash>`):** Hub's static landing pages, `/offline`, `/categories/*`, and Hub's `/_astro/*` bundles, driven by `/arcade-manifest.json`.
- **Tier 3 — Independent Apps (`arcade-game-<id>-v<hash>` & `arcade-tool-<id>-v<hash>`):** Dedicated per-game and per-tool cache partitions enabling isolated installation, automatic background updates, and zero-residue eviction.

### 2. Post-Build Asset Indexing via Astro `astro:build:done` Integration
All apps use `createBaseConfig()` from `@arcade/lib-astro-config`, which mounts [`astroIntegrationArcadeManifest`](/libraries/astro-config/src/plugins/astroIntegrationArcadeManifest.ts):
- Runs in `astro:build:done` after Astro has emitted every HTML page, layout/page stylesheet, island JS bundle, and static asset to `dist/`.
- Computes a **deterministic SHA-256 content hash (`version`)** over all sorted files in the partition so unchanged apps never trigger redundant downloads across deploys.
- For Hub, emits `sharedVersion` / `sharedAssets`, embeds `registeredGames` (`GAME_IDS`) and `registeredTools` (`TOOL_IDS`) directly from [`libraries/games/src/registry.ts`](/libraries/games/src/registry.ts) (zero hardcoded game lists in `sw.js`), and extracts isolated per-tool manifests at `/tools/<toolId>/arcade-manifest.json` by tracing each tool's HTML and transitive `/_astro/*` imports.

### 3. Offline-First Serving, Fast Timeout Fallback & Atomic Background Updates
- **Hub & Installed Games/Tools (Offline-First):** Served immediately (~0ms) from CacheStorage. Whenever online, the Service Worker runs a throttled background check against the relevant `arcade-manifest.json` (`cache: 'no-store'`).
- **Atomic Integrity Gate & Rollback:** When a newer `version` is detected, assets are downloaded into a staging cache (`v<newVersion>`). Promotion requires **100% of `_astro/*.css` and `_astro/*.js`** plus HTML routes to succeed; on failure, the incomplete staging cache is deleted and the last known good offline cache remains intact.
- **Update Notification:** After swapping in a newer version, `sw.js` broadcasts `APP_UPDATED` to open tabs. [`OfflineUpdateListener`](/libraries/ui/src/components/OfflineUpdateListener/_OfflineUpdateListener.tsx) surfaces a non-blocking Toast with a **Reload** button (if dismissed, the next visit automatically loads the new version).
- **Uninstalled Apps:** Short-circuits immediately when `navigator.onLine === false`, otherwise uses a strict `2000ms` `AbortController` timeout before falling back to cached `/${lang}/offline?missing=<appId>`.

### 4. Apache HTTP Caching Contract
[`deploy/.htaccess`](/deploy/.htaccess) restricts `Cache-Control: public, max-age=31536000, immutable` strictly to fingerprinted `/_astro/*` assets and static media, sets `public, max-age=0, must-revalidate` for unhashed `/themes/*.css`, and enforces `no-cache, no-store, must-revalidate` on `/sw.js`, HTML files, `site.webmanifest`, and `arcade-manifest.json`.

### 5. Dual-Mode Data Persistence & Decoupled UI
- Local state persists offline via IndexedDB ([`indexedDbDriver`](/libraries/storage/src/drivers/indexedDbDriver.ts)) and syncs to Firestore when online and consented, adhering to [BASE-08](./architecture-decision-records.md#base-08-state-management-and-backend-abstraction) and [BASE-12](./architecture-decision-records.md#base-12-local-storage-and-state-namespacing).
- Service Worker messaging, instant cache inspection, and update checks are encapsulated in [`offlineBridge`](/libraries/storage/src/pwa/offlineBridge.ts) and consumed by [`useOfflineGame`](/libraries/ui/src/hooks/useOfflineGame.ts).

## Consequences

### Positive
- **Instant Offline Startup:** Hub landing pages and installed apps render in ~0ms from CacheStorage with zero network hangs.
- **Zero Broken Offline Displays:** Post-build `dist/` scanning guarantees 100% of Astro CSS and JS chunks are cached.
- **Always Fresh Offline Apps:** Playing an installed game online automatically checks for and atomically downloads newer versions in the background.
- **Zero-Maintenance App Routing:** `sw.js` resolves games and tools dynamically from the build-generated registry in `/arcade-manifest.json`.
- **Granular Control:** Both games and tabletop companion tools can be individually saved or removed for offline use.

### Negative / Trade-offs & Requirements
- **Build Configuration Mandate:** All apps must use `createBaseConfig()` from `@arcade/lib-astro-config`; `apps/hub/astro.config.mjs` must pass `registeredGames: GAME_IDS` and `registeredTools: TOOL_IDS`.
- **Self-Contained Per-App JS (`BASE-09`):** Each game bundles its own `/<game>/_astro/*` JS chunks for strict independence; shared root assets are limited to `/themes/*.css`, icons, manifest, and `/sw.js` (with native Import Maps remaining an optional future Tier 1 optimization).
