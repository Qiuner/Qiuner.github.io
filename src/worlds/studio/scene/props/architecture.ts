// Studio 建筑资产负责地板、墙面、地毯、窗户、百叶和基础装饰线。
// 窗扇只暴露动画枢轴，开合节奏仍由 StudioRoom 统一驱动。
import * as THREE from "three";
import type { StudioPropKit } from "./studio-prop-kit";

export interface StudioArchitectureParts {
  readonly windowCasements: readonly [THREE.Group, THREE.Group];
}

export function createStudioArchitecture(
  kit: StudioPropKit,
  materials: {
    readonly floor: THREE.Material;
    readonly wall: THREE.Material;
    readonly fabricTexture: THREE.Texture;
  },
): StudioArchitectureParts {
  kit.box(kit.scene, [12, 0.24, 10], [0, -0.12, 0], materials.floor);
  kit.box(kit.scene, [12, 6.2, 0.2], [0, 3.1, -5], materials.wall);
  kit.box(kit.scene, [0.2, 6.2, 10], [-6, 3.1, 0], materials.wall);

  const trim = kit.material({ color: 0xf0ede4, roughness: 0.74 });
  kit.roundedBox(kit.scene, [12, 0.18, 0.12], [0, 0.09, -4.84], trim, 0.035);
  kit.roundedBox(kit.scene, [0.12, 0.18, 9.7], [-5.84, 0.09, 0], trim, 0.035);

  const rug = kit.material({
    color: 0x496b64,
    map: materials.fabricTexture,
    roughness: 0.98,
  });
  kit.roundedBox(kit.scene, [6.6, 0.055, 3.7], [0.1, 0.035, -0.2], rug, 0.12);

  const windowFrame = kit.material({ color: 0x202427, roughness: 0.35, metalness: 0.36 });
  const glass = kit.physicalMaterial({
    color: 0x9ec8dc,
    transparent: true,
    opacity: 0.72,
    roughness: 0.08,
    metalness: 0.05,
    clearcoat: 1,
  });
  kit.roundedBox(kit.scene, [2.62, 0.13, 0.14], [-4.2, 4.79, -4.78], windowFrame, 0.035);
  kit.roundedBox(kit.scene, [2.62, 0.13, 0.14], [-4.2, 2.51, -4.78], windowFrame, 0.035);
  kit.roundedBox(kit.scene, [0.13, 2.4, 0.14], [-5.45, 3.65, -4.78], windowFrame, 0.035);
  kit.roundedBox(kit.scene, [0.13, 2.4, 0.14], [-2.95, 3.65, -4.78], windowFrame, 0.035);
  const leftCasement = new THREE.Group();
  const rightCasement = new THREE.Group();
  leftCasement.position.set(-5.37, 3.65, -4.7);
  rightCasement.position.set(-3.03, 3.65, -4.7);
  kit.scene.add(leftCasement, rightCasement);
  for (const [casement, direction] of [
    [leftCasement, 1],
    [rightCasement, -1],
  ] as const) {
    const centerX = direction * 0.57;
    kit.box(casement, [1.12, 2.08, 0.035], [centerX, 0, 0], glass);
    for (const x of [0.04, 1.1]) {
      kit.roundedBox(casement, [0.07, 2.12, 0.075], [direction * x, 0, 0.05], windowFrame, 0.022);
    }
    for (const y of [-1.02, 0, 1.02]) {
      kit.roundedBox(casement, [1.12, 0.07, 0.075], [centerX, y, 0.05], windowFrame, 0.022);
    }
  }
  kit.roundedBox(kit.scene, [2.82, 0.16, 0.42], [-4.2, 2.43, -4.66], trim, 0.045);

  const latch = kit.material({ color: 0xb8bcc0, roughness: 0.24, metalness: 0.78 });
  kit.roundedBox(rightCasement, [0.09, 0.34, 0.08], [-0.08, -0.09, 0.14], latch, 0.025, [0, 0, -0.2]);
  kit.roundedBox(rightCasement, [0.22, 0.08, 0.08], [-0.17, 0.05, 0.14], latch, 0.025, [0, 0, -0.2]);

  const blind = kit.material({ color: 0xe8e1d4, roughness: 0.88 });
  kit.cylinder(kit.scene, 0.095, 0.095, 2.72, [-4.2, 4.91, -4.65], blind, [0, 0, Math.PI / 2]);
  kit.roundedBox(kit.scene, [2.48, 0.42, 0.045], [-4.2, 4.57, -4.64], blind, 0.025);
  const blindCord = kit.material({ color: 0x77766f, roughness: 0.76 });
  kit.tubeBetween(kit.scene, [-2.99, 4.76, -4.61], [-2.99, 3.3, -4.61], 0.012, blindCord);
  const cordHandle = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.012, 8, 24), blindCord);
  cordHandle.position.set(-2.99, 3.22, -4.61);
  kit.scene.add(cordHandle);
  return { windowCasements: [leftCasement, rightCasement] };
}
