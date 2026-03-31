import { TransformMatrix } from "./TransformMatrix";

/**
 * Per-frame computed animation state -- exact port of FocuSee's decompiled AnimationInfo.
 * Produced by the AnimationManager for each frame during export/preview.
 */
export class AnimationInfo {
	springPositionX = 0;
	springPositionY = 0;

	moveVelocity = 0;
	moveBlurRadians = 0;

	screenZoomBlur = 0;
	screenScale = 1.0;
	screenAnchorPoint = { x: 0.5, y: 0.5 };

	translateVelocity = 0;
	translateBlurRadians = 0;

	webcamScale = 1.0;
	cursorAccelerationX = 0;
	cursorClickScale = 1.0;

	idleDuration = 0;
	videoTransformDegree = 0;
	videoConstantDegree = 0;

	transform3DInfo: TransformMatrix = TransformMatrix.identity();

	subtitleIndex = -1;
	spotlightIndex = -1;
	mosaicIndex = -1;
	shortcutIndex = -1;
	shortcutBackOpacity = 0;
	shortcutZoomRatio = 0;

	clone(): AnimationInfo {
		const info = new AnimationInfo();
		info.springPositionX = this.springPositionX;
		info.springPositionY = this.springPositionY;
		info.moveVelocity = this.moveVelocity;
		info.moveBlurRadians = this.moveBlurRadians;
		info.screenZoomBlur = this.screenZoomBlur;
		info.screenScale = this.screenScale;
		info.screenAnchorPoint = { ...this.screenAnchorPoint };
		info.translateVelocity = this.translateVelocity;
		info.translateBlurRadians = this.translateBlurRadians;
		info.webcamScale = this.webcamScale;
		info.cursorAccelerationX = this.cursorAccelerationX;
		info.cursorClickScale = this.cursorClickScale;
		info.idleDuration = this.idleDuration;
		info.videoTransformDegree = this.videoTransformDegree;
		info.videoConstantDegree = this.videoConstantDegree;
		info.transform3DInfo = this.transform3DInfo.clone();
		info.subtitleIndex = this.subtitleIndex;
		info.spotlightIndex = this.spotlightIndex;
		info.mosaicIndex = this.mosaicIndex;
		info.shortcutIndex = this.shortcutIndex;
		info.shortcutBackOpacity = this.shortcutBackOpacity;
		info.shortcutZoomRatio = this.shortcutZoomRatio;
		return info;
	}
}
