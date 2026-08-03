import { defineWorldManifest } from "../../runtime/world-manifest";

export const cosmicManifest = defineWorldManifest({
  id: "cosmic",
  title: "Cosmic Portfolio",
  entryPoster: "assets/avatar.png",
  supportedActivities: ["active", "near", "distant"],
  assets: {
    critical: [
      "assets/isometric-preview.png",
      "assets/claude-nexus-cover.png",
    ],
    deferred: [
      "assets/roadmap-cover.jpg",
      "assets/claude-nexus-icon.png",
    ],
    quality: {},
  },
  budgets: {
    initialTransferKb: 780,
    estimatedGpuMb: {
      high: 96,
      balanced: 72,
      low: 48,
    },
  },
  features: {
    audio: false,
    physics: false,
    postProcessing: false,
    livePortalBlend: false,
  },
} as const);
