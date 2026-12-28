import { useI18n } from '@arcade/lib-i18n/hooks/useI18n';
import { type ElementType, type ForwardedRef, forwardRef, type ReactNode } from 'react';
import { Badge } from '../Badge';
import { ClickableCard } from '../ClickableCard';
import type { ClickableCardProps } from '../ClickableCard/_ClickableCard.types';
import { FavoriteButton } from '../FavoriteButton';
import { Icon } from '../Icon';
import * as S from './_GameCard.styles';
import type { GameCardBadge, GameCardProps } from './_GameCard.types';

function OfflineIndicatorBadge() {
	const { t } = useI18n('common');
	const label = t('offline.installed');

	return (
		<S.OfflineIndicator role="img" aria-label={label} title={label}>
			<Icon name="hard-drive" size="sm" aria-hidden="true" />
		</S.OfflineIndicator>
	);
}

function isBadgeObject(badge: unknown): badge is GameCardBadge {
	return typeof badge === 'object' && badge !== null && 'label' in badge;
}

function renderBadgeItem(item: ReactNode | GameCardBadge, key?: number | string) {
	if (!item) return null;
	if (isBadgeObject(item)) {
		return (
			<Badge key={key} variant={item.variant || 'subtle'} tone={item.tone || 'neutral'} size="sm">
				{item.label}
			</Badge>
		);
	}
	return (
		<Badge key={key} variant="subtle" tone="neutral" size="sm">
			{item}
		</Badge>
	);
}

function GameCardInner<C extends ElementType = 'a'>(
	{
		title,
		icon,
		description,
		badge,
		modeBadge,
		badges,
		footer,
		children,
		as,
		gameId,
		showFavorite = true,
		savedOffline = false,
		...cardProps
	}: GameCardProps<C>,
	ref: ForwardedRef<HTMLElement>,
) {
	const Component = as || 'a';
	const renderedBadges = badges
		? badges.map((item, idx) => renderBadgeItem(item, idx))
		: [
				badge ? renderBadgeItem(badge, 'primary') : null,
				modeBadge ? renderBadgeItem(modeBadge, 'mode') : null,
			].filter(Boolean);
	const hasBadges = renderedBadges.length > 0;

	const stringTitle = typeof title === 'string' ? title : '';
	const hasFavorite = Boolean(gameId && showFavorite);
	const hasActions = hasFavorite || savedOffline;

	return (
		<S.CardContainer>
			<ClickableCard as={Component} ref={ref} {...(cardProps as ClickableCardProps<C>)}>
				<S.Header
					data-has-favorite={hasFavorite ? 'true' : undefined}
					data-has-offline={savedOffline ? 'true' : undefined}
				>
					<S.Icon aria-hidden="true">{icon}</S.Icon>
					<S.Title>{title}</S.Title>
				</S.Header>
				{description && <S.Description>{description}</S.Description>}
				{children}
				{(hasBadges || footer) && (
					<S.Footer>
						{renderedBadges}
						{footer}
					</S.Footer>
				)}
			</ClickableCard>
			{hasActions && (
				<S.ActionsWrapper>
					{savedOffline && <OfflineIndicatorBadge />}
					{hasFavorite && gameId && (
						<S.FavoriteSlot
							onClick={(e) => {
								e.stopPropagation();
							}}
						>
							<FavoriteButton gameId={gameId} gameTitle={stringTitle} size="sm" />
						</S.FavoriteSlot>
					)}
				</S.ActionsWrapper>
			)}
		</S.CardContainer>
	);
}

/**
 * Standard direct-launch card representing a game or tool in catalog and taxonomy listings.
 * Inherits polymorphic link/button behavior, 3D elevation, and focus rings from ClickableCard.
 */
export const GameCard = forwardRef(GameCardInner as never) as unknown as <C extends ElementType = 'a'>(
	props: GameCardProps<C> & { ref?: ForwardedRef<HTMLElement> },
) => ReturnType<typeof GameCardInner>;
