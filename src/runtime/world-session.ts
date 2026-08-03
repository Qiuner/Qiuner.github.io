import type {
  ActivityLevel,
  CollectionNavigationPort,
  FramePort,
  InputPort,
  LoaderPort,
  PortalPort,
  QualityBudget,
  RendererHost,
  RenderPort,
  RenderView,
  StoryProgressPort,
  WorldId,
  WorldModule,
} from "./contracts";
import { RuntimeLifecycle } from "./lifecycle";
import { RuntimeResourceScope } from "./resource-scope";

export class RuntimeRenderPort implements RenderPort {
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

  clear(): void {
    this.view = null;
  }
}

export interface WorldSessionDependencies {
  frame: FramePort;
  story: StoryProgressPort;
  collections: CollectionNavigationPort;
  input: InputPort;
  loader: LoaderPort;
  portals: PortalPort;
  rendering: RendererHost;
  reducedMotion: MediaQueryList;
  quality: QualityBudget;
  activity: ActivityLevel;
  signal?: AbortSignal;
}

export interface WorldSession {
  readonly id: WorldId;
  readonly render: RuntimeRenderPort;
  readonly lifecycle: RuntimeLifecycle;
  dispose(): void;
}

export async function installWorldSession(
  worldId: WorldId,
  world: WorldModule,
  dependencies: WorldSessionDependencies,
): Promise<WorldSession> {
  if (world.manifest.id !== worldId) {
    throw new Error(
      `World id mismatch: registry "${worldId}", manifest "${world.manifest.id}".`,
    );
  }
  if (!world.manifest.supportedActivities.includes(dependencies.activity)) {
    throw new Error(
      `World "${worldId}" does not support activity "${dependencies.activity}".`,
    );
  }

  const controller = new AbortController();
  const abortFromParent = () => controller.abort();
  if (dependencies.signal?.aborted) controller.abort();
  dependencies.signal?.addEventListener("abort", abortFromParent, {
    once: true,
  });
  const resources = new RuntimeResourceScope();
  const render = new RuntimeRenderPort();
  const lifecycle = new RuntimeLifecycle(
    dependencies.activity,
    dependencies.quality,
  );
  resources.defer(() => lifecycle.dispose());
  resources.defer(() =>
    dependencies.signal?.removeEventListener("abort", abortFromParent),
  );

  try {
    if (controller.signal.aborted) {
      throw new DOMException("World installation aborted.", "AbortError");
    }

    const installation = world.install({
      id: worldId,
      signal: controller.signal,
      manifest: world.manifest,
      frame: dependencies.frame,
      resources,
      lifecycle,
      story: dependencies.story,
      collections: dependencies.collections,
      input: dependencies.input,
      loader: dependencies.loader,
      portals: dependencies.portals,
      rendering: dependencies.rendering,
      render,
      reducedMotion: dependencies.reducedMotion,
    });
    let rejectAbort: (() => void) | null = null;
    const aborted = new Promise<never>((_resolve, reject) => {
      rejectAbort = () =>
        reject(new DOMException("World installation aborted.", "AbortError"));
      controller.signal.addEventListener("abort", rejectAbort, { once: true });
    });
    try {
      await Promise.race([installation, aborted]);
    } finally {
      if (rejectAbort) {
        controller.signal.removeEventListener("abort", rejectAbort);
      }
    }

    if (controller.signal.aborted) {
      throw new DOMException("World installation aborted.", "AbortError");
    }
    if (!render.current()) {
      throw new Error("World installation did not publish a Render View.");
    }
  } catch (error) {
    controller.abort();
    resources.dispose();
    render.clear();
    throw error;
  }

  let disposed = false;
  return {
    id: worldId,
    render,
    lifecycle,
    dispose: () => {
      if (disposed) return;
      disposed = true;
      controller.abort();
      resources.dispose();
      render.clear();
    },
  };
}
