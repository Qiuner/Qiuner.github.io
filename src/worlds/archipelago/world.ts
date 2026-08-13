// Archipelago World 的 legacy 适配器：暂时保留原 island-sea iframe/Vue 应用。
// Host 负责跨 World 契约和生命周期，iframe 内部仍保留自己的渲染所有权。
import * as THREE from "three";
import type {
  PortalJourneyState,
  PortalRegistration,
  WorldModule,
} from "../../runtime/contracts";
import {
  ARCHIPELAGO_MESSAGE_PROTOCOL,
  isArchipelagoBridgeMessage,
} from "./messages";
import { archipelagoManifest } from "./manifest";
import { WORLD_NAMING } from "../worlds.config";
import { WORLD_PORTALS } from "../portals.config";

export const archipelagoWorld: WorldModule = {
  manifest: archipelagoManifest,
  async install(scope) {
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x1a9db4);
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 10);
    camera.position.z = 1;

    const iframe = document.createElement("iframe");
    iframe.className = "archipelago-legacy-frame";
    iframe.title = WORLD_NAMING.archipelago.title;
    iframe.tabIndex = 0;
    const query = new URLSearchParams(WORLD_NAMING.archipelago.legacyQuery);
    if (scope.lifecycle.quality.shadows === "off") query.set("noshadow", "");
    iframe.src = `${import.meta.env.BASE_URL}${WORLD_NAMING.archipelago.assetBasePath}/index.html?${query}`;
    iframe.allow = "fullscreen";

    let activity = scope.lifecycle.activity;
    let portalPaused = false;
    let portal: PortalRegistration | null = null;
    let resolveFirstFrame: (() => void) | null = null;
    let rejectFirstFrame: ((error: Error) => void) | null = null;
    const firstFrame = new Promise<void>((resolve, reject) => {
      resolveFirstFrame = resolve;
      rejectFirstFrame = reject;
    });
    const readyTimeout = window.setTimeout(() => {
      rejectFirstFrame?.(new Error("Archipelago first frame timed out."));
      rejectFirstFrame = null;
      resolveFirstFrame = null;
    }, 12000);
    const focusChild = () => {
      // legacy iframe 拥有 WASD 控制；全屏或恢复后焦点可能回到 host，需要还给子应用。
      if (!iframe.isConnected) return;
      iframe.focus({ preventScroll: true });
      iframe.contentWindow?.focus();
    };
    const postToChild = (type: "archipelago.pause" | "archipelago.resume") => {
      iframe.contentWindow?.postMessage(
        { protocol: ARCHIPELAGO_MESSAGE_PROTOCOL, type },
        window.location.origin,
      );
    };
    const syncActivity = () => {
      postToChild(
        activity === "active" && !portalPaused
          ? "archipelago.resume"
          : "archipelago.pause",
      );
      if (activity === "active" && !portalPaused) {
        window.setTimeout(focusChild, 0);
      }
    };
    const openProject = (href: string) => {
      const url = new URL(href, window.location.href);
      if (url.protocol !== "http:" && url.protocol !== "https:") return;
      window.open(url.href, "_blank", "noopener,noreferrer");
    };
    const navigateToSameOrigin = (href: string) => {
      const url = new URL(href, window.location.href);
      if (url.origin !== window.location.origin) return;
      window.location.href = url.href;
    };

    const handlePortalState = (state: PortalJourneyState) => {
      portalPaused =
        state === "preparing" || state === "crossing" || state === "arriving";
      syncActivity();
    };
    const handleMessage = (event: MessageEvent) => {
      if (event.source !== iframe.contentWindow) return;
      if (event.origin !== window.location.origin) return;
      if (!isArchipelagoBridgeMessage(event.data)) return;

      switch (event.data.type) {
        case "archipelago.ready":
          window.clearTimeout(readyTimeout);
          resolveFirstFrame?.();
          resolveFirstFrame = null;
          rejectFirstFrame = null;
          syncActivity();
          focusChild();
          break;
        case "archipelago.request-return":
          if (event.data.targetWorldId === WORLD_NAMING.cosmic.id) {
            navigateToSameOrigin(
              event.data.targetHref ?? import.meta.env.BASE_URL,
            );
          } else {
            portal?.request();
          }
          break;
        case "archipelago.preload-world":
          if (event.data.targetWorldId === WORLD_NAMING.jianghu.id) {
            portal?.preload();
          }
          break;
        case "archipelago.project-open":
          openProject(event.data.href);
          break;
        case "archipelago.focus-island":
          // host 保留跨 World 契约，未来 URL 状态和资料浮层不需要读取 Vue 内部状态。
          break;
      }
    };

    const activityRegistration = scope.lifecycle.onActivity((level) => {
      activity = level;
      syncActivity();
    });
    window.addEventListener("message", handleMessage);
    iframe.addEventListener("load", syncActivity);
    document.body.append(iframe);
    // Legacy 子应用有自己的首屏加载页；Host loader 继续覆盖只会隐藏真实的海岛加载进度。
    scope.loader.hide();
    document.addEventListener("fullscreenchange", focusChild);
    scope.resources.defer(() => {
      window.clearTimeout(readyTimeout);
      postToChild("archipelago.pause");
      activityRegistration.dispose();
      iframe.removeEventListener("load", syncActivity);
      document.removeEventListener("fullscreenchange", focusChild);
      window.removeEventListener("message", handleMessage);
      iframe.remove();
    });

    // Legacy 子应用必须完成真实首帧后才能接管画面；失败或取消由 Session 安装器统一回滚。
    await firstFrame;
    if (scope.signal.aborted) return;

    portal = scope.portals.register({
      ...WORLD_PORTALS.archipelagoToJianghu,
      onStateChange: handlePortalState,
    });
    portal.setProximity(1);
    scope.resources.defer(() => portal.dispose());

    scope.render.publish({ scene, camera });
  },
};
