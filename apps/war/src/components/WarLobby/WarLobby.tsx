import { DEFAULT_LANGUAGE } from '@arcade/lib-i18n/constants/languages';
import { useI18n } from '@arcade/lib-i18n/hooks/useI18n';
import { I18nProvider } from '@arcade/lib-i18n/provider/I18nProvider';
import type { SupportedLanguageCode } from '@arcade/lib-i18n/types/i18n.types';
import { isSupportedLanguage } from '@arcade/lib-i18n/utils/detection';
import { useUserProfile } from '@arcade/lib-ui';
import { Button } from '@arcade/lib-ui/components/Button';
import { Divider } from '@arcade/lib-ui/components/Divider';
import { SegmentedControl, type SegmentedControlOption } from '@arcade/lib-ui/components/SegmentedControl';
import { Stack } from '@arcade/lib-ui/components/Stack';
import { Text } from '@arcade/lib-ui/components/Text';
import { TextField } from '@arcade/lib-ui/components/TextField';
import { GameLandingTemplate } from '@arcade/lib-ui/layouts/GameLandingTemplate';
import { type FormEvent, type JSX, useEffect, useState } from 'react';
import { loadActiveGame } from '../../engine/storage.ts';
import {
	type CollectionOrder,
	DEFAULT_WAR_CONFIG,
	type EndCondition,
	type ShortDeckRule,
	type WarBurnCount,
	type WarSessionSnapshot,
} from '../../engine/types.ts';
import * as S from './WarLobby.styles.ts';

export interface WarLobbyProps {
	readonly lang?: SupportedLanguageCode;
}

type AcesMode = 'high' | 'low';

function LobbyContent({ lang }: { readonly lang: SupportedLanguageCode }): JSX.Element {
	const { t } = useI18n('war');
	const { t: tCommon } = useI18n('common');
	const { profile, name: defaultProfileName } = useUserProfile();

	const profileDisplayName = profile?.displayName?.trim() || defaultProfileName?.trim() || '';
	const defaultPlayer1Name =
		profileDisplayName.length > 0 && profileDisplayName !== 'Guest'
			? profileDisplayName
			: t('lobby.player1Default');
	const defaultPlayer2Name = t('lobby.player2Default');

	const [activeSession, setActiveSession] = useState<WarSessionSnapshot | null>(null);
	const [hasCustomP1Name, setHasCustomP1Name] = useState(false);
	const [player1Name, setPlayer1Name] = useState<string>(() =>
		profileDisplayName.length > 0 && profileDisplayName !== 'Guest' ? profileDisplayName : '',
	);
	const [player2Name, setPlayer2Name] = useState<string>('');

	const [acesMode, setAcesMode] = useState<AcesMode>(DEFAULT_WAR_CONFIG.acesHigh ? 'high' : 'low');
	const [warBurnCount, setWarBurnCount] = useState<string>(String(DEFAULT_WAR_CONFIG.warBurnCount));
	const [shortDeckRule, setShortDeckRule] = useState<ShortDeckRule>(DEFAULT_WAR_CONFIG.shortDeckRule);
	const [collectionOrder, setCollectionOrder] = useState<CollectionOrder>(DEFAULT_WAR_CONFIG.collectionOrder);
	const [endCondition, setEndCondition] = useState<EndCondition>(DEFAULT_WAR_CONFIG.endCondition);

	useEffect(() => {
		const profileName = profile?.displayName?.trim();
		if (!hasCustomP1Name && profileName && profileName.length > 0) {
			setPlayer1Name(profileName);
		}
	}, [profile?.displayName, hasCustomP1Name]);

	useEffect(() => {
		void loadActiveGame().then((saved) => {
			if (saved && saved.state.matchWinner === null) {
				setActiveSession(saved);
			}
		});
	}, []);

	const handleStartGame = (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		const resolvedP1 = player1Name.trim() || defaultPlayer1Name;
		const resolvedP2 = player2Name.trim() || defaultPlayer2Name;
		const burn: WarBurnCount = warBurnCount === '1' ? 1 : 3;

		const params = new URLSearchParams({
			p1: resolvedP1,
			p2: resolvedP2,
			acesHigh: acesMode === 'high' ? 'true' : 'false',
			burn: String(burn),
			shortDeck: shortDeckRule,
			order: collectionOrder,
			end: endCondition,
			new: 'true',
		});

		window.location.href = `/war/${lang}/game?${params.toString()}`;
	};

	const acesOptions: readonly SegmentedControlOption<AcesMode>[] = [
		{ value: 'high', label: t('lobby.acesHighOn') },
		{ value: 'low', label: t('lobby.acesHighOff') },
	];

	const burnOptions: readonly SegmentedControlOption<string>[] = [
		{ value: '3', label: t('lobby.warBurn3') },
		{ value: '1', label: t('lobby.warBurn1') },
	];

	const shortDeckOptions: readonly SegmentedControlOption<ShortDeckRule>[] = [
		{ value: 'all-in', label: t('lobby.shortDeckAllIn') },
		{ value: 'lose', label: t('lobby.shortDeckLose') },
	];

	const collectionOptions: readonly SegmentedControlOption<CollectionOrder>[] = [
		{ value: 'shuffled', label: t('lobby.collectionShuffled') },
		{ value: 'fixed', label: t('lobby.collectionFixed') },
	];

	const endConditionOptions: readonly SegmentedControlOption<EndCondition>[] = [
		{ value: 'classic', label: t('lobby.endConditionClassic') },
		{ value: 'round-limit', label: t('lobby.endConditionRoundLimit') },
		{ value: 'card-target', label: t('lobby.endConditionCardTarget') },
	];

	const resumeState = activeSession
		? {
				message: `${activeSession.player1Name} vs ${activeSession.player2Name} · ${t('arena.roundNumber', { count: activeSession.state.roundCount })}`,
				onResume: () => {
					window.location.href = `/war/${lang}/game?resume=true`;
				},
			}
		: undefined;

	const pageFooterLinks = [
		{ label: `📖 ${tCommon('navigation.rules')}`, href: `/war/${lang}/rules` },
		{ label: `⚙️ ${tCommon('navigation.settings')}`, href: `/war/${lang}/settings` },
		{ label: `📊 ${tCommon('stats.title')}`, href: `/war/${lang}/stats` },
		{ label: `🏅 ${tCommon('navigation.medals')}`, href: `/war/${lang}/medals` },
	];

	return (
		<GameLandingTemplate
			title={t('title')}
			description={t('description')}
			resumeState={resumeState}
			pageFooterLinks={pageFooterLinks}
			offlineGameId="war"
		>
			<S.SetupContainer aria-labelledby="war-setup-heading">
				<Text as="h2" variant="h3" id="war-setup-heading">
					{t('lobby.setupHeading')}
				</Text>

				<S.SetupForm onSubmit={handleStartGame}>
					<Stack direction="column" spacing="sm">
						<TextField
							id="war-player-1"
							label={t('lobby.player1Label')}
							placeholder={defaultPlayer1Name}
							value={player1Name}
							onChange={(event) => {
								setHasCustomP1Name(true);
								setPlayer1Name(event.target.value);
							}}
							maxLength={24}
							fullWidth
						/>
						<TextField
							id="war-player-2"
							label={t('lobby.player2Label')}
							placeholder={defaultPlayer2Name}
							value={player2Name}
							onChange={(event) => setPlayer2Name(event.target.value)}
							maxLength={24}
							fullWidth
						/>
					</Stack>

					<Divider />

					<S.RulesFieldset>
						<S.RulesLegend>{t('lobby.rulesHeading')}</S.RulesLegend>

						<S.RuleGroup>
							<S.RuleLabel id="war-rule-burn">{t('lobby.warBurnLabel')}</S.RuleLabel>
							<SegmentedControl
								options={burnOptions}
								value={warBurnCount}
								onChange={setWarBurnCount}
								ariaLabel={t('lobby.warBurnLabel')}
							/>
						</S.RuleGroup>

						<S.RuleGroup>
							<S.RuleLabel id="war-rule-short-deck">{t('lobby.shortDeckLabel')}</S.RuleLabel>
							<SegmentedControl
								options={shortDeckOptions}
								value={shortDeckRule}
								onChange={setShortDeckRule}
								ariaLabel={t('lobby.shortDeckLabel')}
							/>
						</S.RuleGroup>

						<S.RuleGroup>
							<S.RuleLabel id="war-rule-collection">{t('lobby.collectionOrderLabel')}</S.RuleLabel>
							<SegmentedControl
								options={collectionOptions}
								value={collectionOrder}
								onChange={setCollectionOrder}
								ariaLabel={t('lobby.collectionOrderLabel')}
							/>
						</S.RuleGroup>

						<S.RuleGroup>
							<S.RuleLabel id="war-rule-aces">{t('lobby.acesHighLabel')}</S.RuleLabel>
							<SegmentedControl
								options={acesOptions}
								value={acesMode}
								onChange={setAcesMode}
								ariaLabel={t('lobby.acesHighLabel')}
							/>
						</S.RuleGroup>

						<S.RuleGroup>
							<S.RuleLabel id="war-rule-end">{t('lobby.endConditionLabel')}</S.RuleLabel>
							<SegmentedControl
								options={endConditionOptions}
								value={endCondition}
								onChange={setEndCondition}
								ariaLabel={t('lobby.endConditionLabel')}
							/>
						</S.RuleGroup>
					</S.RulesFieldset>

					<Button type="submit" variant="primary" size="lg">
						{t('lobby.startGame')}
					</Button>
				</S.SetupForm>
			</S.SetupContainer>
		</GameLandingTemplate>
	);
}

export function WarLobby({ lang }: WarLobbyProps): JSX.Element {
	const activeLang: SupportedLanguageCode = lang && isSupportedLanguage(lang) ? lang : DEFAULT_LANGUAGE;

	return (
		<I18nProvider language={activeLang}>
			<LobbyContent lang={activeLang} />
		</I18nProvider>
	);
}
