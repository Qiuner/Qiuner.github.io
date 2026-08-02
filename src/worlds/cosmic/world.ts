// The first migration keeps the existing Cosmic World implementation intact.
// Runtime ownership changes around it before its visual rules are optimized.
// @ts-nocheck
import * as THREE from "three";
import type { WorldModule } from "../../runtime/contracts";

export const cosmicWorld: WorldModule = {
  async install(scope) {
  const routeLinks = [...document.querySelectorAll("[data-route]")];
  const chapters = [...document.querySelectorAll("[data-scene]")];
  const reducedMotion = scope.reducedMotion;
  const isMobile = scope.rendering.isMobile;
  const renderer = scope.rendering.renderer;
  const pointer = scope.input.pointer;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x05070a);
  scene.fog = new THREE.FogExp2(0x05070a, isMobile ? 0.022 : 0.017);

  const camera = new THREE.PerspectiveCamera(
    isMobile ? 54 : 46,
    window.innerWidth / window.innerHeight,
    0.1,
    130,
  );
  camera.position.set(0, 0, 11);

  const world = new THREE.Group();
  scene.add(world);

  scene.add(new THREE.HemisphereLight(0xbdd5ff, 0x090b12, 2.1));

  const keyLight = new THREE.DirectionalLight(0xffffff, 3.2);
  keyLight.position.set(4, 6, 8);
  scene.add(keyLight);

  const blueLight = new THREE.PointLight(0x3976ff, 45, 26, 1.7);
  blueLight.position.set(-5, 1, -20);
  scene.add(blueLight);

  const acidLight = new THREE.PointLight(0xc8ff36, 38, 22, 1.7);
  acidLight.position.set(5, -1, -43);
  scene.add(acidLight);

  const manager = scope.loader.manager;
  const textureLoader = new THREE.TextureLoader(manager);
  const animatedObjects = [];
  const floatingObjects = [];

  const material = (color, options = {}) =>
    new THREE.MeshStandardMaterial({
      color,
      roughness: options.roughness ?? 0.38,
      metalness: options.metalness ?? 0.68,
      transparent: options.transparent ?? false,
      opacity: options.opacity ?? 1,
      side: options.side ?? THREE.FrontSide,
      emissive: options.emissive ?? 0x000000,
      emissiveIntensity: options.emissiveIntensity ?? 0,
    });

  const addEdges = (mesh, color = 0xffffff, opacity = 0.35) => {
    const edges = new THREE.LineSegments(
      new THREE.EdgesGeometry(mesh.geometry),
      new THREE.LineBasicMaterial({
        color,
        transparent: true,
        opacity,
      }),
    );
    mesh.add(edges);
    return edges;
  };

  const addOrbitalNodes = (group, color, radius = 3.2, count = 9) => {
    for (let index = 0; index < count; index += 1) {
      const angle = (index / count) * Math.PI * 2;
      const size = index % 3 === 0 ? 0.12 : 0.07;
      const node = new THREE.Mesh(
        new THREE.IcosahedronGeometry(size, 1),
        new THREE.MeshBasicMaterial({ color }),
      );
      node.position.set(
        Math.cos(angle) * radius,
        Math.sin(angle) * radius * 0.42,
        Math.sin(angle * 2) * 0.4,
      );
      group.add(node);
      floatingObjects.push({
        object: node,
        baseY: node.position.y,
        phase: index * 0.7,
        amplitude: 0.08,
      });
    }
  };

  const createTextSprite = (text, color = "#c8ff36", scale = 1) => {
    const textCanvas = document.createElement("canvas");
    textCanvas.width = 1024;
    textCanvas.height = 256;
    const context = textCanvas.getContext("2d");
    context.clearRect(0, 0, textCanvas.width, textCanvas.height);
    context.font = "900 128px Segoe UI, Arial";
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillStyle = color;
    context.fillText(text, 512, 130);

    const texture = new THREE.CanvasTexture(textCanvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    const sprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: texture,
        transparent: true,
        depthWrite: false,
      }),
    );
    sprite.scale.set(4 * scale, 1 * scale, 1);
    return sprite;
  };

  const createMediaPanel = ({
    path,
    width,
    height,
    accent,
    position,
    rotation = [0, 0, 0],
  }) => {
    const group = new THREE.Group();
    group.position.set(...position);
    group.rotation.set(...rotation);

    const shell = new THREE.Mesh(
      new THREE.BoxGeometry(width + 0.34, height + 0.34, 0.18),
      material(0x10151c, { roughness: 0.28, metalness: 0.82 }),
    );
    addEdges(shell, accent, 0.82);
    group.add(shell);

    const texture = textureLoader.load(path);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());

    const screen = new THREE.Mesh(
      new THREE.PlaneGeometry(width, height),
      new THREE.MeshBasicMaterial({ map: texture, toneMapped: false }),
    );
    screen.position.z = 0.102;
    group.add(screen);

    const accentBar = new THREE.Mesh(
      new THREE.BoxGeometry(width * 0.34, 0.045, 0.05),
      new THREE.MeshBasicMaterial({ color: accent }),
    );
    accentBar.position.set(-width * 0.31, -height * 0.5 - 0.22, 0.12);
    group.add(accentBar);

    addOrbitalNodes(group, accent, Math.max(width, height) * 0.75, 7);
    floatingObjects.push({
      object: group,
      baseY: group.position.y,
      phase: Math.abs(position[2]) * 0.2,
      amplitude: 0.12,
    });
    return group;
  };

  const createOrbit = (radius, color, opacity = 0.55, tube = 0.012) => {
    const orbit = new THREE.Mesh(
      new THREE.TorusGeometry(radius, tube, 8, 160),
      new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity,
      }),
    );
    animatedObjects.push(orbit);
    return orbit;
  };

  const origin = new THREE.Group();
  origin.position.set(isMobile ? 1.15 : 3.05, 0.25, 0);
  world.add(origin);

  const avatarTexture = textureLoader.load("assets/avatar.png");
  avatarTexture.colorSpace = THREE.SRGBColorSpace;
  const portrait = new THREE.Mesh(
    new THREE.CircleGeometry(1.48, 96),
    new THREE.MeshBasicMaterial({
      map: avatarTexture,
      transparent: true,
      toneMapped: false,
    }),
  );
  portrait.position.z = 0.05;
  origin.add(portrait);

  const portraitBack = new THREE.Mesh(
    new THREE.CylinderGeometry(1.58, 1.58, 0.18, 96),
    material(0x151a20, { roughness: 0.26, metalness: 0.9 }),
  );
  portraitBack.rotation.x = Math.PI / 2;
  portraitBack.position.z = -0.08;
  origin.add(portraitBack);

  const originOrbitA = createOrbit(2.02, 0xc8ff36, 0.82, 0.016);
  originOrbitA.rotation.x = 0.35;
  originOrbitA.rotation.y = -0.18;
  origin.add(originOrbitA);

  const originOrbitB = createOrbit(2.5, 0x3976ff, 0.42, 0.01);
  originOrbitB.rotation.x = 1.05;
  originOrbitB.rotation.y = 0.5;
  origin.add(originOrbitB);
  addOrbitalNodes(origin, 0xc8ff36, 2.5, 11);

  const originLabel = createTextSprite("829+ STARS", "#c8ff36", 0.62);
  originLabel.position.set(0, -2.3, 0.4);
  origin.add(originLabel);

  const nexus = new THREE.Group();
  nexus.position.z = -12;
  world.add(nexus);

  nexus.add(
    createMediaPanel({
      path: "assets/claude-nexus-cover.png",
      width: 4.2,
      height: 2.7,
      accent: 0xff654b,
      position: [-2.65, 0.25, 0],
      rotation: [-0.05, 0.28, -0.03],
    }),
  );

  const nexusKnot = new THREE.Mesh(
    new THREE.TorusKnotGeometry(0.74, 0.2, 120, 18),
    material(0xff654b, {
      roughness: 0.22,
      metalness: 0.58,
      emissive: 0x481108,
      emissiveIntensity: 0.8,
    }),
  );
  nexusKnot.position.set(2.4, 1.8, -0.7);
  nexus.add(nexusKnot);
  animatedObjects.push(nexusKnot);

  const nexusLabel = createTextSprite("CLAUDE NEXUS", "#ff654b", 0.52);
  nexusLabel.position.set(1.8, -2.05, 0.3);
  nexus.add(nexusLabel);

  const roadmap = new THREE.Group();
  roadmap.position.z = -25;
  world.add(roadmap);

  roadmap.add(
    createMediaPanel({
      path: "assets/roadmap-cover.jpg",
      width: 5.6,
      height: 3.25,
      accent: 0x59e6ff,
      position: [2.25, 0.2, 0],
      rotation: [0.04, -0.3, 0.025],
    }),
  );

  const roadmapCore = new THREE.Mesh(
    new THREE.IcosahedronGeometry(1.25, 2),
    new THREE.MeshPhysicalMaterial({
      color: 0x3976ff,
      wireframe: true,
      transparent: true,
      opacity: 0.72,
      emissive: 0x183d9c,
      emissiveIntensity: 1.4,
    }),
  );
  roadmapCore.position.set(-2.5, 1.5, -0.4);
  roadmap.add(roadmapCore);
  animatedObjects.push(roadmapCore);
  addOrbitalNodes(roadmap, 0x59e6ff, 4, 13);

  const roadmapLabel = createTextSprite("277 STARS / 02 LANG", "#59e6ff", 0.48);
  roadmapLabel.position.set(-1.7, -2.2, 0.2);
  roadmap.add(roadmapLabel);

  const lab = new THREE.Group();
  lab.position.z = -38;
  world.add(lab);

  lab.add(
    createMediaPanel({
      path: "assets/isometric-preview.png",
      width: 4.15,
      height: 2.55,
      accent: 0xc8ff36,
      position: [-2.65, 0.85, 0.1],
      rotation: [-0.03, 0.32, -0.04],
    }),
  );

  const labIconTexture = textureLoader.load("assets/claude-nexus-icon.png");
  labIconTexture.colorSpace = THREE.SRGBColorSpace;
  const labIcon = new THREE.Mesh(
    new THREE.BoxGeometry(1.55, 1.55, 1.55),
    [
      ...Array(4).fill(
        material(0x121821, { roughness: 0.32, metalness: 0.72 }),
      ),
      new THREE.MeshBasicMaterial({ map: labIconTexture, toneMapped: false }),
      new THREE.MeshBasicMaterial({ map: labIconTexture, toneMapped: false }),
    ],
  );
  labIcon.position.set(2.4, -0.5, 0);
  labIcon.rotation.set(0.28, -0.55, 0.1);
  addEdges(labIcon, 0x3976ff, 0.8);
  lab.add(labIcon);
  animatedObjects.push(labIcon);

  const labRing = createOrbit(2.2, 0x3976ff, 0.75, 0.02);
  labRing.position.set(2.4, -0.5, 0);
  labRing.rotation.x = 0.9;
  lab.add(labRing);

  const finalWorld = new THREE.Group();
  finalWorld.position.set(2.1, 0.2, -52);
  world.add(finalWorld);

  const portalOuter = new THREE.Mesh(
    new THREE.TorusGeometry(2.2, 0.18, 20, 160),
    material(0xc8ff36, {
      roughness: 0.18,
      metalness: 0.76,
      emissive: 0x456b00,
      emissiveIntensity: 1.6,
    }),
  );
  finalWorld.add(portalOuter);
  animatedObjects.push(portalOuter);

  const portalInner = new THREE.Mesh(
    new THREE.TorusGeometry(1.58, 0.045, 10, 140),
    new THREE.MeshBasicMaterial({
      color: 0x3976ff,
      transparent: true,
      opacity: 0.88,
    }),
  );
  portalInner.rotation.x = 0.28;
  portalInner.rotation.y = 0.2;
  finalWorld.add(portalInner);
  animatedObjects.push(portalInner);

  const tidalUniforms = {
    uTime: { value: 0 },
    uProximity: { value: 0 },
  };
  const portalSurface = new THREE.Mesh(
    new THREE.CircleGeometry(1.48, 96),
    new THREE.ShaderMaterial({
      uniforms: tidalUniforms,
      transparent: true,
      depthWrite: false,
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uProximity;
        varying vec2 vUv;

        void main() {
          vec2 centered = vUv - 0.5;
          float radius = length(centered);
          float ripple = sin(vUv.y * 46.0 + uTime * 1.7);
          ripple += sin(vUv.x * 24.0 - uTime * 1.1) * 0.5;
          float horizon = smoothstep(0.56, 0.38, abs(vUv.y - 0.48));
          vec3 deep = vec3(0.01, 0.035, 0.08);
          vec3 water = vec3(0.035, 0.36, 0.52);
          vec3 foam = vec3(0.35, 0.9, 1.0);
          vec3 color = mix(deep, water, vUv.y + ripple * 0.025);
          color = mix(color, foam, max(0.0, ripple) * 0.12 * horizon);
          float edge = smoothstep(0.5, 0.43, radius);
          float pulse = 0.68 + sin(uTime * 1.4) * 0.08;
          gl_FragColor = vec4(color, edge * pulse * (0.24 + uProximity * 0.72));
        }
      `,
    }),
  );
  portalSurface.position.z = -0.12;
  finalWorld.add(portalSurface);

  const qCore = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.85, 1),
    material(0xffffff, {
      roughness: 0.18,
      metalness: 0.9,
      emissive: 0x3976ff,
      emissiveIntensity: 0.55,
    }),
  );
  finalWorld.add(qCore);
  animatedObjects.push(qCore);
  addOrbitalNodes(finalWorld, 0xff654b, 3, 14);

  const finalLabel = createTextSprite("BUILD USEFUL THINGS", "#c8ff36", 0.5);
  finalLabel.position.set(0, -2.8, 0);
  finalWorld.add(finalLabel);

  if (isMobile) {
    nexusLabel.visible = false;
    roadmapLabel.visible = false;
    finalLabel.visible = false;
  }

  const stations = [origin, nexus, roadmap, lab, finalWorld];

  if (isMobile) {
    nexus.position.y = 2.25;
    roadmap.position.y = 2.2;
    lab.position.y = 2.3;
    finalWorld.position.y = 1.9;
  }

  stations.forEach((station) => {
    station.traverse((child) => {
      if (!child.material) return;
      const materials = Array.isArray(child.material)
        ? child.material
        : [child.material];
      materials.forEach((childMaterial) => {
        childMaterial.userData.baseOpacity = childMaterial.opacity;
        childMaterial.transparent = true;
      });
    });
  });

  const tunnel = new THREE.Group();
  world.add(tunnel);
  for (let index = 0; index < 12; index += 1) {
    const ring = createOrbit(6.5 + (index % 3) * 0.35, 0x3976ff, 0.09, 0.008);
    ring.position.z = 5 - index * 5.2;
    ring.rotation.z = index * 0.22;
    tunnel.add(ring);
  }

  const particleCount = isMobile ? 520 : 1300;
  const particlePositions = new Float32Array(particleCount * 3);
  const particleColors = new Float32Array(particleCount * 3);
  const palette = [
    new THREE.Color(0xffffff),
    new THREE.Color(0x3976ff),
    new THREE.Color(0xc8ff36),
    new THREE.Color(0xff654b),
  ];

  for (let index = 0; index < particleCount; index += 1) {
    const offset = index * 3;
    particlePositions[offset] = (Math.random() - 0.5) * 22;
    particlePositions[offset + 1] = (Math.random() - 0.5) * 12;
    particlePositions[offset + 2] = 12 - Math.random() * 76;
    const color = palette[index % palette.length];
    particleColors[offset] = color.r;
    particleColors[offset + 1] = color.g;
    particleColors[offset + 2] = color.b;
  }

  const particlesGeometry = new THREE.BufferGeometry();
  particlesGeometry.setAttribute(
    "position",
    new THREE.BufferAttribute(particlePositions, 3),
  );
  particlesGeometry.setAttribute(
    "color",
    new THREE.BufferAttribute(particleColors, 3),
  );

  const particles = new THREE.Points(
    particlesGeometry,
    new THREE.PointsMaterial({
      size: isMobile ? 0.035 : 0.045,
      sizeAttenuation: true,
      transparent: true,
      opacity: 0.68,
      vertexColors: true,
      depthWrite: false,
    }),
  );
  scene.add(particles);

  const pathPositions = [
    new THREE.Vector3(0, 0.2, 10.5),
    new THREE.Vector3(1.2, 0.3, -3),
    new THREE.Vector3(-1.1, 0.2, -16),
    new THREE.Vector3(1.2, 0.1, -29),
    new THREE.Vector3(-1, 0.3, -42),
  ];

  const pathTargets = [
    new THREE.Vector3(0.45, 0.15, 0),
    new THREE.Vector3(-0.75, 0.15, -12),
    new THREE.Vector3(0.8, 0.1, -25),
    new THREE.Vector3(-0.7, 0.1, -38),
    new THREE.Vector3(0.75, 0.2, -52),
  ];

  const currentPosition = pathPositions[0].clone();
  const currentTarget = pathTargets[0].clone();
  const desiredPosition = new THREE.Vector3();
  const desiredTarget = new THREE.Vector3();
  let sceneProgress = 0;
  let activeScene = -1;
  let portalJourneyState = "dormant";

  const portalRegistration = scope.portals.register({
    id: "cosmic-tidal-gate",
    targetWorldId: "archipelago",
    eyebrow: "WORLD GATE / TIDAL SIGNAL",
    label: "ENTER THE TIDAL GATE",
    targetLabel: "ARCHIPELAGO",
    onStateChange: (state) => {
      portalJourneyState = state;
    },
  });
  scope.resources.defer(() => portalRegistration.dispose());

  const smoothstep = (value) => value * value * (3 - 2 * value);

  const readSceneProgress = () => scope.story.read().progress;

  const updateRoute = (index) => {
    if (index === activeScene) return;
    activeScene = index;
    routeLinks.forEach((link, routeIndex) => {
      link.classList.toggle("is-active", routeIndex === activeScene);
    });
  };

  const setPathPoint = (progress) => {
    const startIndex = Math.min(Math.floor(progress), pathPositions.length - 1);
    const endIndex = Math.min(startIndex + 1, pathPositions.length - 1);
    const local = progress - startIndex;
    desiredPosition.lerpVectors(
      pathPositions[startIndex],
      pathPositions[endIndex],
      local,
    );
    desiredTarget.lerpVectors(
      pathTargets[startIndex],
      pathTargets[endIndex],
      local,
    );
  };

  const render = ({ elapsed }) => {
    sceneProgress = readSceneProgress();
    setPathPoint(sceneProgress);

    const damping = reducedMotion.matches ? 1 : 0.065;
    currentPosition.lerp(desiredPosition, damping);
    currentTarget.lerp(desiredTarget, damping);

    const pointerStrength = reducedMotion.matches || isMobile ? 0 : 0.18;
    camera.position.copy(currentPosition);
    camera.position.x += pointer.x * pointerStrength;
    camera.position.y -= pointer.y * pointerStrength;
    camera.lookAt(currentTarget);

    const portalProximity = THREE.MathUtils.smoothstep(
      sceneProgress,
      3.38,
      3.98,
    );
    portalRegistration.setProximity(portalProximity);
    tidalUniforms.uTime.value = elapsed;
    tidalUniforms.uProximity.value = portalProximity;
    const crossing =
      portalJourneyState === "preparing" || portalJourneyState === "crossing";
    portalOuter.scale.setScalar(crossing ? 1.08 : 1);
    qCore.scale.setScalar(
      THREE.MathUtils.lerp(1, crossing ? 0.08 : 0.42, portalProximity),
    );
    qCore.material.opacity = 1 - portalProximity * 0.68;

    if (!reducedMotion.matches) {
      animatedObjects.forEach((object, index) => {
        object.rotation.y += 0.0016 + (index % 4) * 0.00025;
        object.rotation.z += index % 2 === 0 ? 0.0007 : -0.00045;
      });

      floatingObjects.forEach(({ object, baseY, phase, amplitude }) => {
        object.position.y = baseY + Math.sin(elapsed * 0.8 + phase) * amplitude;
      });

      particles.rotation.z = elapsed * 0.006;
      particles.position.y = Math.sin(elapsed * 0.12) * 0.12;
    }

    stations.forEach((station, index) => {
      const distance = Math.abs(sceneProgress - index);
      const visibility = THREE.MathUtils.clamp(
        1 - Math.max(0, distance - 0.4) / 0.35,
        0,
        1,
      );
      station.visible = visibility > 0.01;
      const mobileScale = isMobile && index > 0 ? 0.6 : 1;
      station.scale.setScalar((0.82 + visibility * 0.18) * mobileScale);
      station.traverse((child) => {
        if (!child.material) return;
        const materials = Array.isArray(child.material)
          ? child.material
          : [child.material];
        materials.forEach((childMaterial) => {
          childMaterial.opacity =
            childMaterial.userData.baseOpacity * visibility;
        });
      });
    });

    updateRoute(Math.min(Math.round(sceneProgress), chapters.length - 1));
  };

  scope.render.publish({ scene, camera });
  scope.frame.add("animation", render);

  scope.resources.defer(() => {
    scene.traverse((object) => {
      if (!object.geometry) return;
      object.geometry.dispose();
      const materials = Array.isArray(object.material)
        ? object.material
        : object.material
          ? [object.material]
          : [];
      materials.forEach((material) => material.dispose());
    });
    scene.clear();
  });
  },
};
