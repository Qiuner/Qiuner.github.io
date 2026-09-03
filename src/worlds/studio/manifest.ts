// Qiuner’s Room 的资源与性能预算；主体模型由程序化几何生成。
// Manifest 不保存布局或交互状态，只供 Runtime 预加载和质量决策。
import { defineWorldManifest } from "../../runtime/world-manifest";
import { portfolioExperienceById } from "../../content/portfolio";
import { WORLD_NAMING } from "../worlds.config";
import { studioBinding } from "./binding";

const rideExperience = portfolioExperienceById("ride-to-shaoshan");
const rideMediaById = new Map(
  rideExperience.media.map((media) => [media.id, media]),
);
const photoWallBinding = studioBinding.find(
  (binding) => binding.kind === "experience" && binding.id === "photo-wall",
);
const rideAssets = photoWallBinding?.mediaIds.flatMap((id) => {
  const media = rideMediaById.get(id);
  return media ? [media.src] : [];
}) ?? [];

export const studioManifest = defineWorldManifest({
  id: WORLD_NAMING.studio.id,
  title: WORLD_NAMING.studio.title,
  entryPoster: WORLD_NAMING.studio.entryPoster,
  supportedActivities: ["active", "near", "distant"],
  assets: {
    critical: [
      "/assets/claude-nexus-cover.webp",
      "/assets/roadmap-cover.webp",
      "/assets/isometric-preview.webp",
      "/assets/studio-earth-globe-1024.webp",
      "/assets/studio-earth-normal-1024.webp",
    ],
    deferred: [
      ...rideAssets,
    ],
    quality: {
      high: ["studio-dynamic-shadows"],
      balanced: ["studio-reduced-shadows"],
      low: ["studio-unlit-room"],
    },
  },
  budgets: {
    initialTransferKb: 260,
    estimatedGpuMb: {
      high: 62,
      balanced: 44,
      low: 26,
    },
  },
  features: {
    audio: false,
    physics: false,
    postProcessing: false,
    livePortalBlend: false,
  },
} as const);
