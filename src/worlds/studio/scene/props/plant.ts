// Studio 植物资产负责盆栽、盆沿、茎线和叶片。
// 轻微摆动由 StudioRoom 持有 plant group 后统一驱动。
import * as THREE from "three";
import type { StudioPropKit } from "./studio-prop-kit";

export function createStudioPlant(
  kit: StudioPropKit,
  plant: THREE.Group,
): void {
  const pot = kit.material({ color: 0xa9543a, roughness: 0.68 });
  const rim = kit.material({ color: 0xc47351, roughness: 0.58 });
  const stemMaterial = kit.material({ color: 0x355d46, roughness: 0.8 });
  const leaf = kit.material({ color: 0x2e7257, roughness: 0.72, side: THREE.DoubleSide });
  kit.cylinder(kit.scene, 0.42, 0.3, 0.65, [4.85, 0.34, 3.55], pot);
  const potRim = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.055, 16, 48), rim);
  potRim.position.set(4.85, 0.65, 3.55);
  potRim.rotation.x = Math.PI / 2;
  kit.scene.add(potRim);
  plant.position.set(4.85, 0.62, 3.55);
  for (let index = 0; index < 8; index += 1) {
    const direction = (index - 3.5) * 0.13;
    const height = 1.05 + (index % 3) * 0.22;
    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(direction * 0.45, height * 0.58, Math.sin(index) * 0.12),
      new THREE.Vector3(direction, height, Math.sin(index * 1.7) * 0.2),
    );
    const stem = new THREE.Mesh(new THREE.TubeGeometry(curve, 16, 0.022, 8, false), stemMaterial);
    stem.userData.noShadow = true;
    plant.add(stem);
    const blade = new THREE.Mesh(new THREE.SphereGeometry(0.2, 24, 16), leaf);
    blade.scale.set(0.62, 1.75, 0.28);
    blade.position.copy(curve.getPoint(1));
    blade.rotation.z = -direction * 0.35;
    plant.add(blade);
  }
  kit.scene.add(plant);
}
