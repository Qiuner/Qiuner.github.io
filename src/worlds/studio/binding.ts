// Studio Binding 把 Portfolio 条目映射为 Qiuner’s Room 中的可交互物件。
// 坐标和镜头焦点属于本世界，条目语义仍由 Content Kernel 持有。
import type {
  PortfolioExperienceId,
  PortfolioProjectId,
} from "../../content/portfolio";

export type StudioExhibitId =
  | "workstation"
  | "roadmap-board"
  | "contribution-frame"
  | "photo-wall";

interface StudioExhibitBindingBase {
  readonly id: StudioExhibitId;
  readonly objectLabel: string;
  readonly focus: readonly [number, number, number];
}

export interface StudioProjectBinding extends StudioExhibitBindingBase {
  readonly kind: "project";
  readonly portfolioId: PortfolioProjectId;
}

export interface StudioExperienceBinding extends StudioExhibitBindingBase {
  readonly kind: "experience";
  readonly entryId: PortfolioExperienceId;
  readonly mediaIds: readonly string[];
}

export type StudioExhibitBinding = StudioProjectBinding | StudioExperienceBinding;

export const studioBinding = [
  {
    id: "workstation",
    kind: "project",
    objectLabel: "MAIN WORKSTATION",
    portfolioId: "claude-nexus",
    focus: [0.1, 2.15, -3.65],
  },
  {
    id: "roadmap-board",
    kind: "project",
    objectLabel: "ROADMAP BOARD",
    portfolioId: "ai-application-roadmap",
    focus: [-3.45, 3.45, -4.72],
  },
  {
    id: "contribution-frame",
    kind: "project",
    objectLabel: "CONTRIBUTION FRAME",
    portfolioId: "isometric-contributions-plus",
    focus: [3.25, 3.55, -4.72],
  },
  {
    id: "photo-wall",
    kind: "experience",
    objectLabel: "RIDE PHOTO WALL",
    entryId: "ride-to-shaoshan",
    mediaIds: [
      "ride-01-flat-tire-tools",
      "ride-04-shuikou-bike",
      "ride-07-minjiang-rainbow",
    ],
    focus: [-5.72, 3.1, -0.5],
  },
] as const satisfies readonly StudioExhibitBinding[];

export const studioOmissions = [
  {
    entryId: "dsh-desktop-contribution",
    reason: "Qiuner’s Room 当前只摆放个人主项目与真实生活物件。",
  },
  {
    entryId: "dsh-tui-contribution",
    reason: "Qiuner’s Room 当前只摆放个人主项目与真实生活物件。",
  },
  {
    entryId: "dsh-web-ui-contribution",
    reason: "Qiuner’s Room 当前只摆放个人主项目与真实生活物件。",
  },
] as const satisfies readonly {
  entryId: PortfolioProjectId;
  reason: string;
}[];
