// Studio 星门资产负责门框、节奏灯、导引线、星空面板和 Portal 命中区。
// 星门材质强度、星点尺寸和穿门状态仍由 StudioRoom 的更新循环驱动。
import * as THREE from "three";
import type { StudioPropKit } from "./studio-prop-kit";

export interface StudioPortalParts {
  readonly portalPanel: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshStandardMaterial>;
  readonly portalStars: THREE.PointsMaterial;
}

export function createStudioPortalDoor(
  kit: StudioPropKit,
  materials: {
    readonly portalMaterial: THREE.MeshStandardMaterial;
    readonly portalGuideMaterial: THREE.MeshStandardMaterial;
  },
): StudioPortalParts {
  const frame = kit.material({ color: 0x111418, roughness: 0.42, metalness: 0.3 });
  for (const z of [2.18, 4.32]) {
    kit.roundedBox(kit.scene, [0.24, 4.2, 0.18], [5.78, 2.1, z], frame, 0.07);
    kit.roundedBox(kit.scene, [0.27, 3.86, 0.045], [5.63, 2.1, z], materials.portalGuideMaterial, 0.018);
  }
  for (const y of [0.08, 4.12]) {
    kit.roundedBox(kit.scene, [0.24, 0.18, 2.32], [5.78, y, 3.25], frame, 0.07);
  }
  // 固定 HUD 被移除后，门框节奏灯、控制面板与地面导引共同承担入口提示。
  for (const z of [2.27, 4.23]) {
    for (let index = 0; index < 7; index += 1) {
      kit.roundedBox(kit.scene, [0.09, 0.31, 0.075], [5.58, 0.58 + index * 0.5, z], materials.portalGuideMaterial, 0.018);
    }
  }
  kit.roundedBox(kit.scene, [0.56, 0.09, 2.22], [5.57, 0.045, 3.25], frame, 0.025);
  kit.roundedBox(kit.scene, [0.61, 0.018, 1.94], [5.55, 0.098, 3.25], materials.portalGuideMaterial, 0.008);
  for (const z of [2.82, 3.25, 3.68]) {
    kit.roundedBox(kit.scene, [1.72, 0.018, 0.035], [4.55, 0.012, z], materials.portalGuideMaterial, 0.008);
  }
  kit.roundedBox(kit.scene, [0.1, 0.62, 0.42], [5.6, 1.18, 1.78], frame, 0.035);
  for (let index = 0; index < 3; index += 1) {
    kit.roundedBox(kit.scene, [0.03, 0.065, 0.23], [5.54, 1.36 - index * 0.16, 1.78], materials.portalGuideMaterial, 0.012);
  }
  const portalPanel = new THREE.Mesh(new THREE.PlaneGeometry(1.74, 3.55), materials.portalMaterial);
  portalPanel.position.set(5.64, 2.1, 3.25);
  portalPanel.rotation.y = -Math.PI / 2;
  kit.scene.add(portalPanel);

  const starGeometry = new THREE.BufferGeometry();
  const starPositions: number[] = [];
  for (let index = 0; index < 42; index += 1) {
    starPositions.push(5.61, 0.42 + ((index * 47) % 320) / 100, 2.47 + ((index * 73) % 158) / 100);
  }
  starGeometry.setAttribute("position", new THREE.Float32BufferAttribute(starPositions, 3));
  const portalStars = new THREE.PointsMaterial({
    color: 0xe7fbff,
    size: 0.045,
    transparent: true,
    opacity: 0.86,
    depthWrite: false,
    sizeAttenuation: true,
  });
  kit.trackMaterial(portalStars);
  const stars = new THREE.Points(starGeometry, portalStars);
  stars.userData.noShadow = true;
  kit.scene.add(stars);
  kit.addHitTarget("portal", [0.44, 4.1, 2.2], [5.52, 2.1, 3.25]);
  return { portalPanel, portalStars };
}
