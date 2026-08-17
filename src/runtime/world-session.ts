// 单个 World Session 的安装器：校验 manifest、创建 scope，并集中管理资源回收。
// Runtime 通过它保证半安装、取消安装和正常销毁都走同一套清理路径。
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
import { RuntimeWorldFocus } from "./world-focus";

export class RuntimeRenderPort implements RenderPort {
  private view: RenderView | null = null;

  publish(view: RenderView): void {
    if (this.view) {
      // 一个 Session 只能有一个 Render View，避免多个渲染目标争夺 Runtime 的最终 render phase。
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
  initialFocusId?: string | null;
  onFocusCommit?: (focusId: string | null) => void;
}

export interface WorldSession {
  readonly id: WorldId;
  readonly render: RuntimeRenderPort;
  readonly lifecycle: RuntimeLifecycle;
  readonly focus: RuntimeWorldFocus;
  diagnostics(): {
    cleanupCount: number;
    disposed: boolean;
  };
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
  const focus = new RuntimeWorldFocus(
    dependencies.initialFocusId ?? null,
    dependencies.onFocusCommit ?? (() => undefined),
  );
  resources.defer(() => lifecycle.dispose());
  resources.defer(() => focus.dispose());
  resources.defer(() =>
    dependencies.signal?.removeEventListener("abort", abortFromParent),
  );

  try {
    // install 可能在 async import 或资源加载后才继续，前后都检查 abort 以防半安装泄漏。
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
      focus,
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
    focus,
    diagnostics: () => ({
      cleanupCount: resources.pendingCleanupCount,
      disposed,
    }),
    dispose: () => {
      if (disposed) return;
      disposed = true;
      controller.abort();
      resources.dispose();
      render.clear();
    },
  };
}
