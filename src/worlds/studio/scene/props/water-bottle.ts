// Studio 水杯资产按实物照片还原深蓝透明杯身、容量刻度与青蓝黑双色翻盖结构。
// 模型只负责静态几何和材质；未来的翻盖动画与交互状态由 StudioRoom 持有。
import * as THREE from "three";
import type { StudioPropKit } from "./studio-prop-kit";

const BODY_HEIGHT = 0.82;
const BODY_RADIUS = 0.19;

export interface StudioWaterBottleParts {
  readonly root: THREE.Group;
  readonly flipLid: THREE.Group;
}

export function createStudioWaterBottle(
  kit: StudioPropKit,
  parent: THREE.Object3D,
): StudioWaterBottleParts {
  const root = new THREE.Group();
  root.name = "qiuner-blue-water-bottle";
  root.position.set(1.92, 1.65, -2.82);
  root.rotation.y = -0.12;
  parent.add(root);

  const bottleBlue = kit.physicalMaterial({
    color: 0x0754b7,
    transparent: true,
    opacity: 0.72,
    roughness: 0.12,
    metalness: 0.02,
    transmission: 0.16,
    thickness: 0.12,
    clearcoat: 0.9,
    clearcoatRoughness: 0.12,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const deepBlue = kit.physicalMaterial({
    color: 0x063d91,
    transparent: true,
    opacity: 0.78,
    roughness: 0.2,
    clearcoat: 0.62,
    clearcoatRoughness: 0.18,
  });
  const capBlue = kit.physicalMaterial({
    color: 0x00a9e8,
    roughness: 0.24,
    clearcoat: 0.76,
    clearcoatRoughness: 0.18,
  });
  const blackPlastic = kit.material({ color: 0x10151b, roughness: 0.5, metalness: 0.05 });
  const blackEdge = kit.material({ color: 0x070a0d, roughness: 0.72 });
  const etched = kit.basicMaterial({
    color: 0xb7d7f4,
    transparent: true,
    opacity: 0.56,
    depthWrite: false,
    toneMapped: false,
  });

  createBottleBody(kit, root, bottleBlue, deepBlue, etched);
  const flipLid = createBottleLid(kit, root, capBlue, blackPlastic, blackEdge);
  createCapacityScale(kit, root);
  return { root, flipLid };
}

function createBottleBody(
  kit: StudioPropKit,
  root: THREE.Object3D,
  bottleBlue: THREE.Material,
  deepBlue: THREE.Material,
  etched: THREE.Material,
): void {
  // 实物杯身从窄杯底平滑扩张到杯肩，不能用直筒或外扩底环代替。
  const profile = [
    new THREE.Vector2(0.145, 0),
    new THREE.Vector2(0.15, 0.035),
    new THREE.Vector2(0.157, 0.1),
    new THREE.Vector2(0.17, BODY_HEIGHT * 0.48),
    new THREE.Vector2(0.184, BODY_HEIGHT - 0.1),
    new THREE.Vector2(BODY_RADIUS, BODY_HEIGHT),
    new THREE.Vector2(0.158, BODY_HEIGHT + 0.025),
  ];
  const body = new THREE.Mesh(new THREE.LatheGeometry(profile, 64), bottleBlue);
  root.add(body);

  // 杯底的深色内层和上下加厚环是照片中透明塑料厚度最明显的位置。
  kit.cylinder(root, 0.145, 0.148, 0.045, [0, 0.025, 0], deepBlue);
  root.add(new THREE.Mesh(new THREE.TorusGeometry(0.147, 0.011, 8, 48), deepBlue));
  const shoulderRing = new THREE.Mesh(new THREE.TorusGeometry(0.187, 0.012, 8, 48), deepBlue);
  shoulderRing.position.y = BODY_HEIGHT;
  root.add(shoulderRing);

  // 细窄高光筋打破纯圆柱轮廓，模拟实物杯身的纵向模压面。
  for (const angle of [-1.05, -0.48, 0.48, 1.05]) {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.sin(angle) * 0.153, 0.09, Math.cos(angle) * 0.153),
      new THREE.Vector3(Math.sin(angle) * 0.17, BODY_HEIGHT * 0.5, Math.cos(angle) * 0.17),
      new THREE.Vector3(Math.sin(angle) * 0.187, BODY_HEIGHT - 0.08, Math.cos(angle) * 0.187),
    ]);
    root.add(
      new THREE.Mesh(new THREE.TubeGeometry(curve, 16, 0.0035, 6, false), etched),
    );
  }
}

function createBottleLid(
  kit: StudioPropKit,
  root: THREE.Object3D,
  capBlue: THREE.Material,
  blackPlastic: THREE.Material,
  blackEdge: THREE.Material,
): THREE.Group {
  const lidBaseY = BODY_HEIGHT + 0.07;
  kit.cylinder(root, 0.215, 0.195, 0.15, [0, lidBaseY, 0], capBlue);
  const lowerSeal = new THREE.Mesh(new THREE.TorusGeometry(0.198, 0.018, 10, 48), blackEdge);
  lowerSeal.position.y = BODY_HEIGHT + 0.01;
  lowerSeal.rotation.x = Math.PI / 2;
  root.add(lowerSeal);
  for (let index = 0; index < 28; index += 1) {
    const angle = (index / 28) * Math.PI * 2;
    kit.roundedBox(
      root,
      [0.018, 0.105, 0.022],
      [Math.sin(angle) * 0.207, lidBaseY, Math.cos(angle) * 0.207],
      capBlue,
      0.005,
      [0, angle, 0],
    );
  }

  const crown = new THREE.Mesh(
    new THREE.SphereGeometry(0.19, 48, 24, 0, Math.PI * 2, 0, Math.PI * 0.42),
    capBlue,
  );
  crown.scale.y = 0.38;
  crown.position.y = BODY_HEIGHT + 0.14;
  root.add(crown);

  const flipLid = new THREE.Group();
  flipLid.name = "water-bottle-flip-lid";
  flipLid.position.set(0, BODY_HEIGHT + 0.17, -0.13);
  root.add(flipLid);

  kit.cylinder(flipLid, 0.048, 0.048, 0.24, [0, 0, 0], blackPlastic, [0, 0, Math.PI / 2]);
  kit.roundedBox(flipLid, [0.23, 0.065, 0.29], [0, 0.012, 0.15], blackPlastic, 0.032, [-0.08, 0, 0]);
  kit.roundedBox(flipLid, [0.16, 0.045, 0.2], [0, 0.048, 0.19], blackEdge, 0.025, [-0.08, 0, 0]);

  const spoutCover = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.112, 0.045, 40), blackPlastic);
  spoutCover.position.set(0, 0.06, 0.31);
  flipLid.add(spoutCover);
  const spoutInset = new THREE.Mesh(new THREE.CylinderGeometry(0.073, 0.073, 0.049, 36), blackEdge);
  spoutInset.position.set(0, 0.083, 0.31);
  flipLid.add(spoutInset);

  // 提环由两条侧臂和后端横梁组成，位置参照俯视照片绕过翻盖铰链。
  const carryLoop = new THREE.Group();
  carryLoop.position.set(0, BODY_HEIGHT + 0.17, -0.13);
  root.add(carryLoop);
  for (const x of [-0.14, 0.14]) {
    kit.tubeBetween(carryLoop, [x, 0.005, 0.01], [x, 0.015, -0.22], 0.022, blackPlastic);
  }
  kit.tubeBetween(carryLoop, [-0.14, 0.015, -0.22], [0.14, 0.015, -0.22], 0.027, blackPlastic);

  kit.roundedBox(root, [0.052, 0.09, 0.04], [0, BODY_HEIGHT + 0.22, -0.145], capBlue, 0.018, [-0.12, 0, 0]);
  return flipLid;
}

function createCapacityScale(kit: StudioPropKit, root: THREE.Object3D): void {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 1024;
  const context = canvas.getContext("2d")!;
  context.clearRect(0, 0, canvas.width, canvas.height);
  context.strokeStyle = "rgba(195, 225, 249, 0.72)";
  context.fillStyle = "rgba(195, 225, 249, 0.76)";
  context.lineWidth = 4;
  context.font = "600 42px Arial, sans-serif";
  context.textAlign = "right";
  context.textBaseline = "middle";
  context.fillText("OZ", 214, 48);
  context.fillText("ML", 214, 96);
  const marks = [
    [22, 650],
    [20, 600],
    [18, 550],
    [16, 500],
    [14, 450],
    [12, 400],
    [10, 350],
    [8, 300],
  ] as const;
  marks.forEach(([ounces, milliliters], index) => {
    const y = 172 + index * 96;
    context.beginPath();
    context.moveTo(108, y);
    context.lineTo(index % 2 === 0 ? 184 : 164, y);
    context.stroke();
    context.fillText(String(ounces), 92, y);
    context.font = "500 30px Arial, sans-serif";
    context.fillText(String(milliliters), 238, y);
    context.font = "600 42px Arial, sans-serif";
  });

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  kit.trackTexture(texture);
  const material = kit.basicMaterial({
    map: texture,
    transparent: true,
    opacity: 0.62,
    depthWrite: false,
    toneMapped: false,
    side: THREE.DoubleSide,
  });
  const scale = new THREE.Mesh(new THREE.PlaneGeometry(0.17, 0.64), material);
  scale.position.set(0.055, 0.43, BODY_RADIUS + 0.006);
  scale.rotation.y = -0.18;
  scale.renderOrder = 3;
  root.add(scale);
}
