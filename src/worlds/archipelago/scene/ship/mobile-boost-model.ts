import * as THREE from "three";

export interface MobileBoostModel {
  setActive(active: boolean): void;
  dispose(): void;
}

export function createMobileBoostModel(
  canvas: HTMLCanvasElement,
): MobileBoostModel {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: "low-power",
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(96, 96, false);
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(
    -1.15,
    1.15,
    1.15,
    -1.15,
    0.1,
    10,
  );
  camera.position.set(0, 0, 4);

  scene.add(new THREE.HemisphereLight(0xfff3d6, 0x315d68, 2.2));
  const key = new THREE.DirectionalLight(0xffe0a8, 2.8);
  key.position.set(-2, 3, 4);
  scene.add(key);

  const group = new THREE.Group();
  group.rotation.set(-0.08, -0.14, -0.08);
  scene.add(group);

  const cream = new THREE.MeshLambertMaterial({
    color: "#fff1ce",
    emissive: "#c9a66c",
    emissiveIntensity: 0.08,
    flatShading: true,
  });
  const gold = new THREE.MeshLambertMaterial({
    color: "#d39a45",
    emissive: "#8d5623",
    emissiveIntensity: 0.12,
    flatShading: true,
  });
  const wood = new THREE.MeshLambertMaterial({
    color: "#8b5a32",
    flatShading: true,
  });
  const coral = new THREE.MeshLambertMaterial({
    color: "#ef7956",
    emissive: "#9b3423",
    emissiveIntensity: 0.12,
    flatShading: true,
  });
  const windMaterial = new THREE.MeshBasicMaterial({
    color: "#fff6df",
    transparent: true,
    opacity: 0.68,
  });

  const badge = new THREE.Mesh(
    new THREE.CylinderGeometry(0.78, 0.78, 0.16, 12),
    cream,
  );
  badge.rotation.x = Math.PI / 2;
  badge.position.z = -0.16;
  group.add(badge);

  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.055, 6, 20), gold);
  rim.position.z = -0.03;
  group.add(rim);

  const mast = new THREE.Mesh(
    new THREE.CylinderGeometry(0.045, 0.055, 1.3, 6),
    wood,
  );
  mast.position.set(-0.24, 0.03, 0.04);
  group.add(mast);

  const sailShape = new THREE.Shape();
  sailShape.moveTo(-0.18, -0.48);
  sailShape.lineTo(-0.18, 0.62);
  sailShape.quadraticCurveTo(0.55, 0.47, 0.64, -0.26);
  sailShape.quadraticCurveTo(0.2, -0.48, -0.18, -0.48);
  const sail = new THREE.Mesh(new THREE.ShapeGeometry(sailShape, 5), cream);
  sail.position.set(-0.03, 0.04, 0.08);
  group.add(sail);

  const stripeShape = new THREE.Shape();
  stripeShape.moveTo(-0.14, -0.08);
  stripeShape.lineTo(-0.14, 0.08);
  stripeShape.quadraticCurveTo(0.42, 0.02, 0.55, -0.18);
  stripeShape.lineTo(0.52, -0.29);
  stripeShape.quadraticCurveTo(0.2, -0.13, -0.14, -0.08);
  const stripe = new THREE.Mesh(new THREE.ShapeGeometry(stripeShape, 4), coral);
  stripe.position.set(-0.03, 0.04, 0.095);
  group.add(stripe);

  const boom = new THREE.Mesh(
    new THREE.CylinderGeometry(0.035, 0.045, 0.78, 6),
    wood,
  );
  boom.rotation.z = Math.PI / 2;
  boom.position.set(0.08, -0.48, 0.12);
  group.add(boom);

  const windLines: THREE.Mesh[] = [];
  const windSpecs = [
    [0.47, 0.43, 0.84, 0.27],
    [0.5, 0.08, 0.92, -0.04],
    [0.38, -0.3, 0.76, -0.43],
  ] as const;
  for (const [x0, y0, x1, y1] of windSpecs) {
    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(x0, y0, 0.12),
      new THREE.Vector3(x1 - 0.16, y0 + 0.08, 0.15),
      new THREE.Vector3(x1, y1, 0.12),
    );
    const line = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 10, 0.018, 4, false),
      windMaterial,
    );
    windLines.push(line);
    group.add(line);
  }

  const render = () => renderer.render(scene, camera);
  render();

  return {
    setActive(active) {
      group.scale.setScalar(active ? 1.08 : 1);
      group.rotation.z = active ? 0.025 : -0.08;
      sail.scale.x = active ? 1.12 : 1;
      windMaterial.opacity = active ? 1 : 0.68;
      render();
    },
    dispose() {
      scene.traverse((object) => {
        const mesh = object as THREE.Mesh;
        mesh.geometry?.dispose();
        const materials = Array.isArray(mesh.material)
          ? mesh.material
          : [mesh.material];
        materials.forEach((material) => material?.dispose());
      });
      renderer.dispose();
    },
  };
}
