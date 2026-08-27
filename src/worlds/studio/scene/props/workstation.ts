// Studio 工作台资产负责桌面、抽屉、椅子和桌面随身物件的几何组合。
// 电脑、水杯等独立物件仍拆到各自 prop，由 StudioRoom 统一注册和驱动。
import * as THREE from "three";
import type { StudioExhibitBinding } from "../../binding";
import type { StudioPropKit } from "./studio-prop-kit";
import { createStudioWaterBottle } from "./water-bottle";

export interface StudioWorkstationParts {
  readonly group: THREE.Group;
  readonly chair: THREE.Group;
  readonly drawer: THREE.Group;
}

export function createStudioWorkstation(
  kit: StudioPropKit,
  binding: StudioExhibitBinding,
  materials: {
    readonly deskWoodTexture: THREE.Texture;
    readonly fabricTexture: THREE.Texture;
  },
): StudioWorkstationParts {
  const group = new THREE.Group();
  const wood = kit.material({
    color: 0xb27b4c,
    map: materials.deskWoodTexture,
    roughness: 0.5,
  });
  const metal = kit.material({ color: 0x34383b, roughness: 0.26, metalness: 0.72 });
  createStudioDeskSurface(kit, group, wood);
  createStudioDeskLegs(kit, group, metal);
  const drawer = createStudioDeskDrawer(kit, group, wood, metal);
  createStudioWaterBottle(kit, group);
  const chair = createStudioChair(kit, group, materials.fabricTexture);
  kit.scene.add(group);
  kit.registerExhibit(binding, group);
  kit.addHitTarget("workstation", [2.2, 1.5, 0.48], [0, 2.35, -3.56]);
  kit.addHitTarget("drawer", [1, 0.52, 0.22], [-1.83, 1.12, -2.46]);
  return { group, chair, drawer };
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
  const cabinet = new THREE.Group();
  parent.add(cabinet);
  kit.roundedBox(cabinet, [1.04, 0.5, 1.46], [-1.83, 1.12, -3.24], wood, 0.055);
  let interactiveDrawer: THREE.Group | null = null;
  for (const [index, y] of [1.24, 1.02].entries()) {
    const drawer = new THREE.Group();
    cabinet.add(drawer);
    kit.roundedBox(drawer, [0.86, 0.16, 1.29], [-1.83, y, -3.18], wood, 0.035);
    kit.roundedBox(drawer, [0.25, 0.025, 0.025], [-1.83, y, -2.52], metal, 0.01);
    if (index === 0) interactiveDrawer = drawer;
  }
  return interactiveDrawer!;
}

export function createStudioChair(
  kit: StudioPropKit,
  parent: THREE.Object3D,
  fabricTexture: THREE.Texture,
): THREE.Group {
  // 上半部围绕气压杆回转，五星脚与脚轮保持固定，避免整把椅子像陀螺一样转动。
  const chairPivot = new THREE.Group();
  chairPivot.position.set(0, 0, -0.75);
  const chairUpper = new THREE.Group();
  chairUpper.position.z = 0.75;
  chairPivot.add(chairUpper);
  const chairBase = new THREE.Group();
  parent.add(chairPivot, chairBase);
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
  kit.roundedBox(chairUpper, [1.46, 0.18, 1.08], [0, 1.02, -0.75], whiteFrame, 0.16);
  kit.roundedBox(chairUpper, [1.34, 0.22, 0.96], [0, 1.16, -0.72], cushion, 0.17);
  kit.roundedBox(chairUpper, [0.58, 0.18, 0.52], [0, 0.91, -0.72], rubber, 0.08);

  const back = new THREE.Group();
  back.position.set(0, 2.14, -0.31);
  back.rotation.x = -0.08;
  chairUpper.add(back);
  createChairMeshFrame(back, 1.36, 1.42, 0.12, 0.14, whiteFrame, meshFabric);

  // 中央脊柱和分体腰托是参考椅后视轮廓的视觉锚点。
  kit.roundedBox(back, [0.18, 0.78, 0.13], [0, -0.43, 0.12], whiteFrame, 0.07);
  kit.tubeBetween(back, [0, -0.58, 0.1], [-0.43, -0.16, 0.08], 0.055, whiteFrame);
  kit.tubeBetween(back, [0, -0.58, 0.1], [0.43, -0.16, 0.08], 0.055, whiteFrame);
  kit.roundedBox(back, [0.72, 0.24, 0.11], [0, -0.32, 0.17], cushion, 0.1);

  const headrest = new THREE.Group();
  headrest.position.set(0, 3.24, -0.13);
  headrest.rotation.x = -0.06;
  chairUpper.add(headrest);
  createChairMeshFrame(headrest, 0.9, 0.42, 0.1, 0.11, whiteFrame, meshFabric);
  kit.roundedBox(chairUpper, [0.16, 0.5, 0.12], [0, 2.92, -0.12], whiteFrame, 0.055);

  for (const x of [-0.72, 0.72]) {
    kit.tubeBetween(chairUpper, [x * 0.88, 1.03, -0.68], [x, 1.35, -0.58], 0.06, whiteFrame);
    kit.tubeBetween(chairUpper, [x, 1.35, -0.58], [x, 1.56, -0.49], 0.06, whiteFrame);
    kit.roundedBox(chairUpper, [0.3, 0.1, 0.68], [x, 1.58, -0.58], whiteFrame, 0.05);
    kit.roundedBox(chairUpper, [0.24, 0.06, 0.58], [x, 1.64, -0.57], cushion, 0.035);
  }

  kit.cylinder(chairBase, 0.11, 0.11, 0.66, [0, 0.63, -0.75], chrome);
  kit.cylinder(chairBase, 0.16, 0.16, 0.5, [0, 0.54, -0.75], whiteFrame);
  kit.cylinder(chairBase, 0.23, 0.2, 0.18, [0, 0.32, -0.75], whiteFrame);
  for (let index = 0; index < 5; index += 1) {
    const angle = (index / 5) * Math.PI * 2;
    const endX = Math.sin(angle) * 0.78;
    const endZ = -0.75 + Math.cos(angle) * 0.78;
    kit.tubeBetween(chairBase, [0, 0.29, -0.75], [endX, 0.17, endZ], 0.065, whiteFrame);
    kit.tubeBetween(chairBase, [endX, 0.17, endZ], [endX, 0.1, endZ], 0.035, chrome);
    kit.cylinder(chairBase, 0.095, 0.095, 0.18, [endX, 0.08, endZ], rubber, [Math.PI / 2, 0, 0]);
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
