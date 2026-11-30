---
title: How to Play Cascade
description: Rules, scoring formula, gravity physics, and strategy tips for Cascade.
---

## Objective

Clear connected groups of matching tiles from the board to score as many points as possible. Try to clear every single tile for a **+1,000 Perfect Clear** bonus!

## Rules & Controls

1. **Select a Group (First Tap/Click):** Click or tap any tile connected orthogonally (up, down, left, or right) to at least one other tile of the same color. The entire connected cluster highlights and previews its point value.
2. **Clear the Group (Second Tap/Click):** Click or tap any tile in the highlighted cluster a second time to remove all tiles in the group. Tapping a different valid group switches your selection; isolated single tiles cannot be selected.
3. **Gravity & Column Shift:** After tiles are removed, tiles above the gaps fall straight down. Whenever an entire column becomes empty, all columns to its right shift left to close the gap.
4. **End of Round:** After every move, the board is scanned automatically. When no connected groups of 2 or more matching tiles remain, the round ends and any remaining isolated orphan tiles are highlighted.

## Scoring Formula

Larger groups award dramatically more points:

- **Cluster Points:** `(tiles - 2)²`
  - 2 tiles = `0 pts`
  - 3 tiles = `1 pt`
  - 5 tiles = `9 pts`
  - 10 tiles = `64 pts` (Mega Clear!)
  - 20 tiles = `324 pts`
- **Perfect Clear Bonus:** `+1,000 pts` if 0 tiles remain on the board.

## Difficulty Tiers

- **Beginner:** 25 tiles, 3 colors (quick warm-up)
- **Easy:** 50 tiles, 3 colors (relaxed chains)
- **Normal:** 150 tiles, 3 colors (classic 3-color board)
- **Hard:** 150 tiles, 4 colors (classic strategic balance)
- **Expert:** 300 tiles, 4 colors (marathon board)
- **Master:** 150 tiles, 5 colors (tactical 5-color board)
- **Chaos:** 300 tiles, 5 colors (ultimate 5-color marathon)
- **Ultra:** 300 tiles, 6 colors & 6 shapes (grandmaster challenge)

## Optional Board Modifiers

Enable optional modifiers in Settings before starting a new board:

- **Stone Blockers:** Indestructible bedrock tiles that cannot be cleared, create gravity shelves, and split horizontal column shifts. Stones do not count against a Perfect Clear.
- **Frozen Ice Tiles:** Normal colored tiles encased in ice. Clear any orthogonally adjacent cluster to thaw them into regular tiles.
- **Prism Wildcards:** Rare rainbow tiles that bridge and match *any* adjacent color cluster, enabling massive `(n - 2)²` chain clears.

## Keyboard Shortcuts

- **Arrow Keys:** Move focus across the grid
- **Enter / Space:** Select a cluster, then press again to clear it
- **Escape:** Deselect the current cluster
- **Ctrl/Cmd + Z:** Undo move
- **Ctrl/Cmd + Shift + Z:** Redo move
- **P:** Pause / Resume
