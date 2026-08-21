// 线稿房间负责程序化几何、边线、命中测试和镜头聚焦。
// 它不拥有 renderer、帧循环、Portal 或 Portfolio 语义内容。
import * as THREE from "three";
import type { PortalJourneyState } from "../../../runtime/contracts";
import { portfolioCollectionById } from "../../../content/portfolio";
import type {
  LineworkExhibitBinding,
  LineworkExhibitId,
  LineworkProfileExhibitBinding,
} from "../binding";

export const LINEWORK_CONTROL_IDS = ["monitor", "fan", "door"] as const;
export type LineworkControlId = (typeof LINEWORK_CONTROL_IDS)[number];
export type LineworkTargetId = LineworkExhibitId | LineworkControlId | "portal";

interface ExhibitNode {
  readonly binding: LineworkExhibitBinding;
  readonly group: THREE.Group;
  readonly ink: THREE.LineBasicMaterial;
}

interface OutlinedMeshOptions {
  readonly position?: readonly [number, number, number];
  readonly rotation?: readonly [number, number, number];
  readonly color?: THREE.ColorRepresentation;
  readonly ink?: THREE.LineBasicMaterial;
  readonly threshold?: number;
}

const PAPER = 0xffffff;
const GRAPHITE = 0x3a3a3a;
const BLACK = 0x111111;

function lineGeometry(points: readonly THREE.Vector3[]): THREE.BufferGeometry {
  return new THREE.BufferGeometry().setFromPoints([...points]);
}

export class LineworkRoom {
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.OrthographicCamera(-7, 7, 5.3, -5.3, 0.1, 80);

  private readonly fillMaterials = new Map<number, THREE.MeshBasicMaterial>();
  private readonly ownedTextures = new Set<THREE.Texture>();
  private readonly textureLoader = new THREE.TextureLoader();
  private readonly staticInk = new THREE.LineBasicMaterial({
    color: GRAPHITE,
    transparent: true,
    opacity: 0.86,
  });
  private readonly hitMaterial = new THREE.MeshBasicMaterial({
    transparent: true,
    opacity: 0,
    depthWrite: false,
    colorWrite: false,
  });
  private readonly exhibits = new Map<LineworkExhibitId, ExhibitNode>();
  private readonly hitTargets: THREE.Mesh[] = [];
  private readonly raycaster = new THREE.Raycaster();
  private readonly rayPointer = new THREE.Vector2();
  private readonly baseOffset = new THREE.Vector3(10.5, 8.4, 12.6);
  private readonly currentTarget = new THREE.Vector3(0, 1.65, -0.25);
  private readonly desiredTarget = this.currentTarget.clone();
  private readonly currentPosition = this.currentTarget.clone().add(this.baseOffset);
  private readonly desiredPosition = this.currentPosition.clone();
  private readonly portalFocus = new THREE.Vector3(4.2, 1.65, 1.35);
  private readonly fan = new THREE.Group();
  private readonly globe = new THREE.Group();
  private readonly globeTilt = new THREE.Group();
  private readonly globeSurface = new THREE.Group();
  private readonly doorPivot = new THREE.Group();
  private readonly plantStems = new THREE.Group();
  private readonly monitorContent = new THREE.Group();
  private monitorScanLine: THREE.Line<THREE.BufferGeometry, THREE.LineBasicMaterial> | null = null;
  private clockHourHand: THREE.Line<THREE.BufferGeometry, THREE.LineBasicMaterial> | null = null;
  private clockMinuteHand: THREE.Line<THREE.BufferGeometry, THREE.LineBasicMaterial> | null = null;
  private clockSecondHand: THREE.Line<THREE.BufferGeometry, THREE.LineBasicMaterial> | null = null;
  private selected: LineworkExhibitId | null = null;
  private hovered: LineworkTargetId | null = null;
  private currentZoom = 1;
  private fanAngle = 0.35;
  private globeAngle = 0.18;
  private lastElapsed = 0;
  private monitorOn = true;
  private fanOn = true;
  private doorOpen = false;
  private portalState: PortalJourneyState = "dormant";
  private portalCharge = 0;
  private disposed = false;

  constructor(bindings: readonly LineworkExhibitBinding[]) {
    this.scene.background = new THREE.Color(PAPER);
    this.camera.position.copy(this.currentPosition);
    this.camera.userData.frustum = 5.3;
    this.camera.lookAt(this.currentTarget);
    this.buildRoom();
    this.buildDesk(bindings.find((item) => item.id === "desk")!);
    this.buildBookshelf(bindings.find((item) => item.id === "bookshelf")!);
    this.buildWallPrint(bindings.find((item) => item.id === "wall-print")!);
    const profileBinding = bindings.find(
      (item): item is LineworkProfileExhibitBinding => item.kind === "profile",
    )!;
    this.buildPhotoWall(profileBinding);
    this.buildSofa();
    this.buildCoffeeTable();
    this.buildDoorAndClock();
    this.buildSideTable();
    this.buildPlant();
    this.buildGlobe();
    this.buildCeilingFan();
  }

  update(elapsed: number, pointer: THREE.Vector2, reducedMotion: boolean): LineworkTargetId | null {
    const delta = this.lastElapsed === 0
      ? 0
      : Math.min(0.05, Math.max(0, elapsed - this.lastElapsed));
    this.lastElapsed = elapsed;
    this.hovered = this.hitTest(pointer);
    this.exhibits.forEach((node, id) => {
      const emphasized = id === this.selected ? 1.035 : id === this.hovered ? 1.018 : 1;
      const next = reducedMotion
        ? emphasized
        : THREE.MathUtils.lerp(node.group.scale.x, emphasized, 0.13);
      node.group.scale.setScalar(next);
      node.ink.color.setHex(id === this.selected || id === this.hovered ? BLACK : GRAPHITE);
      node.ink.opacity = id === this.selected ? 1 : id === this.hovered ? 0.96 : 0.86;
    });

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
    const binding = this.selected ? this.exhibits.get(this.selected)?.binding : null;
    this.desiredTarget.set(...(binding?.focus ?? [0, 1.65, -0.25]));
    this.desiredTarget.lerp(this.portalFocus, this.portalCharge);
    const distance = THREE.MathUtils.lerp(binding ? 0.56 : 1, 0.72, this.portalCharge);
    this.desiredPosition.copy(this.desiredTarget).addScaledVector(this.baseOffset, distance);
    const damping = reducedMotion ? 1 : 0.085;
    this.currentTarget.lerp(this.desiredTarget, damping);
    this.currentPosition.lerp(this.desiredPosition, damping);
    this.camera.position.copy(this.currentPosition);
    if (!reducedMotion) {
      this.camera.position.x += pointer.x * 0.13;
      this.camera.position.y -= pointer.y * 0.07;
    }
    this.camera.lookAt(this.currentTarget);
    const desiredZoom = (binding ? 1.36 : 1) + this.portalCharge * 0.18;
    this.currentZoom = THREE.MathUtils.lerp(this.currentZoom, desiredZoom, damping);
    this.camera.zoom = this.currentZoom;
    this.camera.updateProjectionMatrix();

    if (!reducedMotion) {
      this.globeAngle += delta * (0.09 + this.portalCharge * 7.2);
    }
    this.globeSurface.rotation.y = reducedMotion ? 0.18 : this.globeAngle;
    this.globeTilt.rotation.z =
      -THREE.MathUtils.degToRad(23.5) +
      (reducedMotion ? 0 : Math.sin(elapsed * 7) * this.portalCharge * 0.025);
    this.globeSurface.scale.setScalar(1 + this.portalCharge * 0.08);
    if (!reducedMotion && this.fanOn) this.fanAngle += delta * 0.72;
    this.fan.rotation.y = this.fanAngle;
    this.doorPivot.rotation.y = THREE.MathUtils.lerp(
      this.doorPivot.rotation.y,
      this.doorOpen ? -1.05 : 0,
      reducedMotion ? 1 : 0.1,
    );
    if (!reducedMotion) {
      this.plantStems.rotation.z = Math.sin(elapsed * 0.72) * 0.014;
      if (this.monitorScanLine && this.monitorOn) {
        this.monitorScanLine.position.y = 2.2 + ((elapsed * 0.34) % 0.82);
        this.monitorScanLine.material.opacity = 0.45 + Math.sin(elapsed * 3.2) * 0.16;
      }
    } else {
      this.plantStems.rotation.z = 0;
      if (this.monitorScanLine) this.monitorScanLine.position.y = 2.58;
    }
    this.updateClock(reducedMotion);
    return this.hovered;
  }

  hitTest(pointer: THREE.Vector2): LineworkTargetId | null {
    this.scene.updateMatrixWorld();
    this.camera.updateMatrixWorld();
    // Runtime 指针以屏幕向下为正，Three.js NDC 射线需要在边界处翻转 Y。
    this.rayPointer.set(pointer.x, -pointer.y);
    this.raycaster.setFromCamera(this.rayPointer, this.camera);
    const hits = this.raycaster.intersectObjects(this.hitTargets, false);
    const hit = hits.find((candidate) => candidate.object.userData.lineworkPriority === "control")
      ?? hits[0];
    return (hit?.object.userData.lineworkTarget as LineworkTargetId | undefined) ?? null;
  }

  select(id: LineworkExhibitId | null): void {
    this.selected = id;
  }

  setPortalState(state: PortalJourneyState): void {
    this.portalState = state;
    if (state === "crossing") this.portalCharge = Math.max(this.portalCharge, 0.72);
    if (state === "arriving") this.portalCharge = 1;
  }

  // 环境控制只改变本 World 拥有的瞬时状态，不写入 Portfolio 或 Runtime。
  activateControl(target: LineworkTargetId): boolean {
    if (target === "monitor") {
      this.monitorOn = !this.monitorOn;
      this.monitorContent.visible = this.monitorOn;
      return true;
    }
    if (target === "fan") {
      this.fanOn = !this.fanOn;
      return true;
    }
    if (target === "door") {
      this.doorOpen = !this.doorOpen;
      return true;
    }
    return false;
  }

  dispose(): void {
    this.disposed = true;
    const geometries = new Set<THREE.BufferGeometry>();
    const materials = new Set<THREE.Material>();
    this.scene.traverse((object) => {
      const drawable = object as THREE.Object3D & {
        geometry?: THREE.BufferGeometry;
        material?: THREE.Material | THREE.Material[];
      };
      if (drawable.geometry) geometries.add(drawable.geometry);
      const objectMaterials = Array.isArray(drawable.material)
        ? drawable.material
        : drawable.material
          ? [drawable.material]
          : [];
      objectMaterials.forEach((material) => materials.add(material));
    });
    geometries.forEach((geometry) => geometry.dispose());
    materials.forEach((material) => material.dispose());
    this.ownedTextures.forEach((texture) => texture.dispose());
    this.scene.clear();
  }

  private fill(color: number): THREE.MeshBasicMaterial {
    const existing = this.fillMaterials.get(color);
    if (existing) return existing;
    // 线稿面的职责仅是遮挡背面结构，不能通过光照产生彩色或体积化明暗。
    const material = new THREE.MeshBasicMaterial({
      color,
      polygonOffset: true,
      polygonOffsetFactor: 1,
      polygonOffsetUnits: 1,
    });
    this.fillMaterials.set(color, material);
    return material;
  }

  private outlined(
    parent: THREE.Object3D,
    geometry: THREE.BufferGeometry,
    options: OutlinedMeshOptions = {},
  ): THREE.Group {
    const group = new THREE.Group();
    const mesh = new THREE.Mesh(geometry, this.fill(Number(options.color ?? PAPER)));
    const edges = new THREE.LineSegments(
      new THREE.EdgesGeometry(geometry, options.threshold ?? 24),
      options.ink ?? this.staticInk,
    );
    edges.renderOrder = 2;
    group.add(mesh, edges);
    if (options.position) group.position.set(...options.position);
    if (options.rotation) group.rotation.set(...options.rotation);
    parent.add(group);
    return group;
  }

  private box(
    parent: THREE.Object3D,
    size: readonly [number, number, number],
    position: readonly [number, number, number],
    options: Omit<OutlinedMeshOptions, "position"> = {},
  ): THREE.Group {
    return this.outlined(parent, new THREE.BoxGeometry(...size), {
      ...options,
      position,
    });
  }

  private addSegments(
    parent: THREE.Object3D,
    points: readonly THREE.Vector3[],
    material: THREE.LineBasicMaterial = this.staticInk,
  ): THREE.LineSegments {
    const lines = new THREE.LineSegments(lineGeometry(points), material);
    lines.renderOrder = 3;
    parent.add(lines);
    return lines;
  }

  private registerExhibit(binding: LineworkExhibitBinding, group: THREE.Group): ExhibitNode {
    const ink = new THREE.LineBasicMaterial({
      color: GRAPHITE,
      transparent: true,
      opacity: 0.86,
    });
    const node = { binding, group, ink };
    this.exhibits.set(binding.id, node);
    return node;
  }

  private addHitTarget(
    parent: THREE.Object3D,
    target: LineworkTargetId,
    size: readonly [number, number, number],
    position: readonly [number, number, number],
    priority: "control" | "default" = "default",
  ): void {
    const hitbox = new THREE.Mesh(new THREE.BoxGeometry(...size), this.hitMaterial);
    hitbox.position.set(...position);
    hitbox.userData.lineworkTarget = target;
    hitbox.userData.lineworkPriority = priority;
    parent.add(hitbox);
    this.hitTargets.push(hitbox);
  }

  private buildRoom(): void {
    this.box(this.scene, [12, 0.22, 9], [0, -0.12, 0], { color: PAPER });
    this.box(this.scene, [12, 6.1, 0.16], [0, 3, -4.5], { color: PAPER });
    this.box(this.scene, [0.16, 6.1, 9], [-6, 3, 0], { color: PAPER });
    this.box(this.scene, [12.2, 0.18, 0.18], [0, 6.02, -4.4]);
    this.box(this.scene, [0.18, 0.18, 9], [-5.9, 6.02, 0]);

    const floorLines: THREE.Vector3[] = [];
    for (let z = -4.05; z <= 4.05; z += 0.72) {
      floorLines.push(new THREE.Vector3(-5.85, 0.015, z), new THREE.Vector3(5.85, 0.015, z));
    }
    this.addSegments(this.scene, floorLines);

    const wallLines: THREE.Vector3[] = [];
    for (let y = 0.55; y < 5.9; y += 0.82) {
      wallLines.push(new THREE.Vector3(-5.91, y, -4.4), new THREE.Vector3(5.91, y, -4.4));
    }
    const paleInk = new THREE.LineBasicMaterial({ color: 0x7d8585, transparent: true, opacity: 0.26 });
    this.addSegments(this.scene, wallLines, paleInk);
  }

  private buildDesk(binding: LineworkExhibitBinding): void {
    const group = new THREE.Group();
    group.position.set(-2.6, 0, -2.6);
    this.scene.add(group);
    const { ink } = this.registerExhibit(binding, group);
    this.box(group, [3.1, 0.18, 1.25], [0, 1.78, 0], { ink, color: PAPER });
    this.box(group, [0.18, 1.75, 0.18], [-1.3, 0.88, -0.45], { ink });
    this.box(group, [0.18, 1.75, 0.18], [1.3, 0.88, -0.45], { ink });
    this.box(group, [0.18, 1.75, 0.18], [-1.3, 0.88, 0.45], { ink });
    this.box(group, [0.18, 1.75, 0.18], [1.3, 0.88, 0.45], { ink });
    this.box(group, [2.0, 1.28, 0.12], [-0.2, 2.63, -0.42], { ink, color: BLACK });
    this.box(group, [0.18, 0.72, 0.18], [-0.2, 2.0, -0.42], { ink });
    this.box(group, [0.82, 0.08, 0.45], [-0.2, 1.88, -0.14], { ink });
    this.box(group, [0.76, 0.05, 0.52], [0.88, 1.89, 0.04], {
      ink,
      rotation: [-0.08, 0, 0],
      color: PAPER,
    });
    const keyboardLines: THREE.Vector3[] = [];
    for (let row = 0; row <= 3; row += 1) {
      const z = -0.15 + row * 0.1;
      keyboardLines.push(
        new THREE.Vector3(0.54, 1.925, z),
        new THREE.Vector3(1.22, 1.925, z),
      );
    }
    for (let column = 0; column <= 7; column += 1) {
      const x = 0.54 + column * 0.097;
      keyboardLines.push(
        new THREE.Vector3(x, 1.925, -0.15),
        new THREE.Vector3(x, 1.925, 0.15),
      );
    }
    this.addSegments(group, keyboardLines, ink);
    const mouse = this.outlined(group, new THREE.SphereGeometry(0.14, 16, 10), {
      position: [1.38, 1.94, -0.04],
      color: PAPER,
      ink,
      threshold: 18,
    });
    mouse.scale.set(0.62, 0.28, 1);
    const monitorCable = new THREE.Line(
      lineGeometry([
        new THREE.Vector3(-0.2, 1.98, -0.48),
        new THREE.Vector3(-0.2, 1.83, -0.5),
        new THREE.Vector3(-0.92, 1.72, -0.5),
        new THREE.Vector3(-0.92, 1.18, -0.5),
      ]),
      ink,
    );
    group.add(monitorCable);
    const screenGrid: THREE.Vector3[] = [];
    for (let x = -0.95; x <= 0.55; x += 0.3) {
      screenGrid.push(new THREE.Vector3(x, 2.18, -0.34), new THREE.Vector3(x, 3.06, -0.34));
    }
    for (let y = 2.22; y <= 3.02; y += 0.2) {
      screenGrid.push(new THREE.Vector3(-1.12, y, -0.34), new THREE.Vector3(0.7, y, -0.34));
    }
    const screenInk = new THREE.LineBasicMaterial({
      color: 0xd8d8d8,
      transparent: true,
      opacity: 0.46,
    });
    this.addSegments(this.monitorContent, screenGrid, screenInk);
    this.addSegments(this.monitorContent, [
      new THREE.Vector3(-1.0, 2.9, -0.33),
      new THREE.Vector3(-0.38, 2.9, -0.33),
      new THREE.Vector3(-1.0, 2.72, -0.33),
      new THREE.Vector3(0.18, 2.72, -0.33),
      new THREE.Vector3(-1.0, 2.54, -0.33),
      new THREE.Vector3(-0.56, 2.54, -0.33),
    ], screenInk);
    this.monitorScanLine = new THREE.Line(
      lineGeometry([
        new THREE.Vector3(-1.1, 0, -0.32),
        new THREE.Vector3(0.68, 0, -0.32),
      ]),
      new THREE.LineBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.56,
      }),
    );
    this.monitorScanLine.renderOrder = 4;
    this.monitorContent.add(this.monitorScanLine);
    group.add(this.monitorContent);
    this.addHitTarget(group, "monitor", [2.12, 1.42, 0.38], [-0.2, 2.63, -0.34], "control");
    this.addHitTarget(group, binding.id, [3.4, 3.2, 1.8], [0, 1.6, 0]);
  }

  private buildBookshelf(binding: LineworkExhibitBinding): void {
    const group = new THREE.Group();
    group.position.set(4.35, 0, -3.7);
    this.scene.add(group);
    const { ink } = this.registerExhibit(binding, group);
    this.box(group, [2.25, 4.3, 0.5], [0, 2.15, 0], { ink, color: PAPER });
    this.box(group, [1.82, 3.86, 0.54], [0, 2.15, 0.04], { ink, color: PAPER });
    for (const y of [0.72, 1.72, 2.72, 3.72]) {
      this.box(group, [1.98, 0.12, 0.72], [0, y, 0.06], { ink });
    }
    const bookColors = [PAPER, 0xf7f7f7, PAPER, 0xeeeeee];
    for (let shelf = 0; shelf < 3; shelf += 1) {
      for (let book = 0; book < 4; book += 1) {
        const height = 0.48 + ((book + shelf) % 3) * 0.1;
        this.box(
          group,
          [0.18 + (book % 2) * 0.04, height, 0.54],
          [-0.72 + book * 0.28, 0.84 + shelf + height / 2, 0.14],
          { ink, color: bookColors[(book + shelf) % bookColors.length] },
        );
      }
      this.box(group, [0.72, 0.1, 0.54], [0.54, 0.84 + shelf, 0.14], {
        ink,
        color: bookColors[(shelf + 1) % bookColors.length],
      });
      this.box(group, [0.62, 0.1, 0.5], [0.58, 0.96 + shelf, 0.14], {
        ink,
        color: bookColors[(shelf + 2) % bookColors.length],
        rotation: [0, 0.04 * (shelf % 2 === 0 ? 1 : -1), 0],
      });
    }
    this.addHitTarget(group, binding.id, [2.6, 4.6, 1.2], [0, 2.25, 0]);
  }

  private buildWallPrint(binding: LineworkExhibitBinding): void {
    const group = new THREE.Group();
    group.position.set(-4.25, 3.15, -4.34);
    this.scene.add(group);
    const { ink } = this.registerExhibit(binding, group);
    this.box(group, [1.85, 1.5, 0.12], [0, 0, 0], { ink, color: PAPER });
    const graph = [
      new THREE.Vector3(-0.65, -0.42, 0.08),
      new THREE.Vector3(-0.28, 0.3, 0.08),
      new THREE.Vector3(0.04, -0.08, 0.08),
      new THREE.Vector3(0.58, 0.48, 0.08),
    ];
    const graphLine = new THREE.Line(lineGeometry(graph), ink);
    group.add(graphLine);
    this.addHitTarget(group, binding.id, [2.2, 1.85, 0.5], [0, 0, 0.12]);
  }

  private photoMaterial(src: string): THREE.ShaderMaterial {
    const texture = this.textureLoader.load(src, (loaded) => {
      if (this.disposed) {
        loaded.dispose();
        return;
      }
      material.uniforms.uLoaded.value = 1;
    });
    texture.colorSpace = THREE.SRGBColorSpace;
    this.ownedTextures.add(texture);

    // 照片保留真实颜色，白色占位保证异步加载期间仍符合线稿场景。
    const material = new THREE.ShaderMaterial({
      uniforms: {
        uMap: { value: texture },
        uLoaded: { value: 0 },
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform sampler2D uMap;
        uniform float uLoaded;
        varying vec2 vUv;
        void main() {
          vec3 source = texture2D(uMap, vUv).rgb;
          source = clamp((source - 0.5) * 1.08 + 0.5, 0.0, 1.0);
          gl_FragColor = vec4(mix(vec3(1.0), source, uLoaded), 1.0);
        }
      `,
      side: THREE.DoubleSide,
      toneMapped: false,
    });
    return material;
  }

  private buildPhotoWall(binding: LineworkProfileExhibitBinding): void {
    const collection = portfolioCollectionById(binding.collectionId);
    const mediaById = new Map(collection.media.map((media) => [media.id, media]));
    const layout = [
      { y: 4.05, z: -2.55, width: 1.12, height: 0.82, tilt: -0.025 },
      { y: 3.92, z: -1.2, width: 1.18, height: 0.88, tilt: 0.035 },
      { y: 4.0, z: 0.2, width: 1.1, height: 0.82, tilt: -0.02 },
      { y: 3.86, z: 1.52, width: 1.16, height: 0.84, tilt: 0.03 },
      { y: 2.85, z: -1.9, width: 1.2, height: 0.86, tilt: 0.02 },
      { y: 2.78, z: -0.48, width: 1.12, height: 0.84, tilt: -0.035 },
      { y: 2.84, z: 0.88, width: 1.16, height: 0.86, tilt: 0.025 },
    ] as const;

    const group = new THREE.Group();
    group.position.x = -5.82;
    this.scene.add(group);
    const { ink } = this.registerExhibit(binding, group);

    binding.mediaIds.forEach((mediaId, index) => {
      const media = mediaById.get(mediaId);
      const frameLayout = layout[index];
      if (!media || !frameLayout) return;
      const frame = new THREE.Group();
      frame.position.set(0, frameLayout.y, frameLayout.z);
      frame.rotation.x = frameLayout.tilt;
      group.add(frame);
      this.box(
        frame,
        [0.08, frameLayout.height + 0.16, frameLayout.width + 0.16],
        [0, 0, 0],
        { ink },
      );
      const photo = new THREE.Mesh(
        new THREE.PlaneGeometry(frameLayout.width, frameLayout.height),
        this.photoMaterial(media.src),
      );
      photo.position.x = 0.05;
      photo.rotation.y = Math.PI / 2;
      frame.add(photo);
    });

    this.addHitTarget(group, binding.id, [0.5, 2.7, 5.7], [0.16, 3.4, -0.5]);
  }

  private buildSofa(): void {
    const group = new THREE.Group();
    group.position.set(1.65, 0, -2.55);
    this.scene.add(group);
    this.box(group, [3.0, 0.7, 1.3], [0, 0.68, 0], { color: PAPER });
    this.box(group, [2.65, 1.15, 0.35], [0, 1.45, -0.48], { color: PAPER });
    this.box(group, [0.34, 1.0, 1.4], [-1.42, 1.02, 0], { color: PAPER });
    this.box(group, [0.34, 1.0, 1.4], [1.42, 1.02, 0], { color: PAPER });
    this.box(group, [0.16, 0.55, 0.16], [-1.18, 0.2, -0.42]);
    this.box(group, [0.16, 0.55, 0.16], [1.18, 0.2, -0.42]);
    this.box(group, [0.16, 0.55, 0.16], [-1.18, 0.2, 0.42]);
    this.box(group, [0.16, 0.55, 0.16], [1.18, 0.2, 0.42]);
    for (const x of [-0.67, 0.67]) {
      this.box(group, [1.24, 0.16, 1.02], [x, 1.08, 0.12], {
        color: PAPER,
      });
      this.box(group, [1.18, 0.78, 0.18], [x, 1.5, -0.26], {
        color: PAPER,
        rotation: [0, 0, x < 0 ? -0.025 : 0.025],
      });
    }
    this.box(group, [0.54, 0.5, 0.2], [0.84, 1.51, -0.08], {
      color: PAPER,
      rotation: [0, 0, -0.12],
    });
  }

  private buildCoffeeTable(): void {
    const group = new THREE.Group();
    group.position.set(0.8, 0, 0.15);
    this.scene.add(group);
    this.box(group, [2.3, 0.14, 1.25], [0, 0.78, 0], { color: PAPER });
    for (const x of [-0.9, 0.9]) {
      for (const z of [-0.42, 0.42]) this.box(group, [0.12, 0.74, 0.12], [x, 0.37, z]);
    }
    this.box(group, [0.56, 0.08, 0.38], [0.18, 0.88, -0.04], { color: PAPER });
    this.box(group, [0.48, 0.07, 0.34], [0.24, 0.96, -0.02], {
      color: PAPER,
      rotation: [0, 0.08, 0],
    });
    this.outlined(group, new THREE.CylinderGeometry(0.11, 0.1, 0.2, 16), {
      position: [-0.45, 0.94, 0.16],
      color: PAPER,
      threshold: 12,
    });
    this.outlined(group, new THREE.TorusGeometry(0.1, 0.018, 6, 20, Math.PI * 1.55), {
      position: [-0.34, 0.98, 0.16],
      rotation: [0, 0, -Math.PI / 2],
      color: PAPER,
      threshold: 8,
    });
  }

  private buildDoorAndClock(): void {
    const door = new THREE.Group();
    this.doorPivot.position.set(-0.65, 0, -4.36);
    door.position.x = 0.75;
    this.doorPivot.add(door);
    this.scene.add(this.doorPivot);
    this.box(door, [1.5, 4.0, 0.14], [0, 2.02, 0], { color: PAPER });
    this.box(door, [1.08, 1.55, 0.08], [0, 2.92, 0.1]);
    this.box(door, [1.08, 1.55, 0.08], [0, 1.1, 0.1]);
    this.outlined(door, new THREE.SphereGeometry(0.08, 12, 8), {
      position: [0.52, 2.04, 0.14],
      color: BLACK,
      threshold: 18,
    });
    this.addHitTarget(door, "door", [1.55, 4.1, 0.42], [0, 2.02, 0.1], "control");

    const clock = new THREE.Group();
    clock.position.set(2.3, 4.42, -4.3);
    this.scene.add(clock);
    this.outlined(clock, new THREE.CylinderGeometry(0.58, 0.58, 0.12, 32), {
      rotation: [Math.PI / 2, 0, 0],
      color: PAPER,
      threshold: 12,
    });
    const handMaterial = new THREE.LineBasicMaterial({ color: GRAPHITE });
    const clockTicks: THREE.Vector3[] = [];
    for (let index = 0; index < 12; index += 1) {
      const angle = (index / 12) * Math.PI * 2;
      const innerRadius = index % 3 === 0 ? 0.39 : 0.43;
      clockTicks.push(
        new THREE.Vector3(
          Math.sin(angle) * innerRadius,
          Math.cos(angle) * innerRadius,
          0.09,
        ),
        new THREE.Vector3(
          Math.sin(angle) * 0.49,
          Math.cos(angle) * 0.49,
          0.09,
        ),
      );
    }
    this.addSegments(clock, clockTicks, handMaterial);
    this.clockHourHand = new THREE.Line(
      lineGeometry([new THREE.Vector3(0, 0, 0.09), new THREE.Vector3(0, 0.29, 0.09)]),
      handMaterial,
    );
    this.clockMinuteHand = new THREE.Line(
      lineGeometry([new THREE.Vector3(0, 0, 0.1), new THREE.Vector3(0, 0.42, 0.1)]),
      handMaterial,
    );
    this.clockSecondHand = new THREE.Line(
      lineGeometry([new THREE.Vector3(0, -0.08, 0.11), new THREE.Vector3(0, 0.48, 0.11)]),
      new THREE.LineBasicMaterial({ color: 0x777777, transparent: true, opacity: 0.58 }),
    );
    clock.add(this.clockHourHand, this.clockMinuteHand, this.clockSecondHand);
    this.outlined(clock, new THREE.SphereGeometry(0.035, 10, 8), {
      position: [0, 0, 0.12],
      color: BLACK,
      threshold: 14,
    });
    this.updateClock();
  }

  private updateClock(reducedMotion = false): void {
    if (!this.clockHourHand || !this.clockMinuteHand || !this.clockSecondHand) return;
    const now = new Date();
    const seconds = reducedMotion ? 0 : now.getSeconds() + now.getMilliseconds() / 1000;
    const minutes = now.getMinutes() + seconds / 60;
    const hours = (now.getHours() % 12) + minutes / 60;
    this.clockHourHand.rotation.z = -(hours / 12) * Math.PI * 2;
    this.clockMinuteHand.rotation.z = -(minutes / 60) * Math.PI * 2;
    this.clockSecondHand.rotation.z = -(seconds / 60) * Math.PI * 2;
  }

  private buildSideTable(): void {
    const group = new THREE.Group();
    group.position.set(-4.65, 0, 1.15);
    this.scene.add(group);
    this.box(group, [1.45, 0.14, 0.92], [0, 1.06, 0], { color: PAPER });
    for (const x of [-0.58, 0.58]) {
      for (const z of [-0.34, 0.34]) this.box(group, [0.11, 1.04, 0.11], [x, 0.52, z]);
    }
    this.outlined(group, new THREE.CylinderGeometry(0.42, 0.42, 0.1, 28), {
      position: [0, 1.18, 0],
      color: PAPER,
      threshold: 12,
    });
  }

  private buildPlant(): void {
    const group = new THREE.Group();
    group.position.set(-0.75, 0, 3.3);
    this.scene.add(group);
    this.outlined(group, new THREE.CylinderGeometry(0.42, 0.31, 0.85, 12), {
      position: [0, 0.43, 0],
      color: PAPER,
      threshold: 14,
    });
    const stems: THREE.Vector3[] = [];
    for (let index = 0; index < 8; index += 1) {
      const angle = -1.2 + index * 0.34;
      const tip = new THREE.Vector3(
        Math.sin(angle) * 0.82,
        2.0 + (index % 3) * 0.18,
        Math.cos(angle) * 0.32,
      );
      stems.push(
        new THREE.Vector3(0, 0.85, 0),
        tip,
      );
      const leaf = this.outlined(group, new THREE.CircleGeometry(0.24, 16), {
        position: [tip.x, tip.y, tip.z],
        rotation: [0, index % 2 === 0 ? 0.22 : -0.22, -angle * 0.55],
        color: PAPER,
        threshold: 10,
      });
      leaf.scale.set(0.48, 1, 1);
    }
    this.addSegments(this.plantStems, stems);
    group.add(this.plantStems);
  }

  private buildGlobe(): void {
    const radius = 0.78;
    const centerY = 1.65;
    const graticuleInk = new THREE.LineBasicMaterial({
      color: GRAPHITE,
      transparent: true,
      opacity: 0.62,
    });
    const landInk = new THREE.LineBasicMaterial({
      color: BLACK,
      transparent: true,
      opacity: 0.94,
    });
    const addLoop = (
      points: readonly THREE.Vector3[],
      material: THREE.LineBasicMaterial,
    ): void => {
      const loop = new THREE.LineLoop(lineGeometry(points), material);
      loop.renderOrder = 3;
      this.globeSurface.add(loop);
    };
    const spherePoint = (latitude: number, longitude: number): THREE.Vector3 => {
      const lat = THREE.MathUtils.degToRad(latitude);
      const lon = THREE.MathUtils.degToRad(longitude);
      const contourRadius = radius + 0.012;
      return new THREE.Vector3(
        Math.cos(lat) * Math.cos(lon) * contourRadius,
        Math.sin(lat) * contourRadius,
        Math.cos(lat) * Math.sin(lon) * contourRadius,
      );
    };

    this.globe.position.set(4.2, 0, 1.35);
    this.scene.add(this.globe);
    this.globeTilt.position.y = centerY;
    this.globeTilt.rotation.z = -THREE.MathUtils.degToRad(23.5);
    this.globe.add(this.globeTilt);
    this.globeTilt.add(this.globeSurface);

    this.outlined(this.globeSurface, new THREE.SphereGeometry(radius, 36, 24), {
      color: PAPER,
      threshold: 28,
    });

    for (const latitude of [-60, -30, 0, 30, 60]) {
      const lat = THREE.MathUtils.degToRad(latitude);
      const parallelRadius = Math.cos(lat) * (radius + 0.008);
      const y = Math.sin(lat) * (radius + 0.008);
      const points = Array.from({ length: 64 }, (_, index) => {
        const angle = (index / 64) * Math.PI * 2;
        return new THREE.Vector3(
          Math.cos(angle) * parallelRadius,
          y,
          Math.sin(angle) * parallelRadius,
        );
      });
      addLoop(points, graticuleInk);
    }

    for (let longitude = 0; longitude < 180; longitude += 30) {
      const lon = THREE.MathUtils.degToRad(longitude);
      const points = Array.from({ length: 64 }, (_, index) => {
        const angle = (index / 64) * Math.PI * 2;
        return new THREE.Vector3(
          Math.cos(angle) * Math.cos(lon) * (radius + 0.008),
          Math.sin(angle) * (radius + 0.008),
          Math.cos(angle) * Math.sin(lon) * (radius + 0.008),
        );
      });
      addLoop(points, graticuleInk);
    }

    const continentContours = [
      [[65, -150], [52, -125], [28, -108], [12, -86], [-8, -78], [-28, -64], [-50, -70], [-22, -47], [4, -58], [22, -82], [48, -72], [62, -98]],
      [[58, -8], [54, 24], [66, 56], [52, 92], [38, 124], [18, 108], [8, 78], [22, 56], [4, 42], [-34, 24], [-24, 6], [8, -16], [34, 2]],
      [[-10, 114], [-18, 142], [-40, 150], [-44, 120], [-25, 110]],
    ] as const;
    continentContours.forEach((contour) => {
      addLoop(
        contour.map(([latitude, longitude]) =>
          spherePoint(latitude, longitude),
        ),
        landInk,
      );
    });

    this.outlined(this.globeTilt, new THREE.CylinderGeometry(0.032, 0.032, 1.86, 8), {
      color: PAPER,
      threshold: 8,
    });
    this.outlined(this.globeTilt, new THREE.TorusGeometry(0.91, 0.028, 8, 64), {
      color: PAPER,
      threshold: 8,
    });
    this.outlined(this.globeTilt, new THREE.CylinderGeometry(0.075, 0.075, 0.13, 10), {
      position: [0, 0.975, 0],
      color: PAPER,
      threshold: 8,
    });
    this.outlined(this.globeTilt, new THREE.CylinderGeometry(0.075, 0.075, 0.13, 10), {
      position: [0, -0.975, 0],
      color: PAPER,
      threshold: 8,
    });

    this.box(this.globe, [0.12, 0.54, 0.12], [0, 0.48, 0]);
    this.outlined(this.globe, new THREE.CylinderGeometry(0.38, 0.48, 0.12, 24), {
      position: [0, 0.22, 0],
      color: PAPER,
      threshold: 12,
    });
    this.outlined(this.globe, new THREE.CylinderGeometry(0.56, 0.68, 0.14, 24), {
      position: [0, 0.12, 0],
      color: PAPER,
      threshold: 12,
    });
    this.addHitTarget(this.globe, "portal", [2, 3.1, 2], [0, 1.3, 0]);
  }

  private buildCeilingFan(): void {
    this.fan.position.set(-0.2, 5.35, -0.85);
    this.scene.add(this.fan);
    this.box(this.fan, [0.14, 1.0, 0.14], [0, 0.45, 0]);
    this.outlined(this.fan, new THREE.CylinderGeometry(0.23, 0.3, 0.34, 16), {
      position: [0, 0, 0],
      color: PAPER,
      threshold: 12,
    });
    for (let index = 0; index < 4; index += 1) {
      const angle = index * (Math.PI / 2);
      const blade = this.box(this.fan, [1.8, 0.08, 0.34], [0, -0.04, 0], {
        color: PAPER,
      });
      blade.position.set(Math.cos(angle) * 0.86, -0.04, Math.sin(angle) * 0.86);
      blade.rotation.y = -angle;
    }
    this.addHitTarget(this.fan, "fan", [1.2, 0.82, 1.2], [0, 0, 0], "control");
  }
}
