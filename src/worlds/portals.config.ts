// Portal 配置集中声明跨世界路线的 id、目标和 UI 文案。
// WorldModule 仍负责何时注册和如何计算 proximity。
import { WORLD_NAMING } from "./worlds.config";

export const WORLD_PORTALS = {
  cosmicToArchipelago: {
    id: "cosmic-tidal-gate",
    targetWorldId: WORLD_NAMING.archipelago.id,
    eyebrow: "WORLD GATE / TIDAL SIGNAL",
    label: "ENTER THE TIDAL GATE",
    targetLabel: "ARCHIPELAGO",
    transitionStyle: "tidal",
  },
  archipelagoToJianghu: {
    id: "archipelago-jianghu-gate",
    targetWorldId: WORLD_NAMING.jianghu.id,
    eyebrow: "WORLD GATE",
    label: "ENTER JIANGHU",
    targetLabel: "JIANGHU",
  },
  archipelagoToCosmic: {
    id: "archipelago-cosmic-gate",
    targetWorldId: WORLD_NAMING.cosmic.id,
    eyebrow: "WORLD GATE / ARCANE CURRENT",
    label: "RETURN TO COSMIC",
    targetLabel: "COSMIC",
    transitionStyle: "tidal",
  },
  jianghuToCosmic: {
    id: "jianghu-cosmic-gate",
    targetWorldId: WORLD_NAMING.cosmic.id,
    eyebrow: "WORLD GATE / 回到世界一",
    label: "RETURN TO COSMIC",
    targetLabel: "COSMIC",
  },
} as const;
