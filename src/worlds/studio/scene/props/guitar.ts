// Studio 吉他资产负责吉他本体、琴弦、拾音器和支架。
// 它是静态陈设，不注册命中区。
import * as THREE from "three";
import type { StudioPropKit } from "./studio-prop-kit";

export function createStudioGuitar(kit: StudioPropKit): THREE.Group {
  const bodyMaterial = kit.material({ color: 0x163b49, roughness: 0.4, metalness: 0.18 });
  const neckMaterial = kit.material({ color: 0x765038, roughness: 0.62 });
  const pickguardMaterial = kit.material({ color: 0xe8e0cf, roughness: 0.34 });
  const metal = kit.material({ color: 0xb8bec1, roughness: 0.18, metalness: 0.88 });
  const fingerboard = kit.material({ color: 0x271d17, roughness: 0.54 });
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
  const soundHole = new THREE.Mesh(
    new THREE.CircleGeometry(0.18, 40),
    kit.material({ color: 0x121416, roughness: 0.9 }),
  );
  soundHole.position.set(-0.03, 0.92, 0.225);
  body.add(soundHole);
  const rosette = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.018, 8, 48), metal);
  rosette.position.set(-0.03, 0.92, 0.238);
  body.add(rosette);
  kit.roundedBox(body, [0.19, 1.62, 0.13], [0, 2.0, 0.08], neckMaterial, 0.035, [0, 0, -0.04]);
  kit.roundedBox(body, [0.16, 1.48, 0.035], [0, 2.0, 0.16], fingerboard, 0.018, [0, 0, -0.04]);
  kit.roundedBox(body, [0.36, 0.44, 0.14], [0.07, 3.0, 0.08], neckMaterial, 0.055, [0, 0, -0.09]);
  for (let fret = 0; fret < 11; fret += 1) {
    const y = 1.38 + fret * 0.13;
    kit.roundedBox(body, [0.17, 0.012, 0.02], [-0.025, y, 0.19], metal, 0.004, [0, 0, -0.04]);
  }
  for (const y of [0.62, 0.92]) {
    kit.roundedBox(body, [0.34, 0.12, 0.06], [0.04, y, 0.25], metal, 0.025);
  }
  kit.roundedBox(body, [0.38, 0.08, 0.08], [0.02, 0.37, 0.24], metal, 0.018);
  kit.roundedBox(body, [0.44, 0.12, 0.08], [0.02, 0.35, 0.21], fingerboard, 0.025);
  for (const x of [-0.14, 0.14]) {
    for (const y of [2.88, 3.02, 3.16]) {
      kit.cylinder(body, 0.035, 0.035, 0.14, [x, y, 0.1], metal, [0, 0, Math.PI / 2]);
    }
  }
  for (let string = 0; string < 6; string += 1) {
    const x = -0.045 + string * 0.018;
    kit.tubeBetween(body, [x, 0.4, 0.29], [x + 0.02, 3.12, 0.22], 0.004, metal);
  }
  body.position.set(-3.45, 0.12, -3.55);
  body.rotation.y = 0.2;
  body.rotation.z = -0.08;
  kit.scene.add(body);

  const stand = kit.material({ color: 0x17191b, roughness: 0.38, metalness: 0.5 });
  kit.tubeBetween(kit.scene, [-3.58, 0.03, -3.58], [-3.48, 1.22, -3.57], 0.035, stand);
  kit.tubeBetween(kit.scene, [-3.48, 0.08, -3.57], [-3.86, 0.02, -3.22], 0.035, stand);
  kit.tubeBetween(kit.scene, [-3.48, 0.08, -3.57], [-3.1, 0.02, -3.22], 0.035, stand);
  return body;
}
