import type React from 'react';
import { Text } from '../../../components/Text';
import { typographyCssTokensCompact } from '../../../components/Text/_Text.constants';
import { Theme } from '../../../components/Theme';
import { themesetBaseProps } from '../../theme/themeset-base.css';
import {
	PATTERN_DESCRIPTIONS,
	PATTERN_KEYS,
	type PatternKey,
	patternCssTokens,
	patternVars,
} from '../patterns.constants';
import * as styles from './PatternShowcase.css';

const showcaseGlobalTokens = `
	:root {
		${typographyCssTokensCompact}
		${patternCssTokens}
	}
`;

const SHOWCASE_PANELS = [
	{
		id: 'light',
		title: 'Light Mode — Rainbow Tokens (rainbow-1 .. rainbow-12)',
		subtitle:
			'Rendered via createPatternOverlay() with automatic OKLCH contrasting ink over the 12 rainbow tokens.',
		mode: 'color',
	},
	{
		id: 'dark',
		title: 'Dark Mode — Rainbow Tokens (rainbow-1 .. rainbow-12)',
		subtitle: 'Identical CSS mask-image tiles adapting automatically to dark-scheme rainbow lightness tokens.',
		mode: 'color',
	},
	{
		id: 'forced-colors',
		title: 'Simulated Forced Colors (High Contrast / Monochrome)',
		subtitle:
			'Preview of @media (forced-colors: active) where background hues are stripped and patterns lock to CanvasText at 85% opacity.',
		mode: 'forced-colors',
	},
] as const;

export function PatternShowcase() {
	return (
		<div className={styles.showcaseContainer} style={themesetBaseProps as React.CSSProperties}>
			<style>{showcaseGlobalTokens}</style>
			{SHOWCASE_PANELS.map((panel) => (
				<section key={panel.id} className={styles.schemePanel} data-scheme={panel.id}>
					<Theme name="primary">
						<div className={styles.schemeHeader}>
							<Text variant="h3" as="h3">
								{panel.title}
							</Text>
							<Text variant="small" as="p" className={styles.schemeSubtitle}>
								{panel.subtitle}
							</Text>
						</div>
						<div className={styles.patternsGrid}>
							{PATTERN_KEYS.map((key: PatternKey, index) => {
								const varName = patternVars[key];
								const description = PATTERN_DESCRIPTIONS[key];

								return (
									<div
										key={`${panel.id}-${key}`}
										className={styles.patternCard}
										data-mode={panel.mode}
									>
										<div
											className={styles.swatch}
											data-pattern={index}
											data-mode={panel.mode}
											title={`${index}: ${key} — ${description}`}
											aria-hidden="true"
										/>
										<div className={styles.tokenInfo}>
											<div className={styles.tokenHeader}>
												<Text variant="small" as="span" className={styles.tokenKey}>
													{key}
												</Text>
												<Text variant="small" as="span" className={styles.tokenIndex}>
													#{index}
												</Text>
											</div>
											<code className={styles.tokenVar}>{varName}</code>
										</div>
									</div>
								);
							})}
						</div>
					</Theme>
				</section>
			))}
		</div>
	);
}
