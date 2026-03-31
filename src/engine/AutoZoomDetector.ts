import {
	AUTO_ZOOM_DEFAULT_SCALE,
	AUTO_ZOOM_LEAD_TIME,
	AUTO_ZOOM_MERGE_GAP,
	AUTO_ZOOM_MIN_DURATION,
	AUTO_ZOOM_TAIL_BUFFER,
	AutoEffectEnum,
	type ZoomClip,
	ZoomType,
} from "./types";

export interface MouseClickEvent {
	unixTimeMs: number;
	x: number;
	y: number;
	isClick: boolean;
}

/**
 * Click-based auto-zoom clip detection -- exact port of FocuSee's decompiled APRQkiXfM8n.
 *
 * Groups mouse click events into zoom clips with:
 * - 320ms lead time before each click
 * - 1.266s minimum duration
 * - 2.6s merge gap (adjacent clicks within this window extend the clip)
 * - 1.0s tail buffer at recording end
 */
export function detectAutoZoomClips(
	mouseEvents: MouseClickEvent[],
	recordingStartMs: number,
	recordingDurationSec: number,
	screenWidth: number,
	screenHeight: number,
	zoomType: ZoomType,
	autoEffect: AutoEffectEnum = AutoEffectEnum.Normal,
): ZoomClip[] {
	const safeW = Math.max(1, screenWidth);
	const safeH = Math.max(1, screenHeight);
	const clicks = mouseEvents.filter((e) => e.isClick);
	if (clicks.length === 0) return [];

	const clips: ZoomClip[] = [];
	let i = 0;

	while (i < clicks.length) {
		const click = clicks[i];
		let beginTime = (click.unixTimeMs - recordingStartMs) * 0.001 - AUTO_ZOOM_LEAD_TIME;
		if (beginTime < 0) beginTime = 0;

		let endTime = beginTime + AUTO_ZOOM_MIN_DURATION;

		if (clips.length > 0) {
			const lastClip = clips[clips.length - 1];
			if (beginTime < lastClip.end) {
				const extendedEnd = Math.max(lastClip.end, beginTime + AUTO_ZOOM_MIN_DURATION);
				lastClip.end = extendedEnd;
				lastClip.duration = lastClip.end - lastClip.begin;
				i++;
				continue;
			}
		}

		let j = i + 1;
		while (j < clicks.length) {
			const nextClickTime =
				(clicks[j].unixTimeMs - recordingStartMs) * 0.001 - AUTO_ZOOM_LEAD_TIME;
			if (nextClickTime < endTime + AUTO_ZOOM_MERGE_GAP) {
				endTime = nextClickTime + AUTO_ZOOM_MIN_DURATION;
				j++;
			} else {
				break;
			}
		}

		const maxEnd = recordingDurationSec - AUTO_ZOOM_TAIL_BUFFER;
		if (endTime > maxEnd) endTime = maxEnd;
		if (endTime <= beginTime) {
			i = j;
			continue;
		}

		const focus = {
			x: click.x / safeW,
			y: click.y / safeH,
		};

		clips.push({
			begin: beginTime,
			end: endTime,
			duration: endTime - beginTime,
			zoomValue: AUTO_ZOOM_DEFAULT_SCALE,
			zoomType,
			autoEffect,
			focus,
		});

		i = j;
	}

	return clips;
}
