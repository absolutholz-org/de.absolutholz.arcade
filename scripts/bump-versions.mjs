import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const MINOR_EMOJIS = new Set(['✨']);
const MAJOR_EMOJIS = new Set(['💥']);
const PATCH_EMOJIS = new Set(['🐛', '💄', '♻️', '♻', '♿️', '♿', '⚡️', '⚡', '🔒', '🌐', '🍱', '✏️', '✏', '⏪', '🔥']);

/**
 * Determine the SemVer bump level from a commit message.
 *
 * Priority:
 * 1. Explicit `Bump: major|minor|patch|none` trailer in the commit body.
 * 2. Breaking change marker (`!:` in header, `💥` emoji, or `BREAKING CHANGE:` in body) -> `major`.
 * 3. Default heuristic from the leading commit emoji (`✨` -> `minor`, user-facing fixes/changes -> `patch`, others -> `none`).
 *
 * @param {string} rawMessage
 * @returns {'major' | 'minor' | 'patch' | 'none'}
 */
export function parseBumpLevel(rawMessage) {
	const trimmed = rawMessage.trim();
	const lines = trimmed.split(/\r?\n/);
	const firstLine = (lines[0] ?? '').trim();

	if (!firstLine || firstLine.startsWith('Merge ')) {
		return 'none';
	}

	const body = lines.slice(1).join('\n');
	const trailerMatch = body.match(/^Bump:\s*(major|minor|patch|none)\s*$/im);
	if (trailerMatch) {
		return /** @type {'major' | 'minor' | 'patch' | 'none'} */ (trailerMatch[1].toLowerCase());
	}

	if (/^BREAKING[ -]CHANGE:/m.test(body)) {
		return 'major';
	}

	const headerMatch = firstLine.match(/^(\S+)\s+\([^)]+\)(!?):\s+/);
	if (!headerMatch) {
		return 'none';
	}

	const [, emoji, bang] = headerMatch;
	if (bang === '!' || MAJOR_EMOJIS.has(emoji)) {
		return 'major';
	}
	if (MINOR_EMOJIS.has(emoji)) {
		return 'minor';
	}
	if (PATCH_EMOJIS.has(emoji)) {
		return 'patch';
	}

	return 'none';
}

/**
 * @param {string} rawMessage
 * @returns {boolean}
 */
export function hasExplicitBumpTrailer(rawMessage) {
	const lines = rawMessage.trim().split(/\r?\n/);
	const body = lines.slice(1).join('\n');
	return /^Bump:\s*(major|minor|patch|none)\s*$/im.test(body);
}

/**
 * Increment a SemVer string (`major.minor.patch`).
 *
 * @param {string} version
 * @param {'major' | 'minor' | 'patch'} level
 * @returns {string}
 */
export function bumpSemver(version, level) {
	const match = version.match(/^(\d+)\.(\d+)\.(\d+)/);
	if (!match) {
		throw new Error(`Invalid SemVer version: "${version}"`);
	}
	const major = Number(match[1]);
	const minor = Number(match[2]);
	const patch = Number(match[3]);

	if (level === 'major') return `${major + 1}.0.0`;
	if (level === 'minor') return `${major}.${minor + 1}.0`;
	return `${major}.${minor}.${patch + 1}`;
}

/**
 * Load all workspace packages under `apps/*` and `libraries/*`.
 *
 * @param {string} rootDir
 */
export function loadWorkspacePackages(rootDir) {
	/** @type {Map<string, { name: string; relDir: string; pkgPath: string; kind: 'apps' | 'libraries'; version: string; internalDeps: string[] }>} */
	const byName = new Map();
	/** @type {Map<string, string>} */
	const byRelDir = new Map();

	for (const kind of /** @type {const} */ (['libraries', 'apps'])) {
		const groupDir = join(rootDir, kind);
		if (!existsSync(groupDir)) continue;

		for (const entry of readdirSync(groupDir).sort()) {
			const relDir = `${kind}/${entry}`;
			const pkgPath = join(rootDir, relDir, 'package.json');
			if (!existsSync(pkgPath)) continue;

			const pkg = JSON.parse(readFileSync(pkgPath, 'utf8'));
			const allDeps = {
				...(pkg.dependencies ?? {}),
				...(pkg.devDependencies ?? {}),
			};
			const internalDeps = Object.keys(allDeps).filter((dep) => dep.startsWith('@arcade/'));

			byName.set(pkg.name, {
				name: pkg.name,
				relDir,
				pkgPath,
				kind,
				version: pkg.version,
				internalDeps,
			});
			byRelDir.set(relDir, pkg.name);
		}
	}

	return { byName, byRelDir };
}

/**
 * Compute all workspace packages affected by a list of staged file paths,
 * propagating transitively from libraries to all dependent libraries and apps.
 *
 * @param {string[]} stagedFiles
 * @param {ReturnType<typeof loadWorkspacePackages>} workspace
 */
export function computeAffectedPackages(stagedFiles, workspace) {
	const { byName, byRelDir } = workspace;

	/** @type {Map<string, Set<string>>} */
	const reverseDeps = new Map();
	for (const pkg of byName.values()) {
		for (const dep of pkg.internalDeps) {
			if (!reverseDeps.has(dep)) reverseDeps.set(dep, new Set());
			reverseDeps.get(dep)?.add(pkg.name);
		}
	}

	/** @type {Set<string>} */
	const directlyChanged = new Set();
	for (const file of stagedFiles) {
		const normalized = file.replace(/\\/g, '/');
		const parts = normalized.split('/');
		if ((parts[0] === 'apps' || parts[0] === 'libraries') && parts.length >= 2) {
			const relDir = `${parts[0]}/${parts[1]}`;
			const pkgName = byRelDir.get(relDir);
			if (pkgName) directlyChanged.add(pkgName);
		}
	}

	/** @type {Set<string>} */
	const affected = new Set(directlyChanged);
	const queue = [...directlyChanged];
	while (queue.length > 0) {
		const current = queue.shift();
		if (!current) continue;
		const dependents = reverseDeps.get(current);
		if (!dependents) continue;
		for (const dependent of dependents) {
			if (!affected.has(dependent)) {
				affected.add(dependent);
				queue.push(dependent);
			}
		}
	}

	return affected;
}

/**
 * Check whether the `"version"` line in a given file is already modified in the staged diff.
 * Prevents double-bumping during `git commit --amend` or manual version edits.
 *
 * @param {string} rootDir
 * @param {string} relPath
 */
function hasStagedVersionEdit(rootDir, relPath) {
	try {
		const diff = execFileSync('git', ['diff', '--cached', '--unified=0', '--', relPath], {
			cwd: rootDir,
			encoding: 'utf8',
		});
		return /^\+\s*"version"\s*:/m.test(diff);
	} catch {
		return false;
	}
}

/**
 * Update `"version"` in a package.json file in place while preserving formatting.
 *
 * @param {string} filePath
 * @param {string} nextVersion
 */
function writePackageVersion(filePath, nextVersion) {
	const raw = readFileSync(filePath, 'utf8');
	const updated = raw.replace(/("version"\s*:\s*")([^"]+)(")/, `$1${nextVersion}$3`);
	if (updated !== raw) {
		writeFileSync(filePath, updated, 'utf8');
	}
}

function getPendingFilePath(rootDir) {
	const gitDir = execFileSync('git', ['rev-parse', '--git-dir'], {
		cwd: rootDir,
		encoding: 'utf8',
	}).trim();
	return resolve(rootDir, gitDir, 'bump-versions-pending.json');
}

function handlePostCommitAmend(rootDir) {
	const pendingPath = getPendingFilePath(rootDir);
	if (!existsSync(pendingPath)) {
		process.exit(0);
	}

	const filesToStage = JSON.parse(readFileSync(pendingPath, 'utf8'));
	unlinkSync(pendingPath);

	if (!Array.isArray(filesToStage) || filesToStage.length === 0) {
		process.exit(0);
	}

	execFileSync('git', ['add', '--', ...filesToStage], {
		cwd: rootDir,
		stdio: 'inherit',
	});
	execFileSync('git', ['commit', '--amend', '--no-edit', '--no-verify'], {
		cwd: rootDir,
		stdio: 'inherit',
	});
}

function main() {
	// biome-ignore lint/suspicious/noUndeclaredEnvVars: Git hook opt-out flag, not a Turborepo task input
	const skipFlag = process.env.SKIP_VERSION_BUMP;
	if (skipFlag === '1' || skipFlag === 'true') {
		process.exit(0);
	}

	const rootDir = resolve(process.cwd());
	if (process.argv[2] === '--amend') {
		handlePostCommitAmend(rootDir);
		process.exit(0);
	}

	const msgFile = process.argv[2];
	if (!msgFile) {
		console.error('Usage: node scripts/bump-versions.mjs <commit-msg-file>');
		process.exit(1);
	}

	const rawMessage = readFileSync(msgFile, 'utf8');
	const bumpLevel = parseBumpLevel(rawMessage);
	if (bumpLevel === 'none') {
		process.exit(0);
	}

	const stagedOutput = execFileSync('git', ['diff', '--cached', '--name-only'], {
		cwd: rootDir,
		encoding: 'utf8',
	}).trim();

	if (!stagedOutput) {
		process.exit(0);
	}

	const stagedFiles = stagedOutput.split(/\r?\n/).filter(Boolean);
	const workspace = loadWorkspacePackages(rootDir);
	const affected = computeAffectedPackages(stagedFiles, workspace);

	const hasAffectedApp = [...affected].some((name) => workspace.byName.get(name)?.kind === 'apps');
	const shouldBumpArcade = hasAffectedApp || hasExplicitBumpTrailer(rawMessage);

	if (affected.size === 0 && !shouldBumpArcade) {
		process.exit(0);
	}

	/** @type {string[]} */
	const filesToStage = [];
	/** @type {string[]} */
	const summary = [];

	// Keep root package.json and apps/hub/package.json synchronized as the Arcade version
	const rootPkgPath = join(rootDir, 'package.json');
	const rootPkg = JSON.parse(readFileSync(rootPkgPath, 'utf8'));
	let nextArcadeVersion = rootPkg.version;

	if (shouldBumpArcade && !hasStagedVersionEdit(rootDir, 'package.json')) {
		nextArcadeVersion = bumpSemver(rootPkg.version, bumpLevel);
		writePackageVersion(rootPkgPath, nextArcadeVersion);
		filesToStage.push('package.json');
		summary.push(`arcade ${rootPkg.version} → ${nextArcadeVersion}`);
	}

	const hubPkg = workspace.byName.get('@arcade/hub');
	if (shouldBumpArcade && hubPkg) {
		const hubRelPath = `${hubPkg.relDir}/package.json`;
		if (!hasStagedVersionEdit(rootDir, hubRelPath) && hubPkg.version !== nextArcadeVersion) {
			writePackageVersion(hubPkg.pkgPath, nextArcadeVersion);
			filesToStage.push(hubRelPath);
		}
	}

	// Bump all other affected libraries and apps with the same SemVer level
	for (const pkgName of [...affected].sort()) {
		if (pkgName === '@arcade/hub') continue;
		const pkg = workspace.byName.get(pkgName);
		if (!pkg) continue;

		const relPkgPath = `${pkg.relDir}/package.json`;
		if (hasStagedVersionEdit(rootDir, relPkgPath)) continue;

		const nextVersion = bumpSemver(pkg.version, bumpLevel);
		writePackageVersion(pkg.pkgPath, nextVersion);
		filesToStage.push(relPkgPath);
		summary.push(`${pkgName} ${pkg.version} → ${nextVersion}`);
	}

	if (filesToStage.length > 0) {
		writeFileSync(getPendingFilePath(rootDir), JSON.stringify(filesToStage), 'utf8');

		const preview =
			summary.length > 6 ? `${summary.slice(0, 6).join(', ')} (+${summary.length - 6} more)` : summary.join(', ');
		console.log(`📦 Auto-bumped (${bumpLevel}): ${preview}`);
	}
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
	main();
}
