/**
 * Atomic spring solver -- exact port of FocuSee's decompiled SpringValue.Step().
 * Uses semi-implicit Euler integration (velocity updated first, then position).
 */
export class SpringValue {
	value = 0;
	velocity = 0;

	constructor(initialValue = 0) {
		this.value = initialValue;
	}

	step(
		target: number,
		deltaTime: number,
		tension: number,
		friction: number,
		mass: number,
	): void {
		const springForce = (target - this.value) * tension;
		const dampingForce = -this.velocity * friction;
		const effectiveMass = mass > 0 ? mass : 1;
		const acceleration = (springForce + dampingForce) / effectiveMass;
		this.velocity += acceleration * deltaTime;
		this.value += this.velocity * deltaTime;
	}

	reset(value: number, velocity = 0): void {
		this.value = value;
		this.velocity = velocity;
	}

	isAtRest(target: number): boolean {
		return Math.abs(this.velocity) < 0.001 && Math.abs(this.value - target) < 0.0001;
	}
}
