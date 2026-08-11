// Archipelago World 的资源与能力声明；当前仍指向 legacy island-sea 构建产物。
// 迁移完成前，manifest 用来让 Runtime 识别预算和可支持活动级别。
import { defineWorldManifest } from "../../runtime/world-manifest";
import { WORLD_NAMING } from "../worlds.config";

export const archipelagoManifest = defineWorldManifest({
  id: WORLD_NAMING.archipelago.id,
  title: WORLD_NAMING.archipelago.title,
  entryPoster: WORLD_NAMING.archipelago.entryPoster,
  supportedActivities: ["active", "near", "distant"],
  assets: {
    critical: [`${WORLD_NAMING.archipelago.assetBasePath}/index.html`],
    deferred: [`${WORLD_NAMING.archipelago.assetBasePath}/assets/index.js`],
    quality: {
      high: ["archipelago-dynamic-shadows"],
      balanced: ["archipelago-reduced-shadows"],
      low: ["archipelago-shadowless-mode"],
    },
  },
  budgets: {
    initialTransferKb: 760,
    estimatedGpuMb: {
      high: 160,
      balanced: 112,
      low: 72,
    },
  },
  features: {
    audio: false,
    physics: false,
    postProcessing: true,
    livePortalBlend: false,
  },
} as const);
