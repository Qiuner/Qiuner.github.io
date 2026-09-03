// Cosmic World Binding：把 Portfolio 稳定 ID 映射成太空世界中的章节和项目角色。
// 这里可以调整标题、路线和对齐方式，但不能改写内容内核的语义。
import type {
  PortfolioCollectionId,
  PortfolioExperienceId,
  PortfolioProjectId,
} from "../../content/portfolio";

export const cosmicBinding = {
  navigation: [
    { id: "open-source", label: "WORK" },
    { id: "life", label: "ABOUT" },
    { id: "contact", label: "CONTACT" },
  ],
  hero: {
    id: "origin",
    number: "01",
    route: "ORIGIN",
    eyebrow: "AI PRODUCT BUILDER",
    line: "把 AI 从聊天框带进",
    emphasis: "真实工作流。",
    since: "OPEN SOURCE SINCE 2023",
    signals: ["AI", "CODE", "PRODUCT", "OPEN SOURCE"],
  },
  collections: [
    {
      portfolioId: "open-source",
      number: "02",
      route: "OPEN",
      eyebrow: "OPEN-SOURCE CONSTELLATION",
      titleLines: ["Open Source", "Systems."],
      align: "left",
      signals: ["CLAUDE NEXUS", "AI ROADMAP", "ISOMETRIC+", "OPEN SOURCE"],
      enterLabel: "EXPLORE 03 PROJECTS",
    },
    {
      portfolioId: "internship",
      number: "03",
      route: "COLLAB",
      eyebrow: "ENGINEERING ACROSS PROJECTS",
      titleLines: ["参与开源", "经历."],
      align: "right",
      signals: ["DSH DESKTOP", "DSH TUI", "WEB UI", "MERGED PRS"],
      enterLabel: "EXPLORE 03 PROJECTS",
    },
    {
      portfolioId: "life",
      number: "04",
      route: "LIFE",
      eyebrow: "BEYOND THE SCREEN",
      titleLines: ["Ride to", "Shaoshan."],
      align: "left",
      signals: ["MINHOU", "MIN RIVER", "REPAIR", "SHAOSHAN"],
      enterLabel: "EXPLORE RIDE LOG",
    },
    {
      portfolioId: "projects",
      number: "05",
      route: "BUILD",
      eyebrow: "SELECTED BUILDS",
      titleLines: ["Projects", "in motion."],
      align: "right",
      signals: ["PRODUCT", "RESEARCH", "EXPERIMENT", "NEXT WORLD"],
    },
  ] satisfies readonly {
    portfolioId: PortfolioCollectionId;
    number: string;
    route: string;
    eyebrow: string;
    titleLines: readonly string[];
    align: "left" | "right";
    signals: readonly string[];
    enterLabel?: string;
  }[],
  projects: [
    {
      portfolioId: "claude-nexus",
      number: "01",
      eyebrow: "BROWSER WORKSPACE",
      titleLines: ["Claude", "Nexus"],
      align: "right",
      visual: "nexus",
    },
    {
      portfolioId: "ai-application-roadmap",
      number: "02",
      eyebrow: "OPEN KNOWLEDGE",
      titleLines: ["AI Application", "Roadmap"],
      align: "left",
      visual: "roadmap",
    },
    {
      portfolioId: "isometric-contributions-plus",
      number: "03",
      eyebrow: "DEVELOPER VISUALIZATION",
      titleLines: ["Isometric", "Contributions+"],
      align: "right",
      visual: "isometric",
    },
  ] satisfies readonly {
    portfolioId: PortfolioProjectId;
    number: string;
    eyebrow: string;
    titleLines: readonly string[];
    align: "left" | "right";
    visual: "nexus" | "roadmap" | "isometric";
  }[],
  collaborations: [
    {
      portfolioId: "dsh-desktop-contribution",
      number: "01",
      eyebrow: "DESKTOP ENGINEERING",
      titleLines: ["DSH", "Desktop"],
      align: "left",
    },
    {
      portfolioId: "dsh-tui-contribution",
      number: "02",
      eyebrow: "TERMINAL ENGINEERING",
      titleLines: ["dsh", "TUI"],
      align: "right",
    },
    {
      portfolioId: "dsh-web-ui-contribution",
      number: "03",
      eyebrow: "WEB UI ENGINEERING",
      titleLines: ["dsh", "Web UI"],
      align: "left",
    },
  ] satisfies readonly {
    portfolioId: PortfolioProjectId;
    number: string;
    eyebrow: string;
    titleLines: readonly string[];
    align: "left" | "right";
  }[],
  experiences: [
    {
      portfolioId: "ride-to-shaoshan",
      visual: "ride-log",
    },
  ] satisfies readonly {
    portfolioId: PortfolioExperienceId;
    visual: "ride-log";
  }[],
  contact: {
    number: "06",
    eyebrow: "CONTACT",
    title: "LET'S BUILD",
    emphasis: "SOMETHING USEFUL.",
  },
} as const;
