import * as THREE from "three";
import type { TransformMatrix } from "../engine/transform/TransformMatrix";

const DEG2RAD = Math.PI / 180;

/**
 * Three.js 3D scene that renders the screen recording as a perspective-projected plane.
 *
 * Mirrors FocuSee's D2dRender.dll + D2D1_3DTransform pipeline:
 * - PerspectiveCamera positioned so the plane fills the viewport at the current FOV
 * - Rotation applied to the PLANE MESH (not camera), matching FocuSee's approach
 * - Coordinate mapping: Direct2D (Y-down, left-handed) -> Three.js (Y-up, right-handed)
 *   requires negating X/Z rotations and Y translation
 * - Camera distance: (planeHeight/2) / tan(fov/2 * PI/180)
 *   matches FocuSee's native formula: depth = (canvasWidth/2) / tan(fov/2 * PI/180)
 */
export class Scene3D {
	private renderer: THREE.WebGLRenderer;
	private scene: THREE.Scene;
	private camera: THREE.PerspectiveCamera;
	private mesh: THREE.Mesh;
	private texture: THREE.Texture;
	private planeWidth: number;
	private planeHeight: number;
	private canvas: HTMLCanvasElement | OffscreenCanvas;
	private disposed = false;

	constructor(
		width: number,
		height: number,
		options?: { offscreen?: boolean; antialias?: boolean },
	) {
		this.planeWidth = width;
		this.planeHeight = height;

		const useOffscreen = options?.offscreen ?? false;
		const antialias = options?.antialias ?? true;

		if (useOffscreen && typeof OffscreenCanvas !== "undefined") {
			this.canvas = new OffscreenCanvas(width, height);
		} else {
			this.canvas = document.createElement("canvas");
			this.canvas.width = width;
			this.canvas.height = height;
		}

		this.renderer = new THREE.WebGLRenderer({
			canvas: this.canvas as HTMLCanvasElement,
			antialias,
			alpha: false,
			preserveDrawingBuffer: true,
			powerPreference: "high-performance",
		});
		this.renderer.setSize(width, height, false);
		this.renderer.outputColorSpace = THREE.SRGBColorSpace;

		this.scene = new THREE.Scene();
		this.scene.background = new THREE.Color(0x000000);

		const aspect = width / height;
		const defaultFov = 35;
		this.camera = new THREE.PerspectiveCamera(defaultFov, aspect, 0.1, 10000);
		this.updateCameraDistance(defaultFov);

		const geometry = new THREE.PlaneGeometry(width, height);
		this.texture = new THREE.Texture();
		this.texture.minFilter = THREE.LinearFilter;
		this.texture.magFilter = THREE.LinearFilter;
		this.texture.colorSpace = THREE.SRGBColorSpace;
		this.texture.generateMipmaps = false;

		const material = new THREE.MeshBasicMaterial({
			map: this.texture,
			side: THREE.FrontSide,
		});

		this.mesh = new THREE.Mesh(geometry, material);
		this.scene.add(this.mesh);
	}

	private updateCameraDistance(fovDeg: number): void {
		const fovRad = (fovDeg / 2) * DEG2RAD;
		const distance = (this.planeHeight / 2) / Math.tan(fovRad);
		this.camera.position.set(0, 0, distance);
		this.camera.fov = fovDeg;
		this.camera.updateProjectionMatrix();
	}

	/**
	 * Update the video frame texture from a canvas, video element, or ImageBitmap.
	 */
	updateTexture(source: TexImageSource): void {
		if (this.disposed) return;
		this.texture.image = source;
		this.texture.needsUpdate = true;
	}

	/**
	 * Apply a TransformMatrix (from the spring simulation) to the 3D scene.
	 * Handles the Direct2D -> Three.js coordinate system mapping.
	 */
	applyTransform(transform: TransformMatrix): void {
		if (this.disposed) return;

		if (transform.isIdentity) {
			this.mesh.rotation.set(0, 0, 0);
			this.mesh.position.set(0, 0, 0);
			this.updateCameraDistance(35);
			return;
		}

		// Coordinate mapping: Direct2D (left-handed, Y-down) -> Three.js (right-handed, Y-up)
		this.mesh.rotation.set(
			-transform.rotateX * DEG2RAD,
			transform.rotateY * DEG2RAD,
			-transform.rotateZ * DEG2RAD,
			"XYZ",
		);

		this.mesh.position.set(
			transform.translateX,
			-transform.translateY,
			transform.translateZ,
		);

		this.updateCameraDistance(transform.fov);
	}

	/**
	 * Render and return the result as pixel data.
	 */
	render(): void {
		if (this.disposed) return;
		this.renderer.render(this.scene, this.camera);
	}

	/**
	 * Read the rendered pixels into an RGBA Uint8Array.
	 */
	readPixels(): Uint8Array {
		const gl = this.renderer.getContext();
		const w = this.planeWidth;
		const h = this.planeHeight;
		const pixels = new Uint8Array(w * h * 4);
		gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
		return pixels;
	}

	/**
	 * Get the underlying canvas element for compositing.
	 */
	getCanvas(): HTMLCanvasElement | OffscreenCanvas {
		return this.canvas;
	}

	/**
	 * Resize the renderer and geometry.
	 */
	resize(width: number, height: number): void {
		if (this.disposed) return;
		this.planeWidth = width;
		this.planeHeight = height;

		this.renderer.setSize(width, height, false);
		this.camera.aspect = width / height;
		this.camera.updateProjectionMatrix();

		this.mesh.geometry.dispose();
		this.mesh.geometry = new THREE.PlaneGeometry(width, height);

		this.updateCameraDistance(this.camera.fov);
	}

	dispose(): void {
		if (this.disposed) return;
		this.disposed = true;
		this.texture.dispose();
		this.mesh.geometry.dispose();
		(this.mesh.material as THREE.MeshBasicMaterial).dispose();
		this.renderer.dispose();
	}
}
