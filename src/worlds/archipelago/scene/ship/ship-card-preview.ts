// 船型卡片的轻量 Three.js 预览运行时：只服务 Vue 面板里的船型选择卡片。
// 它不参与海岛主场景，也不持有玩家真实船体或航行状态。
import * as THREE from "three";
import { Ship } from "./ship";
import { NoahsArk } from "./noahs-ark";
import type { ShipVariant } from "../../store";

interface PreviewModel {
  group: THREE.Group;
  update(time: number): void;
  dispose(): void;
}

export interface ShipCardPreview {
  dispose(): void;
}

function disposeObject(object: THREE.Object3D): void {
  object.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.geometry?.dispose();
    const materials = Array.isArray(mesh.material)
      ? mesh.material
      : [mesh.material];
    materials.forEach((material) => material.dispose());
  });
}

function createModel(variant: ShipVariant): PreviewModel {
  if (variant === "ark") {
    const ark = new NoahsArk();
    ark.group.scale.setScalar(0.56);
    ark.group.position.y = -0.8;
    return {
      group: ark.group,
      update: (time) => ark.update(time),
      dispose: () => disposeObject(ark.group),
    };
  }

  const ship = new Ship();
  ship.group.scale.setScalar(0.2);
  ship.group.rotation.y = Math.PI;
  ship.group.position.y = -1;
  return {
    group: ship.group,
    update: (time) => {
      ship.group.rotation.y = Math.PI + Math.sin(time * 0.45) * 0.28;
    },
    dispose: () => {
      disposeObject(ship.group);
      disposeObject(ship.wake);
    },
  };
}

export function createShipCardPreview(
  canvas: HTMLCanvasElement,
  variant: ShipVariant,
): ShipCardPreview {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: "low-power",
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
  camera.position.set(0, 4.2, 13);
  camera.lookAt(0, 1.55, 0);
  scene.add(new THREE.HemisphereLight(0xfff5df, 0x263b55, 2.6));
  const key = new THREE.DirectionalLight(0xfff0d6, 3.4);
  key.position.set(4, 7, 6);
  scene.add(key);

  const subject = new THREE.Group();
  const model = createModel(variant);
  subject.add(model.group);
  scene.add(subject);

  let frame = 0;
  let last = performance.now();
  const render = (now: number) => {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    const dpr = Math.min(window.devicePixelRatio, 2);
    const rect = canvas.getBoundingClientRect();
    const width = Math.max(1, Math.floor(rect.width * dpr));
    const height = Math.max(1, Math.floor(rect.height * dpr));
    if (canvas.width !== width || canvas.height !== height) {
      renderer.setSize(rect.width, rect.height, false);
      camera.aspect = rect.width / Math.max(rect.height, 1);
      camera.updateProjectionMatrix();
    }
    const time = now / 1000;
    model.update(time);
    subject.rotation.y += dt * 0.28;
    renderer.render(scene, camera);
    frame = requestAnimationFrame(render);
  };
  frame = requestAnimationFrame(render);

  return {
    dispose() {
      cancelAnimationFrame(frame);
      model.dispose();
      renderer.dispose();
    },
  };
}
