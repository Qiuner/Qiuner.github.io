// 江湖角色配置集中管理人物坐标、sprite 目录与本世界行为类型。
// DOM 场景只消费这些数据；Portfolio 事实仍由 Content Kernel 提供。
export type JianghuAgentStatus = "online" | "busy" | "offline";
export type JianghuSpritePose = "doze" | "startle" | "cheer";
export type JianghuIdleMode = "study" | "work" | "watch" | "rest";
export type JianghuBehaviorArchetype =
  | "builder"
  | "researcher"
  | "contributor"
  | "traveler"
  | "guide";

export interface JianghuActivityAnchor {
  readonly x: number;
  readonly y: number;
  readonly line: string;
  readonly pose: JianghuSpritePose;
}

export interface JianghuAgentBehavior {
  readonly archetype: JianghuBehaviorArchetype;
  readonly idleMode: JianghuIdleMode;
  readonly greeting: string;
  readonly activityAnchors: readonly JianghuActivityAnchor[];
}

export interface JianghuAgentSpec {
  id: string;
  entryId?: string;
  name: string;
  role: string;
  color: string;
  folder: string;
  asset: string;
  x: number;
  y: number;
  bubble: string;
  status: JianghuAgentStatus;
  dialogue: readonly string[];
  behavior: JianghuAgentBehavior;
}

export const JIANGHU_SCENE_SIZE = {
  width: 1920,
  height: 1040,
} as const;

export const JIANGHU_PORTAL_AGENT_ID = "product-cocreate-agent";

export const JIANGHU_GUIDE: JianghuAgentSpec = {
  id: JIANGHU_PORTAL_AGENT_ID,
  name: "江湖引路人",
  role: "世界引路与开门",
  color: "#ec4899",
  folder: "cangjie",
  asset: "cangjie",
  x: 960,
  y: 850,
  bubble: "先听完这些来路，再由我替你打开纸门。",
  status: "online",
  dialogue: [
    "这里的人不会凭空出现。每一位讲述者，都对应 Qiuner 真正做过的一件事。",
    "沿途问完你想知道的经历，再回来找我。",
    "好。纸门已经打开，沿着墨线前往线稿世界吧。",
  ],
  behavior: {
    archetype: "guide",
    idleMode: "watch",
    greeting: "慢些走。想去下一座世界，就来与我谈。",
    activityAnchors: [],
  },
};

export const JIANGHU_NARRATOR_VISUALS = [
  { color: "#d43f2f", folder: "caocao", asset: "caocao" },
  { color: "#8b5cf6", folder: "zhangliang", asset: "zhangliang" },
  { color: "#f59e0b", folder: "baozheng", asset: "baozheng" },
  { color: "#7c3aed", folder: "xuxiake", asset: "xuxiake" },
  { color: "#ff2442", folder: "liqingzhao", asset: "liqingzhao" },
  { color: "#00cec9", folder: "huoqubing", asset: "huoqubing" },
  { color: "#22d3ee", folder: "zuchongzhi", asset: "zuchongzhi" },
  { color: "#e17055", folder: "baijuyi", asset: "baijuyi" },
] as const;

export const JIANGHU_NARRATOR_POSITIONS = [
  [420, 300],
  [780, 300],
  [1140, 300],
  [1500, 300],
  [420, 570],
  [780, 570],
  [1140, 570],
  [1500, 570],
  [420, 750],
  [680, 750],
  [1240, 750],
  [1500, 750],
] as const;
