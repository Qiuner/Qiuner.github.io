// Studio 工作台资产负责桌面、显示器、键盘、鼠标、杯子、椅子和桌灯几何。
// 屏幕贴图、桌灯发光材质、命中区和展品注册由 StudioRoom 注入与持有。
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import type { StudioExhibitBinding } from "../../binding";
import type { StudioPropKit } from "./studio-prop-kit";

export function createStudioWorkstation(
  kit: StudioPropKit,
  binding: StudioExhibitBinding,
  materials: {
    readonly deskWoodTexture: THREE.Texture;
    readonly fabricTexture: THREE.Texture;
    readonly lampBulbMaterial: THREE.Material;
  },
): THREE.Group {
  const group = new THREE.Group();
  const wood = kit.material({
    color: 0xb27b4c,
    map: materials.deskWoodTexture,
    roughness: 0.5,
  });
  const dark = kit.material({ color: 0x17191c, roughness: 0.36, metalness: 0.24 });
  const metal = kit.material({ color: 0x34383b, roughness: 0.26, metalness: 0.72 });
  createStudioDeskSurface(kit, group, wood);
  createStudioDeskLegs(kit, group, metal);
  createStudioDeskDrawer(kit, group, wood, metal);
  createStudioMonitor(kit, group, dark, metal);
  createStudioKeyboard(kit, group, dark);
  kit.roundedBox(group, [0.34, 0.075, 0.52], [1.08, 1.67, -2.82], dark, 0.08);
  createStudioMug(kit, group, wood, metal);
  createStudioChair(kit, group, materials.fabricTexture);
  createStudioDeskLamp(kit, group, dark, materials.lampBulbMaterial);
  kit.scene.add(group);
  kit.registerExhibit(binding, group);
  kit.addHitTarget("workstation", [2.2, 1.5, 0.48], [0, 2.35, -3.56]);
  return group;
}

export function createStudioDeskSurface(
  kit: StudioPropKit,
  parent: THREE.Object3D,
  wood: THREE.Material,
): THREE.Mesh {
  return kit.roundedBox(parent, [5.4, 0.28, 1.85], [0, 1.5, -3.25], wood, 0.09);
}

export function createStudioDeskLegs(
  kit: StudioPropKit,
  parent: THREE.Object3D,
  metal: THREE.Material,
): void {
  for (const x of [-2.28, 2.28]) {
    kit.tubeBetween(parent, [x, 0.12, -3.84], [x, 1.37, -3.84], 0.085, metal);
    kit.tubeBetween(parent, [x, 0.12, -2.66], [x, 1.37, -2.66], 0.085, metal);
    kit.tubeBetween(parent, [x, 0.12, -3.84], [x, 0.12, -2.66], 0.085, metal);
  }
}

export function createStudioDeskDrawer(
  kit: StudioPropKit,
  parent: THREE.Object3D,
  wood: THREE.Material,
  metal: THREE.Material,
): THREE.Group {
  const drawer = new THREE.Group();
  parent.add(drawer);
  kit.roundedBox(drawer, [1.04, 0.5, 1.46], [-1.83, 1.12, -3.24], wood, 0.055);
  for (const y of [1.24, 1.02]) {
    kit.roundedBox(drawer, [0.86, 0.16, 1.29], [-1.83, y, -3.18], wood, 0.035);
    kit.roundedBox(drawer, [0.25, 0.025, 0.025], [-1.83, y, -2.52], metal, 0.01);
  }
  return drawer;
}

export function createStudioMonitor(
  kit: StudioPropKit,
  parent: THREE.Object3D,
  dark: THREE.Material,
  metal: THREE.Material,
): THREE.Group {
  const monitor = new THREE.Group();
  parent.add(monitor);
  kit.roundedBox(monitor, [2.02, 1.26, 0.15], [0, 2.46, -3.84], dark, 0.075);
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(1.72, 0.96), kit.imageMaterial("/assets/claude-nexus-cover.webp"));
  screen.position.set(0, 2.46, -3.755);
  monitor.add(screen);
  kit.roundedBox(monitor, [0.12, 0.68, 0.12], [0, 1.84, -3.72], metal, 0.035);
  kit.roundedBox(monitor, [0.86, 0.08, 0.44], [0, 1.57, -3.54], metal, 0.035);
  return monitor;
}

export function createStudioKeyboard(
  kit: StudioPropKit,
  parent: THREE.Object3D,
  dark: THREE.Material,
): THREE.Group {
  const keyboard = new THREE.Group();
  keyboard.position.set(0, 1.67, -2.76);
  keyboard.rotation.x = -0.1;
  kit.roundedBox(keyboard, [1.38, 0.075, 0.48], [0, 0, 0], dark, 0.045);
  const keyMaterial = kit.material({ color: 0x34383d, roughness: 0.48, metalness: 0.08 });
  const keyGeometry = new RoundedBoxGeometry(0.105, 0.035, 0.075, 2, 0.014);
  const keys = new THREE.InstancedMesh(keyGeometry, keyMaterial, 48);
  const matrix = new THREE.Matrix4();
  let keyIndex = 0;
  for (let row = 0; row < 4; row += 1) {
    for (let column = 0; column < 12; column += 1) {
      matrix.makeTranslation(-0.6 + column * 0.11, 0.055, -0.14 + row * 0.092);
      keys.setMatrixAt(keyIndex, matrix);
      keyIndex += 1;
    }
  }
  keys.instanceMatrix.needsUpdate = true;
  keyboard.add(keys);
  parent.add(keyboard);
  return keyboard;
}

export function createStudioMug(
  kit: StudioPropKit,
  parent: THREE.Object3D,
  wood: THREE.Material,
  metal: THREE.Material,
): THREE.Group {
  const mug = new THREE.Group();
  parent.add(mug);
  const ceramic = kit.physicalMaterial({
    color: 0xe8e3da,
    roughness: 0.18,
    clearcoat: 0.72,
    clearcoatRoughness: 0.18,
  });
  kit.cylinder(mug, 0.18, 0.16, 0.34, [-1.05, 1.78, -3.05], ceramic);
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.035, 12, 28, Math.PI * 1.62), ceramic);
  handle.position.set(-0.86, 1.8, -3.05);
  handle.rotation.y = Math.PI / 2;
  mug.add(handle);
  kit.roundedBox(mug, [0.7, 0.025, 0.42], [-1.05, 1.64, -3.05], wood, 0.04);
  kit.roundedBox(mug, [0.22, 0.03, 0.06], [-1.05, 1.69, -2.8], metal, 0.015);
  return mug;
}

export function createStudioChair(
  kit: StudioPropKit,
  parent: THREE.Object3D,
  fabricTexture: THREE.Texture,
): THREE.Group {
  const chair = new THREE.Group();
  parent.add(chair);
  const fabric = kit.material({
    color: 0x20282b,
    map: fabricTexture,
    roughness: 0.92,
  });
  const metal = kit.material({ color: 0x2e3337, roughness: 0.24, metalness: 0.78 });
  const rubber = kit.material({ color: 0x111315, roughness: 0.84 });
  kit.roundedBox(chair, [1.3, 0.25, 1.05], [0, 1.08, -0.75], fabric, 0.16);
  kit.roundedBox(chair, [1.36, 1.66, 0.22], [0, 1.95, -0.28], fabric, 0.17, [-0.12, 0, 0]);
  kit.roundedBox(chair, [0.96, 0.34, 0.13], [0, 1.72, -0.12], fabric, 0.1, [-0.12, 0, 0]);
  for (const x of [-0.72, 0.72]) {
    kit.tubeBetween(chair, [x, 1.02, -0.68], [x, 1.5, -0.58], 0.045, metal);
    kit.roundedBox(chair, [0.34, 0.09, 0.7], [x, 1.53, -0.61], fabric, 0.04);
  }
  kit.cylinder(chair, 0.1, 0.1, 0.7, [0, 0.64, -0.75], metal);
  kit.cylinder(chair, 0.22, 0.18, 0.18, [0, 0.33, -0.75], metal);
  for (let index = 0; index < 5; index += 1) {
    const angle = (index / 5) * Math.PI * 2;
    const endX = Math.sin(angle) * 0.72;
    const endZ = -0.75 + Math.cos(angle) * 0.72;
    kit.tubeBetween(chair, [0, 0.28, -0.75], [endX, 0.18, endZ], 0.055, metal);
    kit.cylinder(chair, 0.085, 0.085, 0.16, [endX, 0.11, endZ], rubber, [Math.PI / 2, 0, 0]);
  }
  return chair;
}

export function createStudioDeskLamp(
  kit: StudioPropKit,
  parent: THREE.Object3D,
  material: THREE.Material,
  lampBulbMaterial: THREE.Material,
): THREE.Group {
  const lamp = new THREE.Group();
  parent.add(lamp);
  const joint = kit.material({ color: 0x52585d, roughness: 0.22, metalness: 0.78 });
  kit.cylinder(lamp, 0.34, 0.38, 0.09, [1.55, 1.62, -3.2], material);
  kit.tubeBetween(lamp, [1.55, 1.68, -3.2], [1.72, 2.3, -3.2], 0.045, joint);
  kit.tubeBetween(lamp, [1.72, 2.3, -3.2], [1.24, 2.78, -3.2], 0.045, joint);
  for (const point of [[1.55, 1.68, -3.2], [1.72, 2.3, -3.2]] as const) {
    const jointBall = new THREE.Mesh(new THREE.SphereGeometry(0.105, 24, 16), joint);
    jointBall.position.set(point[0], point[1], point[2]);
    lamp.add(jointBall);
  }
  const shade = kit.cylinder(lamp, 0.18, 0.42, 0.52, [1.12, 2.89, -3.2], material, [0, 0, -1.08]);
  shade.userData.noShadow = true;
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.12, 24, 16), lampBulbMaterial);
  bulb.position.set(0.92, 2.98, -3.2);
  lamp.add(bulb);
  kit.addHitTarget("lamp", [1.15, 1.9, 0.85], [1.42, 2.2, -3.16]);
  return lamp;
}
