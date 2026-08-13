// 3D 资产墙的独立预览运行时；每个 canvas 拥有自己的轻量 renderer。
// 预览按可见范围延迟初始化并集中释放，避免资产页一次性占满 GPU 资源。
import * as THREE from "three";
import type { IslandDef } from "./worlds/archipelago/islands";
import { IslandObject } from "./worlds/archipelago/scene/island/island";
import { ISLAND_PROPS } from "./worlds/archipelago/scene/island/island-props";
import { createMobileBoostModel } from "./worlds/archipelago/scene/ship/mobile-boost-model";
import { Ship } from "./worlds/archipelago/scene/ship/ship";
import { FlyingDutchman } from "./worlds/archipelago/scene/landmarks/flying-dutchman";
import { FlyingDutchmanV2 } from "./worlds/archipelago/scene/landmarks/flying-dutchman-v2";
import { AncientJunglePortal } from "./worlds/archipelago/scene/landmarks/ancient-jungle-portal";
import { VoxelNetherPortal } from "./worlds/archipelago/scene/landmarks/voxel-nether-portal";
import { TidepoolArenaPortal } from "./worlds/archipelago/scene/landmarks/tidepool-arena-portal";
import { KameIslandScene } from "./worlds/archipelago/scene/island/kame-island-scene";
import { ArchipelagoMaelstrom } from "./worlds/archipelago/scene/landmarks/archipelago-maelstrom";
import { ArchipelagoMaelstromV2 } from "./worlds/archipelago/scene/landmarks/archipelago-maelstrom-v2";
import { CharybdisWhirlpool } from "./worlds/archipelago/scene/landmarks/charybdis-whirlpool";
import { BabelTower } from "./worlds/archipelago/scene/landmarks/babel-tower";
import { NoahsArk } from "./worlds/archipelago/scene/ship/noahs-ark";
import { DAY } from "./worlds/archipelago/scene/env/themes";
import { hashString, mulberry32 } from "./worlds/archipelago/scene/core/rng";

type PreviewDisposer = () => void;

interface PreviewRuntime {
  renderer: THREE.WebGLRenderer;
  camera: THREE.PerspectiveCamera;
  scene: THREE.Scene;
  subject: THREE.Object3D;
  update?: (time: number, dt: number) => void;
}

type IslandPreviewTheme = IslandDef["theme"];

interface IslandPreviewSpec {
  theme: IslandPreviewTheme;
  seedId: string;
  name: string;
  scale?: number;
  cameraY?: number;
  cameraZ?: number;
  lookAtY?: number;
  rotationY?: number;
}

interface LandmarkPreviewSpec {
  index: number;
  title: string;
  seedId: string;
  scale: number;
  cameraY: number;
  cameraZ: number;
  lookAtY: number;
  subjectY: number;
}

const previews: PreviewRuntime[] = [];
const disposers: PreviewDisposer[] = [];
const initializedPreviewCanvases = new Set<HTMLCanvasElement>();
let lastTime = performance.now();
let boostPulseTimer: number | null = null;
let activeDialogCanvas: HTMLCanvasElement | null = null;
let activeCanvasAnchor: Comment | null = null;
let galleryCurrent = 3;
let galleryTarget = 3;
let galleryPointerDown = false;
let galleryPointerStartX = 0;
let galleryPointerStartTarget = 0;
let galleryDragDistance = 0;
let suppressNextGalleryClick = false;

function createRuntime(canvas: HTMLCanvasElement): PreviewRuntime {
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
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
  camera.position.set(0, 4.4, 12);
  camera.lookAt(0, 1.7, 0);

  const subject = new THREE.Group();
  scene.add(subject);
  scene.add(new THREE.HemisphereLight(0xfff5df, 0x263b55, 2.6));

  const key = new THREE.DirectionalLight(0xfff0ce, 3.5);
  key.position.set(-4, 8, 7);
  scene.add(key);

  const fill = new THREE.DirectionalLight(0x7de6ff, 1.1);
  fill.position.set(5, 3, -6);
  scene.add(fill);

  return { renderer, camera, scene, subject };
}

function resizePreview(runtime: PreviewRuntime): void {
  const canvas = runtime.renderer.domElement;
  const width = Math.max(1, Math.floor(canvas.clientWidth));
  const height = Math.max(1, Math.floor(canvas.clientHeight));
  const size = runtime.renderer.getSize(new THREE.Vector2());
  if (size.x !== width || size.y !== height) {
    runtime.renderer.setSize(width, height, false);
    runtime.camera.aspect = width / height;
    runtime.camera.updateProjectionMatrix();
  }
}

function disposeObject(object: THREE.Object3D): void {
  object.traverse((node) => {
    const mesh = node as THREE.Mesh;
    mesh.geometry?.dispose();
    const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    materials.forEach((material) => material?.dispose());
  });
}

function setIslandProductCamera(camera: THREE.PerspectiveCamera): void {
  camera.fov = 26;
  camera.near = 0.1;
  camera.far = 120;
  camera.position.set(0, 7.4, 9.6);
  camera.lookAt(0, -0.05, 0);
  camera.updateProjectionMatrix();
}

function createIslandPreviewBase(): THREE.Group {
  const group = new THREE.Group();
  const lagoon = new THREE.Mesh(
    new THREE.CircleGeometry(3.1, 56),
    new THREE.MeshBasicMaterial({
      color: "#6fd7d6",
      transparent: true,
      opacity: 0.95,
    }),
  );
  lagoon.rotation.x = -Math.PI / 2;
  lagoon.position.y = -1.02;

  const shallow = new THREE.Mesh(
    new THREE.RingGeometry(1.42, 2.42, 64),
    new THREE.MeshBasicMaterial({
      color: "#f6f1bf",
      transparent: true,
      opacity: 0.62,
      side: THREE.DoubleSide,
    }),
  );
  shallow.rotation.x = -Math.PI / 2;
  shallow.position.y = -1.0;

  const foam = new THREE.Mesh(
    new THREE.RingGeometry(2.08, 2.7, 72),
    new THREE.MeshBasicMaterial({
      color: "#ffffff",
      transparent: true,
      opacity: 0.5,
      side: THREE.DoubleSide,
    }),
  );
  foam.rotation.x = -Math.PI / 2;
  foam.position.y = -0.98;

  group.add(lagoon, shallow, foam);
  return group;
}

function createLandmarkBase(): THREE.Group {
  const group = new THREE.Group();
  const sand = new THREE.Mesh(
    new THREE.CylinderGeometry(2.1, 2.55, 0.26, 16),
    new THREE.MeshLambertMaterial({ color: "#d8c089", flatShading: true }),
  );
  sand.position.y = -1.0;
  const wet = new THREE.Mesh(
    new THREE.CylinderGeometry(2.3, 2.45, 0.1, 16),
    new THREE.MeshLambertMaterial({ color: "#ad8b59", flatShading: true }),
  );
  wet.position.y = -1.12;
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(1.35, 2.55, 52),
    new THREE.MeshBasicMaterial({
      color: "#ffffff",
      transparent: true,
      opacity: 0.28,
      side: THREE.DoubleSide,
    }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = -1.02;
  group.add(wet, sand, ring);
  return group;
}

function createIslandDef(theme: IslandDef["theme"], id: string, name: string): IslandDef {
  return {
    id,
    name,
    builder: "QIUNER",
    description: "Asset preview",
    theme,
    position: [0, 0],
    projects: [{ id: `${id}-project`, name: "Preview", url: "#" }],
    photos: [],
  };
}

function setLandmarkCamera(camera: THREE.PerspectiveCamera, spec: LandmarkPreviewSpec): void {
  camera.fov = 28;
  camera.near = 0.1;
  camera.far = 120;
  camera.position.set(0, spec.cameraY, spec.cameraZ);
  camera.lookAt(0, spec.lookAtY, 0);
  camera.updateProjectionMatrix();
}

function attachLandmarkPreview(
  canvas: HTMLCanvasElement,
  spec: LandmarkPreviewSpec,
): void {
  const runtime = createRuntime(canvas);
  setLandmarkCamera(runtime.camera, spec);
  const base = createLandmarkBase();
  const propGroup = new THREE.Group();
  propGroup.position.y = spec.subjectY;
  propGroup.scale.setScalar(spec.scale);
  base.add(propGroup);
  runtime.subject.add(base);

  const rng = mulberry32(hashString(spec.seedId));
  const update = ISLAND_PROPS[spec.index]?.(propGroup, {
    ang: rng() * Math.PI * 2,
    rng,
    px: 0,
    pz: 0,
    addSmoke: () => undefined,
  });

  runtime.subject.rotation.y = -0.18;
  runtime.update = (time, _dt) => {
    runtime.subject.rotation.y = -0.18 + Math.sin(time * 0.34) * 0.08;
    update?.(time, 0.5);
  };

  previews.push(runtime);
  disposers.push(() => {
    disposeObject(base);
    runtime.renderer.dispose();
  });
}

function attachShipPreview(canvas: HTMLCanvasElement): void {
  const runtime = createRuntime(canvas);
  const ship = new Ship();
  ship.group.scale.setScalar(0.23);
  ship.group.rotation.y = Math.PI;
  runtime.subject.add(ship.group);
  runtime.subject.position.y = -0.85;
  runtime.update = (time) => {
    runtime.subject.rotation.y = Math.sin(time * 0.45) * 0.35;
  };
  previews.push(runtime);
  disposers.push(() => {
    disposeObject(ship.group);
    disposeObject(ship.wake);
    runtime.renderer.dispose();
  });
}

function attachFlyingDutchmanPreview(canvas: HTMLCanvasElement): void {
  const runtime = createRuntime(canvas);
  const ship = new FlyingDutchman();
  ship.group.scale.setScalar(0.55);
  ship.group.position.y = -0.9;
  runtime.subject.add(ship.group);
  runtime.update = (time) => ship.update(time);
  previews.push(runtime);
  disposers.push(() => {
    disposeObject(ship.group);
    runtime.renderer.dispose();
  });
}

function attachFlyingDutchmanV2Preview(canvas: HTMLCanvasElement): void {
  const runtime = createRuntime(canvas);
  const ship = new FlyingDutchmanV2();
  ship.group.scale.setScalar(0.48);
  ship.group.position.y = -1.05;
  runtime.subject.add(ship.group);
  runtime.update = (time) => ship.update(time);
  previews.push(runtime);
  disposers.push(() => {
    disposeObject(ship.group);
    runtime.renderer.dispose();
  });
}

function attachAncientJunglePortalPreview(canvas: HTMLCanvasElement): void {
  const runtime = createRuntime(canvas);
  runtime.camera.fov = 31;
  runtime.camera.position.set(0, 2.4, 14.5);
  runtime.camera.lookAt(0, 0.25, 0);
  runtime.camera.updateProjectionMatrix();
  const portal = new AncientJunglePortal();
  portal.group.scale.setScalar(0.78);
  portal.group.position.y = -0.15;
  portal.group.rotation.y = -0.08;
  runtime.subject.add(portal.group);
  runtime.update = (time) => portal.update(time);
  previews.push(runtime);
  disposers.push(() => {
    disposeObject(portal.group);
    runtime.renderer.dispose();
  });
}

function attachVoxelNetherPortalPreview(canvas: HTMLCanvasElement): void {
  const runtime = createRuntime(canvas);
  runtime.camera.fov = 31;
  runtime.camera.position.set(0, 2.1, 13.4);
  runtime.camera.lookAt(0, -0.1, 0);
  runtime.camera.updateProjectionMatrix();
  const portal = new VoxelNetherPortal();
  portal.group.scale.setScalar(0.86);
  portal.group.position.y = 0.05;
  portal.group.rotation.y = -0.1;
  runtime.subject.add(portal.group);
  runtime.update = (time) => portal.update(time);
  previews.push(runtime);
  disposers.push(() => {
    disposeObject(portal.group);
    runtime.renderer.dispose();
  });
}

function attachTidepoolArenaPortalPreview(canvas: HTMLCanvasElement): void {
  const runtime = createRuntime(canvas);
  runtime.camera.fov = 30;
  runtime.camera.position.set(0, 7.7, 9.7);
  runtime.camera.lookAt(0, 0, 0);
  runtime.camera.updateProjectionMatrix();
  const portal = new TidepoolArenaPortal();
  portal.group.scale.setScalar(0.65);
  portal.group.rotation.y = -0.14;
  runtime.subject.add(portal.group);
  runtime.update = (time) => portal.update(time);
  previews.push(runtime);
  disposers.push(() => {
    disposeObject(portal.group);
    runtime.renderer.dispose();
  });
}

function attachKameIslandPreview(canvas: HTMLCanvasElement): void {
  const runtime = createRuntime(canvas);
  runtime.camera.fov = 29;
  runtime.camera.position.set(7.4, 5.8, 10.8);
  runtime.camera.lookAt(0, 1.45, 0);
  runtime.camera.updateProjectionMatrix();
  const island = new KameIslandScene();
  island.group.scale.setScalar(0.49);
  island.group.position.y = -0.7;
  runtime.subject.add(island.group);
  runtime.update = (time) => {
    island.update(time);
    runtime.subject.rotation.y = -0.12 + Math.sin(time * 0.28) * 0.06;
  };
  previews.push(runtime);
  disposers.push(() => {
    disposeObject(island.group);
    runtime.renderer.dispose();
  });
}

function attachArchipelagoMaelstromPreview(canvas: HTMLCanvasElement): void {
  const runtime = createRuntime(canvas);
  runtime.camera.fov = 30;
  runtime.camera.position.set(9.4, 12.2, 17.2);
  runtime.camera.lookAt(0, -1.05, 0);
  runtime.camera.updateProjectionMatrix();
  const maelstrom = new ArchipelagoMaelstrom();
  maelstrom.group.scale.setScalar(0.42);
  maelstrom.group.position.y = -1.1;
  runtime.subject.add(maelstrom.group);
  runtime.update = (time) => {
    maelstrom.update(time, DAY, 0);
    runtime.subject.rotation.y = -0.18 + Math.sin(time * 0.24) * 0.04;
  };
  previews.push(runtime);
  disposers.push(() => {
    disposeObject(maelstrom.group);
    runtime.renderer.dispose();
  });
}

function attachArchipelagoMaelstromV2Preview(canvas: HTMLCanvasElement): void {
  const runtime = createRuntime(canvas);
  runtime.camera.fov = 30;
  runtime.camera.position.set(10.7, 11.1, 17.3);
  runtime.camera.lookAt(0, 2.15, 0);
  runtime.camera.updateProjectionMatrix();
  const maelstrom = new ArchipelagoMaelstromV2();
  maelstrom.group.scale.setScalar(0.43);
  maelstrom.group.position.y = -1.05;
  runtime.subject.add(maelstrom.group);
  runtime.update = (time) => {
    maelstrom.update(time, DAY, 0);
    runtime.subject.rotation.y = -0.2 + Math.sin(time * 0.22) * 0.045;
  };
  previews.push(runtime);
  disposers.push(() => {
    maelstrom.dispose();
    disposeObject(maelstrom.group);
    runtime.renderer.dispose();
  });
}

function attachCharybdisWhirlpoolPreview(canvas: HTMLCanvasElement): void {
  const runtime = createRuntime(canvas);
  runtime.camera.fov = 29;
  runtime.camera.position.set(5.4, 16.8, 10.6);
  runtime.camera.lookAt(0, -0.55, 0);
  runtime.camera.updateProjectionMatrix();
  const charybdis = new CharybdisWhirlpool();
  charybdis.group.scale.setScalar(0.5);
  charybdis.group.position.y = -0.4;
  runtime.subject.add(charybdis.group);
  runtime.update = (time) => {
    charybdis.update(time);
    runtime.subject.rotation.y = -0.25 + Math.sin(time * 0.2) * 0.045;
  };
  previews.push(runtime);
  disposers.push(() => {
    charybdis.dispose();
    disposeObject(charybdis.group);
    runtime.renderer.dispose();
  });
}

function attachBabelTowerPreview(canvas: HTMLCanvasElement): void {
  const runtime = createRuntime(canvas);
  runtime.camera.fov = 26;
  runtime.camera.position.set(12.8, 12.2, 22.6);
  runtime.camera.lookAt(0, 9.1, 0);
  runtime.camera.updateProjectionMatrix();
  const tower = new BabelTower();
  tower.group.scale.setScalar(0.56);
  tower.group.position.y = 3.65;
  runtime.subject.add(tower.group);
  runtime.update = (time) => {
    tower.update(time);
    runtime.subject.rotation.y = -0.38 + Math.sin(time * 0.22) * 0.08;
  };
  previews.push(runtime);
  disposers.push(() => {
    disposeObject(tower.group);
    runtime.renderer.dispose();
  });
}

function attachNoahsArkPreview(canvas: HTMLCanvasElement): void {
  const runtime = createRuntime(canvas);
  runtime.camera.fov = 31;
  runtime.camera.position.set(9.5, 8.1, 20.5);
  runtime.camera.lookAt(0, 3.25, 0);
  runtime.camera.updateProjectionMatrix();
  const ark = new NoahsArk();
  ark.group.scale.setScalar(0.66);
  ark.group.position.y = -0.5;
  runtime.subject.add(ark.group);
  runtime.update = (time) => {
    ark.update(time);
    runtime.subject.rotation.y = -0.08 + Math.sin(time * 0.18) * 0.055;
  };
  previews.push(runtime);
  disposers.push(() => {
    disposeObject(ark.group);
    runtime.renderer.dispose();
  });
}

function attachIslandPreview(
  canvas: HTMLCanvasElement,
  spec: IslandPreviewSpec,
): void {
  const runtime = createRuntime(canvas);
  setIslandProductCamera(runtime.camera);
  if (spec.cameraY !== undefined || spec.cameraZ !== undefined || spec.lookAtY !== undefined) {
    runtime.camera.position.set(0, spec.cameraY ?? 7.4, spec.cameraZ ?? 9.6);
    runtime.camera.lookAt(0, spec.lookAtY ?? -0.05, 0);
    runtime.camera.updateProjectionMatrix();
  }
  const previewBase = createIslandPreviewBase();
  const island = new IslandObject(createIslandDef(spec.theme, spec.seedId, spec.name));
  const islandFrame = new THREE.Group();
  islandFrame.scale.setScalar(spec.scale ?? 0.095);
  islandFrame.add(island.group);
  runtime.subject.add(previewBase, islandFrame);
  runtime.subject.position.y = -0.2;
  runtime.subject.rotation.y = spec.rotationY ?? -0.48;
  runtime.update = (time, dt) => {
    island.update(time, dt, "visited", true, 0);
    runtime.subject.rotation.y = (spec.rotationY ?? -0.48) + Math.sin(time * 0.35) * 0.06;
    previewBase.rotation.z = Math.sin(time * 0.4) * 0.015;
  };
  previews.push(runtime);
  disposers.push(() => {
    disposeObject(previewBase);
    disposeObject(island.group);
    runtime.renderer.dispose();
  });
}

function attachBoostPreview(canvas: HTMLCanvasElement): void {
  const runtime = createRuntime(canvas);
  const boost = createMobileBoostModel();
  runtime.subject.add(boost.group);
  previews.push(runtime);
  let active = false;
  const onEnter = () => {
    active = true;
    boost.setActive(true);
  };
  const onLeave = () => {
    active = false;
    boost.setActive(false);
  };
  canvas.addEventListener("pointerenter", onEnter);
  canvas.addEventListener("pointerleave", onLeave);
  boost.setActive(false);
  boostPulseTimer = window.setInterval(() => {
    if (!active) boost.setActive(Math.sin(performance.now() * 0.003) > 0);
  }, 900);
  disposers.push(() => {
    canvas.removeEventListener("pointerenter", onEnter);
    canvas.removeEventListener("pointerleave", onLeave);
    boost.dispose();
    runtime.renderer.dispose();
  });
}

function wrapGalleryOffset(offset: number, total: number): number {
  const wrapped = ((offset % total) + total) % total;
  return wrapped > total / 2 ? wrapped - total : wrapped;
}

function updateCircularGallery(): void {
  const gallery = document.querySelector<HTMLElement>("[data-asset-gallery]");
  if (!gallery) return;

  const cards = Array.from(gallery.querySelectorAll<HTMLElement>(".asset-card"));
  if (cards.length === 0) return;

  galleryCurrent += (galleryTarget - galleryCurrent) * 0.075;
  const width = gallery.clientWidth || window.innerWidth;
  const height = gallery.clientHeight || 520;
  const spacing = Math.min(Math.max(width * 0.21, 180), 300);
  const bend = Math.min(Math.max(height * 0.28, 116), 188);
  const arcDepth = 0.31;
  const tiltZ = 7.2;
  const tiltY = 10.5;
  const visibleRange = Math.max(3.3, width / spacing + 0.8);

  cards.forEach((card, index) => {
    const offset = wrapGalleryOffset(index - galleryCurrent, cards.length);
    const distance = Math.abs(offset);
    const clamped = Math.min(distance, visibleRange);
    const x = offset * spacing;
    const y = Math.pow(clamped, 1.72) * bend * arcDepth;
    const z = -Math.pow(clamped, 1.22) * 118;
    const rotateZ = -offset * tiltZ;
    const rotateY = -offset * tiltY;
    const scale = Math.max(0.72, 1 - clamped * 0.055);
    const opacity = distance > visibleRange ? 0 : Math.max(0.16, 1 - clamped * 0.14);

    card.style.transform = [
      "translate3d(-50%, -50%, 0)",
      `translate3d(${x}px, ${y}px, ${z}px)`,
      `rotateY(${rotateY}deg)`,
      `rotateZ(${rotateZ}deg)`,
      `scale(${scale})`,
    ].join(" ");
    card.style.opacity = String(opacity);
    card.style.filter = `saturate(${Math.max(0.72, 1 - clamped * 0.05)}) brightness(${Math.max(0.62, 1 - clamped * 0.07)})`;
    card.style.zIndex = String(1000 - Math.round(distance * 100));
    card.style.pointerEvents = distance > 2.65 ? "none" : "auto";

    const canvas = card.querySelector<HTMLCanvasElement>("[data-asset-preview]");
    if (canvas && distance <= Math.min(visibleRange, 4.2)) {
      attachPreviewForCanvas(canvas);
    }
  });
}

function initCircularGallery(): void {
  const gallery = document.querySelector<HTMLElement>("[data-asset-gallery]");
  if (!gallery) return;

  const moveBy = (delta: number): void => {
    galleryTarget += delta;
  };

  const onWheel = (event: WheelEvent): void => {
    event.preventDefault();
    const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
    moveBy(Math.sign(delta) * 0.78);
  };

  const onPointerDown = (event: PointerEvent): void => {
    galleryPointerDown = true;
    galleryPointerStartX = event.clientX;
    galleryPointerStartTarget = galleryTarget;
    galleryDragDistance = 0;
    gallery.setPointerCapture(event.pointerId);
  };

  const onPointerMove = (event: PointerEvent): void => {
    if (!galleryPointerDown) return;
    galleryDragDistance = event.clientX - galleryPointerStartX;
    galleryTarget = galleryPointerStartTarget - galleryDragDistance / 185;
    if (Math.abs(galleryDragDistance) > 6) suppressNextGalleryClick = true;
  };

  const onPointerUp = (event: PointerEvent): void => {
    if (!galleryPointerDown) return;
    galleryPointerDown = false;
    gallery.releasePointerCapture(event.pointerId);
    galleryTarget = Math.round(galleryTarget);
  };

  const onClick = (event: MouseEvent): void => {
    if (!suppressNextGalleryClick) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    suppressNextGalleryClick = false;
  };

  const onKeyDown = (event: KeyboardEvent): void => {
    if (event.key === "ArrowRight") {
      event.preventDefault();
      moveBy(1);
    }
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      moveBy(-1);
    }
    if (event.key === "Home") {
      event.preventDefault();
      galleryTarget = 0;
    }
  };

  gallery.addEventListener("wheel", onWheel, { passive: false });
  gallery.addEventListener("pointerdown", onPointerDown);
  gallery.addEventListener("pointermove", onPointerMove);
  gallery.addEventListener("pointerup", onPointerUp);
  gallery.addEventListener("pointercancel", onPointerUp);
  gallery.addEventListener("click", onClick, true);
  gallery.addEventListener("keydown", onKeyDown);

  disposers.push(() => {
    gallery.removeEventListener("wheel", onWheel);
    gallery.removeEventListener("pointerdown", onPointerDown);
    gallery.removeEventListener("pointermove", onPointerMove);
    gallery.removeEventListener("pointerup", onPointerUp);
    gallery.removeEventListener("pointercancel", onPointerUp);
    gallery.removeEventListener("click", onClick, true);
    gallery.removeEventListener("keydown", onKeyDown);
  });
}

function renderLoop(now: number): void {
  const time = now * 0.001;
  const dt = Math.min((now - lastTime) * 0.001, 0.05);
  lastTime = now;
  updateCircularGallery();
  previews.forEach((runtime) => {
    resizePreview(runtime);
    runtime.update?.(time, dt);
    runtime.renderer.render(runtime.scene, runtime.camera);
  });
  requestAnimationFrame(renderLoop);
}

function attachPreviewForCanvas(canvas: HTMLCanvasElement): void {
  if (initializedPreviewCanvases.has(canvas)) return;
  initializedPreviewCanvases.add(canvas);
  try {
    const preview = canvas.dataset.assetPreview;
    if (preview === "ship") attachShipPreview(canvas);
    if (preview === "flying-dutchman") attachFlyingDutchmanPreview(canvas);
    if (preview === "flying-dutchman-v2") attachFlyingDutchmanV2Preview(canvas);
    if (preview === "ancient-jungle-portal") attachAncientJunglePortalPreview(canvas);
    if (preview === "voxel-nether-portal") attachVoxelNetherPortalPreview(canvas);
    if (preview === "tidepool-arena-portal") attachTidepoolArenaPortalPreview(canvas);
    if (preview === "kame-island-scene") attachKameIslandPreview(canvas);
    if (preview === "archipelago-maelstrom") attachArchipelagoMaelstromPreview(canvas);
    if (preview === "archipelago-maelstrom-v2") attachArchipelagoMaelstromV2Preview(canvas);
    if (preview === "charybdis-whirlpool") attachCharybdisWhirlpoolPreview(canvas);
    if (preview === "babel-tower") attachBabelTowerPreview(canvas);
    if (preview === "noahs-ark") attachNoahsArkPreview(canvas);
    if (preview === "forest-dome") attachIslandPreview(canvas, { theme: "forest", seedId: "asset-10", name: "森林岛 · 圆丘", scale: 0.086, cameraY: 8.2, cameraZ: 11.9, lookAtY: 0.25, rotationY: -0.32 });
    if (preview === "forest-double") attachIslandPreview(canvas, { theme: "forest", seedId: "asset-2", name: "森林岛 · 双丘" });
    if (preview === "forest-tiered") attachIslandPreview(canvas, { theme: "forest", seedId: "asset-15", name: "森林岛 · 层叠", scale: 0.1, cameraY: 6.3, cameraZ: 10.6, lookAtY: 0.9, rotationY: -0.64 });
    if (preview === "forest-pillar") attachIslandPreview(canvas, { theme: "forest", seedId: "asset-4", name: "森林岛 · 峰柱" });
    if (preview === "volcano-island") attachIslandPreview(canvas, { theme: "volcano", seedId: "asset-volcano", name: "火山岛" });
    if (preview === "snow-spire") attachIslandPreview(canvas, { theme: "snow", seedId: "asset-6", name: "雪峰岛 · 尖塔" });
    if (preview === "landmark-lighthouse") attachLandmarkPreview(canvas, { index: 0, title: "灯塔", seedId: "landmark-lighthouse", scale: 0.72, cameraY: 6.1, cameraZ: 10.2, lookAtY: 2.6, subjectY: 0 });
    if (preview === "landmark-windmill") attachLandmarkPreview(canvas, { index: 1, title: "风车", seedId: "landmark-windmill", scale: 0.85, cameraY: 5.3, cameraZ: 10.0, lookAtY: 2.4, subjectY: 0 });
    if (preview === "landmark-campfire") attachLandmarkPreview(canvas, { index: 2, title: "篝火", seedId: "landmark-campfire", scale: 1.2, cameraY: 3.8, cameraZ: 8.6, lookAtY: 1.0, subjectY: 0.05 });
    if (preview === "landmark-flag") attachLandmarkPreview(canvas, { index: 3, title: "旗帜", seedId: "landmark-flag", scale: 0.82, cameraY: 5.0, cameraZ: 9.6, lookAtY: 2.2, subjectY: 0 });
    if (preview === "boost") attachBoostPreview(canvas);
  } catch {
    initializedPreviewCanvases.delete(canvas);
    const status = canvas.parentElement?.querySelector(".asset-stage-status");
    if (status) status.textContent = "PREVIEW UNAVAILABLE";
  }
}

initCircularGallery();

const detailDialog = document.querySelector<HTMLDialogElement>("[data-asset-dialog]");
const detailPreview = document.querySelector<HTMLElement>("[data-asset-dialog-preview]");
const detailCopy = document.querySelector<HTMLElement>("[data-asset-dialog-copy]");

function restoreDialogCanvas(): void {
  if (!activeDialogCanvas || !activeCanvasAnchor?.parentNode) return;
  activeCanvasAnchor.parentNode.insertBefore(activeDialogCanvas, activeCanvasAnchor);
  activeCanvasAnchor.remove();
  activeDialogCanvas = null;
  activeCanvasAnchor = null;
}

document.querySelectorAll<HTMLButtonElement>("[data-asset-open]").forEach((button) => {
  button.addEventListener("click", () => {
    if (!detailDialog || !detailPreview || !detailCopy) return;
    restoreDialogCanvas();
    const source = document.querySelector<HTMLElement>(`#asset-detail-${button.dataset.assetOpen}`);
    const canvas = button.querySelector<HTMLCanvasElement>("[data-asset-preview]");
    if (!source || !canvas) return;

    activeCanvasAnchor = document.createComment("asset-preview-anchor");
    canvas.parentNode?.insertBefore(activeCanvasAnchor, canvas);
    detailPreview.replaceChildren(canvas);
    activeDialogCanvas = canvas;
    detailCopy.replaceChildren(...Array.from(source.children).map((child) => child.cloneNode(true)));
    detailDialog.showModal();
  });
});

document.querySelector<HTMLButtonElement>("[data-asset-close]")?.addEventListener("click", () => {
  detailDialog?.close();
});

detailDialog?.addEventListener("close", restoreDialogCanvas);

requestAnimationFrame(renderLoop);

window.addEventListener("pagehide", () => {
  restoreDialogCanvas();
  if (boostPulseTimer !== null) {
    window.clearInterval(boostPulseTimer);
    boostPulseTimer = null;
  }
  disposers.forEach((dispose) => dispose());
});
