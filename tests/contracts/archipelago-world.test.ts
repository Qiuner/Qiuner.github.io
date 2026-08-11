// Archipelago legacy 适配器契约测试：验证首帧就绪、消息路由和资源清理。
// 测试只模拟 iframe 消息，不启动子应用或 WebGLRenderer。
import * as THREE from "three";
import { describe, expect, it, vi } from "vitest";
import type { WorldScope } from "../../src/runtime/contracts";
import { archipelagoWorld } from "../../src/worlds/archipelago";
import { archipelagoManifest } from "../../src/worlds/archipelago/manifest";
import { ARCHIPELAGO_MESSAGE_PROTOCOL } from "../../src/worlds/archipelago/messages";
import { WORLD_NAMING } from "../../src/worlds/worlds.config";

const mediaQuery = {
  matches: false,
  media: "",
  onchange: null,
  addListener: vi.fn(),
  removeListener: vi.fn(),
  addEventListener: vi.fn(),
  removeEventListener: vi.fn(),
  dispatchEvent: vi.fn(),
} satisfies MediaQueryList;

function scope(): WorldScope {
  const cleanups: Array<() => void> = [];
  let renderView: { scene: THREE.Scene; camera: THREE.Camera } | null = null;
  return {
    id: archipelagoManifest.id,
    manifest: archipelagoManifest,
    signal: new AbortController().signal,
    resources: {
      defer(cleanup) {
        cleanups.push(cleanup);
        return {
          dispose() {
            const index = cleanups.indexOf(cleanup);
            if (index >= 0) cleanups.splice(index, 1);
          },
        };
      },
      dispose() {
        for (const cleanup of cleanups.splice(0)) cleanup();
      },
    },
    frame: { add: vi.fn(() => ({ dispose: vi.fn() })) },
    story: {
      read: vi.fn(),
      refresh: vi.fn(),
    },
    collections: {
      read: vi.fn(),
      subscribe: vi.fn(() => ({ dispose: vi.fn() })),
      exit: vi.fn(),
    },
    input: { pointer: new THREE.Vector2() },
    loader: { manager: new THREE.LoadingManager(), hide: vi.fn() },
    portals: {
      register: vi.fn(() => ({
        id: "archipelago-cosmic-gate",
        dispose: vi.fn(),
        preload: vi.fn(),
        request: vi.fn(),
        setProximity: vi.fn(),
        setEnabled: vi.fn(),
      })),
    },
    render: {
      publish: vi.fn((view) => {
        renderView = view;
      }),
      current: vi.fn(() => renderView),
    },
    rendering: {
      renderer: {} as THREE.WebGLRenderer,
      isMobile: false,
      setQuality: vi.fn(),
      resize: vi.fn(),
      dispose: vi.fn(),
    },
    lifecycle: {
      activity: "active",
      quality: {
        tier: "balanced",
        pixelRatioCap: 1.5,
        shadows: "reduced",
        postProcessing: "reduced",
        effectDensity: 0.72,
        animationRate: 60,
        portalMode: "snapshot",
        preloadDepth: "critical-only",
      },
      onActivity: vi.fn(() => ({ dispose: vi.fn() })),
      onQuality: vi.fn(() => ({ dispose: vi.fn() })),
    },
    reducedMotion: mediaQuery,
  };
}

async function installReady(worldScope: WorldScope): Promise<HTMLIFrameElement> {
  const installation = archipelagoWorld.install(worldScope);
  const iframe = document.querySelector<HTMLIFrameElement>(
    ".archipelago-legacy-frame",
  )!;
  window.dispatchEvent(
    new MessageEvent("message", {
      data: {
        protocol: ARCHIPELAGO_MESSAGE_PROTOCOL,
        type: "archipelago.ready",
      },
      origin: window.location.origin,
      source: iframe.contentWindow,
    }),
  );
  await installation;
  return iframe;
}

describe("archipelagoWorld legacy adapter", () => {
  it("returns keyboard focus to the iframe when the child becomes ready", async () => {
    const worldScope = scope();
    const installation = archipelagoWorld.install(worldScope);
    const iframe = document.querySelector<HTMLIFrameElement>(
      ".archipelago-legacy-frame",
    )!;
    const focusIframe = vi.spyOn(iframe, "focus").mockImplementation(() => {
      /* jsdom does not move real browser focus. */
    });
    const focusChild = vi
      .spyOn(iframe.contentWindow!, "focus")
      .mockImplementation(() => {
        /* jsdom does not move real browser focus. */
      });

    window.dispatchEvent(
      new MessageEvent("message", {
        data: {
          protocol: ARCHIPELAGO_MESSAGE_PROTOCOL,
          type: "archipelago.ready",
        },
        origin: window.location.origin,
        source: iframe.contentWindow,
      }),
    );

    expect(focusIframe).toHaveBeenCalledWith({ preventScroll: true });
    expect(focusChild).toHaveBeenCalledOnce();
    await installation;
    worldScope.resources.dispose();
  });

  it("does not complete installation before the child reports its first frame", async () => {
    const worldScope = scope();
    let installed = false;
    const installation = archipelagoWorld.install(worldScope).then(() => {
      installed = true;
    });
    const iframe = document.querySelector<HTMLIFrameElement>(
      ".archipelago-legacy-frame",
    )!;

    await Promise.resolve();
    expect(installed).toBe(false);

    window.dispatchEvent(
      new MessageEvent("message", {
        data: {
          protocol: ARCHIPELAGO_MESSAGE_PROTOCOL,
          type: "archipelago.ready",
        },
        origin: window.location.origin,
        source: iframe.contentWindow,
      }),
    );
    await installation;
    expect(installed).toBe(true);
    worldScope.resources.dispose();
  });

  it("keeps legacy return messages routed through the active portal", async () => {
    const worldScope = scope();
    const iframe = await installReady(worldScope);
    const portalRequest = vi.mocked(worldScope.portals.register).mock.results[0]
      .value.request;

    window.dispatchEvent(
      new MessageEvent("message", {
        data: {
          protocol: ARCHIPELAGO_MESSAGE_PROTOCOL,
          type: "archipelago.request-return",
        },
        origin: window.location.origin,
        source: iframe.contentWindow,
      }),
    );

    expect(portalRequest).toHaveBeenCalledOnce();
    worldScope.resources.dispose();
  });

  it("routes child preload intent through the active Portal", async () => {
    const worldScope = scope();
    const iframe = await installReady(worldScope);
    const portalPreload = vi.mocked(worldScope.portals.register).mock.results[0]
      .value.preload;

    window.dispatchEvent(
      new MessageEvent("message", {
        data: {
          protocol: ARCHIPELAGO_MESSAGE_PROTOCOL,
          type: "archipelago.preload-world",
          targetWorldId: WORLD_NAMING.jianghu.id,
        },
        origin: window.location.origin,
        source: iframe.contentWindow,
      }),
    );

    expect(portalPreload).toHaveBeenCalledOnce();
    worldScope.resources.dispose();
  });

  it("navigates same-origin Cosmic return requests without using the Jianghu portal", async () => {
    const worldScope = scope();
    const iframe = await installReady(worldScope);
    const portalRequest = vi.mocked(worldScope.portals.register).mock.results[0]
      .value.request;
    const targetHref = `${window.location.origin}/#cosmic-return`;

    window.dispatchEvent(
      new MessageEvent("message", {
        data: {
          protocol: ARCHIPELAGO_MESSAGE_PROTOCOL,
          type: "archipelago.request-return",
          targetWorldId: WORLD_NAMING.cosmic.id,
          targetHref,
        },
        origin: window.location.origin,
        source: iframe.contentWindow,
      }),
    );

    expect(portalRequest).not.toHaveBeenCalled();
    expect(window.location.href).toBe(targetHref);
    worldScope.resources.dispose();
  });
});
