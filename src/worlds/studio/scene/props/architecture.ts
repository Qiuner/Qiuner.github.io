// Studio 建筑资产负责地板、墙面、地毯、窗户、百叶和基础装饰线。
// 它只创建静态空间骨架，不处理相机或交互状态。
import type * as THREE from "three";
import type { StudioPropKit } from "./studio-prop-kit";

export function createStudioArchitecture(
  kit: StudioPropKit,
  materials: {
    readonly floor: THREE.Material;
    readonly wall: THREE.Material;
    readonly fabricTexture: THREE.Texture;
  },
): void {
  kit.box(kit.scene, [12, 0.24, 10], [0, -0.12, 0], materials.floor);
  kit.box(kit.scene, [12, 6.2, 0.2], [0, 3.1, -5], materials.wall);
  kit.box(kit.scene, [0.2, 6.2, 10], [6, 3.1, 0], materials.wall);

  const trim = kit.material({ color: 0xf0ede4, roughness: 0.74 });
  kit.roundedBox(kit.scene, [12, 0.18, 0.12], [0, 0.09, -4.84], trim, 0.035);
  kit.roundedBox(kit.scene, [0.12, 0.18, 9.7], [5.84, 0.09, 0], trim, 0.035);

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
  kit.box(kit.scene, [2.38, 2.14, 0.035], [-4.2, 3.65, -4.82], glass);
  kit.roundedBox(kit.scene, [0.08, 2.14, 0.08], [-4.2, 3.65, -4.73], windowFrame, 0.025);
  kit.roundedBox(kit.scene, [2.38, 0.08, 0.08], [-4.2, 3.65, -4.73], windowFrame, 0.025);
  kit.roundedBox(kit.scene, [2.82, 0.16, 0.42], [-4.2, 2.43, -4.66], trim, 0.045);

  const blind = kit.material({ color: 0xe8e1d4, roughness: 0.88 });
  kit.cylinder(kit.scene, 0.095, 0.095, 2.72, [-4.2, 4.91, -4.65], blind, [0, 0, Math.PI / 2]);
  kit.roundedBox(kit.scene, [2.48, 0.42, 0.045], [-4.2, 4.57, -4.64], blind, 0.025);
}
