// Studio 纸稿门负责返回线稿世界的实体入口与命中区。
// Portal 注册、转场状态和材质动画仍由 Qiuner’s Room 与 StudioRoom 持有。
import * as THREE from "three";
import type { StudioPropKit } from "./studio-prop-kit";

export interface StudioDraftDoorParts {
  readonly portalPanel: THREE.Mesh;
}

export function createStudioDraftDoor(
  kit: StudioPropKit,
  materials: {
    readonly portalMaterial: THREE.MeshStandardMaterial;
    readonly portalGuideMaterial: THREE.MeshStandardMaterial;
  },
): StudioDraftDoorParts {
  const root = new THREE.Group();
  root.position.set(4.68, 0, -4.72);
  kit.scene.add(root);

  const frame = kit.physicalMaterial({
    color: 0xe9e7df,
    roughness: 0.3,
    clearcoat: 0.25,
    clearcoatRoughness: 0.36,
  });
  const graphite = kit.material({ color: 0x34393b, roughness: 0.56, metalness: 0.18 });
  const brass = kit.material({ color: 0xa88749, roughness: 0.26, metalness: 0.74 });

  kit.roundedBox(root, [2.02, 0.18, 0.24], [0, 3.72, 0], frame, 0.055);
  for (const x of [-0.94, 0.94]) {
    kit.roundedBox(root, [0.18, 3.62, 0.24], [x, 1.86, 0], frame, 0.055);
    for (let index = 0; index < 5; index += 1) {
      kit.cylinder(root, 0.035, 0.035, 0.035, [x, 0.48 + index * 0.68, 0.14], brass, [Math.PI / 2, 0, 0]);
    }
  }
  kit.roundedBox(root, [1.88, 0.12, 0.42], [0, 0.08, 0.08], graphite, 0.035);
  const portalPanel = kit.roundedBox(
    root,
    [1.66, 3.38, 0.08],
    [0, 1.82, 0.08],
    materials.portalMaterial,
    0.035,
  );

  // 结构线只停留在门页表面，像一张从二维图纸中立起来的施工稿。
  for (const x of [-0.55, 0, 0.55]) {
    kit.roundedBox(root, [0.018, 2.92, 0.025], [x, 1.86, 0.14], materials.portalGuideMaterial, 0.006);
  }
  for (const y of [0.72, 1.3, 1.88, 2.46, 3.04]) {
    kit.roundedBox(root, [1.42, 0.018, 0.025], [0, y, 0.14], materials.portalGuideMaterial, 0.006);
  }
  kit.tubeBetween(root, [-0.66, 0.42, 0.15], [0.66, 3.22, 0.15], 0.012, materials.portalGuideMaterial);
  kit.tubeBetween(root, [0.66, 0.42, 0.15], [-0.66, 3.22, 0.15], 0.012, materials.portalGuideMaterial);

  kit.cylinder(root, 0.13, 0.13, 0.06, [0.58, 1.72, 0.18], brass, [Math.PI / 2, 0, 0]);
  kit.tubeBetween(root, [0.58, 1.72, 0.22], [0.34, 1.72, 0.22], 0.035, brass);
  kit.roundedBox(root, [0.12, 0.42, 0.08], [0.58, 1.36, 0.18], graphite, 0.025);

  kit.addHitTarget("portal-linework", [2.1, 3.7, 0.5], [4.68, 1.86, -4.5]);
  return { portalPanel };
}
