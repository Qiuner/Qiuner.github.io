import { defineWorldManifest } from "../../runtime/world-manifest";

export const archipelagoManifest = defineWorldManifest({
  id: "archipelago",
  title: "作品群岛",
  entryPoster: "assets/isometric-preview.png",
  supportedActivities: ["active", "near", "distant"],
  assets: {
    critical: ["archipelago-original/index.html"],
    deferred: ["archipelago-original/assets/index.js"],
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
