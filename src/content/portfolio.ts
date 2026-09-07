// Portfolio 内容内核：只保存个人资料的语义、链接和媒体引用。
// 世界坐标、相机路径、视觉角色和布局都必须放在各 World Binding 中。
import type {
  PortfolioCollection,
  PortfolioEntry,
  PortfolioExperience,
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
    summary: "你好！我是 Qiuner/觉悟空性，喜欢 AI、编程、游戏，也喜欢探索新鲜事物。",
    description:
      "平时会把自己遇到的想法做成小工具、开源项目和可玩的 Web 体验，也持续参与社区项目，把学习和实践留下来。",
    interests: ["AI", "编程", "游戏", "探索新鲜事物"],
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
    githubStarSources: [
      { repo: "Qiuner/claude-nexus", stars: 693, capturedAt: "2026-08-22" },
      {
        repo: "Qiuner/ai-application-roadmap",
        stars: 278,
        capturedAt: "2026-08-22",
      },
      { repo: "Qiuner/chatgpt-voyager", stars: 16, capturedAt: "2026-08-22" },
      { repo: "Qiuner/Qiuner.github.io", stars: 14, capturedAt: "2026-08-22" },
      {
        repo: "Qiuner/isometric-contributions-plus",
        stars: 8,
        capturedAt: "2026-08-22",
      },
      {
        repo: "Qiuner/csdn-automation-bot",
        stars: 6,
        capturedAt: "2026-08-22",
      },
      {
        repo: "Qiuner/hmall-springcloud-study",
        stars: 5,
        capturedAt: "2026-08-22",
      },
      {
        repo: "Qiuner/books-manage-system",
        stars: 2,
        capturedAt: "2026-08-22",
      },
      { repo: "Qiuner/Qiuner", stars: 1, capturedAt: "2026-08-22" },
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
      title: "参与开源经历",
      summary: "在 DSH 生态的三个社区项目中持续协作。",
      description:
        "不只介绍自己的项目，也把参与别人的开源项目、提交 PR、修复问题和补齐工程链路的经历单独展开。",
      entryIds: [
        "dsh-desktop-contribution",
        "dsh-tui-contribution",
        "dsh-web-ui-contribution",
      ],
      media: [],
    },
    {
      id: "life",
      title: "Ride to Shaoshan",
      summary: "从福建闽侯骑到湖南长沙韶山。",
      description:
        "爆胎、补胎、露营、沿闽江前进、把车推进酒店，也把一次长途骑行变成屏幕之外的个人注脚。",
      entryIds: ["ride-to-shaoshan"],
      media: [],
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
  experiences: [
    {
      kind: "experience",
      id: "ride-to-shaoshan",
      title: "Ride to Shaoshan",
      summary: "从福建闽侯骑到湖南长沙韶山。",
      description:
        "爆胎、补胎、露营、沿闽江前进、把车推进酒店，也把一次长途骑行变成屏幕之外的个人注脚。",
      moments: [
        {
          id: "ride-04-shuikou-bike",
          number: "01",
          eyebrow: "RIDE LOG",
          title: "水口镇的第一张车照",
          summary: "把整段骑行的入口，先放在最能代表路感的一张图上。",
          description:
            "这张图对应你在水口镇拍车与江湖照片的时刻，也适合当成进入骑行章节后的第一幕。",
        },
        {
          id: "ride-01-flat-tire-tools",
          number: "02",
          eyebrow: "DAY 01",
          title: "第一次自己补胎",
          summary: "爆胎把旅程按停，也把补胎这件事变成了第一课。",
          description:
            "这两张图放在一起看，刚好能把“车坏了”到“自己修好”的过程说完整。",
        },
        {
          id: "ride-02-flat-tire-repair",
          number: "03",
          eyebrow: "DAY 01",
          title: "补胎完成后的确认",
          summary: "修车不只是修车，还是一次很具体的自救。",
          description:
            "第二张补胎照片可以作为上一张的延续，强调你是真的把车重新推回了路上。",
        },
        {
          id: "ride-03-tankou-camp",
          number: "04",
          eyebrow: "CAMP",
          title: "谭口村的露营夜",
          summary: "骑行不只是往前，也包括在村子里安顿下来。",
          description:
            "露营、煮饭、采野果这一幕很适合放在中段，让整段经历有一个慢下来的呼吸。",
        },
        {
          id: "ride-05-shuikou-town",
          number: "05",
          eyebrow: "TOWN",
          title: "水口镇的公路与广场",
          summary: "一座建在公路上的小镇，像补给点，也像路上的风景。",
          description:
            "这张可以放在露营之后，讲你继续沿闽江往前时看到的城镇结构和停靠痕迹。",
        },
        {
          id: "ride-06-nanping-hotel",
          number: "06",
          eyebrow: "STAY",
          title: "把车推进酒店",
          summary: "路上不是只有风景，也有临时的住处和现实的安排。",
          description:
            "这张图很适合放在章节后段，作为“今天先到这里”的落点。",
        },
        {
          id: "ride-07-minjiang-rainbow",
          number: "07",
          eyebrow: "RIVER",
          title: "闽江边遇到彩虹",
          summary: "最后用一张带天气变化的照片收尾，旅程会更完整。",
          description:
            "彩虹和水面很适合放成章节结尾，让这次长途骑行有一个带回声的收束。",
        },
      ],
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
      tags: ["Cycling", "Journey", "Life"],
    },
  ] satisfies readonly PortfolioExperience[],
  projects: [
    {
      kind: "project",
      id: "claude-nexus",
      title: "Claude Nexus",
      summary: "在日常使用 Claude 的过程中，发现并实现体验提升的浏览器工具。",
      description:
        "把文件夹、对话时间轴、提示词库与聊天导出放进 Claude.ai，让高频使用时遇到的不顺手变成真正能改善工作流的功能。",
      metrics: [
        { label: "STARS", value: "693", capturedAt: "2026-08-22" },
        { label: "FORKS", value: "14", capturedAt: "2026-08-22" },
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
      kind: "project",
      id: "ai-application-roadmap",
      title: "AI Application Roadmap",
      summary: "记录我对 AI 时代百家争鸣、你方唱罢我登场现象的观察与思考。",
      description:
        "用双语路线图梳理 AI 应用工程的演进，从 Function Calling、MCP 到 Skills 与 Multi-agent，留下技术变化背后的判断。",
      metrics: [
        { label: "STARS", value: "278", capturedAt: "2026-08-22" },
        { label: "FORKS", value: "3", capturedAt: "2026-08-22" },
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
      kind: "project",
      id: "isometric-contributions-plus",
      title: "Isometric Contributions+",
      summary: "把 GitHub 贡献记录变成可以观察的等距三维地形。",
      description:
        "从个人 GitHub 装饰页出发，用 3D 视图重新解释开发者贡献图，让时间、密度与持续积累从二维格子中长出来。",
      metrics: [
        { label: "STARS", value: "8", capturedAt: "2026-08-22" },
        { label: "FORKS", value: "2", capturedAt: "2026-08-22" },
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
      kind: "project",
      id: "dsh-desktop-contribution",
      title: "DSH Desktop",
      summary: "参与 DSH Desktop，在桌面端架构、插件生态与工程稳定性上持续贡献。",
      description:
        "围绕桌面生命周期、插件市场、跨平台构建、诊断证据和 Windows 兼容性提交修复、测试与架构文档，让桌面端问题能被复现、定位和回归。",
      metrics: [
        { label: "MERGED PRS", value: "40", capturedAt: "2026-08-22" },
        { label: "STARS", value: "17.5K", capturedAt: "2026-08-22" },
        { label: "FOCUS", value: "DESKTOP" },
      ],
      links: [
        {
          id: "repo",
          label: "REPOSITORY",
          href: "https://github.com/anywhere-labs/deepseek-harness-desktop",
        },
        {
          id: "latest-pr",
          label: "LATEST MERGED PR",
          href: "https://github.com/anywhere-labs/deepseek-harness-desktop/pull/440",
        },
      ],
      media: [
        {
          id: "dsh-desktop-cover",
          role: "cover",
          src: "https://raw.githubusercontent.com/anywhere-labs/deepseek-harness-desktop/master/assets/desktop-preview.png",
          alt: "DSH Desktop 桌面端界面预览",
          caption: "DeepSeek Harness 的桌面窗口、托盘与插件市场体验",
        },
      ],
      tags: ["Open Source", "Desktop", "Diagnostics", "Cross-platform"],
    },
    {
      kind: "project",
      id: "dsh-tui-contribution",
      title: "dsh-TUI",
      summary: "参与 DSH 生态下的 dsh-TUI，补齐终端输入、渲染和发布链路。",
      description:
        "集中处理 Windows TTY 输入、会话恢复、Ctrl 键行为、流式渲染、发布安装和异常退出等问题，把终端交互推进到更稳定、更可解释。",
      metrics: [
        { label: "MERGED PRS", value: "30", capturedAt: "2026-08-22" },
        { label: "STARS", value: "2.3K", capturedAt: "2026-08-22" },
        { label: "FOCUS", value: "TERMINAL" },
      ],
      links: [
        {
          id: "repo",
          label: "REPOSITORY",
          href: "https://github.com/ccch1mneyyy/dsh-TUI",
        },
        {
          id: "latest-pr",
          label: "LATEST MERGED PR",
          href: "https://github.com/ccch1mneyyy/dsh-TUI/pull/329",
        },
      ],
      media: [
        {
          id: "dsh-tui-cover",
          role: "cover",
          src: "https://raw.githubusercontent.com/ccch1mneyyy/dsh-TUI/main/screenshots/splash.png",
          alt: "dsh-TUI 终端首屏界面",
          caption: "像素鲸鱼顶栏与终端 TUI 首屏",
        },
      ],
      tags: ["Open Source", "Terminal", "Windows", "Input"],
    },
    {
      kind: "project",
      id: "dsh-web-ui-contribution",
      title: "dsh-web-ui",
      summary: "参与 DSH 生态下的 dsh-web-ui，优化 Web UI 的状态一致性与插件体验。",
      description:
        "围绕任务面板、皮肤中心、远程移动端 UI、消息行识别和内容模糊等交互细节提交修复，让 Web UI 在复杂插件生态里保持状态清晰。",
      metrics: [
        { label: "MERGED PRS", value: "09", capturedAt: "2026-08-22" },
        { label: "STARS", value: "5.4K", capturedAt: "2026-08-22" },
        { label: "FOCUS", value: "WEB UI" },
      ],
      links: [
        {
          id: "repo",
          label: "REPOSITORY",
          href: "https://github.com/zhu1090093659/dsh-web-ui",
        },
        {
          id: "latest-pr",
          label: "LATEST MERGED PR",
          href: "https://github.com/zhu1090093659/dsh-web-ui/pull/925",
        },
      ],
      media: [
        {
          id: "dsh-web-ui-cover",
          role: "cover",
          src: "https://raw.githubusercontent.com/zhu1090093659/dsh-web-ui/main/docs/screenshots/13-hero-main.png",
          alt: "DSH Web UI 主界面",
          caption: "任务看板、插件入口与 Web GUI 工作台",
        },
      ],
      tags: ["Open Source", "Web UI", "Plugins", "State"],
    },
  ] satisfies readonly PortfolioProject[],
} as const;

const projectsById = new Map(
  portfolio.projects.map((project) => [project.id, project]),
);
const experiencesById = new Map(
  portfolio.experiences.map((experience) => [experience.id, experience]),
);
const entries = [
  ...portfolio.projects,
  ...portfolio.experiences,
];
const entriesById = new Map<string, PortfolioEntry>(
  entries.map((entry) => [entry.id, entry]),
);
const collectionsById = new Map<string, PortfolioCollection>(
  portfolio.collections.map((collection) => [collection.id, collection]),
);

export type PortfolioProjectId = (typeof portfolio.projects)[number]["id"];
export type PortfolioExperienceId = (typeof portfolio.experiences)[number]["id"];
export type PortfolioEntryId = PortfolioProjectId | PortfolioExperienceId;
export type PortfolioCollectionId =
  (typeof portfolio.collections)[number]["id"];
export type PortfolioPersonId = (typeof portfolio.person)["id"];

function validatePortfolio(): void {
  const projectIds = new Set<string>();
  const entryIds = new Set<string>();

  for (const project of portfolio.projects) {
    if (projectIds.has(project.id)) {
      throw new Error(`Duplicate Portfolio Project ID: ${project.id}`);
    }
    projectIds.add(project.id);
    entryIds.add(project.id);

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

  for (const experience of portfolio.experiences) {
    if (entryIds.has(experience.id)) {
      throw new Error(`Duplicate Portfolio Entry ID: ${experience.id}`);
    }
    entryIds.add(experience.id);

    const mediaIds = new Set<string>();
    for (const media of experience.media) {
      if (mediaIds.has(media.id)) {
        throw new Error(
          `Duplicate media ID in Portfolio Experience ${experience.id}: ${media.id}`,
        );
      }
      mediaIds.add(media.id);
    }

    const momentIds = new Set<string>();
    for (const moment of experience.moments) {
      if (momentIds.has(moment.id)) {
        throw new Error(
          `Duplicate moment ID in Portfolio Experience ${experience.id}: ${moment.id}`,
        );
      }
      if (!mediaIds.has(moment.id)) {
        throw new Error(
          `Portfolio Experience ${experience.id} moment has no matching media: ${moment.id}`,
        );
      }
      momentIds.add(moment.id);
    }
  }

  const collectionIds = new Set<string>();
  for (const collection of portfolio.collections as readonly PortfolioCollection[]) {
    if (collectionIds.has(collection.id)) {
      throw new Error(`Duplicate Portfolio Collection ID: ${collection.id}`);
    }
    collectionIds.add(collection.id);

    for (const entryId of collection.entryIds) {
      if (!entryIds.has(entryId)) {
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

export function portfolioExperienceById(id: PortfolioExperienceId) {
  const experience = experiencesById.get(id);
  if (!experience) throw new Error(`Unknown Portfolio Experience: ${id}`);
  return experience;
}

export function portfolioEntryById(id: PortfolioEntryId): PortfolioEntry {
  const entry = entriesById.get(id);
  if (!entry) throw new Error(`Unknown Portfolio Entry: ${id}`);
  return entry;
}

export function portfolioEntries() {
  return entries;
}

export function portfolioCollectionById(
  id: PortfolioCollectionId,
): PortfolioCollection {
  const collection = collectionsById.get(id);
  if (!collection) throw new Error(`Unknown Portfolio Collection: ${id}`);
  return collection;
}

export function portfolioCollectionEntries(
  id: PortfolioCollectionId,
): readonly PortfolioEntry[] {
  return portfolioCollectionById(id).entryIds.map((entryId) =>
    portfolioEntryById(entryId as PortfolioEntryId),
  );
}

export function portfolioPersonById(id: PortfolioPersonId) {
  if (portfolio.person.id !== id) throw new Error(`Unknown Portfolio Person: ${id}`);
  return portfolio.person;
}
