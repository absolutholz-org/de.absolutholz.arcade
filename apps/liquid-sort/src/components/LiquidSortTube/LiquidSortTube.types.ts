import type { Tube } from '../../engine/types.js';

export interface LiquidSortTubeProps {
	index: number;
	tube: Tube;
	capacity?: number;
	isSelected: boolean;
	isSourceCandidate: boolean;
	showPatterns: boolean;
	fluidAnimations: boolean;
	onSelect: (index: number) => void;
}
