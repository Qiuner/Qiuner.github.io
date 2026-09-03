// Cosmic World 的资源与能力声明；Runtime 依赖它做预算和预加载判断。
// manifest 只描述边界，不包含具体 Three.js 场景实现。
import { defineWorldManifest } from "../../runtime/world-manifest";
import { portfolioExperienceById } from "../../content/portfolio";
import { WORLD_NAMING } from "../worlds.config";

const rideAssets = portfolioExperienceById("ride-to-shaoshan").media.map(
  (media) => media.src,
);

export const cosmicManifest = defineWorldManifest({
  id: WORLD_NAMING.cosmic.id,
  title: WORLD_NAMING.cosmic.title,
  entryPoster: WORLD_NAMING.cosmic.entryPoster,
  supportedActivities: ["active", "near", "distant"],
  assets: {
    critical: [
      `${WORLD_NAMING.cosmic.assetBasePath}/isometric-preview.webp`,
      `${WORLD_NAMING.cosmic.assetBasePath}/claude-nexus-cover.webp`,
    ],
    deferred: [
      `${WORLD_NAMING.cosmic.assetBasePath}/roadmap-cover.webp`,
      `${WORLD_NAMING.cosmic.assetBasePath}/claude-nexus-icon.webp`,
      ...rideAssets,
    ],
    quality: {},
  },
  budgets: {
    initialTransferKb: 2000,
    estimatedGpuMb: {
      high: 132,
      balanced: 96,
      low: 64,
    },
  },
  features: {
    audio: false,
    physics: false,
    postProcessing: false,
    livePortalBlend: false,
  },
} as const);
