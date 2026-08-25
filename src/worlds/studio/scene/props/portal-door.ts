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
  const root = new THREE.Group();
  root.position.set(-5.82, 0, 3.25);
  root.scale.x = -1;
  kit.scene.add(root);
  const frame = kit.material({ color: 0x293236, roughness: 0.34, metalness: 0.46 });
  const reveal = kit.material({ color: 0x768488, roughness: 0.3, metalness: 0.68 });

  // 门套镜像贴着左墙内表面，薄型双层结构避免侧视时像一块斜靠的显示屏。
  for (const z of [-1.02, 1.02]) {
    kit.roundedBox(root, [0.14, 4.08, 0.16], [0, 2.08, z], frame, 0.045);
    kit.roundedBox(root, [0.045, 3.74, 0.075], [-0.09, 2.08, z * 0.88], reveal, 0.018);
    kit.roundedBox(root, [0.035, 3.54, 0.04], [-0.12, 2.08, z * 0.82], materials.portalGuideMaterial, 0.012);
  }
  for (const y of [0.08, 4.08]) {
    kit.roundedBox(root, [0.14, 0.16, 2.18], [0, y, 0], frame, 0.045);
  }
  kit.roundedBox(root, [0.1, 0.1, 1.86], [-0.08, 3.92, 0], reveal, 0.028);

  // 分段节奏灯、控制面板与地面导引共同承担入口提示。
  for (const z of [-0.88, 0.88]) {
    for (let index = 0; index < 7; index += 1) {
      kit.roundedBox(root, [0.035, 0.27, 0.055], [-0.14, 0.62 + index * 0.47, z], materials.portalGuideMaterial, 0.014);
    }
  }
  for (const z of [-0.42, 0, 0.42]) {
    kit.roundedBox(root, [0.055, 0.055, 0.22], [-0.15, 4.01, z], materials.portalGuideMaterial, 0.018);
  }
  kit.roundedBox(root, [0.42, 0.09, 2.08], [-0.2, 0.045, 0], frame, 0.025);
  kit.roundedBox(root, [0.45, 0.018, 1.78], [-0.22, 0.098, 0], materials.portalGuideMaterial, 0.008);
  for (const z of [-0.42, 0, 0.42]) {
    kit.roundedBox(kit.scene, [1.45, 0.018, 0.028], [-4.78, 0.012, 3.25 + z], materials.portalGuideMaterial, 0.008);
  }
  kit.roundedBox(root, [0.08, 0.64, 0.38], [-0.2, 1.2, -1.28], frame, 0.03);
  for (let index = 0; index < 3; index += 1) {
    kit.roundedBox(root, [0.025, 0.06, 0.2], [-0.25, 1.38 - index * 0.17, -1.28], materials.portalGuideMaterial, 0.01);
  }
  const portalPanel = new THREE.Mesh(new THREE.PlaneGeometry(1.74, 3.55), materials.portalMaterial);
  portalPanel.position.set(-0.075, 2.08, 0);
  portalPanel.rotation.y = -Math.PI / 2;
  root.add(portalPanel);

  const starGeometry = new THREE.BufferGeometry();
  const starPositions: number[] = [];
  for (let index = 0; index < 42; index += 1) {
    starPositions.push(-0.12, 0.42 + ((index * 47) % 320) / 100, -0.78 + ((index * 73) % 158) / 100);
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
  root.add(stars);
  kit.addHitTarget("portal-cosmic", [0.38, 4.02, 2.08], [-5.6, 2.08, 3.25]);
  return { portalPanel, portalStars };
}
