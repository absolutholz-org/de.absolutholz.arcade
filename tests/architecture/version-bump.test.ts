import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { describe, it } from 'node:test';
import {
	bumpSemver,
	computeAffectedPackages,
	loadWorkspacePackages,
	parseBumpLevel,
} from '../../scripts/bump-versions.mjs';

const ROOT_DIR = resolve(import.meta.dirname, '..', '..');

describe('Automated Commit Version Bumping', () => {
	it('parses bump levels from explicit Bump trailers, breaking markers, and default emojis', () => {
		assert.equal(parseBumpLevel('✨ (sudoku): Add hint mode'), 'minor');
		assert.equal(parseBumpLevel('🐛 (sudoku): Fix cell focus'), 'patch');
		assert.equal(parseBumpLevel('📝 (root): Update README'), 'none');
		assert.equal(parseBumpLevel('✨ (hub)!: Redesign layout'), 'major');
		assert.equal(parseBumpLevel('💥 (ui): Drop legacy theme tokens'), 'major');
		assert.equal(parseBumpLevel('♻️ (sudoku): Refactor engine\n\nBREAKING CHANGE: State format changed'), 'major');
		assert.equal(parseBumpLevel('✨ (sudoku): Small tweak\n\nBump: patch'), 'patch');
		assert.equal(parseBumpLevel('🐛 (sudoku): Overhaul solver\n\nBump: minor'), 'minor');
		assert.equal(parseBumpLevel('✨ (sudoku): Internal scaffolding\n\nBump: none'), 'none');
		assert.equal(parseBumpLevel('Merge branch main into feature'), 'none');
	});

	it('increments SemVer strings accurately', () => {
		assert.equal(bumpSemver('1.0.0', 'patch'), '1.0.1');
		assert.equal(bumpSemver('1.2.3', 'minor'), '1.3.0');
		assert.equal(bumpSemver('1.2.3', 'major'), '2.0.0');
	});

	it('isolates single-game changes without cascading to other games', () => {
		const workspace = loadWorkspacePackages(ROOT_DIR);
		const affected = computeAffectedPackages(['apps/sudoku/src/engine/solver.ts'], workspace);

		assert.deepEqual([...affected], ['@arcade/sudoku']);
	});

	it('cascades isolated library changes only to dependent apps', () => {
		const workspace = loadWorkspacePackages(ROOT_DIR);
		const affected = computeAffectedPackages(['libraries/multiplayer/src/index.ts'], workspace);

		assert.ok(affected.has('@arcade/lib-multiplayer'));
		assert.ok(affected.has('@arcade/tictactoe'));
		assert.equal(affected.has('@arcade/sudoku'), false);
	});

	it('cascades shared UI library changes to all dependent apps', () => {
		const workspace = loadWorkspacePackages(ROOT_DIR);
		const affected = computeAffectedPackages(['libraries/ui/src/components/SiteFooter/_SiteFooter.tsx'], workspace);

		assert.ok(affected.has('@arcade/lib-ui'));
		assert.ok(affected.has('@arcade/hub'));
		assert.ok(affected.has('@arcade/sudoku'));
		assert.ok(affected.has('@arcade/minesweeper'));
	});
});
