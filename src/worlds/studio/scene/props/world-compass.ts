// Studio 世界罗盘负责通往群岛世界的机械触发物与命中区。
// 环体旋转、Portal 状态和跨世界请求仍由 StudioRoom 与外层 World 协调。
import * as THREE from "three";
import type { StudioPropKit } from "./studio-prop-kit";

export interface StudioWorldCompassParts {
  readonly rings: THREE.Group;
  readonly core: THREE.Mesh;
}

export function createStudioWorldCompass(
  kit: StudioPropKit,
  materials: {
    readonly portalMaterial: THREE.MeshStandardMaterial;
    readonly portalGuideMaterial: THREE.MeshStandardMaterial;
  },
): StudioWorldCompassParts {
  const root = new THREE.Group();
  root.position.set(-4.5, 0, 0.65);
  kit.scene.add(root);

  const darkMetal = kit.material({ color: 0x20282a, roughness: 0.28, metalness: 0.78 });
  const brass = kit.material({ color: 0xb28b43, roughness: 0.22, metalness: 0.82 });
  const inset = kit.material({ color: 0x173b43, roughness: 0.42, metalness: 0.3 });
  kit.cylinder(root, 0.62, 0.72, 0.16, [0, 0.08, 0], darkMetal);
  kit.cylinder(root, 0.5, 0.58, 0.12, [0, 0.2, 0], brass);
  kit.cylinder(root, 0.14, 0.18, 0.94, [0, 0.72, 0], darkMetal);
  kit.cylinder(root, 0.24, 0.2, 0.16, [0, 1.18, 0], brass);
  for (let index = 0; index < 8; index += 1) {
    const angle = (index / 8) * Math.PI * 2;
    const x = Math.sin(angle) * 0.5;
    const z = Math.cos(angle) * 0.5;
    kit.roundedBox(root, [0.055, 0.045, 0.16], [x, 0.25, z], materials.portalGuideMaterial, 0.015, [0, angle, 0]);
  }

  const rings = new THREE.Group();
  rings.position.y = 1.72;
  root.add(rings);
  const ringRotations: readonly (readonly [number, number, number])[] = [
    [Math.PI / 2, 0, 0],
    [0, 0, 0],
    [0, Math.PI / 2, Math.PI / 5],
  ];
  ringRotations.forEach((rotation, index) => {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.68 - index * 0.08, 0.035, 12, 72),
      index === 1 ? materials.portalGuideMaterial : brass,
    );
    ring.rotation.set(...rotation);
    rings.add(ring);
  });
  const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.28, 2), materials.portalMaterial);
  rings.add(core);
  kit.tubeBetween(rings, [0, -0.72, 0], [0, 0.72, 0], 0.025, brass);
  for (const direction of [-1, 1]) {
    kit.cylinder(rings, 0.075, 0.075, 0.08, [0, direction * 0.76, 0], darkMetal);
  }
  const needle = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.58, 4), inset);
  needle.rotation.z = -Math.PI / 2;
  needle.position.x = 0.14;
  rings.add(needle);
  kit.addHitTarget("portal-archipelago", [1.8, 2.5, 1.8], [-4.5, 1.3, 0.65]);
  return { rings, core };
}
