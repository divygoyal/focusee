import { computeClickBounceScale } from "./ClickBounce";
import { CursorSpring, ViewportSpring } from "./CursorPipeline";
import { SpringAnimation } from "./spring/SpringAnimation";
import { SpringTransform } from "./spring/SpringTransform";
import { SpringValue } from "./spring/SpringValue";
import { AnimationInfo } from "./transform/AnimationInfo";
import { TransformMatrix } from "./transform/TransformMatrix";
import {
	AutoEffectEnum,
	type CursorFrame,
	DT,
	type MotionConfig,
	SCREEN_PAN_BLUR_MULTIPLIER,
	VIEWPORT_BLUR_MULTIPLIER,
	type ZoomClip,
	ZoomType,
	getDefaultMotionConfig,
} from "./types";


interface PrepareOptions {
	cursorFrames: CursorFrame[];
	zoomClips: ZoomClip[];
	screenWidth: number;
	screenHeight: number;
	totalFrames: number;
	fps: number;
	motionConfig?: MotionConfig;
}

/**
 * Main animation orchestrator -- mirrors FocuSee's exact execution order (fOxQkwVJVpr).
 *
 * Execution order per frame:
 *   1. Cursor Position Spring
 *   2. Click Bounce Detection
 *   3. Viewport Zoom Spring (spring-animate zoom scale)
 *   4. Screen Scale Spring (only if background zoom != 0)
 *   5. Viewport Position Spring + 3D Transform Spring
 *   6. Keyboard Shortcut Processing
 *   7. Output AnimationInfo
 */
export class AnimationManager {
	private config: MotionConfig;

	constructor(config?: MotionConfig) {
		this.config = config ?? getDefaultMotionConfig();
	}

	/**
	 * Pre-compute all AnimationInfo frames for the entire recording.
	 * Called before export or when loading a project for preview.
	 */
	prepare(options: PrepareOptions): AnimationInfo[] {
		const {
			cursorFrames,
			zoomClips,
			screenWidth: rawWidth,
			screenHeight: rawHeight,
			totalFrames,
			fps,
		} = options;
		const screenWidth = Math.max(1, rawWidth);
		const screenHeight = Math.max(1, rawHeight);
		const config = options.motionConfig ?? this.config;
		const results: AnimationInfo[] = new Array(totalFrames);

		if (totalFrames === 0) return results;

		if (cursorFrames.length === 0) {
			for (let i = 0; i < totalFrames; i++) {
				results[i] = new AnimationInfo();
			}
			return results;
		}

		const cursorSpring = new CursorSpring(
			cursorFrames[0].x / screenWidth,
			cursorFrames[0].y / screenHeight,
			config.cursorSpring,
		);

		const viewportSpring = new ViewportSpring(config.zoomSpring);

		const zoomScaleSpring = new SpringValue(1.0);
		const screenScaleSpring = new SpringValue(
			config.backgroundZoom === 0 ? 1.0 : config.backgroundZoom,
		);

		const transform3DSpring = new SpringTransform(TransformMatrix.identity());
		const transformAnimation = new SpringAnimation(config.zoomSpring).regulared();

		let currentTransformTarget = TransformMatrix.identity();

		const frameDurationMs = 1000 / fps;
		const stepsPerFrame = Math.max(1, Math.round(frameDurationMs / (DT * 1000)));

		const clickTimesMs = cursorFrames
			.filter((f) => f.isClick)
			.map((f) => f.timeMs)
			.sort((a, b) => a - b);

		for (let frameIdx = 0; frameIdx < totalFrames; frameIdx++) {
			const info = new AnimationInfo();
			const timeMs = frameIdx * frameDurationMs;

			const cursorIdx = findCursorFrameIndex(cursorFrames, timeMs);
			const cursor = cursorFrames[cursorIdx];
			const prevCursor = cursorIdx > 0 ? cursorFrames[cursorIdx - 1] : cursor;

			const normX = cursor.x / screenWidth;
			const normY = cursor.y / screenHeight;
			const prevNormX = prevCursor.x / screenWidth;
			const prevNormY = prevCursor.y / screenHeight;

			// --- Step 1: Cursor Position Spring ---
			const cursorResult = cursorSpring.step(
				normX,
				normY,
				prevNormX,
				prevNormY,
				prevCursor.timeMs,
				cursor.timeMs,
				stepsPerFrame,
			);
			info.springPositionX = cursorResult.springX;
			info.springPositionY = cursorResult.springY;
			info.moveVelocity = cursorResult.moveVelocity;
			info.moveBlurRadians = cursorResult.moveBlurRadians;
			info.idleDuration = cursorResult.idleDuration;

			// --- Step 2: Click Bounce Detection ---
			info.cursorClickScale = computeClickBounceForFrame(clickTimesMs, frameIdx, frameDurationMs);

			// --- Step 3: Viewport Zoom Spring ---
			const activeClip = findActiveZoomClip(zoomClips, timeMs / 1000);
			const zoomTarget = activeClip ? activeClip.zoomValue : 1.0;
			const { tension: zt, friction: zf, mass: zm } = config.zoomSpring;
			for (let s = 0; s < stepsPerFrame; s++) {
				zoomScaleSpring.step(zoomTarget, DT, zt, zf, zm);
			}
			const currentZoom = Math.max(zoomScaleSpring.value, 0.0);
			info.screenZoomBlur = Math.abs(zoomScaleSpring.velocity) * SCREEN_PAN_BLUR_MULTIPLIER;

			// --- Step 4: Screen Scale Spring (only if background zoom is set) ---
			if (config.backgroundZoom !== 0) {
				const scaleTarget = activeClip ? 1.0 : config.backgroundZoom;
				for (let s = 0; s < stepsPerFrame; s++) {
					screenScaleSpring.step(scaleTarget, DT, zt, zf, zm);
				}
				info.screenScale = Math.max(screenScaleSpring.value, 0.0);
			} else {
				info.screenScale = currentZoom;
			}

			// --- Step 5: Viewport Position Spring + 3D Transform Spring ---
			const zoomType = activeClip?.zoomType ?? ZoomType.None;
			const autoEffect = activeClip?.autoEffect ?? AutoEffectEnum.Normal;

			const viewportResult = viewportSpring.step(
				cursorResult.springX,
				cursorResult.springY,
				screenWidth,
				screenHeight,
				currentZoom,
				zoomType,
				autoEffect,
				stepsPerFrame,
			);

			info.screenAnchorPoint = { x: viewportResult.anchorX, y: viewportResult.anchorY };

			const viewVelMag = Math.sqrt(
				viewportResult.velocityX * viewportResult.velocityX +
				viewportResult.velocityY * viewportResult.velocityY,
			);
			info.translateVelocity = viewVelMag * VIEWPORT_BLUR_MULTIPLIER;
			info.translateBlurRadians = Math.atan2(
				viewportResult.velocityY,
				viewportResult.velocityX,
			);

			if (viewportResult.newTransform3D) {
				currentTransformTarget = viewportResult.newTransform3D;
			} else if (zoomType === ZoomType.D3 && activeClip?.focus && currentTransformTarget.isIdentity) {
				currentTransformTarget = TransformMatrix.createAtPoint(activeClip.focus, autoEffect);
			}

			if (zoomType === ZoomType.D3 && activeClip) {
				for (let s = 0; s < stepsPerFrame; s++) {
					transform3DSpring.step(currentTransformTarget, DT, transformAnimation);
				}
				const vals = transform3DSpring.currentValues;
				info.transform3DInfo = new TransformMatrix(
					vals.rotateX,
					vals.rotateY,
					vals.rotateZ,
					vals.translateX,
					vals.translateY,
					vals.translateZ,
					vals.fov,
				);
			} else if (!activeClip || zoomType !== ZoomType.D3) {
				for (let s = 0; s < stepsPerFrame; s++) {
					transform3DSpring.step(TransformMatrix.identity(), DT, transformAnimation);
				}
				const vals = transform3DSpring.currentValues;
				info.transform3DInfo = new TransformMatrix(
					vals.rotateX,
					vals.rotateY,
					vals.rotateZ,
					vals.translateX,
					vals.translateY,
					vals.translateZ,
					vals.fov,
				);
			}

			// --- Step 6: Keyboard Shortcut Processing (placeholder) ---
			// Will be implemented in Phase 6

			results[frameIdx] = info;
		}

		return results;
	}
}

function findCursorFrameIndex(frames: CursorFrame[], timeMs: number): number {
	let lo = 0;
	let hi = frames.length - 1;
	while (lo < hi) {
		const mid = (lo + hi + 1) >>> 1;
		if (frames[mid].timeMs <= timeMs) {
			lo = mid;
		} else {
			hi = mid - 1;
		}
	}
	return lo;
}

function findActiveZoomClip(clips: ZoomClip[], timeSec: number): ZoomClip | null {
	let best: ZoomClip | null = null;
	for (const clip of clips) {
		if (timeSec >= clip.begin && timeSec <= clip.end) {
			if (!best || clip.begin > best.begin) {
				best = clip;
			}
		}
	}
	return best;
}

function computeClickBounceForFrame(
	clickTimesMs: number[],
	frameIdx: number,
	frameDurationMs: number,
): number {
	if (clickTimesMs.length === 0) return 1.0;

	const frameTimeMs = frameIdx * frameDurationMs;

	let lo = 0;
	let hi = clickTimesMs.length - 1;
	while (lo < hi) {
		const mid = (lo + hi + 1) >>> 1;
		if (clickTimesMs[mid] <= frameTimeMs) {
			lo = mid;
		} else {
			hi = mid - 1;
		}
	}

	let minDistance = Math.abs(clickTimesMs[lo] - frameTimeMs);
	if (lo + 1 < clickTimesMs.length) {
		minDistance = Math.min(minDistance, Math.abs(clickTimesMs[lo + 1] - frameTimeMs));
	}

	return computeClickBounceScale(minDistance);
}
