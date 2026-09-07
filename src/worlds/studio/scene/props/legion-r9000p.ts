// Studio 拯救者 R9000P 资产独立负责笔记本电脑的机身、屏幕、键盘与散热接口几何。
// 模型使用工作台局部坐标装配，不持有房间状态或交互生命周期。
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import type { StudioPropKit } from "./studio-prop-kit";

export function createStudioLegionR9000P(
  kit: StudioPropKit,
  parent: THREE.Object3D,
): THREE.Group {
  const root = new THREE.Group();
  root.name = "legion-r9000p-2023";
  root.position.set(-0.92, 1.635, -3.06);
  parent.add(root);

  const shell = kit.physicalMaterial({
    color: 0x30363d,
    roughness: 0.34,
    metalness: 0.62,
    clearcoat: 0.18,
    clearcoatRoughness: 0.42,
  });
  const shellEdge = kit.material({ color: 0x171b20, roughness: 0.42, metalness: 0.5 });
  const rubber = kit.material({ color: 0x090b0e, roughness: 0.82 });
  const keyMaterial = kit.material({
    color: 0x15191f,
    emissive: 0x5b7488,
    emissiveIntensity: 0.12,
    roughness: 0.58,
  });
  const keyMarkMaterial = kit.basicMaterial({ color: 0xa9b9c3 });
  const blueLight = kit.material({
    color: 0x78c9ff,
    emissive: 0x39a8ff,
    emissiveIntensity: 2.2,
    roughness: 0.2,
  });
  const silver = kit.material({ color: 0xb9c0c5, roughness: 0.3, metalness: 0.78 });

  createLaptopBase(kit, root, shell, shellEdge, rubber, blueLight);
  createLaptopKeyboard(kit, root, keyMaterial, keyMarkMaterial, shell, shellEdge, silver);
  createLaptopCoolingAndPorts(kit, root, shellEdge, rubber, blueLight);
  createLaptopDisplay(kit, root, shell, shellEdge, rubber, silver, blueLight);
  return root;
}

function createLaptopBase(
  kit: StudioPropKit,
  root: THREE.Group,
  shell: THREE.Material,
  shellEdge: THREE.Material,
  rubber: THREE.Material,
  blueLight: THREE.Material,
): void {
  kit.roundedBox(root, [1.82, 0.1, 1.1], [0, 0.055, 0], shell, 0.055);
  kit.roundedBox(root, [1.75, 0.018, 1.02], [0, 0.112, 0.015], shellEdge, 0.025);
  kit.roundedBox(root, [1.88, 0.12, 0.22], [0, 0.068, -0.53], shell, 0.045);
  kit.roundedBox(root, [1.64, 0.012, 0.028], [0, 0.006, 0.49], rubber, 0.008);
  for (const x of [-0.7, 0.7]) {
    kit.roundedBox(root, [0.34, 0.014, 0.035], [x, -0.002, -0.38], rubber, 0.006);
    kit.roundedBox(root, [0.34, 0.014, 0.035], [x, -0.002, 0.38], rubber, 0.006);
  }
  for (const x of [-0.91, 0.91]) {
    kit.roundedBox(root, [0.018, 0.025, 0.58], [x, 0.055, -0.04], blueLight, 0.007);
  }
  kit.roundedBox(root, [0.52, 0.014, 0.025], [0, 0.106, 0.542], shellEdge, 0.008);
}

function createLaptopKeyboard(
  kit: StudioPropKit,
  root: THREE.Group,
  keyMaterial: THREE.Material,
  keyMarkMaterial: THREE.Material,
  shell: THREE.Material,
  shellEdge: THREE.Material,
  silver: THREE.Material,
): void {
  kit.roundedBox(root, [1.65, 0.022, 0.48], [0, 0.126, -0.18], shellEdge, 0.025);

  const keyGeometry = new RoundedBoxGeometry(0.078, 0.027, 0.066, 2, 0.009);
  const keys = new THREE.InstancedMesh(keyGeometry, keyMaterial, 102);
  const marks = new THREE.InstancedMesh(new THREE.BoxGeometry(0.022, 0.004, 0.006), keyMarkMaterial, 102);
  const matrix = new THREE.Matrix4();
  let keyIndex = 0;
  for (let row = 0; row < 6; row += 1) {
    const rowOffset = row === 2 || row === 4 ? 0.012 : 0;
    for (let column = 0; column < 17; column += 1) {
      const x = -0.72 + column * 0.09 + rowOffset;
      const z = -0.365 + row * 0.075;
      matrix.makeTranslation(x, 0.151, z);
      keys.setMatrixAt(keyIndex, matrix);
      matrix.makeTranslation(x, 0.167, z - 0.003);
      marks.setMatrixAt(keyIndex, matrix);
      keyIndex += 1;
    }
  }
  keys.instanceMatrix.needsUpdate = true;
  marks.instanceMatrix.needsUpdate = true;
  root.add(keys, marks);

  // 空格、方向键和电源键单独塑形，避免全尺寸键盘只呈现为均匀网格。
  kit.roundedBox(root, [0.43, 0.029, 0.066], [-0.17, 0.153, 0.01], keyMaterial, 0.01);
  for (const [x, z] of [[0.48, 0.012], [0.57, 0.012], [0.57, -0.063], [0.66, 0.012]] as const) {
    kit.roundedBox(root, [0.075, 0.029, 0.062], [x, 0.154, z], keyMaterial, 0.009);
  }
  kit.cylinder(root, 0.032, 0.032, 0.014, [0.74, 0.15, -0.405], silver);

  kit.roundedBox(root, [0.73, 0.012, 0.29], [-0.23, 0.137, 0.335], shellEdge, 0.025);
  kit.roundedBox(root, [0.7, 0.008, 0.27], [-0.23, 0.144, 0.335], silver, 0.022);
  kit.roundedBox(root, [0.68, 0.009, 0.25], [-0.23, 0.15, 0.33], shell, 0.02);

  const amdBadge = kit.material({
    color: 0x9f2d25,
    emissive: 0x65130f,
    emissiveIntensity: 0.25,
    roughness: 0.38,
  });
  const rtxBadge = kit.material({
    color: 0x428923,
    emissive: 0x245d13,
    emissiveIntensity: 0.24,
    roughness: 0.38,
  });
  kit.roundedBox(root, [0.18, 0.012, 0.12], [0.54, 0.151, 0.38], amdBadge, 0.01, [0, 0.06, 0]);
  kit.roundedBox(root, [0.18, 0.012, 0.12], [0.75, 0.151, 0.38], rtxBadge, 0.01, [0, 0.06, 0]);
}

function createLaptopCoolingAndPorts(
  kit: StudioPropKit,
  root: THREE.Group,
  shellEdge: THREE.Material,
  rubber: THREE.Material,
  blueLight: THREE.Material,
): void {
  for (const side of [-1, 1]) {
    kit.roundedBox(root, [0.55, 0.065, 0.025], [side * 0.63, 0.075, -0.646], rubber, 0.008);
    for (let index = 0; index < 7; index += 1) {
      kit.box(
        root,
        [0.045, 0.044, 0.018],
        [side * (0.48 + index * 0.064), 0.075, -0.66],
        shellEdge,
        [0, 0, side * -0.16],
      );
    }
  }

  const ports: ReadonlyArray<readonly [number, number, number]> = [
    [-0.3, 0.09, 0.07],
    [-0.15, 0.07, 0.035],
    [-0.02, 0.11, 0.045],
    [0.14, 0.1, 0.035],
    [0.29, 0.1, 0.035],
  ];
  for (const [x, width, height] of ports) {
    kit.roundedBox(root, [width, height, 0.018], [x, 0.075, -0.663], rubber, 0.006);
  }
  kit.roundedBox(root, [0.014, 0.014, 0.014], [0.405, 0.076, -0.666], blueLight, 0.005);

  for (const side of [-1, 1]) {
    kit.roundedBox(root, [0.018, 0.055, 0.28], [side * 0.924, 0.07, -0.36], rubber, 0.006);
    for (let index = 0; index < 5; index += 1) {
      kit.box(root, [0.014, 0.035, 0.032], [side * 0.936, 0.07, -0.46 + index * 0.052], shellEdge);
    }
  }
}

function createLaptopDisplay(
  kit: StudioPropKit,
  root: THREE.Group,
  shell: THREE.Material,
  shellEdge: THREE.Material,
  rubber: THREE.Material,
  silver: THREE.Material,
  blueLight: THREE.Material,
): void {
  for (const x of [-0.68, 0.68]) {
    kit.roundedBox(root, [0.25, 0.09, 0.13], [x, 0.14, -0.5], shellEdge, 0.03);
    kit.cylinder(root, 0.035, 0.035, 0.27, [x, 0.16, -0.5], silver, [0, 0, Math.PI / 2]);
  }

  const lid = new THREE.Group();
  lid.position.set(0, 0.16, -0.5);
  lid.rotation.x = -0.13;
  root.add(lid);
  kit.roundedBox(lid, [1.8, 1.06, 0.07], [0, 0.5, 0], shell, 0.055);
  kit.roundedBox(lid, [1.71, 0.97, 0.022], [0, 0.5, 0.04], shellEdge, 0.025);
  const screenMaterial = kit.basicMaterial({ color: 0x101720 });
  kit.roundedBox(lid, [1.66, 0.91, 0.008], [0, 0.49, 0.054], screenMaterial, 0.018);
  kit.addHitTarget("computer", [1.7, 0.95, 0.16], [-0.92, 2.28, -3.5], [-0.13, 0, 0]);
  createLaptopScreenArtwork(kit, lid);

  kit.roundedBox(lid, [0.24, 0.045, 0.075], [0, 1.035, 0], shell, 0.014);
  kit.cylinder(lid, 0.012, 0.012, 0.006, [0, 1.016, 0.062], rubber, [Math.PI / 2, 0, 0]);
  kit.roundedBox(lid, [0.15, 0.012, 0.012], [0, 0.018, 0.059], silver, 0.004);

  // 背盖 Y 标是机型从后方观看时最重要的识别锚点。
  kit.tubeBetween(lid, [-0.015, 0.48, -0.044], [-0.015, 0.68, -0.044], 0.014, blueLight);
  kit.tubeBetween(lid, [0.015, 0.48, -0.044], [0.015, 0.68, -0.044], 0.014, blueLight);
  kit.tubeBetween(lid, [-0.015, 0.68, -0.044], [-0.2, 0.84, -0.044], 0.014, blueLight);
  kit.tubeBetween(lid, [0.015, 0.68, -0.044], [0.2, 0.84, -0.044], 0.014, blueLight);
  kit.roundedBox(lid, [0.075, 0.25, 0.014], [0.82, 0.24, -0.046], silver, 0.01);
}

function createLaptopScreenArtwork(kit: StudioPropKit, lid: THREE.Group): void {
  const cyan = kit.basicMaterial({ color: 0x55b9d5 });
  const steel = kit.basicMaterial({ color: 0x43556a });
  const pale = kit.basicMaterial({ color: 0xa9c1cf });
  const taskbar = kit.basicMaterial({ color: 0x1d2732, transparent: true, opacity: 0.94 });
  const iconMaterial = kit.basicMaterial({ color: 0x83b6c7 });

  addScreenPolygon(lid, [[-0.78, -0.43], [-0.22, -0.43], [0.22, 0.44], [-0.34, 0.44]], cyan, 0.06);
  addScreenPolygon(lid, [[-0.16, -0.43], [0.42, -0.43], [0.76, 0.44], [0.34, 0.44]], steel, 0.061);
  addScreenPolygon(lid, [[0.18, -0.43], [0.78, -0.43], [0.78, 0.08], [0.44, 0.34]], pale, 0.062);
  kit.roundedBox(lid, [1.62, 0.055, 0.006], [0, 0.065, 0.061], taskbar, 0.008);

  const iconGeometry = new RoundedBoxGeometry(0.035, 0.035, 0.005, 2, 0.006);
  const icons = new THREE.InstancedMesh(iconGeometry, iconMaterial, 18);
  const matrix = new THREE.Matrix4();
  let iconIndex = 0;
  for (let column = 0; column < 3; column += 1) {
    for (let row = 0; row < 6; row += 1) {
      matrix.makeTranslation(-0.76 + column * 0.065, 0.86 - row * 0.105, 0.064);
      icons.setMatrixAt(iconIndex, matrix);
      iconIndex += 1;
    }
  }
  icons.instanceMatrix.needsUpdate = true;
  lid.add(icons);
}

function addScreenPolygon(
  parent: THREE.Object3D,
  points: ReadonlyArray<readonly [number, number]>,
  material: THREE.Material,
  z: number,
): void {
  const shape = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y + 0.51)));
  const polygon = new THREE.Mesh(new THREE.ShapeGeometry(shape), material);
  polygon.position.z = z;
  parent.add(polygon);
}
