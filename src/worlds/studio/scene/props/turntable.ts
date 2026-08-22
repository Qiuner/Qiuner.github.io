// Studio 唱机资产负责唱机底座、黑胶唱片、唱臂和控制命中区。
// 黑胶旋转状态由 StudioRoom 持有，资产只填充传入的 record group。
import * as THREE from "three";
import type { StudioPropKit } from "./studio-prop-kit";

export function createStudioTurntable(
  kit: StudioPropKit,
  record: THREE.Group,
): void {
  const dark = kit.material({ color: 0x17191c, roughness: 0.34, metalness: 0.22 });
  const metal = kit.material({ color: 0xa7adb0, roughness: 0.18, metalness: 0.9 });
  const vinyl = kit.material({ color: 0x0b0c0e, roughness: 0.16, metalness: 0.08 });
  kit.roundedBox(kit.scene, [1.68, 0.22, 1.18], [2.05, 1.74, -3.2], dark, 0.08);
  for (const x of [1.42, 2.68]) {
    for (const z of [-3.6, -2.8]) {
      kit.cylinder(kit.scene, 0.06, 0.07, 0.07, [x, 1.59, z], dark);
    }
  }
  kit.cylinder(kit.scene, 0.53, 0.53, 0.055, [2.02, 1.89, -3.2], metal);
  record.position.set(2.02, 1.83, -3.2);
  kit.cylinder(record, 0.48, 0.48, 0.035, [0, 0.1, 0], vinyl);
  kit.cylinder(record, 0.1, 0.1, 0.04, [0, 0.13, 0], kit.material({ color: 0xd94b55, roughness: 0.48 }));
  for (const radius of [0.2, 0.29, 0.38, 0.45]) {
    const groove = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.004, 8, 64), metal);
    groove.rotation.x = Math.PI / 2;
    groove.position.y = 0.125;
    record.add(groove);
  }
  kit.scene.add(record);
  kit.cylinder(kit.scene, 0.12, 0.14, 0.13, [2.62, 1.9, -3.53], metal);
  kit.cylinder(kit.scene, 0.2, 0.2, 0.08, [2.62, 1.93, -3.53], dark);
  kit.tubeBetween(kit.scene, [2.62, 1.98, -3.53], [2.37, 2.0, -3.02], 0.025, metal);
  kit.tubeBetween(kit.scene, [2.37, 2, -3.02], [2.29, 1.97, -2.91], 0.022, metal);
  kit.roundedBox(kit.scene, [0.08, 0.055, 0.18], [2.35, 2, -2.96], dark, 0.02, [0, -0.42, 0]);
  kit.cylinder(kit.scene, 0.055, 0.055, 0.045, [1.42, 1.89, -3.56], metal);
  for (const z of [-3.46, -3.24, -3.02]) {
    kit.cylinder(kit.scene, 0.045, 0.045, 0.035, [2.65, 1.89, z], metal);
  }
  kit.roundedBox(
    kit.scene,
    [0.16, 0.04, 0.1],
    [1.46, 1.89, -2.78],
    kit.material({ color: 0xd95b61, emissive: 0x7a1319, emissiveIntensity: 0.7 }),
    0.025,
  );
  kit.addHitTarget("turntable", [1.8, 0.6, 1.35], [2.05, 1.78, -3.2]);
}
