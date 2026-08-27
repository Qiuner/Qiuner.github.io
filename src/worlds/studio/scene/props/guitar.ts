// Studio 吉他资产按 Yamaha FG830 的 D 型桶身、烟草棕渐变与传统木吉他结构建模。
// 六根动态振弦交给 StudioRoom 驱动；材质与几何的释放仍由房间统一负责。
import * as THREE from "three";
import type { StudioPropKit } from "./studio-prop-kit";

const BODY_CENTER_Y = 0.96;
const BODY_FRONT_Z = 0.252;

export interface StudioGuitarString {
  readonly line: THREE.Line<THREE.BufferGeometry, THREE.LineBasicMaterial>;
  readonly bridgeX: number;
  readonly nutX: number;
  readonly nutY: number;
  readonly z: number;
}

export interface StudioGuitarParts {
  readonly group: THREE.Group;
  readonly pick: THREE.Mesh;
  readonly strings: readonly StudioGuitarString[];
}

export function createStudioGuitar(kit: StudioPropKit): StudioGuitarParts {
  const guitar = new THREE.Group();
  const mahogany = kit.material({ color: 0x5a2414, roughness: 0.5, metalness: 0.02 });
  const rosewood = kit.material({ color: 0x24120d, roughness: 0.58, metalness: 0.01 });
  const ebony = kit.material({ color: 0x17110e, roughness: 0.5, metalness: 0.03 });
  const binding = kit.material({ color: 0xeee2c7, roughness: 0.54 });
  const pearl = kit.physicalMaterial({
    color: 0xf4ead5,
    roughness: 0.2,
    clearcoat: 0.65,
    clearcoatRoughness: 0.2,
  });
  const chrome = kit.material({ color: 0xc5c8c4, roughness: 0.18, metalness: 0.9 });
  const bronze = kit.material({ color: 0xc6a46c, roughness: 0.28, metalness: 0.72 });
  const bronzeString = new THREE.LineBasicMaterial({ color: 0xe2c58e, transparent: true, opacity: 0.9 });
  const steelString = new THREE.LineBasicMaterial({ color: 0xe7eeee, transparent: true, opacity: 0.9 });
  kit.trackMaterial(bronzeString);
  kit.trackMaterial(steelString);
  const bodyShape = createFg830BodyShape();

  createBody(kit, guitar, bodyShape, mahogany, binding);
  createSoundHole(kit, guitar, rosewood, binding, mahogany);
  createPickguard(kit, guitar);
  createBridge(kit, guitar, rosewood, pearl);
  const pick = createStrumPick(kit, guitar);
  const strings = createNeck(
    kit,
    guitar,
    mahogany,
    ebony,
    pearl,
    chrome,
    bronze,
    bronzeString,
    steelString,
  );

  guitar.position.set(-3.45, 0.12, -3.55);
  guitar.rotation.y = 0.2;
  guitar.rotation.z = -0.055;
  kit.scene.add(guitar);
  createGuitarStand(kit);
  return { group: guitar, pick, strings };
}

function createStrumPick(kit: StudioPropKit, parent: THREE.Group): THREE.Mesh {
  const shape = new THREE.Shape();
  shape.moveTo(-0.045, 0.055);
  shape.quadraticCurveTo(0, 0.075, 0.045, 0.055);
  shape.lineTo(0, -0.065);
  shape.closePath();
  const pick = new THREE.Mesh(
    new THREE.ShapeGeometry(shape, 16),
    kit.physicalMaterial({
      color: 0xd8892d,
      emissive: 0x8a3f0d,
      emissiveIntensity: 0.32,
      roughness: 0.34,
      clearcoat: 0.5,
      clearcoatRoughness: 0.24,
    }),
  );
  pick.position.set(-0.2, 1.14, BODY_FRONT_Z + 0.145);
  pick.visible = false;
  pick.userData.noShadow = true;
  parent.add(pick);
  return pick;
}

function createFg830BodyShape(): THREE.Shape {
  const shape = new THREE.Shape();
  shape.moveTo(0, -0.88);
  shape.bezierCurveTo(-0.42, -0.89, -0.66, -0.72, -0.67, -0.43);
  shape.bezierCurveTo(-0.68, -0.17, -0.5, -0.03, -0.43, 0.1);
  shape.bezierCurveTo(-0.36, 0.25, -0.53, 0.34, -0.52, 0.53);
  shape.bezierCurveTo(-0.5, 0.72, -0.28, 0.82, 0, 0.82);
  shape.bezierCurveTo(0.28, 0.82, 0.5, 0.72, 0.52, 0.53);
  shape.bezierCurveTo(0.53, 0.34, 0.36, 0.25, 0.43, 0.1);
  shape.bezierCurveTo(0.5, -0.03, 0.68, -0.17, 0.67, -0.43);
  shape.bezierCurveTo(0.66, -0.72, 0.42, -0.89, 0, -0.88);
  return shape;
}

function createBody(
  kit: StudioPropKit,
  parent: THREE.Group,
  shape: THREE.Shape,
  sideMaterial: THREE.Material,
  bindingMaterial: THREE.Material,
): void {
  const shell = new THREE.Mesh(
    new THREE.ExtrudeGeometry(shape, {
      depth: 0.22,
      steps: 1,
      curveSegments: 48,
      bevelEnabled: true,
      bevelSegments: 5,
      bevelSize: 0.035,
      bevelThickness: 0.035,
    }),
    sideMaterial,
  );
  shell.position.set(0, BODY_CENTER_Y, 0);
  parent.add(shell);

  // 顶板按局部坐标实时计算烟草棕渐变，避免三角网格密度影响中心亮色范围。
  const topGeometry = new THREE.ShapeGeometry(shape, 56);
  const sunburst = kit.material({ color: 0xffffff, roughness: 0.36, metalness: 0.01 });
  sunburst.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        "#include <common>\nvarying vec2 vGuitarBodyPosition;",
      )
      .replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nvGuitarBodyPosition = position.xy;",
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        "#include <common>\nvarying vec2 vGuitarBodyPosition;",
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
        float radial = length(vec2(
          vGuitarBodyPosition.x / 0.72,
          (vGuitarBodyPosition.y + 0.08) / 1.0
        ));
        vec3 sunburstCenter = vec3(1.35, 0.28, 0.012);
        vec3 sunburstMiddle = vec3(0.62, 0.075, 0.006);
        vec3 sunburstEdge = vec3(0.025, 0.007, 0.003);
        vec3 sunburstColor = mix(
          sunburstCenter,
          sunburstMiddle,
          smoothstep(0.38, 0.82, radial)
        );
        sunburstColor = mix(
          sunburstColor,
          sunburstEdge,
          smoothstep(0.74, 1.0, radial)
        );
        diffuseColor.rgb *= sunburstColor;`,
      );
  };
  sunburst.customProgramCacheKey = () => "studio-fg830-sunburst-v1";
  const top = new THREE.Mesh(topGeometry, sunburst);
  top.position.set(0, BODY_CENTER_Y, BODY_FRONT_Z);
  parent.add(top);

  const outlinePoints = shape.getSpacedPoints(128).map(
    (point) => new THREE.Vector3(point.x, point.y + BODY_CENTER_Y, BODY_FRONT_Z + 0.012),
  );
  const outlineCurve = new THREE.CatmullRomCurve3(outlinePoints, true, "centripetal", 0.45);
  parent.add(new THREE.Mesh(
    new THREE.TubeGeometry(outlineCurve, 180, 0.018, 7, true),
    bindingMaterial,
  ));
}

function createSoundHole(
  kit: StudioPropKit,
  parent: THREE.Group,
  darkWood: THREE.Material,
  binding: THREE.Material,
  mahogany: THREE.Material,
): void {
  const centerY = 1.14;
  const hole = new THREE.Mesh(new THREE.CircleGeometry(0.225, 56), darkWood);
  hole.position.set(0, centerY, BODY_FRONT_Z + 0.018);
  parent.add(hole);
  for (const [radius, tube, material] of [
    [0.25, 0.012, binding],
    [0.275, 0.01, mahogany],
    [0.298, 0.009, binding],
  ] as const) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(radius, tube, 8, 64), material);
    ring.position.set(0, centerY, BODY_FRONT_Z + 0.03);
    parent.add(ring);
  }
  const label = new THREE.Mesh(
    new THREE.CircleGeometry(0.145, 40),
    kit.material({ color: 0xb9a768, roughness: 0.72 }),
  );
  label.position.set(0, centerY, BODY_FRONT_Z + 0.009);
  parent.add(label);
}

function createPickguard(kit: StudioPropKit, parent: THREE.Group): void {
  const shape = new THREE.Shape();
  shape.moveTo(-0.08, 0.28);
  shape.bezierCurveTo(0.13, 0.25, 0.31, 0.1, 0.32, -0.13);
  shape.bezierCurveTo(0.31, -0.35, 0.17, -0.5, -0.06, -0.48);
  shape.bezierCurveTo(0.04, -0.24, 0.04, -0.02, -0.08, 0.28);
  const guard = new THREE.Group();
  guard.position.set(0.23, 1.04, BODY_FRONT_Z + 0.032);
  guard.rotation.z = -0.08;
  parent.add(guard);
  guard.add(new THREE.Mesh(
    new THREE.ShapeGeometry(shape, 32),
    kit.physicalMaterial({
      color: 0x2d1712,
      roughness: 0.3,
      clearcoat: 0.72,
      clearcoatRoughness: 0.2,
    }),
  ));

  // 少量琥珀色斑点形成 FG830 典型玳瑁护板，而不引入额外纹理资源。
  const fleckMaterial = kit.material({ color: 0xa45a21, roughness: 0.36 });
  const flecks = [
    [-0.01, 0.13, 0.025], [0.13, 0.08, 0.018], [0.2, -0.08, 0.028],
    [0.08, -0.19, 0.022], [0.17, -0.31, 0.016], [0.02, -0.36, 0.025],
  ] as const;
  for (const [x, y, radius] of flecks) {
    const fleck = new THREE.Mesh(new THREE.CircleGeometry(radius, 12), fleckMaterial);
    fleck.position.set(x, y, 0.008);
    fleck.scale.y = 0.55;
    guard.add(fleck);
  }
}

function createBridge(
  kit: StudioPropKit,
  parent: THREE.Group,
  rosewood: THREE.Material,
  pearl: THREE.Material,
): void {
  const bridgeShape = new THREE.Shape();
  bridgeShape.moveTo(-0.43, -0.05);
  bridgeShape.quadraticCurveTo(-0.32, -0.13, -0.19, -0.09);
  bridgeShape.lineTo(0.19, -0.09);
  bridgeShape.quadraticCurveTo(0.32, -0.13, 0.43, -0.05);
  bridgeShape.lineTo(0.34, 0.08);
  bridgeShape.lineTo(-0.34, 0.08);
  bridgeShape.closePath();
  const bridge = new THREE.Mesh(new THREE.ShapeGeometry(bridgeShape, 24), rosewood);
  bridge.position.set(0, 0.43, BODY_FRONT_Z + 0.04);
  parent.add(bridge);
  kit.roundedBox(parent, [0.48, 0.025, 0.025], [0, 0.48, BODY_FRONT_Z + 0.062], pearl, 0.006);

  for (let string = 0; string < 6; string += 1) {
    const x = -0.075 + string * 0.03;
    const pin = new THREE.Mesh(new THREE.SphereGeometry(0.016, 10, 8), pearl);
    pin.position.set(x, 0.39, BODY_FRONT_Z + 0.07);
    parent.add(pin);
  }
}

function createNeck(
  kit: StudioPropKit,
  parent: THREE.Group,
  mahogany: THREE.Material,
  ebony: THREE.Material,
  pearl: THREE.Material,
  chrome: THREE.Material,
  bronze: THREE.Material,
  bronzeString: THREE.LineBasicMaterial,
  steelString: THREE.LineBasicMaterial,
): readonly StudioGuitarString[] {
  kit.roundedBox(parent, [0.25, 1.62, 0.12], [0, 2.06, 0.1], mahogany, 0.045);
  kit.roundedBox(parent, [0.36, 0.38, 0.2], [0, 1.69, 0.05], mahogany, 0.08);

  const fingerboardShape = new THREE.Shape();
  fingerboardShape.moveTo(-0.13, 1.26);
  fingerboardShape.lineTo(-0.085, 2.83);
  fingerboardShape.lineTo(0.085, 2.83);
  fingerboardShape.lineTo(0.13, 1.26);
  fingerboardShape.closePath();
  const fingerboard = new THREE.Mesh(new THREE.ShapeGeometry(fingerboardShape), ebony);
  fingerboard.position.z = BODY_FRONT_Z + 0.055;
  parent.add(fingerboard);

  const nutY = 2.8;
  const scaleLength = 2.12;
  const fretYs: number[] = [];
  for (let fret = 1; fret <= 20; fret += 1) {
    const y = nutY - scaleLength * (1 - 2 ** (-fret / 12));
    fretYs.push(y);
    const progress = THREE.MathUtils.clamp((nutY - y) / 1.58, 0, 1);
    const width = THREE.MathUtils.lerp(0.17, 0.255, progress);
    kit.roundedBox(
      parent,
      [width, 0.012, 0.018],
      [0, y, BODY_FRONT_Z + 0.074],
      chrome,
      0.003,
    );
  }
  kit.roundedBox(parent, [0.18, 0.032, 0.035], [0, nutY, BODY_FRONT_Z + 0.075], pearl, 0.004);

  for (const fret of [3, 5, 7, 9, 12, 15, 17]) {
    const y = (fretYs[fret - 2] + fretYs[fret - 1]) / 2;
    const xs = fret === 12 ? [-0.045, 0.045] : [0];
    for (const x of xs) {
      const marker = new THREE.Mesh(new THREE.CircleGeometry(0.018, 14), pearl);
      marker.position.set(x, y, BODY_FRONT_Z + 0.077);
      parent.add(marker);
    }
  }

  createHeadstock(kit, parent, mahogany, ebony, pearl, chrome);

  const strings: StudioGuitarString[] = [];
  for (let string = 0; string < 6; string += 1) {
    const bridgeX = -0.075 + string * 0.03;
    const nutX = -0.055 + string * 0.022;
    kit.tubeBetween(
      parent,
      [bridgeX, 0.46, BODY_FRONT_Z + 0.087],
      [nutX, nutY, BODY_FRONT_Z + 0.096],
      string < 3 ? 0.0034 : 0.0024,
      string < 4 ? bronze : chrome,
    );
    const stringZ = BODY_FRONT_Z + 0.104;
    const positions = new Float32Array(17 * 3);
    for (let point = 0; point < 17; point += 1) {
      const progress = point / 16;
      positions[point * 3] = THREE.MathUtils.lerp(bridgeX, nutX, progress);
      positions[point * 3 + 1] = THREE.MathUtils.lerp(0.46, nutY, progress);
      positions[point * 3 + 2] = stringZ;
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    const line = new THREE.Line(geometry, string < 4 ? bronzeString : steelString);
    line.visible = false;
    line.userData.noShadow = true;
    parent.add(line);
    strings.push({ line, bridgeX, nutX, nutY, z: stringZ });
    const pegSide = string < 3 ? -1 : 1;
    const pegY = 2.98 + (string % 3) * 0.2;
    kit.tubeBetween(
      parent,
      [nutX, nutY, BODY_FRONT_Z + 0.096],
      [pegSide * 0.145, pegY, BODY_FRONT_Z + 0.095],
      0.0024,
      chrome,
    );
  }
  return strings;
}

function createHeadstock(
  kit: StudioPropKit,
  parent: THREE.Group,
  mahogany: THREE.Material,
  ebony: THREE.Material,
  pearl: THREE.Material,
  chrome: THREE.Material,
): void {
  const shape = new THREE.Shape();
  shape.moveTo(-0.095, 2.76);
  shape.lineTo(-0.19, 2.91);
  shape.lineTo(-0.22, 3.43);
  shape.quadraticCurveTo(0, 3.52, 0.22, 3.43);
  shape.lineTo(0.19, 2.91);
  shape.lineTo(0.095, 2.76);
  shape.closePath();
  const plate = new THREE.Mesh(
    new THREE.ExtrudeGeometry(shape, {
      depth: 0.13,
      bevelEnabled: true,
      bevelSegments: 3,
      bevelSize: 0.018,
      bevelThickness: 0.018,
    }),
    mahogany,
  );
  plate.position.z = 0.09;
  parent.add(plate);
  const face = new THREE.Mesh(new THREE.ShapeGeometry(shape, 24), ebony);
  face.position.z = 0.24;
  parent.add(face);

  for (const side of [-1, 1]) {
    for (let index = 0; index < 3; index += 1) {
      const y = 2.98 + index * 0.2;
      kit.cylinder(parent, 0.026, 0.026, 0.28, [side * 0.16, y, 0.18], chrome, [0, 0, Math.PI / 2]);
      kit.roundedBox(parent, [0.09, 0.065, 0.035], [side * 0.285, y, 0.18], chrome, 0.018, [0, 0, side * 0.18]);
    }
  }

  // 小型音叉徽记在场景尺度下代替文字标识，保留 FG830 琴头识别点。
  const emblem = new THREE.Group();
  emblem.position.set(0, 3.32, 0.252);
  parent.add(emblem);
  emblem.add(new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.007, 6, 28), pearl));
  for (const angle of [-Math.PI / 2, Math.PI / 6, (Math.PI * 5) / 6]) {
    kit.tubeBetween(
      emblem,
      [0, 0, 0],
      [Math.cos(angle) * 0.045, Math.sin(angle) * 0.045, 0],
      0.005,
      pearl,
    );
  }
}

function createGuitarStand(kit: StudioPropKit): void {
  const metal = kit.material({ color: 0x151718, roughness: 0.45, metalness: 0.55 });
  const rubber = kit.material({ color: 0x232729, roughness: 0.9 });
  const center: readonly [number, number, number] = [-3.48, 0.08, -3.57];
  kit.tubeBetween(kit.scene, center, [-3.5, 1.23, -3.62], 0.035, metal);
  for (const [x, z] of [[-3.91, -3.2], [-3.05, -3.2], [-3.48, -4.02]] as const) {
    kit.tubeBetween(kit.scene, center, [x, 0.025, z], 0.036, metal);
    kit.cylinder(kit.scene, 0.045, 0.045, 0.16, [x, 0.025, z], rubber, [0, 0, Math.PI / 2]);
  }
  kit.tubeBetween(kit.scene, [-3.68, 0.46, -3.48], [-3.53, 0.39, -3.34], 0.035, rubber);
  kit.tubeBetween(kit.scene, [-3.28, 0.46, -3.48], [-3.43, 0.39, -3.34], 0.035, rubber);
}
