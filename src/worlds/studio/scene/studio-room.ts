// StudioRoom 负责工作室的程序化几何、灯光、镜头控制与命中测试。
// renderer、帧循环、Portal 请求和 Portfolio 文案仍由外层 World/Runtime 持有。
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import type {
  PortalJourneyState,
  QualityBudget,
} from "../../../runtime/contracts";
import { portfolioCollectionById } from "../../../content/portfolio";
import type {
  StudioExhibitBinding,
  StudioExhibitId,
  StudioProfileBinding,
} from "../binding";

export const STUDIO_CONTROL_IDS = ["lamp", "turntable"] as const;
export type StudioControlId = (typeof STUDIO_CONTROL_IDS)[number];
export type StudioTargetId = StudioExhibitId | StudioControlId | "portal";

const DAY_BACKGROUND = new THREE.Color(0xdedbd3);
const NIGHT_BACKGROUND = new THREE.Color(0x11151d);
const DAY_WALL = new THREE.Color(0xd8d4ca);
const NIGHT_WALL = new THREE.Color(0x29303a);
const DAY_FLOOR = new THREE.Color(0x9d9386);
const NIGHT_FLOOR = new THREE.Color(0x1a2029);
const ACCENT = 0x6ee7ff;

interface CameraState {
  yaw: number;
  pitch: number;
  distance: number;
}

export class StudioRoom {
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(43, 1, 0.1, 80);

  private readonly textureLoader: THREE.TextureLoader;
  private readonly textures = new Set<THREE.Texture>();
  private readonly textureLoads: Promise<void>[] = [];
  private readonly materials = new Set<THREE.Material>();
  private readonly plasterTexture = this.createSurfaceTexture("plaster", 3, 2);
  private readonly floorWoodTexture = this.createSurfaceTexture("wood", 5, 8);
  private readonly deskWoodTexture = this.createSurfaceTexture("wood", 4, 2);
  private readonly fabricTexture = this.createSurfaceTexture("fabric", 5, 5);
  private readonly hitTargets: THREE.Mesh[] = [];
  private readonly exhibits = new Map<StudioExhibitId, THREE.Group>();
  private readonly raycaster = new THREE.Raycaster();
  private readonly rayPointer = new THREE.Vector2();
  private readonly currentTarget = new THREE.Vector3(0, 2.18, -1.7);
  private readonly desiredTarget = this.currentTarget.clone();
  private readonly currentCamera: CameraState = {
    yaw: 0.16,
    pitch: 0.2,
    distance: 14.4,
  };
  private readonly desiredCamera: CameraState = { ...this.currentCamera };
  private readonly wallMaterial = this.material({
    color: 0xd8d4ca,
    map: this.plasterTexture,
    roughness: 0.94,
  });
  private readonly floorMaterial = this.material({
    color: 0x9d9386,
    map: this.floorWoodTexture,
    roughness: 0.72,
  });
  private readonly sun = new THREE.DirectionalLight(0xfff0d1, 2.7);
  private readonly hemisphere = new THREE.HemisphereLight(0xe6efff, 0x655d52, 1.55);
  private readonly windowFill = new THREE.DirectionalLight(0xcfe7ff, 1.15);
  private readonly roomBounce = new THREE.PointLight(0xffdfbb, 1.1, 15, 1.65);
  private readonly deskLamp = new THREE.PointLight(0xffc879, 0, 5.4, 1.8);
  private readonly lampBulbMaterial = this.material({
    color: 0xffd9a0,
    emissive: 0xffa43a,
    emissiveIntensity: 0.08,
    roughness: 0.24,
  });
  private readonly portalMaterial = this.material({
    color: 0x102932,
    emissive: ACCENT,
    emissiveIntensity: 0.72,
    roughness: 0.28,
    metalness: 0.32,
  });
  private readonly portalGuideMaterial = this.material({
    color: 0x18343c,
    emissive: ACCENT,
    emissiveIntensity: 0.62,
    roughness: 0.24,
    metalness: 0.48,
  });
  private portalPanel: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshStandardMaterial> | null = null;
  private portalStars: THREE.PointsMaterial | null = null;
  private readonly record = new THREE.Group();
  private readonly plant = new THREE.Group();
  private selected: StudioExhibitId | null = null;
  private hovered: StudioTargetId | null = null;
  private night = false;
  private lampOn = false;
  private recordOn = true;
  private portalState: PortalJourneyState = "dormant";
  private portalCharge = 0;
  private lastElapsed = 0;

  constructor(
    bindings: readonly StudioExhibitBinding[],
    loadingManager: THREE.LoadingManager,
  ) {
    this.textureLoader = new THREE.TextureLoader(loadingManager);
    this.scene.background = DAY_BACKGROUND.clone();
    this.scene.fog = new THREE.Fog(DAY_BACKGROUND, 16, 28);
    this.camera.position.set(2.25, 5.04, 12.1);
    this.camera.lookAt(this.currentTarget);

    this.buildLights();
    this.buildArchitecture();
    this.buildDesk(bindings.find((item) => item.id === "workstation")!);
    this.buildBoards(
      bindings.find((item) => item.id === "roadmap-board")!,
      bindings.find((item) => item.id === "contribution-frame")!,
    );
    this.buildPhotoWall(
      bindings.find((item): item is StudioProfileBinding => item.id === "photo-wall")!,
    );
    this.buildShelf();
    this.buildGuitar();
    this.buildTurntable();
    this.buildPlant();
    this.buildPortal();
  }

  resize(width: number, height: number): void {
    this.camera.aspect = Math.max(0.1, width / Math.max(1, height));
    this.camera.updateProjectionMatrix();
  }

  setPortalState(state: PortalJourneyState): void {
    this.portalState = state;
    if (state === "crossing") this.portalCharge = Math.max(this.portalCharge, 0.72);
    if (state === "arriving") this.portalCharge = 1;
  }

  async ready(): Promise<void> {
    await Promise.all(this.textureLoads);
  }

  orbit(deltaX: number, deltaY: number): void {
    this.desiredCamera.yaw = THREE.MathUtils.clamp(
      this.desiredCamera.yaw - deltaX * 0.0045,
      -0.2,
      1.35,
    );
    this.desiredCamera.pitch = THREE.MathUtils.clamp(
      this.desiredCamera.pitch + deltaY * 0.0035,
      0.08,
      0.58,
    );
  }

  zoom(deltaY: number): void {
    const minimum = this.selected ? 3.7 : 7.2;
    const maximum = this.selected ? 7 : 17;
    this.desiredCamera.distance = THREE.MathUtils.clamp(
      this.desiredCamera.distance + deltaY * 0.008,
      minimum,
      maximum,
    );
  }

  select(id: StudioExhibitId | null): void {
    this.selected = id;
    const group = id ? this.exhibits.get(id) : null;
    const focus = group?.userData.focus as readonly [number, number, number] | undefined;
    this.desiredTarget.set(...(focus ?? [0, 2.18, -1.7]));
    this.desiredCamera.distance = id ? 5.2 : 14.4;
  }

  setNight(night: boolean): void {
    this.night = night;
  }

  toggleLamp(): boolean {
    this.lampOn = !this.lampOn;
    return this.lampOn;
  }

  activateControl(target: StudioTargetId): boolean {
    if (target === "lamp") {
      this.toggleLamp();
      return true;
    }
    if (target === "turntable") {
      this.recordOn = !this.recordOn;
      return true;
    }
    return false;
  }

  setQuality(quality: QualityBudget): void {
    const shadows = quality.shadows !== "off";
    const shadowMapSize = quality.tier === "high" ? 2048 : 1024;
    if (this.sun.shadow.mapSize.width !== shadowMapSize) {
      this.sun.shadow.map?.dispose();
      this.sun.shadow.map = null;
      this.sun.shadow.mapSize.set(shadowMapSize, shadowMapSize);
    }
    this.sun.castShadow = shadows;
    this.scene.traverse((object) => {
      if (!(object instanceof THREE.Mesh)) return;
      object.castShadow = shadows && object.userData.noShadow !== true;
      object.receiveShadow = shadows;
    });
  }

  hitTest(pointer: THREE.Vector2): StudioTargetId | null {
    this.scene.updateMatrixWorld();
    this.camera.updateMatrixWorld();
    this.rayPointer.set(pointer.x, -pointer.y);
    this.raycaster.setFromCamera(this.rayPointer, this.camera);
    const hit = this.raycaster.intersectObjects(this.hitTargets, false)[0];
    return (hit?.object.userData.studioTarget as StudioTargetId | undefined) ?? null;
  }

  update(
    elapsed: number,
    pointer: THREE.Vector2,
    reducedMotion: boolean,
  ): StudioTargetId | null {
    const delta = this.lastElapsed === 0
      ? 0
      : Math.min(0.05, Math.max(0, elapsed - this.lastElapsed));
    this.lastElapsed = elapsed;
    this.hovered = this.hitTest(pointer);

    const damping = reducedMotion ? 1 : 0.075;
    this.currentTarget.lerp(this.desiredTarget, damping);
    this.currentCamera.yaw = THREE.MathUtils.lerp(
      this.currentCamera.yaw,
      this.desiredCamera.yaw,
      damping,
    );
    this.currentCamera.pitch = THREE.MathUtils.lerp(
      this.currentCamera.pitch,
      this.desiredCamera.pitch,
      damping,
    );
    this.currentCamera.distance = THREE.MathUtils.lerp(
      this.currentCamera.distance,
      this.desiredCamera.distance,
      damping,
    );

    const horizontal = Math.cos(this.currentCamera.pitch) * this.currentCamera.distance;
    this.camera.position.set(
      this.currentTarget.x + Math.sin(this.currentCamera.yaw) * horizontal,
      this.currentTarget.y + Math.sin(this.currentCamera.pitch) * this.currentCamera.distance,
      this.currentTarget.z + Math.cos(this.currentCamera.yaw) * horizontal,
    );
    this.camera.lookAt(this.currentTarget);

    this.exhibits.forEach((group, id) => {
      const wanted = id === this.selected ? 1.035 : id === this.hovered ? 1.018 : 1;
      const scale = reducedMotion ? wanted : THREE.MathUtils.lerp(group.scale.x, wanted, 0.13);
      group.scale.setScalar(scale);
    });

    if (this.recordOn && !reducedMotion) this.record.rotation.y += delta * 1.6;
    this.plant.rotation.z = reducedMotion ? 0 : Math.sin(elapsed * 0.75) * 0.018;
    const portalActive =
      this.portalState === "preparing" || this.portalState === "crossing";
    const portalDamping = reducedMotion
      ? 1
      : 1 - Math.exp(-Math.max(delta, 1 / 60) * 9);
    this.portalCharge = THREE.MathUtils.lerp(
      this.portalCharge,
      portalActive ? 1 : 0,
      portalDamping,
    );
    const portalGlow = this.night ? 1.25 : 0.72;
    this.portalMaterial.emissiveIntensity = reducedMotion
      ? portalGlow + this.portalCharge * 1.2
      : portalGlow + Math.sin(elapsed * 2.1) * 0.14 + this.portalCharge * 3.1;
    if (this.portalPanel) {
      const pulse = reducedMotion ? 0 : Math.sin(elapsed * 12) * 0.018 * this.portalCharge;
      this.portalPanel.scale.set(
        1,
        1 + this.portalCharge * 0.1 + pulse,
        1 + this.portalCharge * 0.08,
      );
    }
    if (this.portalStars) {
      this.portalStars.opacity = 0.86 + this.portalCharge * 0.14;
      this.portalStars.size = 0.045 + this.portalCharge * 0.075;
    }
    const portalAttention = this.hovered === "portal" ? 0.62 : 0;
    this.portalGuideMaterial.emissiveIntensity = reducedMotion
      ? 0.62 + portalAttention + this.portalCharge
      : 0.62 + portalAttention + Math.sin(elapsed * 1.8) * 0.1 + this.portalCharge * 1.8;

    const background = this.night ? NIGHT_BACKGROUND : DAY_BACKGROUND;
    if (this.scene.background instanceof THREE.Color) {
      this.scene.background.copy(background);
    }
    if (this.scene.fog instanceof THREE.Fog) this.scene.fog.color.copy(background);
    this.hemisphere.intensity = THREE.MathUtils.lerp(
      this.hemisphere.intensity,
      this.night ? 0.62 : 1.55,
      damping,
    );
    this.sun.intensity = THREE.MathUtils.lerp(
      this.sun.intensity,
      this.night ? 0.28 : 2.7,
      damping,
    );
    this.windowFill.intensity = THREE.MathUtils.lerp(
      this.windowFill.intensity,
      this.night ? 0.22 : 1.15,
      damping,
    );
    this.roomBounce.intensity = THREE.MathUtils.lerp(
      this.roomBounce.intensity,
      this.night ? 0.3 : 1.1,
      damping,
    );
    this.deskLamp.intensity = THREE.MathUtils.lerp(
      this.deskLamp.intensity,
      this.lampOn ? (this.night ? 6.4 : 3.2) : 0,
      damping,
    );
    this.lampBulbMaterial.emissiveIntensity = THREE.MathUtils.lerp(
      this.lampBulbMaterial.emissiveIntensity,
      this.lampOn ? 3.2 : 0.08,
      damping,
    );
    this.wallMaterial.color.lerp(this.night ? NIGHT_WALL : DAY_WALL, damping);
    this.floorMaterial.color.lerp(this.night ? NIGHT_FLOOR : DAY_FLOOR, damping);
    return this.hovered;
  }

  dispose(): void {
    // LightShadow 的 render target 不属于 scene traverse，必须由灯光所有者单独释放。
    this.sun.shadow.dispose();
    const geometries = new Set<THREE.BufferGeometry>();
    this.scene.traverse((object) => {
      const drawable = object as THREE.Object3D & { geometry?: THREE.BufferGeometry };
      if (drawable.geometry) geometries.add(drawable.geometry);
    });
    geometries.forEach((geometry) => geometry.dispose());
    this.materials.forEach((material) => material.dispose());
    this.textures.forEach((texture) => texture.dispose());
    this.scene.clear();
  }

  private material(parameters: THREE.MeshStandardMaterialParameters): THREE.MeshStandardMaterial {
    const material = new THREE.MeshStandardMaterial(parameters);
    this.materials.add(material);
    return material;
  }

  private basicMaterial(parameters: THREE.MeshBasicMaterialParameters): THREE.MeshBasicMaterial {
    const material = new THREE.MeshBasicMaterial(parameters);
    this.materials.add(material);
    return material;
  }

  private physicalMaterial(
    parameters: THREE.MeshPhysicalMaterialParameters,
  ): THREE.MeshPhysicalMaterial {
    const material = new THREE.MeshPhysicalMaterial(parameters);
    this.materials.add(material);
    return material;
  }

  // 程序化表面纹理保留细节感，同时避免新增下载体积和外部资源授权问题。
  private createSurfaceTexture(
    kind: "plaster" | "wood" | "fabric",
    repeatX: number,
    repeatY: number,
  ): THREE.CanvasTexture {
    const canvas = document.createElement("canvas");
    canvas.width = 256;
    canvas.height = 256;
    const context = canvas.getContext("2d")!;
    const base = kind === "wood" ? "#a8784e" : kind === "fabric" ? "#88918d" : "#ebe8df";
    context.fillStyle = base;
    context.fillRect(0, 0, canvas.width, canvas.height);

    let seed = kind === "wood" ? 173 : kind === "fabric" ? 431 : 719;
    const random = (): number => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    if (kind === "wood") {
      for (let index = 0; index < 90; index += 1) {
        const y = random() * 256;
        context.beginPath();
        context.moveTo(0, y);
        context.bezierCurveTo(64, y + random() * 10 - 5, 190, y + random() * 14 - 7, 256, y + random() * 8 - 4);
        context.strokeStyle = `rgba(70, 36, 20, ${0.035 + random() * 0.08})`;
        context.lineWidth = 0.5 + random() * 1.2;
        context.stroke();
      }
    } else if (kind === "fabric") {
      context.strokeStyle = "rgba(20, 28, 27, 0.16)";
      context.lineWidth = 1;
      for (let offset = 0; offset < 256; offset += 5) {
        context.beginPath();
        context.moveTo(offset, 0);
        context.lineTo(offset, 256);
        context.moveTo(0, offset);
        context.lineTo(256, offset);
        context.stroke();
      }
    } else {
      for (let index = 0; index < 1600; index += 1) {
        const shade = random() > 0.5 ? 255 : 100;
        context.fillStyle = `rgba(${shade}, ${shade}, ${shade}, ${0.012 + random() * 0.018})`;
        context.fillRect(random() * 256, random() * 256, 1 + random() * 2, 1 + random() * 2);
      }
    }

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(repeatX, repeatY);
    texture.anisotropy = 4;
    this.textures.add(texture);
    return texture;
  }

  private box(
    parent: THREE.Object3D,
    size: readonly [number, number, number],
    position: readonly [number, number, number],
    material: THREE.Material,
    rotation: readonly [number, number, number] = [0, 0, 0],
  ): THREE.Mesh {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
    mesh.position.set(...position);
    mesh.rotation.set(...rotation);
    parent.add(mesh);
    return mesh;
  }

  private roundedBox(
    parent: THREE.Object3D,
    size: readonly [number, number, number],
    position: readonly [number, number, number],
    material: THREE.Material,
    radius = 0.06,
    rotation: readonly [number, number, number] = [0, 0, 0],
  ): THREE.Mesh {
    const safeRadius = Math.min(radius, Math.min(...size) * 0.45);
    const mesh = new THREE.Mesh(
      new RoundedBoxGeometry(size[0], size[1], size[2], 4, safeRadius),
      material,
    );
    mesh.position.set(...position);
    mesh.rotation.set(...rotation);
    parent.add(mesh);
    return mesh;
  }

  private cylinder(
    parent: THREE.Object3D,
    radiusTop: number,
    radiusBottom: number,
    height: number,
    position: readonly [number, number, number],
    material: THREE.Material,
    rotation: readonly [number, number, number] = [0, 0, 0],
  ): THREE.Mesh {
    const mesh = new THREE.Mesh(
      new THREE.CylinderGeometry(radiusTop, radiusBottom, height, 48),
      material,
    );
    mesh.position.set(...position);
    mesh.rotation.set(...rotation);
    parent.add(mesh);
    return mesh;
  }

  private tubeBetween(
    parent: THREE.Object3D,
    start: readonly [number, number, number],
    end: readonly [number, number, number],
    radius: number,
    material: THREE.Material,
  ): THREE.Mesh {
    const startPoint = new THREE.Vector3(...start);
    const endPoint = new THREE.Vector3(...end);
    const direction = endPoint.clone().sub(startPoint);
    const mesh = new THREE.Mesh(
      new THREE.CylinderGeometry(radius, radius, direction.length(), 24),
      material,
    );
    mesh.position.copy(startPoint).add(endPoint).multiplyScalar(0.5);
    mesh.quaternion.setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      direction.normalize(),
    );
    parent.add(mesh);
    return mesh;
  }

  private imageMaterial(src: string): THREE.MeshBasicMaterial {
    let settleTexture: () => void = () => undefined;
    const load = new Promise<void>((resolve) => {
      settleTexture = resolve;
    });
    const texture = this.textureLoader.load(
      src,
      settleTexture,
      undefined,
      settleTexture,
    );
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 4;
    this.textures.add(texture);
    this.textureLoads.push(load);
    return this.basicMaterial({ map: texture, toneMapped: false });
  }

  private imagePanel(
    parent: THREE.Object3D,
    src: string,
    size: readonly [number, number],
    position: readonly [number, number, number],
    rotation: readonly [number, number, number] = [0, 0, 0],
  ): THREE.Group {
    const panel = new THREE.Group();
    panel.position.set(...position);
    panel.rotation.set(...rotation);
    const frame = this.roundedBox(
      panel,
      [size[0] + 0.16, size[1] + 0.16, 0.09],
      [0, 0, 0],
      this.material({ color: 0x17191b, roughness: 0.38, metalness: 0.16 }),
      0.035,
    );
    frame.userData.noShadow = true;
    const image = new THREE.Mesh(new THREE.PlaneGeometry(...size), this.imageMaterial(src));
    image.position.z = 0.051;
    image.userData.noShadow = true;
    panel.add(image);
    const glass = new THREE.Mesh(
      new THREE.PlaneGeometry(...size),
      this.physicalMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.08,
        roughness: 0.08,
        metalness: 0,
        clearcoat: 1,
        clearcoatRoughness: 0.08,
        depthWrite: false,
      }),
    );
    glass.position.z = 0.058;
    glass.userData.noShadow = true;
    panel.add(glass);
    parent.add(panel);
    return panel;
  }

  private addHitTarget(
    target: StudioTargetId,
    size: readonly [number, number, number],
    position: readonly [number, number, number],
    rotation: readonly [number, number, number] = [0, 0, 0],
  ): void {
    const material = this.basicMaterial({
      transparent: true,
      opacity: 0,
      depthWrite: false,
      colorWrite: false,
    });
    const hitbox = this.box(this.scene, size, position, material, rotation);
    hitbox.userData.studioTarget = target;
    hitbox.userData.noShadow = true;
    this.hitTargets.push(hitbox);
  }

  private registerExhibit(binding: StudioExhibitBinding, group: THREE.Group): void {
    group.userData.focus = binding.focus;
    this.exhibits.set(binding.id, group);
  }

  private buildLights(): void {
    this.scene.add(this.hemisphere);
    this.sun.position.set(6, 9, 7);
    this.sun.shadow.mapSize.set(1024, 1024);
    this.sun.shadow.camera.left = -9;
    this.sun.shadow.camera.right = 9;
    this.sun.shadow.camera.top = 9;
    this.sun.shadow.camera.bottom = -4;
    this.sun.shadow.bias = -0.0008;
    this.scene.add(this.sun);
    this.windowFill.position.set(-7, 5.5, 3.5);
    this.windowFill.target.position.set(0.5, 1.8, -1.2);
    this.scene.add(this.windowFill, this.windowFill.target);
    this.roomBounce.position.set(2.2, 2.7, 2.8);
    this.scene.add(this.roomBounce);
    this.deskLamp.position.set(0.82, 3.05, -2.72);
    this.scene.add(this.deskLamp);
  }

  private buildArchitecture(): void {
    this.box(this.scene, [12, 0.24, 10], [0, -0.12, 0], this.floorMaterial);
    this.box(this.scene, [12, 6.2, 0.2], [0, 3.1, -5], this.wallMaterial);
    this.box(this.scene, [0.2, 6.2, 10], [6, 3.1, 0], this.wallMaterial);

    const trim = this.material({ color: 0xf0ede4, roughness: 0.74 });
    this.roundedBox(this.scene, [12, 0.18, 0.12], [0, 0.09, -4.84], trim, 0.035);
    this.roundedBox(this.scene, [0.12, 0.18, 9.7], [5.84, 0.09, 0], trim, 0.035);

    const rug = this.material({
      color: 0x496b64,
      map: this.fabricTexture,
      roughness: 0.98,
    });
    this.roundedBox(this.scene, [6.6, 0.055, 3.7], [0.1, 0.035, -0.2], rug, 0.12);

    const windowFrame = this.material({ color: 0x202427, roughness: 0.35, metalness: 0.36 });
    const glass = this.physicalMaterial({
      color: 0x9ec8dc,
      transparent: true,
      opacity: 0.72,
      roughness: 0.08,
      metalness: 0.05,
      clearcoat: 1,
    });
    this.roundedBox(this.scene, [2.62, 0.13, 0.14], [-4.2, 4.79, -4.78], windowFrame, 0.035);
    this.roundedBox(this.scene, [2.62, 0.13, 0.14], [-4.2, 2.51, -4.78], windowFrame, 0.035);
    this.roundedBox(this.scene, [0.13, 2.4, 0.14], [-5.45, 3.65, -4.78], windowFrame, 0.035);
    this.roundedBox(this.scene, [0.13, 2.4, 0.14], [-2.95, 3.65, -4.78], windowFrame, 0.035);
    this.box(this.scene, [2.38, 2.14, 0.035], [-4.2, 3.65, -4.82], glass);
    this.roundedBox(this.scene, [0.08, 2.14, 0.08], [-4.2, 3.65, -4.73], windowFrame, 0.025);
    this.roundedBox(this.scene, [2.38, 0.08, 0.08], [-4.2, 3.65, -4.73], windowFrame, 0.025);
    this.roundedBox(this.scene, [2.82, 0.16, 0.42], [-4.2, 2.43, -4.66], trim, 0.045);

    const blind = this.material({ color: 0xe8e1d4, roughness: 0.88 });
    this.cylinder(this.scene, 0.095, 0.095, 2.72, [-4.2, 4.91, -4.65], blind, [0, 0, Math.PI / 2]);
    this.roundedBox(this.scene, [2.48, 0.42, 0.045], [-4.2, 4.57, -4.64], blind, 0.025);
  }

  private buildDesk(binding: StudioExhibitBinding): void {
    const group = new THREE.Group();
    const wood = this.material({
      color: 0xb27b4c,
      map: this.deskWoodTexture,
      roughness: 0.5,
    });
    const dark = this.material({ color: 0x17191c, roughness: 0.36, metalness: 0.24 });
    const metal = this.material({ color: 0x34383b, roughness: 0.26, metalness: 0.72 });
    this.roundedBox(group, [5.4, 0.28, 1.85], [0, 1.5, -3.25], wood, 0.09);
    for (const x of [-2.28, 2.28]) {
      this.tubeBetween(group, [x, 0.12, -3.84], [x, 1.37, -3.84], 0.085, metal);
      this.tubeBetween(group, [x, 0.12, -2.66], [x, 1.37, -2.66], 0.085, metal);
      this.tubeBetween(group, [x, 0.12, -3.84], [x, 0.12, -2.66], 0.085, metal);
    }
    this.roundedBox(group, [1.04, 0.5, 1.46], [-1.83, 1.12, -3.24], wood, 0.055);
    for (const y of [1.24, 1.02]) {
      this.roundedBox(group, [0.86, 0.16, 1.29], [-1.83, y, -3.18], wood, 0.035);
      this.roundedBox(group, [0.25, 0.025, 0.025], [-1.83, y, -2.52], metal, 0.01);
    }

    this.roundedBox(group, [2.02, 1.26, 0.15], [0, 2.46, -3.84], dark, 0.075);
    const monitorImage = this.imageMaterial("/assets/claude-nexus-cover.webp");
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(1.72, 0.96), monitorImage);
    screen.position.set(0, 2.46, -3.755);
    group.add(screen);
    this.roundedBox(group, [0.12, 0.68, 0.12], [0, 1.84, -3.72], metal, 0.035);
    this.roundedBox(group, [0.86, 0.08, 0.44], [0, 1.57, -3.54], metal, 0.035);
    this.buildKeyboard(group, dark);
    this.roundedBox(group, [0.34, 0.075, 0.52], [1.08, 1.67, -2.82], dark, 0.08);
    this.buildMug(group, wood, metal);
    this.buildChair(group);
    this.buildDeskLamp(group, dark);
    this.scene.add(group);
    this.registerExhibit(binding, group);
    this.addHitTarget("workstation", [2.2, 1.5, 0.48], [0, 2.35, -3.56]);
  }

  private buildKeyboard(parent: THREE.Object3D, dark: THREE.Material): void {
    const keyboard = new THREE.Group();
    keyboard.position.set(0, 1.67, -2.76);
    keyboard.rotation.x = -0.1;
    this.roundedBox(keyboard, [1.38, 0.075, 0.48], [0, 0, 0], dark, 0.045);
    const keyMaterial = this.material({ color: 0x34383d, roughness: 0.48, metalness: 0.08 });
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
  }

  private buildMug(parent: THREE.Object3D, wood: THREE.Material, metal: THREE.Material): void {
    const ceramic = this.physicalMaterial({
      color: 0xe8e3da,
      roughness: 0.18,
      clearcoat: 0.72,
      clearcoatRoughness: 0.18,
    });
    this.cylinder(parent, 0.18, 0.16, 0.34, [-1.05, 1.78, -3.05], ceramic);
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.035, 12, 28, Math.PI * 1.62), ceramic);
    handle.position.set(-0.86, 1.8, -3.05);
    handle.rotation.y = Math.PI / 2;
    parent.add(handle);
    this.roundedBox(parent, [0.7, 0.025, 0.42], [-1.05, 1.64, -3.05], wood, 0.04);
    this.roundedBox(parent, [0.22, 0.03, 0.06], [-1.05, 1.69, -2.8], metal, 0.015);
  }

  private buildChair(parent: THREE.Object3D): void {
    const fabric = this.material({
      color: 0x20282b,
      map: this.fabricTexture,
      roughness: 0.92,
    });
    const metal = this.material({ color: 0x2e3337, roughness: 0.24, metalness: 0.78 });
    const rubber = this.material({ color: 0x111315, roughness: 0.84 });
    this.roundedBox(parent, [1.3, 0.25, 1.05], [0, 1.08, -0.75], fabric, 0.16);
    this.roundedBox(parent, [1.36, 1.66, 0.22], [0, 1.95, -0.28], fabric, 0.17, [-0.12, 0, 0]);
    this.roundedBox(parent, [0.96, 0.34, 0.13], [0, 1.72, -0.12], fabric, 0.1, [-0.12, 0, 0]);
    for (const x of [-0.72, 0.72]) {
      this.tubeBetween(parent, [x, 1.02, -0.68], [x, 1.5, -0.58], 0.045, metal);
      this.roundedBox(parent, [0.34, 0.09, 0.7], [x, 1.53, -0.61], fabric, 0.04);
    }
    this.cylinder(parent, 0.1, 0.1, 0.7, [0, 0.64, -0.75], metal);
    this.cylinder(parent, 0.22, 0.18, 0.18, [0, 0.33, -0.75], metal);
    for (let index = 0; index < 5; index += 1) {
      const angle = (index / 5) * Math.PI * 2;
      const endX = Math.sin(angle) * 0.72;
      const endZ = -0.75 + Math.cos(angle) * 0.72;
      this.tubeBetween(parent, [0, 0.28, -0.75], [endX, 0.18, endZ], 0.055, metal);
      this.cylinder(parent, 0.085, 0.085, 0.16, [endX, 0.11, endZ], rubber, [Math.PI / 2, 0, 0]);
    }
  }

  private buildDeskLamp(parent: THREE.Object3D, material: THREE.Material): void {
    const joint = this.material({ color: 0x52585d, roughness: 0.22, metalness: 0.78 });
    this.cylinder(parent, 0.34, 0.38, 0.09, [1.55, 1.62, -3.2], material);
    this.tubeBetween(parent, [1.55, 1.68, -3.2], [1.72, 2.3, -3.2], 0.045, joint);
    this.tubeBetween(parent, [1.72, 2.3, -3.2], [1.24, 2.78, -3.2], 0.045, joint);
    for (const point of [[1.55, 1.68, -3.2], [1.72, 2.3, -3.2]] as const) {
      const jointBall = new THREE.Mesh(new THREE.SphereGeometry(0.105, 24, 16), joint);
      jointBall.position.set(point[0], point[1], point[2]);
      parent.add(jointBall);
    }
    const shade = this.cylinder(parent, 0.18, 0.42, 0.52, [1.12, 2.89, -3.2], material, [0, 0, -1.08]);
    shade.userData.noShadow = true;
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.12, 24, 16), this.lampBulbMaterial);
    bulb.position.set(0.92, 2.98, -3.2);
    parent.add(bulb);
    this.addHitTarget("lamp", [1.15, 1.9, 0.85], [1.42, 2.2, -3.16]);
  }

  private buildBoards(
    roadmap: StudioExhibitBinding,
    contributions: StudioExhibitBinding,
  ): void {
    const roadmapGroup = this.imagePanel(
      this.scene,
      "/assets/roadmap-cover.webp",
      [2.25, 1.28],
      [-1.65, 3.65, -4.82],
    );
    this.registerExhibit(roadmap, roadmapGroup);
    this.addHitTarget("roadmap-board", [2.55, 1.58, 0.35], [-1.65, 3.65, -4.7]);

    const contributionGroup = this.imagePanel(
      this.scene,
      "/assets/isometric-preview.webp",
      [2.15, 1.42],
      [2.42, 3.72, -4.82],
    );
    this.registerExhibit(contributions, contributionGroup);
    this.addHitTarget("contribution-frame", [2.45, 1.72, 0.35], [2.42, 3.72, -4.7]);
  }

  private buildPhotoWall(binding: StudioProfileBinding): void {
    const collection = portfolioCollectionById(binding.collectionId);
    const mediaById = new Map(collection.media.map((media) => [media.id, media]));
    const group = new THREE.Group();
    group.position.set(5.84, 3.12, -0.2);
    const slots: readonly [number, number, number][] = [
      [0, 0.83, -1.9],
      [0, 0, 0],
      [0, -0.78, 1.9],
    ];
    binding.mediaIds.forEach((id, index) => {
      const media = mediaById.get(id);
      if (!media) return;
      this.imagePanel(group, media.src, [1.42, 0.92], slots[index], [0, -Math.PI / 2, 0]);
    });
    this.scene.add(group);
    this.registerExhibit(binding, group);
    this.addHitTarget("photo-wall", [0.38, 3.25, 5.2], [5.67, 3.12, -0.2]);
  }

  private buildShelf(): void {
    const wood = this.material({ color: 0x9d6c43, map: this.deskWoodTexture, roughness: 0.56 });
    const bracket = this.material({ color: 0x2d3134, roughness: 0.28, metalness: 0.7 });
    const colors = [0x31587a, 0xd4a24c, 0x8d4a52, 0xe5e0cd, 0x445046];
    this.roundedBox(this.scene, [2.45, 0.17, 0.52], [0.45, 4.92, -4.55], wood, 0.055);
    for (const x of [-0.35, 1.25]) {
      this.tubeBetween(this.scene, [x, 4.84, -4.52], [x, 4.48, -4.7], 0.035, bracket);
      this.tubeBetween(this.scene, [x, 4.84, -4.52], [x, 4.48, -4.52], 0.035, bracket);
    }
    colors.forEach((color, index) => {
      this.roundedBox(
        this.scene,
        [0.18 + (index % 2) * 0.05, 0.74 + (index % 3) * 0.12, 0.34],
        [-0.18 + index * 0.32, 5.35, -4.5],
        this.material({ color, roughness: 0.82 }),
        0.025,
        [0, 0, (index - 2) * 0.025],
      );
    });
  }

  private buildGuitar(): void {
    const bodyMaterial = this.material({ color: 0x163b49, roughness: 0.4, metalness: 0.18 });
    const neckMaterial = this.material({ color: 0x765038, roughness: 0.62 });
    const pickguardMaterial = this.material({ color: 0xe8e0cf, roughness: 0.34 });
    const metal = this.material({ color: 0xb8bec1, roughness: 0.18, metalness: 0.88 });
    const fingerboard = this.material({ color: 0x271d17, roughness: 0.54 });
    const body = new THREE.Group();
    const outline = new THREE.Shape();
    outline.moveTo(0, -0.74);
    outline.bezierCurveTo(-0.54, -0.76, -0.62, -0.3, -0.4, -0.06);
    outline.bezierCurveTo(-0.25, 0.1, -0.52, 0.34, -0.42, 0.62);
    outline.bezierCurveTo(-0.34, 0.84, -0.12, 0.72, 0, 0.86);
    outline.bezierCurveTo(0.14, 0.7, 0.36, 0.82, 0.45, 0.57);
    outline.bezierCurveTo(0.54, 0.3, 0.27, 0.08, 0.42, -0.08);
    outline.bezierCurveTo(0.64, -0.34, 0.52, -0.76, 0, -0.74);
    const guitarBody = new THREE.Mesh(
      new THREE.ExtrudeGeometry(outline, {
        depth: 0.16,
        steps: 1,
        curveSegments: 24,
        bevelEnabled: true,
        bevelSegments: 5,
        bevelSize: 0.035,
        bevelThickness: 0.035,
      }),
      bodyMaterial,
    );
    guitarBody.position.y = 0.9;
    body.add(guitarBody);
    const pickguard = new THREE.Mesh(new THREE.CircleGeometry(0.31, 40), pickguardMaterial);
    pickguard.scale.set(0.78, 1.2, 1);
    pickguard.position.set(0.1, 0.72, 0.21);
    body.add(pickguard);
    this.roundedBox(body, [0.19, 1.62, 0.13], [0, 2.0, 0.08], neckMaterial, 0.035, [0, 0, -0.04]);
    this.roundedBox(body, [0.16, 1.48, 0.035], [0, 2.0, 0.16], fingerboard, 0.018, [0, 0, -0.04]);
    this.roundedBox(body, [0.36, 0.44, 0.14], [0.07, 3.0, 0.08], neckMaterial, 0.055, [0, 0, -0.09]);
    for (let fret = 0; fret < 11; fret += 1) {
      const y = 1.38 + fret * 0.13;
      this.roundedBox(body, [0.17, 0.012, 0.02], [-0.025, y, 0.19], metal, 0.004, [0, 0, -0.04]);
    }
    for (const y of [0.62, 0.92]) {
      this.roundedBox(body, [0.34, 0.12, 0.06], [0.04, y, 0.25], metal, 0.025);
    }
    this.roundedBox(body, [0.38, 0.08, 0.08], [0.02, 0.37, 0.24], metal, 0.018);
    for (let string = 0; string < 6; string += 1) {
      const x = -0.045 + string * 0.018;
      this.tubeBetween(body, [x, 0.4, 0.29], [x + 0.02, 3.12, 0.22], 0.004, metal);
    }
    body.position.set(-3.45, 0.12, -3.55);
    body.rotation.y = 0.2;
    body.rotation.z = -0.08;
    this.scene.add(body);

    const stand = this.material({ color: 0x17191b, roughness: 0.38, metalness: 0.5 });
    this.tubeBetween(this.scene, [-3.58, 0.03, -3.58], [-3.48, 1.22, -3.57], 0.035, stand);
    this.tubeBetween(this.scene, [-3.48, 0.08, -3.57], [-3.86, 0.02, -3.22], 0.035, stand);
    this.tubeBetween(this.scene, [-3.48, 0.08, -3.57], [-3.1, 0.02, -3.22], 0.035, stand);
  }

  private buildTurntable(): void {
    const dark = this.material({ color: 0x17191c, roughness: 0.34, metalness: 0.22 });
    const metal = this.material({ color: 0xa7adb0, roughness: 0.18, metalness: 0.9 });
    const vinyl = this.material({ color: 0x0b0c0e, roughness: 0.16, metalness: 0.08 });
    this.roundedBox(this.scene, [1.68, 0.22, 1.18], [2.05, 1.74, -3.2], dark, 0.08);
    this.cylinder(this.scene, 0.53, 0.53, 0.055, [2.02, 1.89, -3.2], metal);
    this.record.position.set(2.02, 1.83, -3.2);
    this.cylinder(this.record, 0.48, 0.48, 0.035, [0, 0.1, 0], vinyl);
    this.cylinder(this.record, 0.1, 0.1, 0.04, [0, 0.13, 0], this.material({ color: 0xd94b55, roughness: 0.48 }));
    for (const radius of [0.2, 0.29, 0.38, 0.45]) {
      const groove = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.004, 8, 64), metal);
      groove.rotation.x = Math.PI / 2;
      groove.position.y = 0.125;
      this.record.add(groove);
    }
    this.scene.add(this.record);
    this.cylinder(this.scene, 0.12, 0.14, 0.13, [2.62, 1.9, -3.53], metal);
    this.tubeBetween(this.scene, [2.62, 1.98, -3.53], [2.37, 2.0, -3.02], 0.025, metal);
    this.roundedBox(this.scene, [0.08, 0.055, 0.18], [2.35, 2, -2.96], dark, 0.02, [0, -0.42, 0]);
    this.cylinder(this.scene, 0.055, 0.055, 0.045, [1.42, 1.89, -3.56], metal);
    this.roundedBox(
      this.scene,
      [0.16, 0.04, 0.1],
      [1.46, 1.89, -2.78],
      this.material({ color: 0xd95b61, emissive: 0x7a1319, emissiveIntensity: 0.7 }),
      0.025,
    );
    this.addHitTarget("turntable", [1.8, 0.6, 1.35], [2.05, 1.78, -3.2]);
  }

  private buildPlant(): void {
    const pot = this.material({ color: 0xa9543a, roughness: 0.68 });
    const rim = this.material({ color: 0xc47351, roughness: 0.58 });
    const stemMaterial = this.material({ color: 0x355d46, roughness: 0.8 });
    const leaf = this.material({ color: 0x2e7257, roughness: 0.72, side: THREE.DoubleSide });
    this.cylinder(this.scene, 0.42, 0.3, 0.65, [4.85, 0.34, 3.55], pot);
    const potRim = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.055, 16, 48), rim);
    potRim.position.set(4.85, 0.65, 3.55);
    potRim.rotation.x = Math.PI / 2;
    this.scene.add(potRim);
    this.plant.position.set(4.85, 0.62, 3.55);
    for (let index = 0; index < 8; index += 1) {
      const direction = (index - 3.5) * 0.13;
      const height = 1.05 + (index % 3) * 0.22;
      const curve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(direction * 0.45, height * 0.58, Math.sin(index) * 0.12),
        new THREE.Vector3(direction, height, Math.sin(index * 1.7) * 0.2),
      );
      const stem = new THREE.Mesh(new THREE.TubeGeometry(curve, 16, 0.022, 8, false), stemMaterial);
      stem.userData.noShadow = true;
      this.plant.add(stem);
      const blade = new THREE.Mesh(new THREE.SphereGeometry(0.2, 24, 16), leaf);
      blade.scale.set(0.62, 1.75, 0.28);
      blade.position.copy(curve.getPoint(1));
      blade.rotation.z = -direction * 0.35;
      this.plant.add(blade);
    }
    this.scene.add(this.plant);
  }

  private buildPortal(): void {
    const frame = this.material({ color: 0x111418, roughness: 0.42, metalness: 0.3 });
    for (const z of [2.18, 4.32]) {
      this.roundedBox(this.scene, [0.24, 4.2, 0.18], [5.78, 2.1, z], frame, 0.07);
      this.roundedBox(
        this.scene,
        [0.27, 3.86, 0.045],
        [5.63, 2.1, z],
        this.portalGuideMaterial,
        0.018,
      );
    }
    for (const y of [0.08, 4.12]) {
      this.roundedBox(this.scene, [0.24, 0.18, 2.32], [5.78, y, 3.25], frame, 0.07);
    }
    // 固定 HUD 被移除后，门框节奏灯、控制面板与地面导引共同承担入口提示。
    for (const z of [2.27, 4.23]) {
      for (let index = 0; index < 7; index += 1) {
        this.roundedBox(
          this.scene,
          [0.09, 0.31, 0.075],
          [5.58, 0.58 + index * 0.5, z],
          this.portalGuideMaterial,
          0.018,
        );
      }
    }
    this.roundedBox(this.scene, [0.56, 0.09, 2.22], [5.57, 0.045, 3.25], frame, 0.025);
    this.roundedBox(
      this.scene,
      [0.61, 0.018, 1.94],
      [5.55, 0.098, 3.25],
      this.portalGuideMaterial,
      0.008,
    );
    for (const z of [2.82, 3.25, 3.68]) {
      this.roundedBox(
        this.scene,
        [1.72, 0.018, 0.035],
        [4.55, 0.012, z],
        this.portalGuideMaterial,
        0.008,
      );
    }
    this.roundedBox(this.scene, [0.1, 0.62, 0.42], [5.6, 1.18, 1.78], frame, 0.035);
    for (let index = 0; index < 3; index += 1) {
      this.roundedBox(
        this.scene,
        [0.03, 0.065, 0.23],
        [5.54, 1.36 - index * 0.16, 1.78],
        this.portalGuideMaterial,
        0.012,
      );
    }
    const portal = new THREE.Mesh(new THREE.PlaneGeometry(1.74, 3.55), this.portalMaterial);
    portal.position.set(5.64, 2.1, 3.25);
    portal.rotation.y = -Math.PI / 2;
    this.portalPanel = portal;
    this.scene.add(portal);
    const starGeometry = new THREE.BufferGeometry();
    const starPositions: number[] = [];
    for (let index = 0; index < 42; index += 1) {
      starPositions.push(
        5.61,
        0.42 + ((index * 47) % 320) / 100,
        2.47 + ((index * 73) % 158) / 100,
      );
    }
    starGeometry.setAttribute("position", new THREE.Float32BufferAttribute(starPositions, 3));
    const starMaterial = new THREE.PointsMaterial({
      color: 0xe7fbff,
      size: 0.045,
      transparent: true,
      opacity: 0.86,
      depthWrite: false,
      sizeAttenuation: true,
    });
    this.materials.add(starMaterial);
    this.portalStars = starMaterial;
    const stars = new THREE.Points(starGeometry, starMaterial);
    stars.userData.noShadow = true;
    this.scene.add(stars);
    this.addHitTarget("portal", [0.44, 4.1, 2.2], [5.52, 2.1, 3.25]);
  }
}
