import * as THREE from "three";
import type { RendererHost } from "./contracts";

export class ThreeRendererHost implements RendererHost {
  readonly renderer: THREE.WebGLRenderer;
  readonly isMobile: boolean;

  constructor(canvas: HTMLCanvasElement) {
    this.isMobile = window.matchMedia("(max-width: 720px)").matches;
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: !this.isMobile,
      alpha: false,
      powerPreference: "high-performance",
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.resize();
  }

  resize(): void {
    this.renderer.setPixelRatio(
      Math.min(
        window.devicePixelRatio,
        window.innerWidth <= 720 ? 1.25 : 1.6,
      ),
    );
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  }

  dispose(): void {
    this.renderer.dispose();
  }
}
