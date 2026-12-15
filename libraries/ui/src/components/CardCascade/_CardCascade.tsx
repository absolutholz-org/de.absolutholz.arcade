import { Children, type ReactElement } from 'react';
import { COMPACT_DENSITY_THRESHOLD, TIGHT_DENSITY_THRESHOLD } from './_CardCascade.constants';
import * as S from './_CardCascade.styles';
import type { CardCascadeDensity, CardCascadeProps } from './_CardCascade.types';

function resolveDensity(explicitDensity: CardCascadeDensity | undefined, itemCount: number): CardCascadeDensity {
	if (explicitDensity) return explicitDensity;
	if (itemCount >= TIGHT_DENSITY_THRESHOLD) return 'tight';
	if (itemCount >= COMPACT_DENSITY_THRESHOLD) return 'compact';
	return 'comfortable';
}

export function CardCascade({
	orientation = 'vertical',
	density,
	ariaLabel,
	role,
	id,
	className,
	children,
}: CardCascadeProps): ReactElement {
	const itemCount = Children.count(children);
	const resolvedDensity = resolveDensity(density, itemCount);

	return (
		<S.CardCascade
			id={id}
			className={className}
			role={role}
			aria-label={ariaLabel}
			data-orientation={orientation}
			data-density={resolvedDensity}
		>
			{children}
		</S.CardCascade>
	);
}
