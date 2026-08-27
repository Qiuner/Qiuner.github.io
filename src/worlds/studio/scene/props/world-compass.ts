// Studio 桌面地球仪负责通往群岛世界的实体触发物、球面细节与命中区。
// 球体自转、Portal 状态和跨世界请求仍由 StudioRoom 与外层 World 协调。
import * as THREE from "three";
import type { StudioPropKit } from "./studio-prop-kit";

const GLOBE_RADIUS = 0.34;
const FRAME_RADIUS = 0.405;
const GLOBE_POSITION = new THREE.Vector3(1.08, 1.65, -3.62);

export interface StudioWorldCompassParts {
  readonly rotor: THREE.Group;
  readonly core: THREE.Mesh;
}

export function createStudioWorldCompass(
  kit: StudioPropKit,
  materials: {
    readonly portalMaterial: THREE.MeshStandardMaterial;
    readonly portalGuideMaterial: THREE.MeshStandardMaterial;
  },
): StudioWorldCompassParts {
  const root = new THREE.Group();
  root.name = "qiuner-desktop-globe";
  root.position.copy(GLOBE_POSITION);
  root.rotation.y = -0.12;
  kit.scene.add(root);

  const blackPlastic = kit.physicalMaterial({
    color: 0x0c0e10,
    roughness: 0.24,
    metalness: 0.08,
    clearcoat: 0.92,
    clearcoatRoughness: 0.16,
  });
  const blackEdge = kit.material({ color: 0x22272a, roughness: 0.34, metalness: 0.38 });
  const axleMetal = kit.material({ color: 0x60686d, roughness: 0.2, metalness: 0.86 });
  const rubber = kit.material({ color: 0x050607, roughness: 0.92, metalness: 0 });

  createGlobeBase(kit, root, blackPlastic, blackEdge, rubber);

  // 支架和地轴共同倾斜，球体只绕自己的局部 Y 轴旋转，保持桌面地球仪的机械关系。
  const tiltedFrame = new THREE.Group();
  tiltedFrame.name = "desktop-globe-frame";
  tiltedFrame.position.y = 0.79;
  tiltedFrame.rotation.z = -THREE.MathUtils.degToRad(23.5);
  root.add(tiltedFrame);
  createMeridianFrame(kit, tiltedFrame, blackPlastic, blackEdge, axleMetal);

  // 球面贴图由 Three.js examples 地球资源缩放转码，本地加载以避免运行时依赖外网。
  const earthMap = kit.loadTexture("/assets/studio-earth-globe-1024.webp");
  earthMap.colorSpace = THREE.SRGBColorSpace;
  earthMap.wrapS = THREE.RepeatWrapping;
  const earthNormal = kit.loadTexture("/assets/studio-earth-normal-1024.webp");
  earthNormal.wrapS = THREE.RepeatWrapping;
  materials.portalMaterial.map = earthMap;
  materials.portalMaterial.emissiveMap = earthMap;
  materials.portalMaterial.normalMap = earthNormal;
  materials.portalMaterial.normalScale.set(0.2, 0.2);
  materials.portalMaterial.color.setHex(0xffffff);
  materials.portalMaterial.emissive.setHex(0xb7d9e5);
  materials.portalMaterial.needsUpdate = true;

  const rotor = new THREE.Group();
  rotor.name = "desktop-globe-rotor";
  rotor.rotation.y = -0.32;
  tiltedFrame.add(rotor);
  const core = new THREE.Mesh(
    new THREE.SphereGeometry(GLOBE_RADIUS, 64, 48),
    materials.portalMaterial,
  );
  core.name = "desktop-globe-surface";
  core.renderOrder = 1;
  rotor.add(core);

  createGlobeGraticule(kit, rotor, materials.portalGuideMaterial);
  const clearCoat = new THREE.Mesh(
    new THREE.SphereGeometry(GLOBE_RADIUS + 0.006, 48, 32),
    kit.physicalMaterial({
      color: 0xa7e6f2,
      transparent: true,
      opacity: 0.055,
      roughness: 0.06,
      metalness: 0,
      clearcoat: 1,
      clearcoatRoughness: 0.04,
      depthWrite: false,
    }),
  );
  clearCoat.userData.noShadow = true;
  clearCoat.renderOrder = 3;
  rotor.add(clearCoat);

  kit.addHitTarget("portal-archipelago", [1.08, 1.28, 0.92], [1.08, 2.22, -3.62]);
  return { rotor, core };
}

function createGlobeBase(
  kit: StudioPropKit,
  root: THREE.Object3D,
  blackPlastic: THREE.Material,
  blackEdge: THREE.Material,
  rubber: THREE.Material,
): void {
  const baseProfile = [
    new THREE.Vector2(0.34, 0.015),
    new THREE.Vector2(0.365, 0.035),
    new THREE.Vector2(0.36, 0.075),
    new THREE.Vector2(0.31, 0.105),
    new THREE.Vector2(0.2, 0.125),
    new THREE.Vector2(0.13, 0.18),
    new THREE.Vector2(0.09, 0.3),
    new THREE.Vector2(0.1, 0.39),
  ];
  root.add(new THREE.Mesh(new THREE.LatheGeometry(baseProfile, 56), blackPlastic));

  const foot = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.014, 8, 64), rubber);
  foot.position.y = 0.014;
  foot.rotation.x = Math.PI / 2;
  root.add(foot);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.315, 0.009, 8, 64), blackEdge);
  rim.position.y = 0.1;
  rim.rotation.x = Math.PI / 2;
  root.add(rim);
  kit.cylinder(root, 0.115, 0.105, 0.055, [0, 0.405, 0], blackEdge);
}

function createMeridianFrame(
  kit: StudioPropKit,
  tiltedFrame: THREE.Object3D,
  blackPlastic: THREE.Material,
  blackEdge: THREE.Material,
  axleMetal: THREE.Material,
): void {
  const outerBand = new THREE.Mesh(
    new THREE.TorusGeometry(FRAME_RADIUS, 0.02, 12, 96),
    blackPlastic,
  );
  tiltedFrame.add(outerBand);
  const innerEdge = new THREE.Mesh(
    new THREE.TorusGeometry(FRAME_RADIUS - 0.027, 0.006, 8, 96),
    blackEdge,
  );
  tiltedFrame.add(innerEdge);

  kit.cylinder(tiltedFrame, 0.009, 0.009, 0.79, [0, 0, 0], axleMetal);
  for (const direction of [-1, 1]) {
    const y = direction * 0.39;
    kit.cylinder(tiltedFrame, 0.052, 0.046, 0.075, [0, y, 0], blackPlastic);
    kit.cylinder(tiltedFrame, 0.03, 0.03, 0.018, [0, direction * 0.432, 0], axleMetal);
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.048, 0.006, 8, 32), blackEdge);
    collar.position.y = direction * 0.365;
    collar.rotation.x = Math.PI / 2;
    tiltedFrame.add(collar);
  }

  // 只在朝向观察者的一侧放置刻度，避免整圈细线在小尺寸下变成噪点。
  for (let index = 0; index <= 24; index += 1) {
    const angle = THREE.MathUtils.lerp(-1.38, 1.38, index / 24);
    const major = index % 4 === 0;
    kit.roundedBox(
      tiltedFrame,
      [major ? 0.036 : 0.022, 0.005, 0.008],
      [Math.cos(angle) * FRAME_RADIUS, Math.sin(angle) * FRAME_RADIUS, 0.022],
      axleMetal,
      0.002,
      [0, 0, angle],
    );
  }
}

function createGlobeGraticule(
  kit: StudioPropKit,
  parent: THREE.Object3D,
  equatorMaterial: THREE.Material,
): void {
  const gridMaterial = new THREE.LineBasicMaterial({
    color: 0xd9edf0,
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
  });
  kit.trackMaterial(gridMaterial);
  for (const latitude of [-60, -30, 30, 60]) {
    const angle = THREE.MathUtils.degToRad(latitude);
    const radius = Math.cos(angle) * (GLOBE_RADIUS + 0.004);
    const y = Math.sin(angle) * (GLOBE_RADIUS + 0.004);
    const points = Array.from({ length: 96 }, (_, index) => {
      const longitude = (index / 96) * Math.PI * 2;
      return new THREE.Vector3(Math.cos(longitude) * radius, y, Math.sin(longitude) * radius);
    });
    const parallel = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(points), gridMaterial);
    parallel.renderOrder = 2;
    parent.add(parallel);
  }
  for (let longitude = 0; longitude < 180; longitude += 30) {
    const angle = THREE.MathUtils.degToRad(longitude);
    const points = Array.from({ length: 96 }, (_, index) => {
      const latitude = (index / 96) * Math.PI * 2;
      return new THREE.Vector3(
        Math.cos(latitude) * Math.cos(angle) * (GLOBE_RADIUS + 0.004),
        Math.sin(latitude) * (GLOBE_RADIUS + 0.004),
        Math.cos(latitude) * Math.sin(angle) * (GLOBE_RADIUS + 0.004),
      );
    });
    const meridian = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(points), gridMaterial);
    meridian.renderOrder = 2;
    parent.add(meridian);
  }
  const equator = new THREE.Mesh(
    new THREE.TorusGeometry(GLOBE_RADIUS + 0.006, 0.0028, 6, 96),
    equatorMaterial,
  );
  equator.rotation.x = Math.PI / 2;
  equator.renderOrder = 2;
  parent.add(equator);
}
