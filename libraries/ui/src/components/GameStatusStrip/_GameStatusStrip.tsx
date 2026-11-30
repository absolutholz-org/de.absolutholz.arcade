import { Timer } from '../Timer';
import { VisuallyHidden } from '../VisuallyHidden';
import * as S from './_GameStatusStrip.styles';
import type { GameStatusStripProps } from './_GameStatusStrip.types';

/**
 * Standardized status bar organism rendered above the gameboard inside `GameLayout`'s `status` slot.
 * Combines board-level status metrics with the inline game timer and respects light/dark color schemes.
 */
export function GameStatusStrip({
	statusText,
	metrics,
	statusState = 'default',
	statusAriaLabel,
	elapsedSeconds,
	isPaused = false,
	onTogglePause,
	timerAriaLabel,
	hideTimer = false,
	timer,
	children,
	className,
}: GameStatusStripProps) {
	const shouldRenderTimer = !hideTimer && (timer !== undefined || elapsedSeconds !== undefined);

	return (
		<S.GameStatusStrip className={className}>
			{statusText !== undefined && statusText !== null && (
				<span className="game-status-metric" data-state={statusState}>
					{statusAriaLabel ? (
						<>
							<VisuallyHidden>{statusAriaLabel}</VisuallyHidden>
							<span aria-hidden="true">{statusText}</span>
						</>
					) : (
						<span>{statusText}</span>
					)}
				</span>
			)}

			{metrics &&
				metrics.length > 0 &&
				metrics.map((metric, idx) => (
					<span
						key={metric.id ?? `metric-${idx}`}
						className="game-status-item"
						data-state={metric.state ?? statusState}
					>
						<span className="game-status-label">{metric.label}:</span>
						<strong className="game-status-value" data-highlight={metric.highlight ? 'true' : undefined}>
							{metric.value}
						</strong>
					</span>
				))}

			{children}

			{shouldRenderTimer &&
				(timer ?? (
					<Timer
						variant="inline"
						seconds={elapsedSeconds ?? 0}
						isPaused={isPaused}
						onTogglePause={onTogglePause}
						size="sm"
						showIcon={true}
						aria-label={timerAriaLabel}
					/>
				))}
		</S.GameStatusStrip>
	);
}
