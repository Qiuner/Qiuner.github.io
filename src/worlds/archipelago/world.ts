import * as THREE from "three";
import type { PortalJourneyState, WorldModule } from "../../runtime/contracts";
import {
  ARCHIPELAGO_MESSAGE_PROTOCOL,
  isArchipelagoBridgeMessage,
} from "./messages";
import { archipelagoManifest } from "./manifest";

// Temporary legacy adapter: it preserves the original island-sea application
// intact while the later migration moves renderer and RAF ownership to Runtime.
export const archipelagoWorld: WorldModule = {
  manifest: archipelagoManifest,
  async install(scope) {
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x1a9db4);
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 10);
    camera.position.z = 1;

    const iframe = document.createElement("iframe");
    iframe.className = "archipelago-legacy-frame";
    iframe.title = "作品群岛";
    iframe.tabIndex = 0;
    const query = new URLSearchParams({ unlock: "all" });
    if (scope.lifecycle.quality.shadows === "off") query.set("noshadow", "");
    iframe.src = `${import.meta.env.BASE_URL}archipelago-original/index.html?${query}`;
    iframe.allow = "fullscreen";
    document.body.append(iframe);

    let activity = scope.lifecycle.activity;
    let portalPaused = false;
    const focusChild = () => {
      // Browser fullscreen can return keyboard focus to the host document.
      // The legacy island app owns WASD inside its iframe, so the adapter hands
      // focus back after load/resume/fullscreen transitions.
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

    const handlePortalState = (state: PortalJourneyState) => {
      portalPaused = state === "preparing" || state === "crossing";
      syncActivity();
    };
    const handleMessage = (event: MessageEvent) => {
      if (event.source !== iframe.contentWindow) return;
      if (event.origin !== window.location.origin) return;
      if (!isArchipelagoBridgeMessage(event.data)) return;

      switch (event.data.type) {
        case "archipelago.ready":
          syncActivity();
          focusChild();
          break;
        case "archipelago.request-return":
          portal.request();
          break;
        case "archipelago.project-open":
          openProject(event.data.href);
          break;
        case "archipelago.focus-island":
          // The host owns the cross-World contract; focus messages are kept so
          // future URL state and Portfolio overlays do not need to inspect Vue.
          break;
      }
    };

    const activityRegistration = scope.lifecycle.onActivity((level) => {
      activity = level;
      syncActivity();
    });
    window.addEventListener("message", handleMessage);
    iframe.addEventListener("load", syncActivity);
    document.addEventListener("fullscreenchange", focusChild);
    scope.resources.defer(() => {
      postToChild("archipelago.pause");
      activityRegistration.dispose();
      iframe.removeEventListener("load", syncActivity);
      document.removeEventListener("fullscreenchange", focusChild);
      window.removeEventListener("message", handleMessage);
      iframe.remove();
    });

    const portal = scope.portals.register({
      id: "archipelago-cosmic-gate",
      targetWorldId: "cosmic",
      eyebrow: "WORLD GATE",
      label: "RETURN TO COSMIC",
      targetLabel: "COSMIC",
      onStateChange: handlePortalState,
    });
    portal.setProximity(1);
    scope.resources.defer(() => portal.dispose());

    scope.render.publish({ scene, camera });
  },
};
