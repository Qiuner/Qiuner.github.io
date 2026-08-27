// Studio 美利达公爵 300 资产独立负责车架、轮组、避震、刹车与传动系统的程序化建模。
// 模型只暴露机械动画枢轴；交互状态与帧循环仍由 StudioRoom 统一负责。
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import type { StudioPropKit } from "./studio-prop-kit";

const REAR_HUB = new THREE.Vector3(-1.32, 0.7, 0);
const FRONT_HUB = new THREE.Vector3(1.32, 0.7, 0);
const BOTTOM_BRACKET = new THREE.Vector3(-0.16, 0.78, 0);
const SEAT_CLUSTER = new THREE.Vector3(-0.64, 1.62, 0);
const HEAD_TOP = new THREE.Vector3(0.72, 1.7, 0);
const HEAD_BOTTOM = new THREE.Vector3(0.83, 1.37, 0);

interface BikeMaterials {
  readonly frame: THREE.MeshPhysicalMaterial;
  readonly frameEdge: THREE.MeshStandardMaterial;
  readonly green: THREE.MeshStandardMaterial;
  readonly rubber: THREE.MeshStandardMaterial;
  readonly rim: THREE.MeshStandardMaterial;
  readonly steel: THREE.MeshStandardMaterial;
  readonly darkSteel: THREE.MeshStandardMaterial;
  readonly spoke: THREE.LineBasicMaterial;
}

export interface StudioMeridaDuke300Parts {
  readonly root: THREE.Group;
  readonly rearWheel: THREE.Group;
  readonly steering: THREE.Group;
  readonly crankset: THREE.Group;
  readonly pedals: readonly [THREE.Group, THREE.Group];
  readonly cassette: THREE.Group;
  readonly jockeyWheels: readonly THREE.Mesh[];
  readonly chainLinks: THREE.InstancedMesh;
  readonly chainPath: THREE.CatmullRomCurve3;
  readonly kickstand: THREE.Group;
}

export function createStudioMeridaDuke300(kit: StudioPropKit): StudioMeridaDuke300Parts {
  const root = new THREE.Group();
  root.name = "merida-duke-300-2022";
  // 车身顺着右前角停放，两轮避开地毯与房间边缘，也不会挡住后墙的线稿门。
  root.position.set(4.82, 0.06, 2.85);
  root.rotation.y = 1.18;
  kit.scene.add(root);

  const materials: BikeMaterials = {
    frame: kit.physicalMaterial({
      color: 0x11171a,
      roughness: 0.28,
      metalness: 0.62,
      clearcoat: 0.52,
      clearcoatRoughness: 0.24,
    }),
    frameEdge: kit.material({ color: 0x242b2f, roughness: 0.38, metalness: 0.48 }),
    green: kit.material({
      color: 0x9ee900,
      emissive: 0x315e00,
      emissiveIntensity: 0.2,
      roughness: 0.34,
      metalness: 0.18,
    }),
    rubber: kit.material({ color: 0x080a0b, roughness: 0.9, metalness: 0.02 }),
    rim: kit.material({ color: 0x252a2d, roughness: 0.3, metalness: 0.78 }),
    steel: kit.material({ color: 0xbac2c5, roughness: 0.25, metalness: 0.9 }),
    darkSteel: kit.material({ color: 0x30363a, roughness: 0.38, metalness: 0.76 }),
    spoke: new THREE.LineBasicMaterial({ color: 0x9aa2a5, transparent: true, opacity: 0.78 }),
  };
  kit.trackMaterial(materials.spoke);

  const rearWheel = createWheel(kit, root, REAR_HUB, materials, false);
  const steering = new THREE.Group();
  steering.name = "merida-steering";
  steering.position.copy(HEAD_TOP);
  root.add(steering);
  createWheel(
    kit,
    steering,
    FRONT_HUB.clone().sub(HEAD_TOP),
    materials,
    true,
  );
  createFrame(kit, root, materials);
  createForkAndBrakes(kit, steering, materials);
  const transmission = createTransmission(kit, root, materials);
  createSaddle(kit, root, materials);
  createCockpit(kit, steering, materials);
  createControlCables(root, materials.rubber);
  const kickstand = createKickstand(kit, root, materials);
  createFrameDecals(kit, root);
  // 命中区由自行车局部坐标换算，确保后续调整停放姿态时交互不会留在旧位置。
  const hitPosition = (local: readonly [number, number, number]): THREE.Vector3 =>
    new THREE.Vector3(...local)
      .applyAxisAngle(new THREE.Vector3(0, 1, 0), root.rotation.y)
      .add(root.position);
  const hitRotation = [0, root.rotation.y, 0] as const;
  kit.addHitTarget("bike-pedal", [0.74, 0.72, 0.72], hitPosition([-0.16, 0.78, 0.17]).toArray(), hitRotation);
  kit.addHitTarget("bike-handlebar", [0.65, 0.4, 1.08], hitPosition([0.9, 2, 0]).toArray(), hitRotation);
  kit.addHitTarget("bike-kickstand", [0.58, 0.82, 0.62], hitPosition([-0.9, 0.39, 0.1]).toArray(), hitRotation);
  return {
    root,
    rearWheel,
    steering,
    crankset: transmission.crankset,
    pedals: transmission.pedals,
    cassette: transmission.cassette,
    jockeyWheels: transmission.jockeyWheels,
    chainLinks: transmission.chainLinks,
    chainPath: transmission.chainPath,
    kickstand,
  };
}

function createWheel(
  kit: StudioPropKit,
  parent: THREE.Object3D,
  hubPosition: THREE.Vector3,
  materials: BikeMaterials,
  front: boolean,
): THREE.Group {
  const wheel = new THREE.Group();
  wheel.position.copy(hubPosition);
  parent.add(wheel);

  const tire = new THREE.Mesh(new THREE.TorusGeometry(0.66, 0.078, 12, 80), materials.rubber);
  wheel.add(tire);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.585, 0.024, 10, 72), materials.rim);
  wheel.add(rim);

  // 胎块用实例化几何保留山地胎轮廓，避免为近百个小块增加独立 draw call。
  const knobGeometry = new RoundedBoxGeometry(0.085, 0.035, 0.12, 2, 0.012);
  const knobs = new THREE.InstancedMesh(knobGeometry, materials.rubber, 48);
  const dummy = new THREE.Object3D();
  for (let index = 0; index < 48; index += 1) {
    const angle = (index / 48) * Math.PI * 2;
    dummy.position.set(Math.cos(angle) * 0.713, Math.sin(angle) * 0.713, 0);
    dummy.rotation.set(0, 0, angle + Math.PI / 2);
    dummy.scale.set(index % 2 === 0 ? 1 : 0.78, 1, index % 3 === 0 ? 1.08 : 0.9);
    dummy.updateMatrix();
    knobs.setMatrixAt(index, dummy.matrix);
  }
  knobs.instanceMatrix.needsUpdate = true;
  wheel.add(knobs);

  const spokePositions: number[] = [];
  for (let index = 0; index < 32; index += 1) {
    const angle = (index / 32) * Math.PI * 2;
    const crossedAngle = angle + (index % 2 === 0 ? 0.18 : -0.18);
    const side = index % 2 === 0 ? 0.047 : -0.047;
    spokePositions.push(
      0, 0, side,
      Math.cos(crossedAngle) * 0.565, Math.sin(crossedAngle) * 0.565, side * 0.62,
    );
  }
  const spokeGeometry = new THREE.BufferGeometry();
  spokeGeometry.setAttribute("position", new THREE.Float32BufferAttribute(spokePositions, 3));
  wheel.add(new THREE.LineSegments(spokeGeometry, materials.spoke));

  kit.cylinder(wheel, 0.052, 0.052, 0.22, [0, 0, 0], materials.darkSteel, [Math.PI / 2, 0, 0]);
  kit.cylinder(wheel, 0.025, 0.025, 0.29, [0, 0, 0], materials.steel, [Math.PI / 2, 0, 0]);
  createRimMarks(wheel, materials.steel);
  createBrakeRotor(kit, wheel, materials, front ? 0.105 : 0.12, front ? 0.17 : 0.15);
  return wheel;
}

function createRimMarks(parent: THREE.Object3D, material: THREE.Material): void {
  for (const angle of [0.28, Math.PI + 0.28]) {
    const mark = new THREE.Mesh(new THREE.TorusGeometry(0.586, 0.027, 6, 12, 0.36), material);
    mark.rotation.z = angle;
    mark.position.z = 0.012;
    parent.add(mark);
  }
}

function createBrakeRotor(
  kit: StudioPropKit,
  parent: THREE.Object3D,
  materials: BikeMaterials,
  z: number,
  radius: number,
): void {
  const rotor = new THREE.Group();
  rotor.position.z = z;
  parent.add(rotor);
  rotor.add(new THREE.Mesh(new THREE.TorusGeometry(radius, 0.012, 6, 40), materials.steel));
  rotor.add(new THREE.Mesh(new THREE.TorusGeometry(radius * 0.45, 0.01, 6, 32), materials.darkSteel));
  for (let index = 0; index < 6; index += 1) {
    const angle = (index / 6) * Math.PI * 2;
    kit.tubeBetween(
      rotor,
      [Math.cos(angle) * radius * 0.42, Math.sin(angle) * radius * 0.42, 0],
      [Math.cos(angle + 0.14) * radius * 0.92, Math.sin(angle + 0.14) * radius * 0.92, 0],
      0.009,
      materials.steel,
    );
  }
}

function createFrame(kit: StudioPropKit, root: THREE.Object3D, materials: BikeMaterials): void {
  const tube = (start: THREE.Vector3, end: THREE.Vector3, radius: number): void => {
    kit.tubeBetween(root, start.toArray(), end.toArray(), radius, materials.frame);
  };
  tube(BOTTOM_BRACKET, SEAT_CLUSTER, 0.07);
  tube(SEAT_CLUSTER, HEAD_TOP, 0.065);
  tube(BOTTOM_BRACKET, HEAD_BOTTOM, 0.09);
  tube(HEAD_BOTTOM, HEAD_TOP, 0.085);

  for (const side of [-0.07, 0.07]) {
    tube(REAR_HUB.clone().setZ(side), SEAT_CLUSTER.clone().setZ(side * 0.7), 0.035);
    tube(REAR_HUB.clone().setZ(side), BOTTOM_BRACKET.clone().setZ(side * 0.7), 0.045);
  }
  kit.cylinder(root, 0.112, 0.112, 0.19, BOTTOM_BRACKET.toArray(), materials.frameEdge, [Math.PI / 2, 0, 0]);
  kit.cylinder(root, 0.087, 0.087, 0.2, REAR_HUB.toArray(), materials.frameEdge, [Math.PI / 2, 0, 0]);
  kit.roundedBox(root, [0.08, 0.2, 0.11], [-1.2, 0.83, 0.15], materials.darkSteel, 0.025, [0, 0, 0.28]);

  // 参考车的荧光绿不是整管喷涂，而是沿上管与后上叉形成连续视觉导线。
  kit.tubeBetween(root, [-0.6, 1.675, 0.063], [0.69, 1.748, 0.063], 0.018, materials.green);
  kit.tubeBetween(root, [-1.27, 0.77, 0.066], [-0.66, 1.66, 0.066], 0.017, materials.green);
  kit.tubeBetween(root, [-1.25, 0.72, 0.082], [-0.18, 0.83, 0.082], 0.016, materials.green);
}

function createForkAndBrakes(
  kit: StudioPropKit,
  steering: THREE.Object3D,
  materials: BikeMaterials,
): void {
  const local = (
    point: readonly [number, number, number],
  ): readonly [number, number, number] => [
    point[0] - HEAD_TOP.x,
    point[1] - HEAD_TOP.y,
    point[2] - HEAD_TOP.z,
  ];
  for (const side of [-0.09, 0.09]) {
    kit.tubeBetween(steering, local([1.32, 0.7, side]), local([1.02, 1.23, side]), 0.055, materials.frameEdge);
    kit.tubeBetween(steering, local([1.02, 1.23, side]), local([0.8, 1.56, side]), 0.036, materials.steel);
  }
  kit.roundedBox(steering, [0.35, 0.1, 0.28], local([0.93, 1.28, 0]), materials.frameEdge, 0.045, [0, 0, -0.56]);
  kit.tubeBetween(steering, local([0.8, 1.56, 0]), local([0.72, 1.78, 0]), 0.055, materials.frameEdge);
  kit.roundedBox(steering, [0.08, 0.24, 0.11], local([1.18, 0.82, 0.135]), materials.darkSteel, 0.025, [0, 0, -0.5]);
  kit.roundedBox(steering, [0.045, 0.32, 0.07], local([1.045, 1.0, 0.151]), materials.green, 0.015, [0, 0, -0.5]);
  kit.roundedBox(steering, [0.045, 0.17, 0.073], local([1.12, 0.88, 0.153]), materials.steel, 0.014, [0, 0, -0.5]);
}

interface TransmissionParts {
  readonly crankset: THREE.Group;
  readonly pedals: readonly [THREE.Group, THREE.Group];
  readonly cassette: THREE.Group;
  readonly jockeyWheels: readonly THREE.Mesh[];
  readonly chainLinks: THREE.InstancedMesh;
  readonly chainPath: THREE.CatmullRomCurve3;
}

function createTransmission(
  kit: StudioPropKit,
  root: THREE.Object3D,
  materials: BikeMaterials,
): TransmissionParts {
  const driveZ = 0.17;
  const crankset = new THREE.Group();
  crankset.name = "merida-crankset";
  crankset.position.copy(BOTTOM_BRACKET);
  root.add(crankset);
  for (const [index, radius] of [0.205, 0.16, 0.115].entries()) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.014, 6, 40), materials.darkSteel);
    ring.position.set(0, 0, driveZ + index * 0.025);
    crankset.add(ring);
  }
  for (let index = 0; index < 5; index += 1) {
    const angle = (index / 5) * Math.PI * 2;
    kit.tubeBetween(
      crankset,
      [0, 0, driveZ],
      [Math.cos(angle) * 0.18, Math.sin(angle) * 0.18, driveZ],
      0.012,
      materials.darkSteel,
    );
  }

  const cassette = new THREE.Group();
  cassette.name = "merida-cassette";
  cassette.position.copy(REAR_HUB);
  root.add(cassette);
  for (let index = 0; index < 8; index += 1) {
    kit.cylinder(
      cassette,
      0.16 - index * 0.012,
      0.16 - index * 0.012,
      0.012,
      [0, 0, 0.12 + index * 0.018],
      index % 2 === 0 ? materials.steel : materials.darkSteel,
      [Math.PI / 2, 0, 0],
    );
  }

  kit.tubeBetween(root, [-1.32, 0.84, driveZ], [-0.16, 0.985, driveZ], 0.008, materials.darkSteel);
  kit.tubeBetween(root, [-1.32, 0.56, driveZ], [-0.16, 0.575, driveZ], 0.008, materials.darkSteel);

  kit.tubeBetween(crankset, [0, 0, 0], [0.38, -0.26, 0.225], 0.027, materials.darkSteel);
  kit.cylinder(crankset, 0.035, 0.035, 0.34, [0.38, -0.26, 0.225], materials.steel, [Math.PI / 2, 0, 0]);
  const frontPedal = new THREE.Group();
  frontPedal.position.set(0.38, -0.26, 0.31);
  crankset.add(frontPedal);
  kit.roundedBox(frontPedal, [0.34, 0.065, 0.12], [0, 0, 0], materials.frameEdge, 0.022);
  kit.tubeBetween(crankset, [0, 0, -0.07], [-0.32, 0.24, -0.12], 0.024, materials.darkSteel);
  const rearPedal = new THREE.Group();
  rearPedal.position.set(-0.32, 0.24, -0.17);
  crankset.add(rearPedal);
  kit.roundedBox(rearPedal, [0.3, 0.06, 0.11], [0, 0, 0], materials.frameEdge, 0.02);

  const derailleur = new THREE.Group();
  derailleur.position.set(-1.29, 0.56, driveZ + 0.02);
  derailleur.rotation.z = -0.16;
  root.add(derailleur);
  kit.tubeBetween(derailleur, [0, 0.08, 0], [-0.08, -0.28, 0], 0.025, materials.darkSteel);
  kit.tubeBetween(derailleur, [-0.08, -0.28, 0], [0.1, -0.42, 0], 0.02, materials.darkSteel);
  const jockeyWheels: THREE.Mesh[] = [];
  for (const [x, y] of [[-0.08, -0.28], [0.1, -0.42]] as const) {
    const jockey = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.012, 6, 24), materials.darkSteel);
    jockey.position.set(x, y, 0.012);
    derailleur.add(jockey);
    jockeyWheels.push(jockey);
  }

  const chainPath = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.32, 0.84, driveZ),
    new THREE.Vector3(-0.72, 0.9, driveZ),
    new THREE.Vector3(-0.16, 0.985, driveZ),
    new THREE.Vector3(0.045, 0.78, driveZ),
    new THREE.Vector3(-0.16, 0.575, driveZ),
    new THREE.Vector3(-0.75, 0.56, driveZ),
    new THREE.Vector3(-1.32, 0.56, driveZ),
    new THREE.Vector3(-1.47, 0.7, driveZ),
  ], true, "catmullrom", 0.16);
  const chainLinks = new THREE.InstancedMesh(
    new RoundedBoxGeometry(0.044, 0.014, 0.02, 2, 0.005),
    materials.steel,
    58,
  );
  chainLinks.name = "merida-chain-links";
  root.add(chainLinks);
  positionChainLinks(chainLinks, chainPath, 0);
  return {
    crankset,
    pedals: [frontPedal, rearPedal],
    cassette,
    jockeyWheels,
    chainLinks,
    chainPath,
  };
}

export function updateStudioMeridaChain(
  parts: StudioMeridaDuke300Parts,
  phase: number,
): void {
  positionChainLinks(parts.chainLinks, parts.chainPath, phase);
}

function positionChainLinks(
  links: THREE.InstancedMesh,
  path: THREE.CatmullRomCurve3,
  phase: number,
): void {
  const dummy = new THREE.Object3D();
  for (let index = 0; index < links.count; index += 1) {
    const progress = (index / links.count + phase) % 1;
    const point = path.getPointAt(progress);
    const tangent = path.getTangentAt(progress);
    dummy.position.copy(point);
    dummy.rotation.set(0, 0, Math.atan2(tangent.y, tangent.x));
    dummy.scale.set(index % 2 === 0 ? 1 : 0.82, 1, 1);
    dummy.updateMatrix();
    links.setMatrixAt(index, dummy.matrix);
  }
  links.instanceMatrix.needsUpdate = true;
}

function createSaddle(
  kit: StudioPropKit,
  root: THREE.Object3D,
  materials: BikeMaterials,
): void {
  kit.tubeBetween(root, SEAT_CLUSTER.toArray(), [-0.76, 2.02, 0], 0.045, materials.darkSteel);
  kit.roundedBox(root, [0.72, 0.11, 0.3], [-0.82, 2.08, 0], materials.rubber, 0.08, [0, 0, 0.05]);
  kit.roundedBox(root, [0.26, 0.09, 0.2], [-0.48, 2.075, 0], materials.rubber, 0.06, [0, 0, -0.05]);
  for (const z of [-0.095, 0.095]) {
    kit.tubeBetween(root, [-0.98, 1.98, z], [-0.66, 2.01, z], 0.012, materials.steel);
  }
}

function createCockpit(
  kit: StudioPropKit,
  steering: THREE.Object3D,
  materials: BikeMaterials,
): void {
  const local = (x: number, y: number, z: number): readonly [number, number, number] => [
    x - HEAD_TOP.x,
    y - HEAD_TOP.y,
    z - HEAD_TOP.z,
  ];
  kit.tubeBetween(steering, [0, 0, 0], local(0.78, 1.94, 0), 0.045, materials.frameEdge);
  kit.tubeBetween(steering, local(0.78, 1.94, 0), local(0.9, 2.02, 0), 0.036, materials.frameEdge);
  const handlebarCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(...local(0.82, 2.0, -0.56)),
    new THREE.Vector3(...local(0.89, 2.02, -0.26)),
    new THREE.Vector3(...local(0.9, 2.02, 0)),
    new THREE.Vector3(...local(0.89, 2.02, 0.26)),
    new THREE.Vector3(...local(0.82, 2.0, 0.56)),
  ]);
  steering.add(new THREE.Mesh(new THREE.TubeGeometry(handlebarCurve, 32, 0.025, 8, false), materials.darkSteel));
  for (const side of [-1, 1]) {
    kit.cylinder(steering, 0.043, 0.043, 0.22, local(0.82, 2, side * 0.49), materials.rubber, [Math.PI / 2, 0, 0]);
    kit.tubeBetween(steering, local(0.86, 1.99, side * 0.36), local(0.98, 1.88, side * 0.34), 0.014, materials.darkSteel);
    kit.roundedBox(steering, [0.19, 0.04, 0.055], local(0.98, 1.88, side * 0.34), materials.darkSteel, 0.014, [0, 0, -0.32]);
  }
  kit.roundedBox(steering, [0.13, 0.13, 0.05], local(0.89, 2.05, 0.12), materials.frameEdge, 0.025);
}

function createControlCables(
  root: THREE.Object3D,
  cableMaterial: THREE.Material,
): void {
  const paths = [
    [new THREE.Vector3(0.86, 1.98, 0.34), new THREE.Vector3(1.18, 1.65, 0.24), new THREE.Vector3(1.2, 0.9, 0.16)],
    [new THREE.Vector3(0.84, 1.98, 0.28), new THREE.Vector3(0.42, 1.6, 0.2), new THREE.Vector3(-0.8, 1.25, 0.19), new THREE.Vector3(-1.18, 0.86, 0.16)],
    [new THREE.Vector3(0.82, 1.98, 0.22), new THREE.Vector3(0.3, 1.52, 0.15), new THREE.Vector3(-0.55, 0.92, 0.17), new THREE.Vector3(-1.3, 0.42, 0.19)],
  ];
  for (const points of paths) {
    const curve = new THREE.CatmullRomCurve3(points);
    root.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 30, 0.008, 6, false), cableMaterial));
  }
}

function createKickstand(
  kit: StudioPropKit,
  root: THREE.Object3D,
  materials: BikeMaterials,
): THREE.Group {
  const kickstand = new THREE.Group();
  kickstand.name = "merida-kickstand";
  kickstand.position.set(-0.82, 0.68, -0.09);
  root.add(kickstand);
  // 脚撑始终留在非传动侧，不能斜穿后轮平面，否则转动的胎块会与撑杆互相穿模。
  kit.tubeBetween(kickstand, [0, 0, 0], [-0.14, -0.58, -0.16], 0.022, materials.darkSteel);
  kit.roundedBox(kickstand, [0.18, 0.035, 0.09], [-0.17, -0.6, -0.17], materials.rubber, 0.015, [0, 0, -0.08]);
  return kickstand;
}

function createFrameDecals(kit: StudioPropKit, root: THREE.Object3D): void {
  createDecal(kit, root, "MERIDA", [1.18, 0.19], [0.34, 1.15, 0.098], 0.56, "#a6ee00", 900);
  createDecal(kit, root, "DUKE 300", [0.88, 0.12], [0.02, 1.715, 0.092], 0.06, "#f0f3ef", 760);
  createDecal(kit, root, "CST SPORT", [0.38, 0.075], [-1.32, 1.315, 0.085], 0, "#e5e7e6", 700);
  createDecal(kit, root, "CST SPORT", [0.38, 0.075], [1.32, 1.315, 0.085], 0, "#e5e7e6", 700);
}

function createDecal(
  kit: StudioPropKit,
  parent: THREE.Object3D,
  text: string,
  size: readonly [number, number],
  position: readonly [number, number, number],
  rotationZ: number,
  color: string,
  weight: number,
): void {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 160;
  const context = canvas.getContext("2d")!;
  context.clearRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = color;
  context.font = `italic ${weight} 112px Arial, sans-serif`;
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillText(text, canvas.width / 2, canvas.height / 2 + 2);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  kit.trackTexture(texture);
  const material = kit.basicMaterial({
    map: texture,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    side: THREE.DoubleSide,
  });
  const decal = new THREE.Mesh(new THREE.PlaneGeometry(...size), material);
  decal.position.set(...position);
  decal.rotation.z = rotationZ;
  decal.renderOrder = 2;
  parent.add(decal);
}
