export const DT = 0.016;

export enum AnimationLevel {
	None = "none",
	Slow = "slow",
	Mellow = "mellow",
	Quick = "quick",
	Rapid = "rapid",
}

export enum AutoEffectEnum {
	Weak = 0,
	Strong = 1,
	Normal = 2,
}

export enum ZoomType {
	None = 0,
	D2 = 1,
	D3 = 2,
}

export interface SpringConfig {
	tension: number;
	friction: number;
	mass: number;
}

export const CURSOR_SPRING_PRESETS: Record<AnimationLevel, SpringConfig> = {
	[AnimationLevel.None]: { tension: 470, friction: 70, mass: 3 },
	[AnimationLevel.Slow]: { tension: 170, friction: 50, mass: 3 },
	[AnimationLevel.Mellow]: { tension: 470, friction: 70, mass: 3 },
	[AnimationLevel.Quick]: { tension: 340, friction: 60, mass: 3 },
	[AnimationLevel.Rapid]: { tension: 530, friction: 40, mass: 1 },
};

export const ZOOM_SPRING_PRESETS: Record<AnimationLevel, SpringConfig> = {
	[AnimationLevel.None]: { tension: 170, friction: 50, mass: 3 },
	[AnimationLevel.Slow]: { tension: 170, friction: 50, mass: 3 },
	[AnimationLevel.Mellow]: { tension: 470, friction: 70, mass: 3 },
	[AnimationLevel.Quick]: { tension: 340, friction: 60, mass: 1 },
	[AnimationLevel.Rapid]: { tension: 530, friction: 40, mass: 1 },
};

export const DEFAULT_CURSOR_LEVEL = AnimationLevel.Mellow;
export const DEFAULT_ZOOM_LEVEL = AnimationLevel.Slow;

export const SCREEN_PAN_BLUR_MULTIPLIER = 0.0141;
export const VIEWPORT_BLUR_MULTIPLIER = 0.0009251;
export const CURSOR_BLUR_MULTIPLIER = 1.550556e-7;

export const AUTO_ZOOM_LEAD_TIME = 0.32;
export const AUTO_ZOOM_MIN_DURATION = 1.266;
export const AUTO_ZOOM_MERGE_GAP = 2.6;
export const AUTO_ZOOM_TAIL_BUFFER = 1.0;
export const AUTO_ZOOM_DEFAULT_SCALE = 2.0;

export const CLICK_BOUNCE_DISTANCE_THRESHOLD = 200.0;
export const CLICK_BOUNCE_SCALE_MIN = 0.8;
export const CLICK_BOUNCE_SCALE_MAX = 1.0;
export const CLICK_BOUNCE_EXPONENT = 7.0;

export const IDLE_VELOCITY_THRESHOLD = 1.0;

export const LAYOUT_TRANSITION_IN_DURATION = 0.4;
export const LAYOUT_TRANSITION_OUT_DURATION = 0.3;
export const DISMISS_BLUR_AMOUNT = 0.04;

export interface ZoomClip {
	begin: number;
	end: number;
	duration: number;
	zoomValue: number;
	zoomType: ZoomType;
	autoEffect: AutoEffectEnum;
	focus?: { x: number; y: number };
}

export interface CursorFrame {
	x: number;
	y: number;
	timeMs: number;
	isClick: boolean;
}

export interface MotionConfig {
	cursorSpring: SpringConfig;
	zoomSpring: SpringConfig;
	cursorLevel: AnimationLevel;
	zoomLevel: AnimationLevel;
	backgroundZoom: number;
	motionBlurEnabled: boolean;
}

export function getDefaultMotionConfig(): MotionConfig {
	return {
		cursorSpring: { ...CURSOR_SPRING_PRESETS[DEFAULT_CURSOR_LEVEL] },
		zoomSpring: { ...ZOOM_SPRING_PRESETS[DEFAULT_ZOOM_LEVEL] },
		cursorLevel: DEFAULT_CURSOR_LEVEL,
		zoomLevel: DEFAULT_ZOOM_LEVEL,
		backgroundZoom: 0,
		motionBlurEnabled: true,
	};
}
