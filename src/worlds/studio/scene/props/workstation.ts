// Studio 工作台资产负责桌面、显示器、键盘、鼠标、杯子、椅子和桌灯几何。
// 屏幕贴图、桌灯发光材质、命中区和展品注册由 StudioRoom 注入与持有。
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import type { StudioExhibitBinding } from "../../binding";
import type { StudioPropKit } from "./studio-prop-kit";

export interface StudioWorkstationParts {
  readonly group: THREE.Group;
  readonly chair: THREE.Group;
}

export function createStudioWorkstation(
  kit: StudioPropKit,
  binding: StudioExhibitBinding,
  materials: {
    readonly deskWoodTexture: THREE.Texture;
    readonly fabricTexture: THREE.Texture;
    readonly lampBulbMaterial: THREE.Material;
  },
): StudioWorkstationParts {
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
  const chair = createStudioChair(kit, group, materials.fabricTexture);
  createStudioDeskLamp(kit, group, dark, materials.lampBulbMaterial);
  kit.scene.add(group);
  kit.registerExhibit(binding, group);
  kit.addHitTarget("workstation", [2.2, 1.5, 0.48], [0, 2.35, -3.56]);
  return { group, chair };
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
  // 椅子几何仍使用场景坐标建模，外层枢轴把自动回转锁定在气压杆中心。
  const chairPivot = new THREE.Group();
  chairPivot.position.set(0, 0, -0.75);
  const chair = new THREE.Group();
  chair.position.z = 0.75;
  chairPivot.add(chair);
  parent.add(chairPivot);
  const meshFabric = kit.material({
    color: 0x77736c,
    map: fabricTexture,
    roughness: 0.94,
    transparent: true,
    opacity: 0.86,
    side: THREE.DoubleSide,
  });
  const cushion = kit.material({
    color: 0x77736b,
    map: fabricTexture,
    roughness: 0.92,
  });
  const whiteFrame = kit.physicalMaterial({
    color: 0xf3f1eb,
    roughness: 0.28,
    metalness: 0.02,
    clearcoat: 0.34,
    clearcoatRoughness: 0.24,
  });
  const chrome = kit.material({ color: 0xbfc3c2, roughness: 0.2, metalness: 0.82 });
  const rubber = kit.material({ color: 0x17191a, roughness: 0.86 });

  // 坐垫与白色底壳分开，避免原模型从正面看成一整块黑色盒子。
  kit.roundedBox(chair, [1.46, 0.18, 1.08], [0, 1.02, -0.75], whiteFrame, 0.16);
  kit.roundedBox(chair, [1.34, 0.22, 0.96], [0, 1.16, -0.72], cushion, 0.17);
  kit.roundedBox(chair, [0.58, 0.18, 0.52], [0, 0.91, -0.72], rubber, 0.08);

  const back = new THREE.Group();
  back.position.set(0, 2.14, -0.31);
  back.rotation.x = -0.08;
  chair.add(back);
  createChairMeshFrame(back, 1.36, 1.42, 0.12, 0.14, whiteFrame, meshFabric);

  // 中央脊柱和分体腰托是参考椅后视轮廓的视觉锚点。
  kit.roundedBox(back, [0.18, 0.78, 0.13], [0, -0.43, 0.12], whiteFrame, 0.07);
  kit.tubeBetween(back, [0, -0.58, 0.1], [-0.43, -0.16, 0.08], 0.055, whiteFrame);
  kit.tubeBetween(back, [0, -0.58, 0.1], [0.43, -0.16, 0.08], 0.055, whiteFrame);
  kit.roundedBox(back, [0.72, 0.24, 0.11], [0, -0.32, 0.17], cushion, 0.1);

  const headrest = new THREE.Group();
  headrest.position.set(0, 3.24, -0.13);
  headrest.rotation.x = -0.06;
  chair.add(headrest);
  createChairMeshFrame(headrest, 0.9, 0.42, 0.1, 0.11, whiteFrame, meshFabric);
  kit.roundedBox(chair, [0.16, 0.5, 0.12], [0, 2.92, -0.12], whiteFrame, 0.055);

  for (const x of [-0.72, 0.72]) {
    kit.tubeBetween(chair, [x * 0.88, 1.03, -0.68], [x, 1.35, -0.58], 0.06, whiteFrame);
    kit.tubeBetween(chair, [x, 1.35, -0.58], [x, 1.56, -0.49], 0.06, whiteFrame);
    kit.roundedBox(chair, [0.3, 0.1, 0.68], [x, 1.58, -0.58], whiteFrame, 0.05);
    kit.roundedBox(chair, [0.24, 0.06, 0.58], [x, 1.64, -0.57], cushion, 0.035);
  }

  kit.cylinder(chair, 0.11, 0.11, 0.66, [0, 0.63, -0.75], chrome);
  kit.cylinder(chair, 0.16, 0.16, 0.5, [0, 0.54, -0.75], whiteFrame);
  kit.cylinder(chair, 0.23, 0.2, 0.18, [0, 0.32, -0.75], whiteFrame);
  for (let index = 0; index < 5; index += 1) {
    const angle = (index / 5) * Math.PI * 2;
    const endX = Math.sin(angle) * 0.78;
    const endZ = -0.75 + Math.cos(angle) * 0.78;
    kit.tubeBetween(chair, [0, 0.29, -0.75], [endX, 0.17, endZ], 0.065, whiteFrame);
    kit.tubeBetween(chair, [endX, 0.17, endZ], [endX, 0.1, endZ], 0.035, chrome);
    kit.cylinder(chair, 0.095, 0.095, 0.18, [endX, 0.08, endZ], rubber, [Math.PI / 2, 0, 0]);
  }
  return chairPivot;
}

function createChairMeshFrame(
  parent: THREE.Object3D,
  width: number,
  height: number,
  depth: number,
  frameWidth: number,
  frameMaterial: THREE.Material,
  meshMaterial: THREE.Material,
): THREE.Group {
  const frame = new THREE.Group();
  const outer = createChairPanelPoints(width, height);
  const inner = createChairPanelPoints(width - frameWidth * 2, height - frameWidth * 2);
  const frameShape = new THREE.Shape(outer);
  frameShape.holes.push(new THREE.Path([...inner].reverse()));
  const frameGeometry = new THREE.ExtrudeGeometry(frameShape, {
    depth,
    steps: 1,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.022,
    bevelSegments: 3,
  });
  frameGeometry.translate(0, 0, -depth / 2);
  frame.add(new THREE.Mesh(frameGeometry, frameMaterial));

  const panel = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(inner), 32), meshMaterial);
  panel.position.z = -depth * 0.54;
  frame.add(panel);
  parent.add(frame);
  return frame;
}

function createChairPanelPoints(width: number, height: number): THREE.Vector2[] {
  const halfWidth = width / 2;
  const halfHeight = height / 2;
  const anchors = [
    new THREE.Vector3(-halfWidth * 0.48, -halfHeight, 0),
    new THREE.Vector3(-halfWidth * 0.88, -halfHeight * 0.55, 0),
    new THREE.Vector3(-halfWidth * 0.96, halfHeight * 0.58, 0),
    new THREE.Vector3(-halfWidth * 0.68, halfHeight, 0),
    new THREE.Vector3(halfWidth * 0.68, halfHeight, 0),
    new THREE.Vector3(halfWidth * 0.96, halfHeight * 0.58, 0),
    new THREE.Vector3(halfWidth * 0.88, -halfHeight * 0.55, 0),
    new THREE.Vector3(halfWidth * 0.48, -halfHeight, 0),
  ];
  const curve = new THREE.CatmullRomCurve3(anchors, true, "catmullrom", 0.18);
  return curve.getSpacedPoints(40).map((point) => new THREE.Vector2(point.x, point.y));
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
