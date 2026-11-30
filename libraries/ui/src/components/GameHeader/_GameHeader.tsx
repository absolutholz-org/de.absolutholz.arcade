import { useI18n } from '@arcade/lib-i18n/hooks/useI18n';
import { Button } from '../Button';
import { Icon } from '../Icon';
import { Toolbar } from '../Toolbar';
import {
	DEFAULT_BACK_ARIA_LABEL,
	DEFAULT_HEADER_ARIA_LABEL,
	DEFAULT_RULES_ARIA_LABEL,
	DEFAULT_SETTINGS_ARIA_LABEL,
	DEFAULT_TOOLBAR_ARIA_LABEL,
} from './_GameHeader.constants';
import * as S from './_GameHeader.styles';
import type { GameHeaderProps } from './_GameHeader.types';

/**
 * Top landmark organism for active gameplay.
 */
export function GameHeader({
	backHref,
	backLabel,
	onBackClick,
	title,
	onOpenRules,
	rulesLabel,
	onOpenSettings,
	settingsLabel,
	actions,
}: GameHeaderProps) {
	const { t } = useI18n('common');

	const resolvedBackLabel = backLabel ?? t('actions.back') ?? DEFAULT_BACK_ARIA_LABEL;
	const resolvedRulesLabel = rulesLabel ?? t('navigation.rules') ?? DEFAULT_RULES_ARIA_LABEL;
	const resolvedSettingsLabel = settingsLabel ?? t('navigation.settings') ?? DEFAULT_SETTINGS_ARIA_LABEL;
	const resolvedToolbarLabel = t('switchers.toolbarLabel') ?? DEFAULT_TOOLBAR_ARIA_LABEL;

	return (
		<S.Header role="banner" aria-label={DEFAULT_HEADER_ARIA_LABEL}>
			<S.Grid>
				<S.LeftTrack>
					{backHref ? (
						<Button
							as="a"
							href={backHref}
							onClick={onBackClick}
							variant="ghost"
							size="md"
							isIconOnly
							aria-label={resolvedBackLabel}
							title={resolvedBackLabel}
							leadingIcon={<Icon name="arrow-left" size="sm" />}
						/>
					) : onBackClick ? (
						<Button
							type="button"
							onClick={onBackClick}
							variant="ghost"
							size="md"
							isIconOnly
							aria-label={resolvedBackLabel}
							title={resolvedBackLabel}
							leadingIcon={<Icon name="arrow-left" size="sm" />}
						/>
					) : null}

					{title && (
						<S.Title as="span" variant="small" title={typeof title === 'string' ? title : undefined}>
							{title}
						</S.Title>
					)}
				</S.LeftTrack>

				<Toolbar variant="ghost" size="sm" aria-label={resolvedToolbarLabel}>
					{actions}
					{onOpenRules ? (
						<Button
							type="button"
							onClick={onOpenRules}
							variant="ghost"
							size="md"
							isIconOnly
							aria-label={resolvedRulesLabel}
							title={resolvedRulesLabel}
							leadingIcon={<Icon name="info" size="sm" />}
						/>
					) : null}
					{onOpenSettings ? (
						<Button
							type="button"
							onClick={onOpenSettings}
							variant="ghost"
							size="md"
							isIconOnly
							aria-label={resolvedSettingsLabel}
							title={resolvedSettingsLabel}
							leadingIcon={<Icon name="settings" size="sm" />}
						/>
					) : null}
				</Toolbar>
			</S.Grid>
		</S.Header>
	);
}
