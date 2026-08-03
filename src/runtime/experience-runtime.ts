import * as THREE from "three";
import type {
  InputPort,
  LoaderPort,
  WorldModule,
  WorldRegistry,
} from "./contracts";
import { CollectionDirector } from "./collection-director";
import { FrameScheduler } from "./frame-scheduler";
import { PortalDirector } from "./portal-director";
import {
  readBrowserQualitySignals,
  selectInitialQualityBudget,
} from "./quality-budget";
import { ThreeRendererHost } from "./renderer-host";
import { RuntimeResourceScope } from "./resource-scope";
import { DomStoryProgress } from "./story-progress";
import {
  installWorldSession,
  type WorldSession,
} from "./world-session";

export async function startExperience(
  canvas: HTMLCanvasElement,
  initialWorld: WorldModule,
  registry: WorldRegistry = {},
): Promise<() => void> {
  // Runtime services are shared across Worlds so a future world switch does not
  // create a second RAF loop, renderer, or set of global input listeners.
  const loaderElement = document.querySelector<HTMLElement>("[data-loader]");
  const loaderBar = document.querySelector<HTMLElement>("[data-loader-bar]");
  const resources = new RuntimeResourceScope();
  const frame = new FrameScheduler();
  const story = new DomStoryProgress();
  const collections = new CollectionDirector();
  resources.defer(() => collections.dispose());
  let activeSession: WorldSession | null = null;
  let activeWorldId = initialWorld.manifest.id;
  const pointer = new THREE.Vector2();
  const reducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  );
  const isMobile = window.matchMedia("(max-width: 720px)").matches;
  const quality = selectInitialQualityBudget(
    readBrowserQualitySignals(reducedMotion, isMobile),
  );

  document.documentElement.dataset.webglBoot = "starting";
  document.documentElement.dataset.quality = quality.tier;

  let rendering: ThreeRendererHost;
  try {
    rendering = new ThreeRendererHost(canvas, quality);
  } catch (error) {
    document.body.classList.add("webgl-failed");
    loaderElement?.classList.add("is-hidden");
    console.error("WebGL initialization failed:", error);
    throw error;
  }

  document.documentElement.dataset.webglBoot = "running";

  const portals = new PortalDirector(
    () =>
      new Promise((resolve) => {
        // Capture the current frame before a portal transition covers the canvas.
        const view = activeSession?.render.current();
        if (view?.render) view.render();
        else if (view) rendering.renderer.render(view.scene, view.camera);
        canvas.toBlob(resolve, "image/webp", 0.88);
      }),
    reducedMotion,
    async (targetWorldId, signal) => {
      const entry = registry[targetWorldId];
      if (!entry || targetWorldId === activeWorldId) return false;
      const target = await entry.load();
      if (target.manifest !== entry.manifest) {
        throw new Error(
          `Registry Manifest mismatch for World "${targetWorldId}".`,
        );
      }
      await installWorld(targetWorldId, target, "near", signal);
      return true;
    },
    () => quality.portalMode,
  );
  resources.defer(() => portals.dispose());

  const manager = new THREE.LoadingManager();
  const loader: LoaderPort = {
    manager,
    hide: () => loaderElement?.classList.add("is-hidden"),
  };

  manager.onProgress = (_url, loaded, total) => {
    if (loaderBar) {
      loaderBar.style.width = `${Math.max(8, (loaded / total) * 100)}%`;
    }
  };
  manager.onLoad = () => {
    window.setTimeout(loader.hide, 350);
  };
  manager.onError = (url) => {
    console.warn(`Texture failed to load: ${url}`);
  };

  const input: InputPort = { pointer };
  const handlePointer = (event: PointerEvent) => {
    pointer.x = (event.clientX / window.innerWidth - 0.5) * 2;
    pointer.y = (event.clientY / window.innerHeight - 0.5) * 2;
  };
  const handleResize = () => {
    rendering.resize();
    story.refresh();
    const view = activeSession?.render.current();
    if (view?.camera instanceof THREE.PerspectiveCamera) {
      view.camera.aspect = window.innerWidth / window.innerHeight;
      view.camera.fov = window.innerWidth <= 720 ? 54 : 46;
      view.camera.updateProjectionMatrix();
    } else if (view?.camera instanceof THREE.OrthographicCamera) {
      const frustum = Number(view.camera.userData.frustum ?? 78);
      const aspect = window.innerWidth / Math.max(window.innerHeight, 1);
      view.camera.left = -frustum * aspect;
      view.camera.right = frustum * aspect;
      view.camera.top = frustum;
      view.camera.bottom = -frustum;
      view.camera.updateProjectionMatrix();
    }
  };
  const handleVisibility = () => {
    if (document.hidden) {
      activeSession?.lifecycle.setActivity("distant");
      frame.stop();
    } else {
      activeSession?.lifecycle.setActivity("active");
      frame.start();
    }
  };

  window.addEventListener("pointermove", handlePointer, { passive: true });
  window.addEventListener("resize", handleResize, { passive: true });
  document.addEventListener("visibilitychange", handleVisibility);
  resources.defer(() =>
    window.removeEventListener("pointermove", handlePointer),
  );
  resources.defer(() => window.removeEventListener("resize", handleResize));
  resources.defer(() =>
    document.removeEventListener("visibilitychange", handleVisibility),
  );

  const installWorld = async (
    worldId: string,
    world: WorldModule,
    activity: "active" | "near",
    signal?: AbortSignal,
  ): Promise<void> => {
    const nextSession = await installWorldSession(worldId, world, {
      frame,
      story,
      collections,
      input,
      loader,
      portals,
      rendering,
      reducedMotion,
      quality,
      activity,
      signal,
    });

    const previousSession = activeSession;
    activeSession = nextSession;
    activeWorldId = worldId;
    document.documentElement.dataset.world = worldId;
    nextSession.lifecycle.setActivity(document.hidden ? "distant" : "active");
    handleResize();
    previousSession?.dispose();
  };

  try {
    await installWorld(initialWorld.manifest.id, initialWorld, "active");
  } catch (error) {
    resources.dispose();
    rendering.dispose();
    throw error;
  }

  frame.add("render", () => {
    const view = activeSession?.render.current();
    if (!view) return;
    if (view.render) view.render();
    else rendering.renderer.render(view.scene, view.camera);
  });

  handleResize();
  frame.start();

  if (quality.preloadDepth === "next-world") {
    const preload = () => {
      const candidate = Object.values(registry).find(
        (entry) => entry.manifest.id !== activeWorldId,
      );
      if (candidate) void candidate.load().catch(() => undefined);
    };
    if ("requestIdleCallback" in window) {
      window.requestIdleCallback(preload, { timeout: 2500 });
    } else {
      globalThis.setTimeout(preload, 1200);
    }
  }

  window.setTimeout(() => {
    if (!loaderElement?.classList.contains("is-hidden")) loader.hide();
  }, 5000);

  return () => {
    frame.stop();
    activeSession?.dispose();
    resources.dispose();
    rendering.dispose();
  };
}
