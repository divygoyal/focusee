import type { TransformMatrix } from "../transform/TransformMatrix";
import type { SpringAnimation } from "./SpringAnimation";
import { SpringValue } from "./SpringValue";

/**
 * 7-channel spring-animated 3D pose -- exact port of FocuSee's decompiled SpringTransform.
 * Each channel (rotateX/Y/Z, translateX/Y/Z, fov) is an independent SpringValue.
 */
export class SpringTransform {
	readonly rotateX: SpringValue;
	readonly rotateY: SpringValue;
	readonly rotateZ: SpringValue;
	readonly translateX: SpringValue;
	readonly translateY: SpringValue;
	readonly translateZ: SpringValue;
	readonly fov: SpringValue;

	constructor(initial?: TransformMatrix) {
		this.rotateX = new SpringValue(initial?.rotateX ?? 0);
		this.rotateY = new SpringValue(initial?.rotateY ?? 0);
		this.rotateZ = new SpringValue(initial?.rotateZ ?? 0);
		this.translateX = new SpringValue(initial?.translateX ?? 0);
		this.translateY = new SpringValue(initial?.translateY ?? 0);
		this.translateZ = new SpringValue(initial?.translateZ ?? 0);
		this.fov = new SpringValue(initial?.fov ?? 35);
	}

	step(target: TransformMatrix, deltaTime: number, animation: SpringAnimation): void {
		const { tension, friction, mass } = animation;
		this.rotateX.step(target.rotateX, deltaTime, tension, friction, mass);
		this.rotateY.step(target.rotateY, deltaTime, tension, friction, mass);
		this.rotateZ.step(target.rotateZ, deltaTime, tension, friction, mass);
		this.translateX.step(target.translateX, deltaTime, tension, friction, mass);
		this.translateY.step(target.translateY, deltaTime, tension, friction, mass);
		this.translateZ.step(target.translateZ, deltaTime, tension, friction, mass);
		this.fov.step(target.fov, deltaTime, tension, friction, mass);
	}

	get currentValues(): {
		rotateX: number;
		rotateY: number;
		rotateZ: number;
		translateX: number;
		translateY: number;
		translateZ: number;
		fov: number;
	} {
		return {
			rotateX: this.rotateX.value,
			rotateY: this.rotateY.value,
			rotateZ: this.rotateZ.value,
			translateX: this.translateX.value,
			translateY: this.translateY.value,
			translateZ: this.translateZ.value,
			fov: this.fov.value,
		};
	}

	resetTo(target: TransformMatrix): void {
		this.rotateX.reset(target.rotateX);
		this.rotateY.reset(target.rotateY);
		this.rotateZ.reset(target.rotateZ);
		this.translateX.reset(target.translateX);
		this.translateY.reset(target.translateY);
		this.translateZ.reset(target.translateZ);
		this.fov.reset(target.fov);
	}
}
