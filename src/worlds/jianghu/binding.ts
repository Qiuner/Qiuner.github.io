// Jianghu Binding 把 Portfolio Entry 投影为讲述者，并保留一名独立于内容的 Portal 引路人。
// 人物事实来自 Content Kernel；sprite、站位和江湖语气仍由本世界拥有。
import {
  portfolio,
  portfolioEntries,
  type PortfolioEntryId,
} from "../../content/portfolio";
import {
  JIANGHU_GUIDE,
  JIANGHU_NARRATOR_POSITIONS,
  JIANGHU_NARRATOR_VISUALS,
  type JianghuAgentSpec,
} from "./jianghu-agents.config";
import { createJianghuAgentBehavior } from "./jianghu-behaviors";

export type JianghuSceneSpec = readonly [string, string, string];

export interface JianghuBinding {
  readonly agents: readonly JianghuAgentSpec[];
  readonly scenes: readonly JianghuSceneSpec[];
}

const SOCIAL_SCENES = [
  ["dsh-desktop-contribution", "dsh-tui-contribution", "桌面端的改动，我整理了一份给你。"],
  ["dsh-tui-contribution", "dsh-web-ui-contribution", "终端里的信息层级，Web 端也能借鉴。"],
  ["ride-to-shaoshan", "ai-application-roadmap", "走过长路以后，路线图也有了新的刻度。"],
] as const satisfies readonly [PortfolioEntryId, PortfolioEntryId, string][];

export function createJianghuBinding(): JianghuBinding {
  const entries = portfolioEntries();
  const narrators = entries.map((entry, index): JianghuAgentSpec => {
    const visual = JIANGHU_NARRATOR_VISUALS[index % JIANGHU_NARRATOR_VISUALS.length];
    const position = JIANGHU_NARRATOR_POSITIONS[index % JIANGHU_NARRATOR_POSITIONS.length];
    const collectionIds = portfolio.collections
      .filter((collection) => collection.entryIds.includes(entry.id))
      .map((collection) => collection.id);
    return {
      id: `entry-${entry.id}`,
      entryId: entry.id,
      name: entry.title,
      role: entry.kind === "experience" ? "经历讲述者" : "项目讲述者",
      color: visual.color,
      folder: visual.folder,
      asset: visual.asset,
      x: position[0],
      y: position[1],
      bubble: entry.summary,
      status: index % 3 === 0 ? "busy" : "online",
      dialogue: [entry.summary, entry.description],
      behavior: createJianghuAgentBehavior(entry, collectionIds, position),
    };
  });
  const entryIds = new Set(entries.map((entry) => entry.id));
  const scenes = SOCIAL_SCENES.filter(
    ([from, to]) => entryIds.has(from) && entryIds.has(to),
  ).map(
    ([from, to, line]): JianghuSceneSpec => [
      `entry-${from}`,
      `entry-${to}`,
      line,
    ],
  );
  return {
    agents: [...narrators, JIANGHU_GUIDE],
    scenes,
  };
}
