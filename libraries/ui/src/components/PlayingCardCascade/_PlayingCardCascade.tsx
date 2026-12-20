import { Children, type ReactElement } from 'react';
import { COMPACT_DENSITY_THRESHOLD, TIGHT_DENSITY_THRESHOLD } from './_PlayingCardCascade.constants';
import * as S from './_PlayingCardCascade.styles';
import type { PlayingCardCascadeDensity, PlayingCardCascadeProps } from './_PlayingCardCascade.types';

function resolveDensity(
	explicitDensity: PlayingCardCascadeDensity | undefined,
	itemCount: number,
): PlayingCardCascadeDensity {
	if (explicitDensity) return explicitDensity;
	if (itemCount >= TIGHT_DENSITY_THRESHOLD) return 'tight';
	if (itemCount >= COMPACT_DENSITY_THRESHOLD) return 'compact';
	return 'comfortable';
}

export function PlayingCardCascade({
	orientation = 'vertical',
	density,
	ariaLabel,
	role,
	id,
	className,
	children,
}: PlayingCardCascadeProps): ReactElement {
	const itemCount = Children.count(children);
	const resolvedDensity = resolveDensity(density, itemCount);

	return (
		<S.PlayingCardCascade
			id={id}
			className={className}
			role={role}
			aria-label={ariaLabel}
			data-orientation={orientation}
			data-density={resolvedDensity}
		>
			{children}
		</S.PlayingCardCascade>
	);
}
