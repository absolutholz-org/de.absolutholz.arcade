import { useI18n } from '@arcade/lib-i18n/hooks/useI18n';
import { I18nProvider } from '@arcade/lib-i18n/provider/I18nProvider';
import { createGameStorage } from '@arcade/lib-storage';
import { Badge } from '@arcade/lib-ui/components/Badge';
import { Button } from '@arcade/lib-ui/components/Button';
import { DiceTray, type DiceTrayHandle, type DiceTrayProps } from '@arcade/lib-ui/components/DiceTray';
import { SegmentedControl } from '@arcade/lib-ui/components/SegmentedControl';
import { ShakeToggle } from '@arcade/lib-ui/components/ShakeToggle';
import { WakeLockToggleButton } from '@arcade/lib-ui/components/WakeLockToggleButton';
import { useWakeLock } from '@arcade/lib-ui/hooks/useWakeLock';
import { type ReactElement, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as S from './DiceRoller.styles';
import type { DiceRollerProps } from './DiceRoller.types';

type RollDiceResult = Parameters<NonNullable<DiceTrayProps['onRollComplete']>>[0];
type DieVariant = NonNullable<DiceTrayProps['variant']>;

const MAX_HISTORY_ITEMS = 50;
const STANDARD_DEFAULT_COUNT = 5;
const LCR_DEFAULT_COUNT = 3;
const VARIANT_STORAGE_KEY = 'variant';

const diceRollerStorage = createGameStorage('dice-roller');

function getLcrSymbol(value: number): string {
	if (value === 4) return 'L';
	if (value === 5) return 'C';
	if (value === 6) return 'R';
	return '•';
}

function getLcrName(value: number): string {
	if (value === 4) return 'Left';
	if (value === 5) return 'Center';
	if (value === 6) return 'Right';
	return 'Dot';
}

function isDieVariant(value: unknown): value is DieVariant {
	return value === 'standard' || value === 'lcr';
}

interface DiceHistoryEntry {
	readonly id: number;
	readonly variant: DieVariant;
	readonly total: number;
	readonly values: readonly number[];
}

function DiceRollerContent(_props: DiceRollerProps): ReactElement {
	const { t } = useI18n();
	const trayRef = useRef<DiceTrayHandle>(null);
	const [variant, setVariant] = useState<DieVariant>('standard');
	const [diceCount, setDiceCount] = useState<number>(STANDARD_DEFAULT_COUNT);
	const [history, setHistory] = useState<DiceHistoryEntry[]>([]);
	const [wakeLockEnabled, setWakeLockEnabled] = useState<boolean>(true);
	const nextHistoryIdRef = useRef<number>(1);
	const { isSupported: wakeLockSupported, isActive: wakeLockActive } = useWakeLock(wakeLockEnabled);

	useEffect(() => {
		let cancelled = false;
		diceRollerStorage
			.get<unknown>(VARIANT_STORAGE_KEY)
			.then((stored) => {
				if (cancelled || !isDieVariant(stored)) {
					return;
				}
				setVariant(stored);
				setDiceCount(stored === 'lcr' ? LCR_DEFAULT_COUNT : STANDARD_DEFAULT_COUNT);
			})
			.catch(() => {
				// Ignore storage read errors in restricted environments
			});
		return () => {
			cancelled = true;
		};
	}, []);

	const variantOptions = useMemo(
		() => [
			{ value: 'standard' as const, label: t('tools.dice.standardDice') },
			{ value: 'lcr' as const, label: t('tools.dice.lcrDice') },
		],
		[t],
	);

	const handleVariantChange = useCallback((nextVariant: DieVariant) => {
		setVariant(nextVariant);
		setDiceCount(nextVariant === 'lcr' ? LCR_DEFAULT_COUNT : STANDARD_DEFAULT_COUNT);
		diceRollerStorage.set<DieVariant>(VARIANT_STORAGE_KEY, nextVariant).catch(() => {
			// Ignore storage write errors in restricted environments
		});
	}, []);

	const handleShake = useCallback(() => {
		trayRef.current?.roll();
	}, []);

	const handleRollComplete = useCallback(
		(result: RollDiceResult) => {
			const entryId = nextHistoryIdRef.current;
			nextHistoryIdRef.current += 1;
			const entry: DiceHistoryEntry = {
				id: entryId,
				variant,
				total: result.total,
				values: result.dice.map((d) => d.value),
			};
			setHistory((prev) => [entry, ...prev].slice(0, MAX_HISTORY_ITEMS));
		},
		[variant],
	);

	const handleClearHistory = useCallback(() => {
		setHistory([]);
	}, []);

	return (
		<div className={S.Container}>
			<div className={S.UtilityHeader}>
				<SegmentedControl<DieVariant>
					size="sm"
					options={variantOptions}
					value={variant}
					onChange={handleVariantChange}
					ariaLabel={t('tools.dice.diceTypeLabel')}
				/>
				<ShakeToggle
					onShake={handleShake}
					enableLabel={t('tools.dice.enableShake')}
					enabledLabel={t('tools.dice.shakeEnabled')}
					disabledLabel={t('tools.dice.shakeDisabled')}
				/>
				<WakeLockToggleButton
					enabled={wakeLockEnabled}
					isActive={wakeLockActive}
					isSupported={wakeLockSupported}
					onToggle={setWakeLockEnabled}
				/>
			</div>

			<div className={S.StyledDiceTrayWrapper}>
				<DiceTray
					ref={trayRef}
					variant={variant}
					count={diceCount}
					onCountChange={setDiceCount}
					onRollComplete={handleRollComplete}
					ariaLabel={t('tools.dice.title')}
					countLabel={t('tools.dice.countLabel')}
					decrementLabel={t('tools.dice.decreaseCount')}
					incrementLabel={t('tools.dice.increaseCount')}
				/>
			</div>

			<section className={S.HistorySection} aria-label={t('tools.dice.historyLabel')}>
				<div className={S.HistoryHeader}>
					<h2 className={S.HistoryTitle}>{t('tools.dice.historyLabel')}</h2>
					{history.length > 0 && (
						<Button
							size="sm"
							variant="ghost"
							onClick={handleClearHistory}
							aria-label={t('tools.dice.clearHistory')}
						>
							✕ {t('tools.dice.clearHistory')}
						</Button>
					)}
				</div>
				{history.length === 0 ? (
					<span className={S.EmptyHistory}>{t('tools.dice.emptyHistory')}</span>
				) : (
					<div className={S.HistoryStrip}>
						{history.map((entry) => {
							const isLcr = entry.variant === 'lcr';
							const badgeText = isLcr ? entry.values.map(getLcrSymbol).join(', ') : entry.total;
							const detailLabel = isLcr
								? t('tools.dice.rollHistoryLcrEntry', {
										values: entry.values.map(getLcrName).join(', '),
									})
								: t('tools.dice.rollHistoryEntry', {
										total: entry.total,
										values: entry.values.join(', '),
									});
							return (
								<Badge
									key={entry.id}
									variant="subtle"
									tone="neutral"
									size="md"
									tabular={!isLcr}
									screenReaderLabel={detailLabel}
								>
									{badgeText}
								</Badge>
							);
						})}
					</div>
				)}
			</section>
		</div>
	);
}

export function DiceRoller({ lang }: DiceRollerProps): ReactElement {
	return (
		<I18nProvider language={lang}>
			<DiceRollerContent lang={lang} />
		</I18nProvider>
	);
}
