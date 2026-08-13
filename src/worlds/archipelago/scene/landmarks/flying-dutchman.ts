// 飞翔的荷兰人号初版视觉资产；当前未接入 Archipelago World，仅保留作资产预览和版本参照。
// 它不负责船型选择、航行控制或持久化。
import * as THREE from "three";
import { glowTexture } from "../core/sprites";

function raggedSailTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 192;
  canvas.height = 256;
  const ctx = canvas.getContext("2d")!;
  const sail = new Path2D();
  sail.moveTo(8, 8);
  sail.lineTo(182, 18);
  sail.lineTo(168, 220);
  sail.lineTo(146, 204);
  sail.lineTo(132, 244);
  sail.lineTo(112, 212);
  sail.lineTo(88, 250);
  sail.lineTo(67, 213);
  sail.lineTo(42, 235);
  sail.lineTo(28, 190);
  sail.lineTo(8, 202);
  sail.closePath();
  ctx.fillStyle = "#182b2b";
  ctx.fill(sail);
  ctx.save();
  ctx.clip(sail);
  ctx.strokeStyle = "rgba(136, 205, 172, .35)";
  ctx.lineWidth = 2;
  for (let y = 28; y < 220; y += 34) {
    ctx.beginPath();
    ctx.moveTo(16, y);
    ctx.lineTo(174, y + 8);
    ctx.stroke();
  }
  ctx.restore();
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function rope(
  a: THREE.Vector3,
  b: THREE.Vector3,
  material: THREE.Material,
): THREE.Mesh {
  const direction = b.clone().sub(a);
  const mesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.025, 0.025, direction.length(), 4),
    material,
  );
  mesh.position.copy(a).addScaledVector(direction, 0.5);
  mesh.quaternion.setFromUnitVectors(
    new THREE.Vector3(0, 1, 0),
    direction.normalize(),
  );
  return mesh;
}

/** A haunted, airborne companion vessel inspired by the Flying Dutchman. */
export class FlyingDutchman {
  group = new THREE.Group();
  private sails: THREE.Mesh[] = [];
  private lanterns: THREE.Sprite[] = [];

  constructor() {
    const hull = new THREE.MeshLambertMaterial({
      color: "#183c3a",
      flatShading: true,
    });
    const hullEdge = new THREE.MeshLambertMaterial({
      color: "#6f9a7e",
      flatShading: true,
    });
    const bone = new THREE.MeshLambertMaterial({
      color: "#b4c6a8",
      flatShading: true,
    });
    const wood = new THREE.MeshLambertMaterial({
      color: "#402d2a",
      flatShading: true,
    });
    const ropeMat = new THREE.MeshLambertMaterial({ color: "#718b76" });

    const outline = new THREE.Shape();
    outline.moveTo(0, 3.8);
    outline.quadraticCurveTo(1.5, 1.4, 1.2, -1.8);
    outline.quadraticCurveTo(0.8, -2.7, 0, -2.9);
    outline.quadraticCurveTo(-0.8, -2.7, -1.2, -1.8);
    outline.quadraticCurveTo(-1.5, 1.4, 0, 3.8);
    const hullGeo = new THREE.ExtrudeGeometry(outline, {
      depth: 1.15,
      bevelEnabled: true,
      bevelSize: 0.12,
      bevelThickness: 0.1,
    });
    hullGeo.rotateX(Math.PI / 2);
    const hullMesh = new THREE.Mesh(hullGeo, hull);
    hullMesh.position.y = 1.1;
    this.group.add(hullMesh);

    const gunwale = new THREE.Mesh(
      new THREE.TorusGeometry(1.13, 0.1, 5, 14),
      hullEdge,
    );
    gunwale.rotation.x = Math.PI / 2;
    gunwale.scale.z = 1.9;
    gunwale.position.y = 1.78;
    this.group.add(gunwale);

    // Exposed ribs make the silhouette read as a wreck instead of another clean cutter.
    for (let i = -2; i <= 2; i++) {
      const rib = new THREE.Mesh(
        new THREE.TorusGeometry(0.65, 0.075, 4, 8, Math.PI),
        bone,
      );
      rib.rotation.z = Math.PI / 2;
      rib.rotation.y = i * 0.18;
      rib.position.set(0, 1.55 + Math.abs(i) * 0.04, i * 0.78);
      rib.scale.y = 1.35;
      this.group.add(rib);
    }

    const stern = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.2, 0.5), bone);
    stern.position.set(0, 2.15, -2.55);
    stern.rotation.x = -0.18;
    const bowsprit = new THREE.Mesh(
      new THREE.CylinderGeometry(0.09, 0.14, 4, 6),
      bone,
    );
    bowsprit.rotation.x = Math.PI / 2;
    bowsprit.position.set(0, 2.2, 4.25);
    this.group.add(stern, bowsprit);

    const mastPositions = [-0.85, 0.75];
    mastPositions.forEach((z, index) => {
      const mast = new THREE.Mesh(
        new THREE.CylinderGeometry(0.12, 0.18, index ? 6.4 : 7.4, 7),
        wood,
      );
      mast.position.set(0, 4.7, z);
      this.group.add(mast);
      const yard = new THREE.Mesh(
        new THREE.CylinderGeometry(0.07, 0.07, 3.8, 6),
        wood,
      );
      yard.rotation.z = Math.PI / 2;
      yard.position.set(0, 5.55, z);
      this.group.add(yard);
      const sail = new THREE.Mesh(
        new THREE.PlaneGeometry(3.55, index ? 3.9 : 4.6, 8, 6),
        new THREE.MeshLambertMaterial({
          map: raggedSailTexture(),
          transparent: true,
          side: THREE.DoubleSide,
          emissive: "#21443b",
          emissiveIntensity: 0.28,
        }),
      );
      sail.position.set(0, 4.55, z);
      sail.rotation.y = index ? -0.08 : 0.08;
      this.sails.push(sail);
      this.group.add(sail);
      this.group.add(
        rope(
          new THREE.Vector3(0, 8.3, z),
          new THREE.Vector3(0, 2, z + 3.7),
          ropeMat,
        ),
      );
      this.group.add(
        rope(
          new THREE.Vector3(0, 7.7, z),
          new THREE.Vector3(0, 2, z - 3),
          ropeMat,
        ),
      );
    });

    const lanternMaterial = new THREE.SpriteMaterial({
      map: glowTexture("#8fffc0"),
      color: "#69f4ae",
      transparent: true,
      opacity: 0.8,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    for (const z of [2.95, -2.4]) {
      const lantern = new THREE.Sprite(lanternMaterial.clone());
      lantern.position.set(0, 2.8, z);
      lantern.scale.setScalar(1.7);
      this.lanterns.push(lantern);
      this.group.add(lantern);
    }
    this.group.traverse((object) => {
      const mesh = object as THREE.Mesh;
      if (mesh.isMesh) {
        mesh.castShadow = true;
        mesh.receiveShadow = true;
      }
    });
  }

  update(time: number): void {
    this.group.position.y = Math.sin(time * 1.5) * 0.16;
    this.group.rotation.y = Math.sin(time * 0.32) * 0.16;
    this.group.rotation.z = Math.sin(time * 0.9) * 0.018;
    this.sails.forEach((sail, index) => {
      sail.rotation.y =
        (index ? -0.08 : 0.08) + Math.sin(time * 1.2 + index) * 0.08;
    });
    this.lanterns.forEach((lantern, index) => {
      (lantern.material as THREE.SpriteMaterial).opacity =
        0.58 + Math.sin(time * 2.6 + index) * 0.2;
    });
  }
}
