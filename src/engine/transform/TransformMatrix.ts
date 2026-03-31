import { AutoEffectEnum } from "../types";

/**
 * 3D pose of the screen plane -- exact port of FocuSee's decompiled TransformMatrix.
 * All rotation values are in degrees. Fov default is 35.
 */
export class TransformMatrix {
	rotateX: number;
	rotateY: number;
	rotateZ: number;
	translateX: number;
	translateY: number;
	translateZ: number;
	fov: number;

	constructor(
		rotateX = 0,
		rotateY = 0,
		rotateZ = 0,
		translateX = 0,
		translateY = 0,
		translateZ = 0,
		fov = 35,
	) {
		this.rotateX = rotateX;
		this.rotateY = rotateY;
		this.rotateZ = rotateZ;
		this.translateX = translateX;
		this.translateY = translateY;
		this.translateZ = translateZ;
		this.fov = fov;
	}

	get isIdentity(): boolean {
		const eps = 0.0001;
		return (
			Math.abs(this.rotateX) < eps &&
			Math.abs(this.rotateY) < eps &&
			Math.abs(this.rotateZ) < eps &&
			Math.abs(this.translateX) < eps &&
			Math.abs(this.translateY) < eps &&
			Math.abs(this.translateZ) < eps
		);
	}

	static identity(): TransformMatrix {
		return new TransformMatrix(0, 0, 0, 0, 0, 0, 35);
	}

	/**
	 * The core auto-zoom 3D pose generator -- exact port of FocuSee's decompiled CreateAtPoint.
	 *
	 * Given a normalized cursor position [0,1] and an effect intensity,
	 * produces the appropriate 3D rotation for the screen plane.
	 *
	 * point.x/y are normalized screen coordinates where (0,0) is top-left, (1,1) is bottom-right.
	 */
	static createAtPoint(
		point: { x: number; y: number },
		effect: AutoEffectEnum,
	): TransformMatrix {
		let fov: number;
		let rotXMin: number;
		let rotXMax: number;
		let rotYLeft: number;
		let rotYRight: number;
		let rotZFactor: number;

		switch (effect) {
			case AutoEffectEnum.Weak:
				fov = 30;
				rotXMax = -18;
				rotXMin = -12;
				rotYLeft = 20;
				rotYRight = -20;
				rotZFactor = 0;
				break;
			case AutoEffectEnum.Strong:
				fov = 35;
				rotXMax = -20;
				rotXMin = -35;
				rotYLeft = 25;
				rotYRight = -25;
				rotZFactor = -6;
				break;
			default: // Normal
				fov = 30;
				rotXMax = -25;
				rotXMin = -30;
				rotYLeft = 20;
				rotYRight = -20;
				rotZFactor = -4;
				break;
		}

		const rotateX = rotXMin + point.y * (rotXMax - rotXMin);
		const rotateY = rotYLeft + point.x * (rotYRight - rotYLeft);
		const rotateZ = (point.x - 0.5) * 2.0 * point.y * rotZFactor;

		return new TransformMatrix(rotateX, rotateY, rotateZ, 0, 0, 0, fov);
	}

	clone(): TransformMatrix {
		return new TransformMatrix(
			this.rotateX,
			this.rotateY,
			this.rotateZ,
			this.translateX,
			this.translateY,
			this.translateZ,
			this.fov,
		);
	}
}

/**
 * 9 tilt presets matching FocuSee's preset grid.
 * Each is a predefined TransformMatrix for a common viewing angle.
 */
export const TILT_PRESETS: Record<string, TransformMatrix> = {
	front: TransformMatrix.identity(),
	left: new TransformMatrix(-20, 25, 0, 0, 0, 0, 30),
	right: new TransformMatrix(-20, -25, 0, 0, 0, 0, 30),
	"left-diagonal": new TransformMatrix(-25, 20, -3, 0, 0, 0, 30),
	"right-diagonal": new TransformMatrix(-25, -20, 3, 0, 0, 0, 30),
	"left-top": new TransformMatrix(-30, 15, -2, 0, 0, 0, 32),
	"right-top": new TransformMatrix(-30, -15, 2, 0, 0, 0, 32),
	"top-view": new TransformMatrix(-35, 0, 0, 0, 0, 0, 35),
	"bottom-view": new TransformMatrix(-10, 0, 0, 0, 0, 0, 28),
};
