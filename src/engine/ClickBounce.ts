import {
	CLICK_BOUNCE_DISTANCE_THRESHOLD,
	CLICK_BOUNCE_EXPONENT,
	CLICK_BOUNCE_SCALE_MAX,
	CLICK_BOUNCE_SCALE_MIN,
} from "./types";

/**
 * Power-ease interpolation -- exact port of FocuSee's decompiled Y2SQpX8ZoRp.
 *
 * result = from + (to - from) * (1 - pow(max(0, 1 - t), exponent))
 *
 * This produces a curve that is very steep near t=1 (the click point),
 * concentrating the visual effect at the moment of click.
 */
export function powerEaseInterpolation(
	t: number,
	from: number,
	to: number,
	exponent: number,
): number {
	const clamped = Math.max(0, 1 - t);
	return from + (to - from) * (1 - Math.pow(clamped, exponent));
}

/**
 * Compute cursor click scale for a given frame.
 *
 * @param distanceMs - time distance in milliseconds from the click frame
 * @returns scale factor (1.0 = no effect, 0.8 = maximum shrink at click point)
 */
export function computeClickBounceScale(distanceMs: number): number {
	if (distanceMs > CLICK_BOUNCE_DISTANCE_THRESHOLD) {
		return CLICK_BOUNCE_SCALE_MAX;
	}

	const t = (CLICK_BOUNCE_DISTANCE_THRESHOLD - distanceMs) / CLICK_BOUNCE_DISTANCE_THRESHOLD;
	return powerEaseInterpolation(
		t,
		CLICK_BOUNCE_SCALE_MAX,
		CLICK_BOUNCE_SCALE_MIN,
		CLICK_BOUNCE_EXPONENT,
	);
}
