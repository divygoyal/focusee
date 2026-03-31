import { SpringValue } from "./spring/SpringValue";
import { TransformMatrix } from "./transform/TransformMatrix";
import {
	AutoEffectEnum,
	CURSOR_BLUR_MULTIPLIER,
	DT,
	IDLE_VELOCITY_THRESHOLD,
	type SpringConfig,
	ZoomType,
} from "./types";

/**
 * Viewport anchor computation -- exact port of FocuSee's decompiled kdiQlnEC9NV.
 *
 * Converts a normalized cursor position to a viewport anchor point,
 * ensuring the viewport stays within bounds.
 */
export function computeViewportAnchor(
	zoom: number,
	cursorPos: { x: number; y: number },
): { x: number; y: number } {
	if (zoom <= 1.0) return { ...cursorPos };

	const viewW = 1.0 / zoom;
	const anchorX = clamp01((zoom / (zoom - 1.0)) * (cursorPos.x - viewW / 2.0));
	const anchorY = clamp01((zoom / (zoom - 1.0)) * (cursorPos.y - viewW / 2.0));

	return { x: anchorX, y: anchorY };
}

function clamp01(v: number): number {
	return Math.max(0, Math.min(1, v));
}

export interface CursorPipelineResult {
	springX: number;
	springY: number;
	velocityX: number;
	velocityY: number;
	moveVelocity: number;
	moveBlurRadians: number;
	idleDuration: number;
}

/**
 * Cursor spring simulation -- exact port of FocuSee's decompiled I6UQlhj6ILq.
 *
 * Spring-smooths raw cursor positions, tracks velocity and idle time.
 */
export class CursorSpring {
	private springX: SpringValue;
	private springY: SpringValue;
	private idleDuration = 0;
	private config: SpringConfig;

	constructor(initialX: number, initialY: number, config: SpringConfig) {
		this.springX = new SpringValue(initialX);
		this.springY = new SpringValue(initialY);
		this.config = config;
	}

	step(rawX: number, rawY: number, prevRawX: number, prevRawY: number, prevTimeMs: number, curTimeMs: number, substeps = 1): CursorPipelineResult {
		const { tension, friction, mass } = this.config;

		for (let s = 0; s < substeps; s++) {
			this.springX.step(rawX, DT, tension, friction, mass);
			this.springY.step(rawY, DT, tension, friction, mass);
		}

		const deltaX = rawX - prevRawX;
		const deltaY = rawY - prevRawY;
		const deltaTime = (curTimeMs - prevTimeMs) / 1000;

		let rawVelocity = 0;
		if (deltaTime > 0) {
			rawVelocity = Math.sqrt(deltaX * deltaX + deltaY * deltaY) / deltaTime;
		}

		if (rawVelocity < IDLE_VELOCITY_THRESHOLD) {
			this.idleDuration += DT * substeps;
		} else {
			this.idleDuration = 0;
		}

		const velMag = Math.sqrt(
			this.springX.velocity * this.springX.velocity +
			this.springY.velocity * this.springY.velocity,
		);

		return {
			springX: this.springX.value,
			springY: this.springY.value,
			velocityX: this.springX.velocity,
			velocityY: this.springY.velocity,
			moveVelocity: velMag * CURSOR_BLUR_MULTIPLIER,
			moveBlurRadians: Math.atan2(deltaY, deltaX),
			idleDuration: this.idleDuration,
		};
	}

	reset(x: number, y: number): void {
		this.springX.reset(x);
		this.springY.reset(y);
		this.idleDuration = 0;
	}
}

/**
 * Viewport position spring with safe zone check.
 *
 * Mirrors FocuSee's AW3QlQxklGC: when the cursor drifts outside the viewport bounds,
 * a new anchor keyframe is created at the cursor bounding box midpoint.
 */
export class ViewportSpring {
	private springX: SpringValue;
	private springY: SpringValue;
	private lastAnchor = { x: 0.5, y: 0.5 };
	private cursorMinX = 0;
	private cursorMaxX = 0;
	private cursorMinY = 0;
	private cursorMaxY = 0;
	private config: SpringConfig;

	constructor(config: SpringConfig) {
		this.springX = new SpringValue(0.5);
		this.springY = new SpringValue(0.5);
		this.config = config;
	}

	/**
	 * Steps the viewport spring, performing safe zone checks.
	 * Returns the current viewport anchor and optional new 3D transform target.
	 */
	step(
		cursorNormX: number,
		cursorNormY: number,
		screenWidth: number,
		screenHeight: number,
		zoomValue: number,
		zoomType: ZoomType,
		autoEffect: AutoEffectEnum,
		substeps = 1,
	): {
		anchorX: number;
		anchorY: number;
		velocityX: number;
		velocityY: number;
		newTransform3D: TransformMatrix | null;
	} {
		const halfViewW = (screenWidth * (1 / Math.max(zoomValue, 1.01))) * 0.5;
		const halfViewH = (screenHeight * (1 / Math.max(zoomValue, 1.01))) * 0.5;

		const rawX = cursorNormX * screenWidth;
		const rawY = cursorNormY * screenHeight;

		this.cursorMinX = Math.min(this.cursorMinX, rawX);
		this.cursorMaxX = Math.max(this.cursorMaxX, rawX);
		this.cursorMinY = Math.min(this.cursorMinY, rawY);
		this.cursorMaxY = Math.max(this.cursorMaxY, rawY);

		const extentX = this.cursorMaxX - this.cursorMinX;
		const extentY = this.cursorMaxY - this.cursorMinY;
		const anchorPxX = this.lastAnchor.x * screenWidth;
		const anchorPxY = this.lastAnchor.y * screenHeight;

		let newTransform3D: TransformMatrix | null = null;
		const needsNewAnchor =
			Math.abs(rawX - anchorPxX) > halfViewW ||
			Math.abs(rawY - anchorPxY) > halfViewH ||
			extentX > halfViewW ||
			extentY > halfViewH;

		if (needsNewAnchor && zoomValue > 1.0) {
			const midX = (this.cursorMinX + this.cursorMaxX) / 2 / screenWidth;
			const midY = (this.cursorMinY + this.cursorMaxY) / 2 / screenHeight;
			const anchor = computeViewportAnchor(Math.max(1.01, zoomValue), { x: midX, y: midY });
			this.lastAnchor = anchor;

			this.cursorMinX = rawX;
			this.cursorMaxX = rawX;
			this.cursorMinY = rawY;
			this.cursorMaxY = rawY;

			if (zoomType === ZoomType.D3) {
				newTransform3D = TransformMatrix.createAtPoint(anchor, autoEffect);
			}
		}

		const { tension, friction, mass } = this.config;
		for (let s = 0; s < substeps; s++) {
			this.springX.step(this.lastAnchor.x, DT, tension, friction, mass);
			this.springY.step(this.lastAnchor.y, DT, tension, friction, mass);
		}

		return {
			anchorX: this.springX.value,
			anchorY: this.springY.value,
			velocityX: this.springX.velocity,
			velocityY: this.springY.velocity,
			newTransform3D,
		};
	}

	resetAnchor(normX: number, normY: number, screenWidth: number, screenHeight: number): void {
		this.lastAnchor = { x: normX, y: normY };
		this.springX.reset(normX);
		this.springY.reset(normY);
		const pxX = normX * screenWidth;
		const pxY = normY * screenHeight;
		this.cursorMinX = pxX;
		this.cursorMaxX = pxX;
		this.cursorMinY = pxY;
		this.cursorMaxY = pxY;
	}
}
