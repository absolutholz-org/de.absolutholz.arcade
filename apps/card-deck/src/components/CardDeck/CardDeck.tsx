import { type FrenchDeckCard, isFrenchJoker } from '@arcade/lib-cards/french';
import { useI18n } from '@arcade/lib-i18n/hooks/useI18n';
import { I18nProvider } from '@arcade/lib-i18n/provider/I18nProvider';
import { Badge } from '@arcade/lib-ui/components/Badge';
import { Button } from '@arcade/lib-ui/components/Button';
import { Dialog } from '@arcade/lib-ui/components/Dialog';
import { GameHeader } from '@arcade/lib-ui/components/GameHeader';
import { GameRulesDialog } from '@arcade/lib-ui/components/GameRulesDialog';
import { PlayingCard } from '@arcade/lib-ui/components/PlayingCard';
import { PlayingCardCascade } from '@arcade/lib-ui/components/PlayingCardCascade';
import { PlayingCardSlot } from '@arcade/lib-ui/components/PlayingCardSlot';
import { SegmentedControl, type SegmentedControlOption } from '@arcade/lib-ui/components/SegmentedControl';
import { Switch } from '@arcade/lib-ui/components/Switch';
import { VisuallyHidden } from '@arcade/lib-ui/components/VisuallyHidden';
import { GameLayout } from '@arcade/lib-ui/layouts/GameLayout';
import type { ReactElement } from 'react';
import { useMemo } from 'react';
import { DECK_PRESET_IDS, type DealFaceMode, type DeckPresetId, MAX_HAND_SIZE, MIN_HAND_SIZE } from '../../engine';
import * as S from './CardDeck.styles';
import type { CardDeckProps } from './CardDeck.types';
import { JokerFace } from './JokerFace';
import { useCardDeck } from './useCardDeck';

const HAND_SIZE_VALUES = Array.from({ length: MAX_HAND_SIZE - MIN_HAND_SIZE + 1 }, (_, index) =>
	String(MIN_HAND_SIZE + index),
);

function renderCardNode({
	card,
	faceUp,
	ariaLabel,
	rankLabel,
	jokerShortLabel,
	fourColor,
	interactive,
	onClick,
	ariaPressed,
}: {
	card: FrenchDeckCard;
	faceUp: boolean;
	ariaLabel: string;
	rankLabel: string;
	jokerShortLabel: string;
	fourColor: boolean;
	interactive: boolean;
	onClick?: () => void;
	ariaPressed?: boolean;
}): ReactElement {
	if (isFrenchJoker(card)) {
		return (
			<PlayingCard
				key={card.id}
				faceUp={faceUp}
				ariaLabel={ariaLabel}
				fourColor={fourColor}
				as={interactive ? 'button' : 'div'}
				ariaPressed={ariaPressed}
				className={S.touchTargetCard}
				onClick={onClick}
			>
				<JokerFace color={card.color} shortLabel={jokerShortLabel} />
			</PlayingCard>
		);
	}

	return (
		<PlayingCard
			key={card.id}
			faceUp={faceUp}
			ariaLabel={ariaLabel}
			rankLabel={rankLabel}
			suit={card.suit}
			fourColor={fourColor}
			as={interactive ? 'button' : 'div'}
			ariaPressed={ariaPressed}
			className={S.touchTargetCard}
			onClick={onClick}
		/>
	);
}

function CardDeckContent({
	lang,
	rulesContent,
	backHref,
	useGameShell = true,
	className,
}: CardDeckProps): ReactElement {
	const { t } = useI18n('common');
	const {
		state,
		totalCards,
		remainingCards,
		drawnTotal,
		hasHiddenInHand,
		hasRevealedInHand,
		liveAnnouncement,
		pendingConfirm,
		isRulesOpen,
		setIsRulesOpen,
		getCardLabel,
		getRankIndexLabel,
		getPresetLabel,
		handleDrawOne,
		handleDealHand,
		handleToggleCardPeek,
		handleRevealAll,
		handleHideAll,
		handleRequestShuffle,
		handleRequestPresetChange,
		handleConfirmPending,
		handleCancelPending,
		handleSetDealCount,
		handleSetDealFaceMode,
		handleToggleFourColor,
	} = useCardDeck();

	const presetOptions = useMemo<readonly SegmentedControlOption<DeckPresetId>[]>(
		() =>
			DECK_PRESET_IDS.map((presetId) => ({
				value: presetId,
				label: t(`tools.card-deck.presets.${presetId}`),
			})),
		[t],
	);

	const handSizeOptions = useMemo<readonly SegmentedControlOption<string>[]>(
		() =>
			HAND_SIZE_VALUES.map((value) => ({
				value,
				label: value,
			})),
		[],
	);

	const faceModeOptions = useMemo<readonly SegmentedControlOption<DealFaceMode>[]>(
		() => [
			{ value: 'face-up', label: t('tools.card-deck.faceUp') },
			{ value: 'face-down', label: t('tools.card-deck.faceDownPeek') },
		],
		[t],
	);

	const title = t('tools.card-deck.title');
	const jokerShortLabel = t('tools.card-deck.jokerShort');
	const isShoeEmpty = remainingCards === 0;
	const shoeStackDepth = Math.min(3, remainingCards);
	const recentDiscard = useMemo(() => [...state.discard].reverse(), [state.discard]);

	const confirmTitle =
		pendingConfirm?.kind === 'preset'
			? t('tools.card-deck.confirmPresetTitle')
			: t('tools.card-deck.confirmShuffleTitle');

	const confirmMessage =
		pendingConfirm?.kind === 'preset'
			? t('tools.card-deck.confirmPresetMessage', { preset: getPresetLabel(pendingConfirm.presetId) })
			: t('tools.card-deck.confirmShuffleMessage');

	const confirmButtonLabel =
		pendingConfirm?.kind === 'preset'
			? t('tools.card-deck.confirmPresetConfirm')
			: t('tools.card-deck.confirmShuffleConfirm');

	const deckWorkspace = (
		<div className={className ? `${S.wrapper} ${className}` : S.wrapper}>
			<VisuallyHidden aria-live="polite" aria-atomic="true">
				{liveAnnouncement}
			</VisuallyHidden>

			<div className={S.presetRow}>
				<div className={S.presetScroll}>
					<SegmentedControl
						options={presetOptions}
						value={state.presetId}
						onChange={handleRequestPresetChange}
						size="sm"
						ariaLabel={t('tools.card-deck.presetLabel')}
					/>
				</div>

				<div className={S.statusBadges}>
					<Badge
						variant="solid"
						tone={isShoeEmpty ? 'warning' : 'accent'}
						size="md"
						tabular
						screenReaderLabel={t('tools.card-deck.remainingAria', {
							remaining: remainingCards,
							total: totalCards,
						})}
					>
						{t('tools.card-deck.remainingBadge', {
							remaining: remainingCards,
							total: totalCards,
						})}
					</Badge>
					<Badge variant="subtle" tone="neutral" size="md" tabular>
						{t('tools.card-deck.drawnBadge', { count: drawnTotal })}
					</Badge>
					{!useGameShell && rulesContent ? (
						<div className={S.utilityButtons}>
							<Button type="button" variant="outline" size="sm" onClick={() => setIsRulesOpen(true)}>
								{t('navigation.rules')}
							</Button>
						</div>
					) : null}
				</div>
			</div>

			<section className={S.tabletopSurface} aria-label={t('tools.card-deck.stageLabel')}>
				<div className={S.shoeColumn}>
					<h2 className={S.sectionCaption}>{t('tools.card-deck.shoeLabel')}</h2>
					<div className={S.shoeStack}>
						{isShoeEmpty ? (
							<PlayingCardSlot
								as="button"
								ariaLabel={t('tools.card-deck.shoeEmptyLabel')}
								label="0"
								className={S.touchTargetCard}
								onClick={handleRequestShuffle}
							/>
						) : (
							<PlayingCardCascade orientation="flat" ariaLabel={t('tools.card-deck.shoeLabel')}>
								{Array.from({ length: shoeStackDepth - 1 }, (_, layerIdx) => (
									<PlayingCard
										key={`shoe-layer-${layerIdx}`}
										as="div"
										faceUp={false}
										ariaLabel={t('cards.labels.faceDown')}
									/>
								))}
								<PlayingCard
									as="button"
									faceUp={false}
									ariaLabel={t('tools.card-deck.shoeActionLabel', { remaining: remainingCards })}
									className={S.touchTargetCard}
									onClick={handleDrawOne}
								/>
							</PlayingCardCascade>
						)}
					</div>
					<p className={S.shoeHint}>
						{isShoeEmpty
							? t('tools.card-deck.shoeEmptyHint')
							: t('tools.card-deck.remainingBadge', { remaining: remainingCards, total: totalCards })}
					</p>
				</div>

				<div className={S.stageColumn}>
					<div className={S.stageHeader}>
						<h2 className={S.sectionCaption}>{t('tools.card-deck.stageLabel')}</h2>
						{state.hand.length > 1 && (hasHiddenInHand || hasRevealedInHand) ? (
							<div className={S.utilityButtons}>
								{hasHiddenInHand ? (
									<Button type="button" variant="outline" size="sm" onClick={handleRevealAll}>
										{t('tools.card-deck.actions.revealAll')}
									</Button>
								) : null}
								{hasRevealedInHand ? (
									<Button type="button" variant="ghost" size="sm" onClick={handleHideAll}>
										{t('tools.card-deck.actions.hideAll')}
									</Button>
								) : null}
							</div>
						) : null}
					</div>

					{state.hand.length === 0 ? (
						<>
							<div className={S.emptyStageSlot}>
								<PlayingCardSlot as="div" ariaLabel={t('cards.labels.emptySlot')} />
							</div>
							<p className={S.stageHint}>{t('tools.card-deck.stageEmptyHint')}</p>
						</>
					) : state.hand.length === 1 ? (
						<div className={S.singleCardStage}>
							{state.hand.map((item) => {
								const cardLabel = getCardLabel(item.card);
								return renderCardNode({
									card: item.card,
									faceUp: item.revealed,
									ariaLabel: item.revealed
										? t('tools.card-deck.tapToHideAria', { card: cardLabel })
										: t('tools.card-deck.tapToPeekAria'),
									rankLabel: getRankIndexLabel(item.card),
									jokerShortLabel,
									fourColor: state.fourColor,
									interactive: true,
									ariaPressed: item.revealed,
									onClick: () => handleToggleCardPeek(item.card.id),
								});
							})}
						</div>
					) : (
						<>
							<div className={S.handSpreadGrid}>
								{state.hand.map((item) => {
									const cardLabel = getCardLabel(item.card);
									return renderCardNode({
										card: item.card,
										faceUp: item.revealed,
										ariaLabel: item.revealed
											? t('tools.card-deck.tapToHideAria', { card: cardLabel })
											: t('tools.card-deck.tapToPeekAria'),
										rankLabel: getRankIndexLabel(item.card),
										jokerShortLabel,
										fourColor: state.fourColor,
										interactive: true,
										ariaPressed: item.revealed,
										onClick: () => handleToggleCardPeek(item.card.id),
									});
								})}
							</div>
							{hasHiddenInHand ? <p className={S.stageHint}>{t('tools.card-deck.peekHint')}</p> : null}
						</>
					)}
				</div>
			</section>

			<section className={S.controlsPanel} aria-label={t('tools.card-deck.actions.drawOne')}>
				<div className={S.primaryActions}>
					<Button type="button" variant="primary" size="md" disabled={isShoeEmpty} onClick={handleDrawOne}>
						{t('tools.card-deck.actions.drawOne')}
					</Button>
					<Button type="button" variant="secondary" size="md" disabled={isShoeEmpty} onClick={handleDealHand}>
						{t('tools.card-deck.actions.dealHand', {
							count: Math.min(state.dealCount, Math.max(1, remainingCards)),
						})}
					</Button>
					<Button type="button" variant="outline" size="md" onClick={handleRequestShuffle}>
						{t('tools.card-deck.actions.shuffleShoe')}
					</Button>
				</div>

				<div className={S.dealConfigRow}>
					<div className={S.configGroup}>
						<span className={S.configLabel}>{t('tools.card-deck.handSizeLabel')}</span>
						<SegmentedControl
							options={handSizeOptions}
							value={String(state.dealCount)}
							onChange={(val) => handleSetDealCount(Number(val))}
							size="sm"
							ariaLabel={t('tools.card-deck.handSizeLabel')}
						/>
					</div>

					<div className={S.configGroup}>
						<span className={S.configLabel}>{t('tools.card-deck.faceModeLabel')}</span>
						<SegmentedControl
							options={faceModeOptions}
							value={state.dealFaceMode}
							onChange={handleSetDealFaceMode}
							size="sm"
							ariaLabel={t('tools.card-deck.faceModeLabel')}
						/>
					</div>

					<div className={S.configGroup}>
						<Switch
							label={t('tools.card-deck.fourColorLabel')}
							checked={state.fourColor}
							onChange={(event) => handleToggleFourColor(event.target.checked)}
							size="sm"
						/>
					</div>
				</div>
			</section>

			<section className={S.historySection} aria-label={t('tools.card-deck.historyLabel')}>
				<div className={S.historyHeader}>
					<h2 className={S.sectionCaption}>{t('tools.card-deck.historyLabel')}</h2>
					<Badge variant="outline" tone="neutral" size="sm" tabular>
						{recentDiscard.length}
					</Badge>
				</div>

				{recentDiscard.length === 0 ? (
					<p className={S.historyEmptyText}>{t('tools.card-deck.historyEmpty')}</p>
				) : (
					<div className={S.historyStripScroll}>
						<div className={S.historyCascadeTrack}>
							<PlayingCardCascade
								orientation="horizontal"
								density="compact"
								role="group"
								ariaLabel={t('tools.card-deck.historyLabel')}
							>
								{recentDiscard.map((card) => (
									<div key={card.id} className={S.historyCardWrapper}>
										{renderCardNode({
											card,
											faceUp: true,
											ariaLabel: getCardLabel(card),
											rankLabel: getRankIndexLabel(card),
											jokerShortLabel,
											fourColor: state.fourColor,
											interactive: false,
										})}
									</div>
								))}
							</PlayingCardCascade>
						</div>
					</div>
				)}
			</section>

			<Dialog
				isOpen={pendingConfirm !== null}
				title={confirmTitle}
				message={confirmMessage}
				confirmText={confirmButtonLabel}
				cancelText={t('actions.cancel')}
				onConfirm={handleConfirmPending}
				onCancel={handleCancelPending}
			/>

			{rulesContent ? (
				<GameRulesDialog isOpen={isRulesOpen} onClose={() => setIsRulesOpen(false)} gameTitle={title}>
					{rulesContent}
				</GameRulesDialog>
			) : null}
		</div>
	);

	if (!useGameShell) {
		return deckWorkspace;
	}

	return (
		<GameLayout
			header={
				<GameHeader
					backHref={backHref ?? `/${lang}/tools`}
					backLabel={t('navigation.tools')}
					title={title}
					onOpenRules={rulesContent ? () => setIsRulesOpen(true) : undefined}
				/>
			}
		>
			{deckWorkspace}
		</GameLayout>
	);
}

export function CardDeck(props: CardDeckProps): ReactElement {
	return (
		<I18nProvider language={props.lang}>
			<CardDeckContent {...props} />
		</I18nProvider>
	);
}
