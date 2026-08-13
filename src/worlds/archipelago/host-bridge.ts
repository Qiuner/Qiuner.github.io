// Legacy Archipelago 与 Host Runtime 的窄消息桥；这里只传递跨 World 意图。
// 子应用不直接导入、安装或提交目标 World。
import {
  ARCHIPELAGO_MESSAGE_PROTOCOL,
  isArchipelagoBridgeMessage,
  type ArchipelagoToHostMessage,
} from "./messages";
import { WORLD_NAMING } from "../worlds.config";
import type { World } from "./scene/world/island-world";

interface HostReturnRequest {
  targetWorldId?: string;
  fallbackHref?: string;
}

function postToHost(message: ArchipelagoToHostMessage): boolean {
  if (window.parent === window) return false;
  window.parent.postMessage(message, window.location.origin);
  return true;
}

export function notifyReady(): void {
  postToHost({
    protocol: ARCHIPELAGO_MESSAGE_PROTOCOL,
    type: "archipelago.ready",
  });
}

export function requestWorldPreload(targetWorldId: string): void {
  postToHost({
    protocol: ARCHIPELAGO_MESSAGE_PROTOCOL,
    type: "archipelago.preload-world",
    targetWorldId,
  });
}

export function requestReturnToHost(
  request?: string | HostReturnRequest,
): void {
  const targetWorldId =
    typeof request === "string" ? undefined : request?.targetWorldId;
  const fallbackHref =
    typeof request === "string" ? request : request?.fallbackHref;
  const delivered = postToHost({
    protocol: ARCHIPELAGO_MESSAGE_PROTOCOL,
    type: "archipelago.request-return",
    targetWorldId,
    targetHref: fallbackHref,
  });
  const targetHref =
    fallbackHref ??
    (targetWorldId === WORLD_NAMING.cosmic.id
      ? new URL("../", window.location.href).href
      : undefined);
  if (!delivered) {
    if (!targetHref) return;
    window.location.href = targetHref;
    return;
  }
  if (!targetHref) return;
  window.setTimeout(() => {
    try {
      window.parent.location.href = targetHref;
    } catch {
      window.location.href = targetHref;
    }
  }, 2400);
}

export function requestProjectOpen(
  islandId: string,
  projectId: string,
  href: string,
  label: string,
): void {
  const delivered = postToHost({
    protocol: ARCHIPELAGO_MESSAGE_PROTOCOL,
    type: "archipelago.project-open",
    islandId,
    projectId,
    href,
    label,
  });
  if (!delivered) window.open(href, "_blank", "noopener,noreferrer");
}

export function notifyFocusedIsland(islandId: string | null): void {
  postToHost({
    protocol: ARCHIPELAGO_MESSAGE_PROTOCOL,
    type: "archipelago.focus-island",
    islandId,
  });
}

export function installHostBridge(world: World): () => void {
  const handleMessage = (event: MessageEvent) => {
    if (event.source !== window.parent) return;
    if (event.origin !== window.location.origin) return;
    if (!isArchipelagoBridgeMessage(event.data)) return;

    if (event.data.type === "archipelago.pause") {
      world.setPaused(true);
    } else if (event.data.type === "archipelago.resume") {
      world.setPaused(false);
    }
  };

  window.addEventListener("message", handleMessage);
  return () => window.removeEventListener("message", handleMessage);
}
