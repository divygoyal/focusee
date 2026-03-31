import {
	LAYOUT_TRANSITION_IN_DURATION,
	LAYOUT_TRANSITION_OUT_DURATION,
	DISMISS_BLUR_AMOUNT,
} from "./types";

/**
 * Cubic ease-out -- exact match of FocuSee's decompiled AnimationTimingFunction.EaseOut.
 * Used for layout transitions (entering zoom clips).
 */
export function easeOutCubic(t: number): number {
	const x = Math.max(0, Math.min(1, t));
	return 1 - Math.pow(1 - x, 3);
}

/**
 * Cubic ease-in-out -- exact match of FocuSee's decompiled AnimationTimingFunction.EaseInEaseOut.
 */
export function easeInOutCubic(t: number): number {
	const x = Math.max(0, Math.min(1, t));
	return x < 0.5
		? 4 * x * x * x
		: 0.5 + 0.5 * (1 + Math.pow(2 * x - 2, 3));
}

/**
 * Compute layout transition progress for a given time relative to a clip boundary.
 *
 * @param timeSinceEdge - seconds since clip start (positive for entering, positive from clip end for exiting)
 * @param entering - true for zoom-in transition, false for zoom-out
 * @returns progress value 0-1
 */
export function computeLayoutTransitionProgress(
	timeSinceEdge: number,
	entering: boolean,
): number {
	const duration = entering
		? LAYOUT_TRANSITION_IN_DURATION
		: LAYOUT_TRANSITION_OUT_DURATION;

	if (timeSinceEdge < 0) return entering ? 0 : 1;
	if (timeSinceEdge >= duration) return entering ? 1 : 0;

	const t = timeSinceEdge / duration;
	const eased = easeOutCubic(t);
	return entering ? eased : 1 - eased;
}

/**
 * Compute blur amount during layout transition.
 */
export function computeTransitionBlur(progress: number): number {
	const mid = 0.5;
	const distFromMid = Math.abs(progress - mid);
	const blurProgress = 1 - distFromMid * 2;
	return Math.max(0, blurProgress) * DISMISS_BLUR_AMOUNT;
}
