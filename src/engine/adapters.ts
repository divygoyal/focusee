import type { CursorTelemetryPoint, ZoomRegion } from "@/components/video-editor/types";
import { ZOOM_DEPTH_SCALES } from "@/components/video-editor/types";
import { AnimationManager } from "./AnimationManager";
import type { AnimationInfo } from "./transform/AnimationInfo";
import type { CursorFrame, MotionConfig, ZoomClip } from "./types";
import { ZoomType } from "./types";

export function telemetryToCursorFrames(
	telemetry: CursorTelemetryPoint[],
	screenWidth: number,
	screenHeight: number,
): CursorFrame[] {
	return telemetry.map((pt) => ({
		x: pt.cx * screenWidth,
		y: pt.cy * screenHeight,
		timeMs: pt.timeMs,
		isClick: pt.isClick ?? false,
	}));
}

export function zoomRegionsToClips(regions: ZoomRegion[]): ZoomClip[] {
	return regions
		.filter((r) => r.zoomType === ZoomType.D3)
		.map((r) => ({
			begin: r.startMs / 1000,
			end: r.endMs / 1000,
			duration: (r.endMs - r.startMs) / 1000,
			zoomValue: ZOOM_DEPTH_SCALES[r.depth] ?? 2.0,
			zoomType: r.zoomType,
			autoEffect: r.autoEffect,
			focus: r.focus ? { x: r.focus.cx, y: r.focus.cy } : undefined,
		}));
}

export function precomputeAnimationFrames(
	telemetry: CursorTelemetryPoint[],
	zoomRegions: ZoomRegion[],
	screenWidth: number,
	screenHeight: number,
	totalFrames: number,
	fps: number,
	motionConfig?: MotionConfig,
): AnimationInfo[] {
	let cursorFrames: CursorFrame[];
	if (telemetry.length > 0) {
		cursorFrames = telemetryToCursorFrames(telemetry, screenWidth, screenHeight);
	} else {
		const frameDurationMs = 1000 / fps;
		cursorFrames = Array.from({ length: totalFrames }, (_, i) => ({
			x: screenWidth / 2,
			y: screenHeight / 2,
			timeMs: i * frameDurationMs,
			isClick: false,
		}));
		console.warn("[precomputeAnimationFrames] No cursor telemetry; using center-screen fallback for 3D transforms");
	}
	const zoomClips = zoomRegionsToClips(zoomRegions);

	const manager = new AnimationManager(motionConfig);
	return manager.prepare({
		cursorFrames,
		zoomClips,
		screenWidth,
		screenHeight,
		totalFrames,
		fps,
		motionConfig,
	});
}
