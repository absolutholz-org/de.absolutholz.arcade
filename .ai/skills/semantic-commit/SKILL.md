---
id: semantic-commit
name: Semantic Commit Formatting
description: Standards for commit messages using validation emojis and conventional changelog messaging
targets: ['git']
---

# Semantic Commit Skill

This skill defines the formatting rules and template for commit messages in this monorepo workspace.

## Commit Message Template

Commit messages must strictly follow the format:
emoji (scope)[!]: summary

## Vocabulary Tokens

Use the following standard, clean emojis based on the nature of the change:

- ✨ Sparkles: for new features or scaffolding files
- 💥 Boom: for breaking changes (triggers a `major` version bump)
- 🔧 Wrench: for configurations (such as package.json, tsconfig.json, or tooling configs)
- 🐛 Bug: for bug fixes
- 📝 Memo: for documentation
- ♻️ Recycle: for code refactoring (restructuring without behavior changes)
- 💄 Lipstick: for visual styles, CSS adjustments, or theme design tweaks
- 🧪 Test Tube: for adding, updating, or correcting tests
- 📦 Package: for dependency additions, updates, or package management changes
- 🔥 Fire: for removing code, files, or deprecated features
- ♿️ Wheelchair: for accessibility (A11y) improvements or compliance fixes
- ⚡️ Zap: for performance optimizations and speed improvements
- 👷 Construction Worker: for CI/CD, build systems, or release workflows
- ✏️ Pencil: for fixing typos, grammar, or minor wording corrections
- 🔒 Lock: for security improvements, vulnerability patches, or secret management
- 🏷️ Label: for TypeScript types, interfaces, or type declaration refinements
- 🎨 Palette: for code formatting, linting fixes, or code style compliance adjustments
- 🌐 Globe: for internationalization (i18n), translation, or localization updates
- 💡 Light Bulb: for adding or updating comments, JSDoc definitions, or inline code explanations
- 🍱 Bento Box: for adding or updating static assets (icons, SVGs, images, fonts, or media files)
- ⏪ Fast-Reverse Button: for reverting previous commits, changes, or rollbacks

## Scoping Rules

- The scope must be the target monorepo workspace/package or logical area of the work enclosed in parentheses (e.g., `(root)` for monorepo-level changes, or `(ui)` for `libraries/ui`).

## Description Formatting

- The summary/description must be a clear explanation of the changes.
- The first letter of the description must be capitalized.
- Examples:
  - ✨ (ui): Add scheme switcher component matrix
  - 🔧 (root): Configure project tooling and Biome rules
  - ✨ (hub)!: Replace legacy navigation structure

## Automated Semantic Versioning (`commit-msg` Hook)

Every commit automatically runs [`scripts/bump-versions.mjs`](/scripts/bump-versions.mjs) via [`lefthook.yml`](/lefthook.yml) right after commit message validation and before Git finalizes the commit. Do **not** manually bump `package.json` versions before committing; the hook updates and stages them automatically.

### Determining the Bump Level

1. **Explicit override (highest priority):** Add a `Bump:` trailer in the commit body whenever the change's SemVer impact differs from the commit emoji:
   - `Bump: major` / `Bump: minor` / `Bump: patch` / `Bump: none`
2. **Breaking change markers:** `!` after the scope (e.g., `✨ (sudoku)!: ...`), `💥` emoji, or a `BREAKING CHANGE:` line in the commit body triggers a `major` bump.
3. **Default heuristic from emoji** (when no `Bump:` trailer is present):
   - **`minor`:** `✨`
   - **`patch`:** `🐛`, `💄`, `♻️`, `♿️`, `⚡️`, `🔒`, `🌐`, `🍱`, `✏️`, `⏪`, `🔥`
   - **`none`:** `📝`, `🧪`, `💡`, `🎨`, `🏷️`, `🔧`, `👷`, `📦`

### Cascade & Footer Display Rules

- **Staged-file detection:** Affected packages are determined from `git diff --cached --name-only` (not just the commit scope text).
- **Same-level library cascade:** Changes in `libraries/*` cascade at the **same SemVer level** (`minor` → `minor`, `patch` → `patch`, `major` → `major`) to all transitively dependent libraries and apps in `apps/*`.
- **Arcade version sync:** Whenever any app in `apps/*` is bumped (or an explicit `Bump:` trailer is given), root [`package.json`](/package.json) and [`apps/hub/package.json`](/apps/hub/package.json) are bumped together to stay synchronized as the Arcade version.
- **Footer injection:** [`@arcade/lib-astro-config`](/libraries/astro-config/src/index.ts) injects each app's `package.json` version via `import.meta.env.PUBLIC_APP_VERSION` into `SiteFooter` (`apps/hub` displays the Arcade version; each game displays its own version).
- **Skipping on amend/rebase:** The hook automatically skips any `package.json` whose `"version"` line is already edited in the staged diff, and respects `SKIP_VERSION_BUMP=1`.
