// Linework World 的资源和性能边界；房间主体由轻量程序化几何生成。
// Manifest 只供 Runtime 做预加载与质量判断，不包含场景布局。
import { defineWorldManifest } from "../../runtime/world-manifest";
import { portfolioExperienceById } from "../../content/portfolio";
import { WORLD_NAMING } from "../worlds.config";
import { lineworkBinding } from "./binding";

const rideExperience = portfolioExperienceById("ride-to-shaoshan");
const rideMediaById = new Map(
  rideExperience.media.map((media) => [media.id, media]),
);
const photoWallBinding = lineworkBinding.find(
  (binding) => binding.kind === "experience" && binding.id === "photo-wall",
);
const rideAssets = photoWallBinding?.mediaIds.flatMap((id) => {
  const media = rideMediaById.get(id);
  return media ? [media.src] : [];
}) ?? [];

export const lineworkManifest = defineWorldManifest({
  id: WORLD_NAMING.linework.id,
  title: WORLD_NAMING.linework.title,
  entryPoster: WORLD_NAMING.linework.entryPoster,
  supportedActivities: ["active", "near", "distant"],
  assets: {
    critical: [],
    deferred: [
      ...rideAssets,
    ],
    quality: {
      high: ["linework-paper-pass-high"],
      balanced: ["linework-paper-pass-balanced"],
      low: ["linework-geometry-edges"],
    },
  },
  budgets: {
    initialTransferKb: 180,
    estimatedGpuMb: {
      high: 50,
      balanced: 36,
      low: 20,
    },
  },
  features: {
    audio: false,
    physics: false,
    postProcessing: true,
    livePortalBlend: false,
  },
} as const);
