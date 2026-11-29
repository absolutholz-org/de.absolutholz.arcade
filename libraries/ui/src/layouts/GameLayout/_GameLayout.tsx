import * as S from './_GameLayout.styles';
import type { GameLayoutProps } from './_GameLayout.types';

/**
 * Tier 1 Document Layout for active puzzle sessions.
 * Provides a mobile-first, zero-scroll flex shell with dedicated zones
 * for persistent header, informational bar, full-bleed board, controls, and footer.
 */
export function GameLayout({ header, status, children, controls, toolbar }: GameLayoutProps) {
	return (
		<S.Shell>
			{header}
			<main id="main-content">
				{status && <S.StatusZone>{status}</S.StatusZone>}
				<S.BoardZone>{children}</S.BoardZone>
				{(controls || toolbar) && (
					<S.ControlsZone>
						{controls}
						{toolbar}
					</S.ControlsZone>
				)}
			</main>
		</S.Shell>
	);
}
