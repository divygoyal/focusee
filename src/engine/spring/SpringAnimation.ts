import type { SpringConfig } from "../types";

/**
 * Spring configuration -- exact port of FocuSee's decompiled SpringAnimation.
 * Stores tension, friction, mass and provides the regulared() normalization.
 */
export class SpringAnimation {
	tension: number;
	friction: number;
	mass: number;

	constructor(config: SpringConfig) {
		this.tension = config.tension;
		this.friction = config.friction;
		this.mass = config.mass;
	}

	/**
	 * FocuSee's Regulared() method: if friction/mass ratio exceeds 100,
	 * return a new config with mass adjusted to friction * 0.01.
	 */
	regulared(): SpringAnimation {
		const effectiveMass = this.mass > 0 ? this.mass : 1;
		if (this.friction / effectiveMass > 100) {
			return new SpringAnimation({
				tension: this.tension,
				friction: this.friction,
				mass: this.friction * 0.01,
			});
		}
		return this;
	}

	toConfig(): SpringConfig {
		return {
			tension: this.tension,
			friction: this.friction,
			mass: this.mass,
		};
	}

	static fromConfig(config: SpringConfig): SpringAnimation {
		return new SpringAnimation(config);
	}
}
