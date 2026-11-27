export { getAudioContext } from './context';

export { type HapticType, triggerHaptic } from './haptics';

export {
	type AudioSyncOptions,
	initAudioSync,
	isHapticsEnabled,
	isSoundEnabled,
	setHapticsEnabled,
	setSoundEnabled,
} from './settings-bridge';
export {
	playDrop,
	playMedalChime,
	playPickup,
	playProgress,
	playRegression,
	playTap,
	playVictoryFanfare,
} from './sfx';
