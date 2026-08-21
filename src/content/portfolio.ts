// Portfolio 内容内核：只保存个人资料的语义、链接和媒体引用。
// 世界坐标、相机路径、视觉角色和布局都必须放在各 World Binding 中。
import type {
  PortfolioCollection,
  PortfolioPerson,
  PortfolioProject,
} from "./types";

export const portfolio = {
  metadata: {
    title: "Qiuner | AI Builder",
    description:
      "Qiuner 的 3D 个人作品集。沿着个人项目、开源协作、生活与实验四条路径，进入每一组经历的内部。",
    ogDescription:
      "A spatial portfolio of open-source work, experience, life and selected projects.",
  },
  person: {
    id: "qiuner",
    name: "QIUNER",
    shortName: "Q",
    location: "FUZHOU, CN",
    summary: "我是 Qiu，一名来自福州、专注 AI 产品与开源工具的开发者。",
    description:
      "持续构建浏览器工具、AI 工程知识与沉浸式 Web 体验，也参与跨项目、跨平台的开源协作。",
    interests: ["AI 产品", "开源工程", "交互体验"],
    portrait: {
      id: "qiuner-avatar",
      role: "portrait",
      src: "/assets/avatar.webp",
      alt: "Qiuner 的个人头像",
      caption: "Qiuner",
    },
    links: [
      {
        id: "github",
        label: "GITHUB",
        href: "https://github.com/Qiuner",
      },
      {
        id: "csdn",
        label: "CSDN BLOG",
        href: "https://blog.csdn.net/qq_61654952",
      },
    ],
  } satisfies PortfolioPerson,
  collections: [
    {
      id: "open-source",
      title: "Open Source Systems",
      summary: "三个持续生长的开源项目。",
      description:
        "从浏览器增强到 AI 工程知识，把具体的不顺手做成真正可以被使用的工具。",
      entryIds: [
        "claude-nexus",
        "ai-application-roadmap",
        "isometric-contributions-plus",
      ],
      media: [],
    },
    {
      id: "internship",
      title: "Open Source Collaboration",
      summary: "在 DSH 生态的三个社区项目中持续协作。",
      description:
        "围绕桌面生命周期、Windows 与 TTY 输入、插件安装、跨平台构建和 Web UI 状态一致性，把问题定位、实现、测试与文档一起交付。",
      entryIds: ["dsh-ecosystem-engineering"],
      media: [],
    },
    {
      id: "life",
      title: "Ride to Shaoshan",
      summary: "从福建闽侯骑到湖南长沙韶山。",
      description:
        "爆胎、补胎、露营、沿闽江前进、把车推进酒店，也把一次长途骑行变成屏幕之外的个人注脚。",
      entryIds: [],
      media: [
        {
          id: "ride-01-flat-tire-tools",
          role: "gallery",
          src: "/assets/cycling/ride-01-flat-tire-tools.webp",
          alt: "骑行第一天爆胎后摆在地上的补胎工具",
          caption: "第一天爆胎，第一次自己找工具补胎。",
        },
        {
          id: "ride-02-flat-tire-repair",
          role: "gallery",
          src: "/assets/cycling/ride-02-flat-tire-repair.webp",
          alt: "长途骑行途中修补自行车轮胎",
          caption: "把停在路边的问题，变成继续出发的办法。",
        },
        {
          id: "ride-03-tankou-camp",
          role: "gallery",
          src: "/assets/cycling/ride-03-tankou-camp.webp",
          alt: "福建闽清谭口村的露营与野炊",
          caption: "抵达谭口村，露营、煮饭，也采到一些野果。",
        },
        {
          id: "ride-04-shuikou-bike",
          role: "gallery",
          src: "/assets/cycling/ride-04-shuikou-bike.webp",
          alt: "水口镇路边停放的长途骑行自行车",
          caption: "骑到水口镇，在公路边给车和旅程留一张照片。",
        },
        {
          id: "ride-05-shuikou-town",
          role: "gallery",
          src: "/assets/cycling/ride-05-shuikou-town.webp",
          alt: "水口镇沿公路展开的街道与建筑",
          caption: "沿公路生长的小镇，是货车司机停靠歇息的地方。",
        },
        {
          id: "ride-06-nanping-hotel",
          role: "gallery",
          src: "/assets/cycling/ride-06-nanping-hotel.webp",
          alt: "推进南平酒店房间里的自行车",
          caption: "没有合适的停车处，就把自行车推进酒店房间。",
        },
        {
          id: "ride-07-minjiang-rainbow",
          role: "gallery",
          src: "/assets/cycling/ride-07-minjiang-rainbow.webp",
          alt: "沿闽江骑行途中遇见的彩虹",
          caption: "沿闽江继续向前时，路上出现了一道彩虹。",
        },
      ],
    },
    {
      id: "projects",
      title: "Projects in Motion",
      summary: "开源之外，仍在演化的作品。",
      description:
        "课程、比赛、实验与长期项目，在这里保留过程、结果和继续生长的方向。",
      entryIds: [],
      media: [],
    },
  ] satisfies readonly PortfolioCollection[],
  projects: [
    {
      id: "claude-nexus",
      title: "Claude Nexus",
      summary: "Claude.ai 的一体化增强套件。",
      description:
        "文件夹、对话时间轴、提示词库与聊天导出，被重新组织成一个更顺手的浏览器工作空间。",
      metrics: [
        { label: "STARS", value: "690", capturedAt: "2026-08-20" },
        { label: "FORKS", value: "14", capturedAt: "2026-08-20" },
        { label: "STATUS", value: "LIVE" },
      ],
      links: [
        {
          id: "product",
          label: "VIEW PRODUCT",
          href: "https://qiuner.github.io/claude-nexus/",
        },
        {
          id: "source",
          label: "SOURCE",
          href: "https://github.com/Qiuner/claude-nexus",
        },
      ],
      media: [
        {
          id: "claude-nexus-cover",
          role: "cover",
          src: "/assets/claude-nexus-cover.webp",
          alt: "Claude Nexus 浏览器工作区界面",
          caption: "文件夹、时间轴与提示词库组成的 Claude 工作空间",
        },
      ],
      tags: ["AI", "Browser", "Open Source"],
    },
    {
      id: "ai-application-roadmap",
      title: "AI Application Roadmap",
      summary: "一张双语的 AI 应用工程演进地图。",
      description:
        "从 Function Calling、MCP 到 Skills 与 Multi-agent，记录真正改变工程实践的关键节点。",
      metrics: [
        { label: "STARS", value: "278", capturedAt: "2026-08-20" },
        { label: "FORKS", value: "3", capturedAt: "2026-08-20" },
        { label: "LANGUAGES", value: "02" },
      ],
      links: [
        {
          id: "product",
          label: "ENTER MAP",
          href: "https://qiuner.github.io/ai-application-roadmap/zh/",
        },
        {
          id: "source",
          label: "SOURCE",
          href: "https://github.com/Qiuner/ai-application-roadmap",
        },
      ],
      media: [
        {
          id: "ai-application-roadmap-cover",
          role: "cover",
          src: "/assets/roadmap-cover.webp",
          alt: "AI Application Roadmap 演进地图",
          caption: "AI 应用工程关键节点的双语时间地图",
        },
      ],
      tags: ["AI Engineering", "Knowledge", "Open Source"],
    },
    {
      id: "isometric-contributions-plus",
      title: "Isometric Contributions+",
      summary: "把贡献记录变成可观察的三维地形。",
      description:
        "用等距 3D 视图重新解释开发者贡献图，让时间、密度与持续积累从二维格子中长出来。",
      metrics: [
        { label: "STARS", value: "8", capturedAt: "2026-08-20" },
        { label: "FORKS", value: "2", capturedAt: "2026-08-20" },
        { label: "SPACE", value: "3D" },
      ],
      links: [
        {
          id: "source",
          label: "SOURCE",
          href: "https://github.com/Qiuner/isometric-contributions-plus",
        },
      ],
      media: [
        {
          id: "isometric-contributions-cover",
          role: "cover",
          src: "/assets/isometric-preview.webp",
          alt: "Isometric Contributions+ 三维贡献地形",
          caption: "由 Git 贡献记录生成的等距三维地形",
        },
      ],
      tags: ["Three.js", "Git", "Visualization"],
    },
    {
      id: "dsh-ecosystem-engineering",
      title: "DSH Ecosystem Engineering",
      summary: "为 DSH Desktop、dsh-TUI 与 dsh-web-ui 持续贡献跨平台工程能力。",
      description:
        "从 Windows 与 TTY 输入、会话恢复和终端渲染，到桌面生命周期、诊断证据、插件安装与跨平台构建，在三个社区项目中完成问题定位、实现、回归测试和架构文档。",
      metrics: [
        { label: "MERGED PRS", value: "67", capturedAt: "2026-08-20" },
        { label: "PROJECTS", value: "03", capturedAt: "2026-08-20" },
        { label: "FOCUS", value: "CROSS-PLATFORM" },
      ],
      links: [
        {
          id: "dsh-desktop",
          label: "DSH DESKTOP",
          href: "https://github.com/anywhere-labs/deepseek-harness-desktop",
        },
        {
          id: "dsh-tui",
          label: "DSH TUI",
          href: "https://github.com/ccch1mneyyy/dsh-TUI",
        },
        {
          id: "dsh-web-ui",
          label: "DSH WEB UI",
          href: "https://github.com/zhu1090093659/dsh-web-ui",
        },
      ],
      media: [],
      tags: ["Open Source", "Desktop", "Terminal", "Cross-platform"],
    },
  ] satisfies readonly PortfolioProject[],
} as const;

const projectsById = new Map(
  portfolio.projects.map((project) => [project.id, project]),
);
const collectionsById = new Map(
  portfolio.collections.map((collection) => [collection.id, collection]),
);

export type PortfolioProjectId = (typeof portfolio.projects)[number]["id"];
export type PortfolioCollectionId =
  (typeof portfolio.collections)[number]["id"];
export type PortfolioPersonId = (typeof portfolio.person)["id"];

function validatePortfolio(): void {
  const projectIds = new Set<string>();

  for (const project of portfolio.projects) {
    if (projectIds.has(project.id)) {
      throw new Error(`Duplicate Portfolio Project ID: ${project.id}`);
    }
    projectIds.add(project.id);

    const linkIds = new Set<string>();
    for (const link of project.links) {
      if (linkIds.has(link.id)) {
        throw new Error(
          `Duplicate link ID in Portfolio Project ${project.id}: ${link.id}`,
        );
      }
      linkIds.add(link.id);
    }

    const mediaIds = new Set<string>();
    for (const media of project.media) {
      if (mediaIds.has(media.id)) {
        throw new Error(
          `Duplicate media ID in Portfolio Project ${project.id}: ${media.id}`,
        );
      }
      mediaIds.add(media.id);
    }
  }

  const collectionIds = new Set<string>();
  for (const collection of portfolio.collections) {
    if (collectionIds.has(collection.id)) {
      throw new Error(`Duplicate Portfolio Collection ID: ${collection.id}`);
    }
    collectionIds.add(collection.id);

    for (const entryId of collection.entryIds) {
      if (!projectIds.has(entryId)) {
        throw new Error(
          `Portfolio Collection ${collection.id} references unknown entry: ${entryId}`,
        );
      }
    }

    const mediaIds = new Set<string>();
    for (const media of collection.media) {
      if (mediaIds.has(media.id)) {
        throw new Error(
          `Duplicate media ID in Portfolio Collection ${collection.id}: ${media.id}`,
        );
      }
      mediaIds.add(media.id);
    }
  }
}

validatePortfolio();

export function portfolioProjectById(id: PortfolioProjectId) {
  const project = projectsById.get(id);
  if (!project) throw new Error(`Unknown Portfolio Project: ${id}`);
  return project;
}

export function portfolioCollectionById(id: PortfolioCollectionId) {
  const collection = collectionsById.get(id);
  if (!collection) throw new Error(`Unknown Portfolio Collection: ${id}`);
  return collection;
}

export function portfolioPersonById(id: PortfolioPersonId) {
  if (portfolio.person.id !== id) throw new Error(`Unknown Portfolio Person: ${id}`);
  return portfolio.person;
}
