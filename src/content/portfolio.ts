export interface PortfolioLink {
  label: string;
  href: string;
}

export interface PortfolioMetric {
  label: string;
  value: string;
  capturedAt?: string;
}

export interface FeaturedChapter {
  kind: "featured";
  id: string;
  route: string;
  number: string;
  eyebrow: string;
  titleLines: string[];
  lead: string;
  description: string;
  metrics: PortfolioMetric[];
  links: PortfolioLink[];
  align: "left" | "right";
}

export interface WorkChapter {
  kind: "work";
  id: string;
  route: string;
  number: string;
  eyebrow: string;
  titleLines: string[];
  description: string;
  works: Array<{
    id: string;
    name: string;
    detail: string;
    href: string;
  }>;
  allWorkHref: string;
  align: "left" | "right";
}

export interface AboutChapter {
  kind: "about";
  id: string;
  route: string;
  number: string;
  eyebrow: string;
  titleLines: string[];
  lead: string;
  description: string;
  capabilities: string[];
  align: "left" | "right";
}

export type PortfolioChapter =
  | FeaturedChapter
  | WorkChapter
  | AboutChapter;

export const portfolio = {
  metadata: {
    title: "Qiuner | AI Builder",
    description:
      "Qiuner 的 3D 个人作品集。AI 产品构建者、开源开发者，持续把新的技术变成真正可用的产品。",
    ogDescription: "A real-time 3D portfolio for open-source AI products.",
  },
  person: {
    id: "qiuner",
    name: "QIUNER",
    shortName: "Q",
    location: "FUZHOU, CN",
    summary: "我是 Qiu，一名来自福州的开发者。",
    description:
      "喜欢 AI、编程、游戏，也喜欢那些刚刚开始改变工作方式的新事物。我的工作横跨产品思考、前端交互和工程实现。",
  },
  navigation: [
    { id: "nexus", label: "WORK" },
    { id: "about", label: "ABOUT" },
    { id: "contact", label: "CONTACT" },
  ],
  routes: [
    { id: "origin", number: "01", label: "ORIGIN" },
    { id: "nexus", number: "02", label: "NEXUS" },
    { id: "roadmap", number: "03", label: "MAP" },
    { id: "experiments", number: "04", label: "LAB" },
    { id: "about", number: "05", label: "ABOUT" },
  ],
  hero: {
    id: "origin",
    number: "01",
    eyebrow: "AI PRODUCT BUILDER",
    line: "把 AI 从聊天框带进",
    emphasis: "真实工作流。",
    since: "OPEN SOURCE SINCE 2023",
    signals: ["AI", "CODE", "PRODUCT", "OPEN SOURCE"],
  },
  chapters: [
    {
      kind: "featured",
      id: "nexus",
      route: "NEXUS",
      number: "02",
      eyebrow: "FEATURED PRODUCT",
      titleLines: ["Claude", "Nexus"],
      lead: "Claude.ai 的一体化增强套件。",
      description:
        "文件夹、对话时间轴、提示词库与聊天导出，被重新组织成一个更顺手的浏览器工作空间。",
      metrics: [
        { label: "STARS", value: "511", capturedAt: "2026-08-01" },
        { label: "FORKS", value: "9", capturedAt: "2026-08-01" },
        { label: "STATUS", value: "LIVE" },
      ],
      links: [
        {
          label: "VIEW PRODUCT ↗",
          href: "https://qiuner.github.io/claude-nexus/",
        },
        {
          label: "SOURCE ↗",
          href: "https://github.com/Qiuner/claude-nexus",
        },
      ],
      align: "right",
    },
    {
      kind: "featured",
      id: "roadmap",
      route: "MAP",
      number: "03",
      eyebrow: "OPEN KNOWLEDGE",
      titleLines: ["AI Application", "Roadmap"],
      lead: "一张双语的 AI 应用工程演进地图。",
      description:
        "从 Function Calling、MCP 到 Skills 与 Multi-agent，记录真正改变工程实践的关键节点。",
      metrics: [
        { label: "STARS", value: "277", capturedAt: "2026-08-01" },
        { label: "LANGUAGES", value: "02" },
        { label: "MODEL", value: "OPEN" },
      ],
      links: [
        {
          label: "ENTER MAP ↗",
          href: "https://qiuner.github.io/ai-application-roadmap/zh/",
        },
        {
          label: "SOURCE ↗",
          href: "https://github.com/Qiuner/ai-application-roadmap",
        },
      ],
      align: "left",
    },
    {
      kind: "work",
      id: "experiments",
      route: "LAB",
      number: "04",
      eyebrow: "EXPERIMENTAL LAB",
      titleLines: ["Ideas in", "motion."],
      description:
        "我喜欢把一个具体的不顺手，做成可安装、可验证、可继续生长的工具。",
      works: [
        {
          id: "01",
          name: "ChatGPT Voyager",
          detail: "Conversation navigation ↗",
          href: "https://github.com/Qiuner/chatgpt-voyager",
        },
        {
          id: "02",
          name: "Isometric Contributions+",
          detail: "3D contribution graph ↗",
          href: "https://github.com/Qiuner/isometric-contributions-plus",
        },
        {
          id: "03",
          name: "Web Security Skills",
          detail: "AI-facing review skills ↗",
          href: "https://github.com/Qiuner/web-security-skills",
        },
      ],
      allWorkHref: "https://github.com/Qiuner?tab=repositories",
      align: "right",
    },
    {
      kind: "about",
      id: "about",
      route: "ABOUT",
      number: "05",
      eyebrow: "HUMAN BEHIND THE SCREEN",
      titleLines: ["Curious by", "default."],
      lead: "我是 Qiu，一名来自福州的开发者。",
      description:
        "喜欢 AI、编程、游戏，也喜欢那些刚刚开始改变工作方式的新事物。我的工作横跨产品思考、前端交互和工程实现。",
      capabilities: ["AI PRODUCT", "WEB ENGINEERING", "OPEN SOURCE"],
      align: "left",
    },
  ] satisfies PortfolioChapter[],
  contact: {
    number: "06",
    eyebrow: "CONTACT",
    title: "LET'S BUILD",
    emphasis: "SOMETHING USEFUL.",
    links: [
      { label: "GITHUB", href: "https://github.com/Qiuner" },
      { label: "CSDN BLOG", href: "https://blog.csdn.net/qq_61654952" },
    ],
  },
} as const;
