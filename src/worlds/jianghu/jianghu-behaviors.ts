// 江湖行为原型把 Portfolio 语义归类为可复用的本世界日常，不保存内容事实。
// Entry 特例只覆盖无法由 kind、Collection 或 tags 表达的真实个性动作。
import type {
  PortfolioCollectionId,
  PortfolioEntryId,
} from "../../content/portfolio";
import type { PortfolioEntry } from "../../content/types";
import type {
  JianghuAgentBehavior,
  JianghuBehaviorArchetype,
  JianghuIdleMode,
  JianghuSpritePose,
} from "./jianghu-agents.config";

interface JianghuBehaviorActivityTemplate {
  readonly dx: number;
  readonly dy: number;
  readonly line: string;
  readonly pose: JianghuSpritePose;
}

interface JianghuBehaviorTemplate {
  readonly idleMode: JianghuIdleMode;
  readonly greeting: string;
  readonly activities: readonly JianghuBehaviorActivityTemplate[];
}

const BEHAVIOR_ARCHETYPES: Record<
  Exclude<JianghuBehaviorArchetype, "guide">,
  JianghuBehaviorTemplate
> = {
  builder: {
    idleMode: "work",
    greeting: "我正在打磨这件作品，要看看它是怎么做成的吗？",
    activities: [
      { dx: 58, dy: 42, line: "这里还可以再收紧一寸。", pose: "startle" },
      { dx: -42, dy: 54, line: "先把手边的工具重新排好。", pose: "cheer" },
    ],
  },
  researcher: {
    idleMode: "study",
    greeting: "这份推演还在继续，要一起看看吗？",
    activities: [
      { dx: 64, dy: 48, line: "下一步，应当落在能验证的地方。", pose: "startle" },
      { dx: -46, dy: 58, line: "先看清脉络，再决定从哪里启程。", pose: "doze" },
    ],
  },
  contributor: {
    idleMode: "work",
    greeting: "这次协作刚整理完一轮，要听听其中的来回吗？",
    activities: [
      { dx: 54, dy: 52, line: "把改动与证据一起记进协作簿。", pose: "startle" },
      { dx: -48, dy: 58, line: "再核对一次交付前后的变化。", pose: "cheer" },
    ],
  },
  traveler: {
    idleMode: "rest",
    greeting: "刚从长路上歇下来，要听听这段旅程吗？",
    activities: [
      { dx: 62, dy: 48, line: "先整理行囊，再决定下一段路。", pose: "startle" },
      { dx: -54, dy: 62, line: "地图上的下一站，还在远处。", pose: "doze" },
    ],
  },
};

const ENTRY_BEHAVIOR_OVERRIDES: Partial<
  Record<PortfolioEntryId, Partial<JianghuBehaviorTemplate>>
> = {
  "ride-to-shaoshan": {
    activities: [
      { dx: 62, dy: 48, line: "先看看胎压，再继续赶路。", pose: "startle" },
      { dx: -54, dy: 62, line: "地图上的下一段路，还很长。", pose: "doze" },
    ],
  },
};

export function classifyJianghuBehavior(
  entry: PortfolioEntry,
  collectionIds: readonly PortfolioCollectionId[],
): Exclude<JianghuBehaviorArchetype, "guide"> {
  if (entry.kind === "experience") return "traveler";
  if (collectionIds.includes("internship")) return "contributor";

  const tags = new Set(entry.tags.map((tag) => tag.toLowerCase()));
  if (tags.has("knowledge") || tags.has("research")) return "researcher";
  return "builder";
}

export function createJianghuAgentBehavior(
  entry: PortfolioEntry,
  collectionIds: readonly PortfolioCollectionId[],
  position: readonly [number, number],
): JianghuAgentBehavior {
  const archetype = classifyJianghuBehavior(entry, collectionIds);
  const base = BEHAVIOR_ARCHETYPES[archetype];
  const override = ENTRY_BEHAVIOR_OVERRIDES[entry.id];
  const behavior = { ...base, ...override };

  return {
    archetype,
    idleMode: behavior.idleMode,
    greeting: behavior.greeting,
    activityAnchors: behavior.activities.map((activity) => ({
      x: position[0] + activity.dx,
      y: position[1] + activity.dy,
      line: activity.line,
      pose: activity.pose,
    })),
  };
}
