import * as THREE from "three";
import type {
  InputPort,
  LoaderPort,
  RenderPort,
  RenderView,
  WorldModule,
} from "./contracts";
import { FrameScheduler } from "./frame-scheduler";
import { PortalDirector } from "./portal-director";
import { ThreeRendererHost } from "./renderer-host";
import { RuntimeResourceScope } from "./resource-scope";
import { DomStoryProgress } from "./story-progress";

class RuntimeRenderPort implements RenderPort {
  private view: RenderView | null = null;

  publish(view: RenderView): void {
    if (this.view) {
      throw new Error("A World may publish only one Render View.");
    }
    this.view = view;
  }

  current(): RenderView | null {
    return this.view;
  }
}

export async function startExperience(
  canvas: HTMLCanvasElement,
  world: WorldModule,
): Promise<() => void> {
  const loaderElement = document.querySelector<HTMLElement>("[data-loader]");
  const loaderBar = document.querySelector<HTMLElement>("[data-loader-bar]");
  const resources = new RuntimeResourceScope();
  const frame = new FrameScheduler();
  const story = new DomStoryProgress();
  const render = new RuntimeRenderPort();
  const pointer = new THREE.Vector2();
  const reducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  );

  document.documentElement.dataset.webglBoot = "starting";

  let rendering: ThreeRendererHost;
  try {
    rendering = new ThreeRendererHost(canvas);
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
        const view = render.current();
        if (view?.render) view.render();
        else if (view) rendering.renderer.render(view.scene, view.camera);
        canvas.toBlob(resolve, "image/webp", 0.88);
      }),
    reducedMotion,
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
    const view = render.current();
    if (view?.camera instanceof THREE.PerspectiveCamera) {
      view.camera.aspect = window.innerWidth / window.innerHeight;
      view.camera.fov = window.innerWidth <= 720 ? 54 : 46;
      view.camera.updateProjectionMatrix();
    }
  };
  const handleVisibility = () => {
    if (document.hidden) frame.stop();
    else frame.start();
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

  try {
    await world.install({
      frame,
      resources,
      story,
      input,
      loader,
      portals,
      rendering,
      render,
      reducedMotion,
    });
  } catch (error) {
    resources.dispose();
    rendering.dispose();
    throw error;
  }

  const view = render.current();
  if (!view) throw new Error("World installation did not publish a Render View.");

  frame.add("render", () => {
    if (view.render) view.render();
    else rendering.renderer.render(view.scene, view.camera);
  });

  handleResize();
  frame.start();

  window.setTimeout(() => {
    if (!loaderElement?.classList.contains("is-hidden")) loader.hide();
  }, 5000);

  return () => {
    frame.stop();
    resources.dispose();
    rendering.dispose();
  };
}
