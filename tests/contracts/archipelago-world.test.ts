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

describe("archipelagoWorld legacy adapter", () => {
  it("returns keyboard focus to the iframe when the child becomes ready", async () => {
    const worldScope = scope();
    await archipelagoWorld.install(worldScope);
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
    worldScope.resources.dispose();
  });

  it("keeps legacy return messages routed through the active portal", async () => {
    const worldScope = scope();
    await archipelagoWorld.install(worldScope);
    const iframe = document.querySelector<HTMLIFrameElement>(
      ".archipelago-legacy-frame",
    )!;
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

  it("navigates same-origin Cosmic return requests without using the Jianghu portal", async () => {
    const worldScope = scope();
    await archipelagoWorld.install(worldScope);
    const iframe = document.querySelector<HTMLIFrameElement>(
      ".archipelago-legacy-frame",
    )!;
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
