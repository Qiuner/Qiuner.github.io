// Qiuner OS 提供两个 World 共享的可操作电脑界面。
// 它只拥有 DOM、键盘输入和外链打开，不接管 WebGL、相机或 Portal 生命周期。
import {
  portfolio,
  portfolioCollectionEntries,
} from "../../content/portfolio";
import type { PortfolioEntry, PortfolioProject } from "../../content/types";
import { KNOWN_WORLD_IDS, WORLD_NAMING, getWorldUrlParam } from "../worlds.config";

export interface QiunerComputer {
  readonly root: HTMLElement;
  open(source: QiunerComputerSource): void;
  close(): void;
  isOpen(): boolean;
  setActivity(active: boolean): void;
  dispose(): void;
}

export type QiunerComputerSource = "linework" | "studio";

interface QiunerComputerOptions {
  readonly onOpenChange?: (open: boolean) => void;
}

interface AppDefinition {
  readonly id: string;
  readonly label: string;
  readonly icon: string;
  readonly title: string;
  readonly summary: string;
}

const APPS: readonly AppDefinition[] = [
  {
    id: "projects",
    label: "Projects",
    icon: "P",
    title: "Projects in Motion",
    summary: "自己的项目、开源工具和长期实验。",
  },
  {
    id: "opensource",
    label: "Open Source",
    icon: "O",
    title: "参与开源经历",
    summary: "在 DSH 生态中提交 PR、修复问题和补齐工程链路。",
  },
  {
    id: "worlds",
    label: "Worlds",
    icon: "W",
    title: "World Switcher",
    summary: "从电脑里直接选择要进入的世界。",
  },
  {
    id: "terminal",
    label: "Terminal",
    icon: ">",
    title: "qiuner@portfolio",
    summary: "输入 help、projects、opensource、worlds 或 github。",
  },
];

export function createQiunerComputer(options: QiunerComputerOptions = {}): QiunerComputer {
  const root = document.createElement("section");
  root.className = "qiuner-os-root";
  root.hidden = true;
  root.inert = true;
  root.setAttribute("aria-label", "Qiuner OS 电脑界面");
  root.innerHTML = `
    <div class="qiuner-os-monitor" role="dialog" aria-modal="true" aria-labelledby="qiuner-os-title">
      <main class="qiuner-os-desktop">
        <div class="qiuner-os-wallpaper" aria-hidden="true"></div>
        <header class="qiuner-os-desktop-head">
          <p data-os-source></p>
          <button type="button" class="qiuner-os-close" data-os-close aria-label="关闭电脑界面">×</button>
        </header>
        <nav class="qiuner-os-icons" data-os-dock aria-label="电脑桌面应用"></nav>
        <section class="qiuner-os-window" aria-live="polite">
          <div class="qiuner-os-window-head">
            <span class="qiuner-os-window-app" data-os-window-icon></span>
            <div>
              <span id="qiuner-os-title" data-os-window-title></span>
              <small data-os-window-summary></small>
            </div>
            <div class="qiuner-os-window-actions" aria-hidden="true"><span></span><span></span><span></span></div>
          </div>
          <div class="qiuner-os-window-body" data-os-window-body></div>
        </section>
        <section class="qiuner-os-start-menu" data-os-start-menu hidden inert>
          <div class="qiuner-os-start-head">
            <b>Qiuner</b>
            <span>AI Builder</span>
          </div>
          <div class="qiuner-os-start-search">Search projects, worlds, GitHub</div>
          <div class="qiuner-os-start-grid" data-os-start-grid></div>
          <button type="button" data-os-start-github>Open GitHub</button>
        </section>
        <footer class="qiuner-os-taskbar">
          <div class="qiuner-os-taskbar-center">
            <button type="button" class="qiuner-os-start-button" data-os-start aria-label="打开开始菜单">
              <span></span>
            </button>
            <div data-os-tasks></div>
          </div>
          <time data-os-clock></time>
        </footer>
      </main>
    </div>
  `;

  const source = root.querySelector<HTMLElement>("[data-os-source]")!;
  const closeButton = root.querySelector<HTMLButtonElement>("[data-os-close]")!;
  const dock = root.querySelector<HTMLElement>("[data-os-dock]")!;
  const startButton = root.querySelector<HTMLButtonElement>("[data-os-start]")!;
  const startMenu = root.querySelector<HTMLElement>("[data-os-start-menu]")!;
  const startGrid = root.querySelector<HTMLElement>("[data-os-start-grid]")!;
  const githubButton = root.querySelector<HTMLButtonElement>("[data-os-start-github]")!;
  const tasks = root.querySelector<HTMLElement>("[data-os-tasks]")!;
  const clock = root.querySelector<HTMLTimeElement>("[data-os-clock]")!;
  const windowIcon = root.querySelector<HTMLElement>("[data-os-window-icon]")!;
  const windowTitle = root.querySelector<HTMLElement>("[data-os-window-title]")!;
  const windowSummary = root.querySelector<HTMLElement>("[data-os-window-summary]")!;
  const body = root.querySelector<HTMLElement>("[data-os-window-body]")!;
  const buttons = new Map<string, HTMLButtonElement>();
  const taskButtons = new Map<string, HTMLButtonElement>();
  let active = true;
  let opened = false;
  let returnFocus: HTMLElement | null = null;
  let clockTimer: number | null = null;

  const setStartMenu = (open: boolean): void => {
    startMenu.hidden = !open;
    startMenu.inert = !open;
    startButton.setAttribute("aria-pressed", String(open));
  };

  const syncClock = (): void => {
    const now = new Date();
    clock.dateTime = now.toISOString();
    clock.textContent = now.toLocaleTimeString("zh-CN", {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const startClock = (): void => {
    syncClock();
    if (clockTimer !== null) window.clearInterval(clockTimer);
    clockTimer = window.setInterval(syncClock, 1000 * 30);
  };

  const stopClock = (): void => {
    if (clockTimer === null) return;
    window.clearInterval(clockTimer);
    clockTimer = null;
  };

  const renderApp = (appId: string): void => {
    const app = APPS.find((item) => item.id === appId) ?? APPS[0]!;
    setStartMenu(false);
    windowIcon.textContent = app.icon;
    windowTitle.textContent = app.title;
    windowSummary.textContent = app.summary;
    buttons.forEach((button, id) => button.setAttribute("aria-pressed", String(id === app.id)));
    taskButtons.forEach((button, id) => button.setAttribute("aria-pressed", String(id === app.id)));
    body.replaceChildren();
    if (app.id === "projects") renderEntries(body, portfolioCollectionEntries("open-source"));
    if (app.id === "opensource") renderEntries(body, portfolioCollectionEntries("internship"));
    if (app.id === "worlds") renderWorlds(body);
    if (app.id === "terminal") renderTerminal(body);
  };

  APPS.forEach((app) => {
    const button = document.createElement("button");
    button.type = "button";
    button.setAttribute("aria-pressed", "false");
    button.innerHTML = `<span data-app="${app.id}">${app.icon}</span><b>${app.label}</b>`;
    button.addEventListener("click", () => renderApp(app.id));
    dock.append(button);
    buttons.set(app.id, button);

    const startItem = document.createElement("button");
    startItem.type = "button";
    startItem.innerHTML = `<span data-app="${app.id}">${app.icon}</span><b>${app.label}</b><small>${app.summary}</small>`;
    startItem.addEventListener("click", () => renderApp(app.id));
    startGrid.append(startItem);

    const taskButton = document.createElement("button");
    taskButton.type = "button";
    taskButton.setAttribute("aria-pressed", "false");
    taskButton.innerHTML = `<span data-app="${app.id}">${app.icon}</span><b>${app.label}</b>`;
    taskButton.addEventListener("click", () => renderApp(app.id));
    tasks.append(taskButton);
    taskButtons.set(app.id, taskButton);
  });

  const close = (): void => {
    if (!opened) return;
    opened = false;
    root.hidden = true;
    root.inert = true;
    setStartMenu(false);
    stopClock();
    options.onOpenChange?.(false);
    const focusTarget = returnFocus;
    returnFocus = null;
    queueMicrotask(() => focusTarget?.focus());
  };

  closeButton.addEventListener("click", close);
  startButton.addEventListener("click", () => setStartMenu(startMenu.hasAttribute("hidden")));
  githubButton.addEventListener("click", () => {
    window.open(
      portfolio.person.links.find((link) => link.id === "github")?.href ?? "https://github.com/Qiuner",
      "_blank",
      "noreferrer",
    );
  });
  root.addEventListener("pointerdown", (event) => {
    if (startMenu.hidden) return;
    const target = event.target;
    if (!(target instanceof Node)) return;
    if (startMenu.contains(target) || startButton.contains(target)) return;
    setStartMenu(false);
  });
  root.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      event.preventDefault();
      close();
    }
  });

  return {
    root,
    open(openSource) {
      if (!active) return;
      returnFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      source.textContent = openSource === "studio" ? "QIUNER'S ROOM / LAPTOP" : "LINEWORK WORLD / MONITOR";
      opened = true;
      root.hidden = false;
      root.inert = false;
      startClock();
      options.onOpenChange?.(true);
      renderApp(openSource === "studio" ? "projects" : "terminal");
      queueMicrotask(() => buttons.get(openSource === "studio" ? "projects" : "terminal")?.focus());
    },
    close,
    isOpen: () => opened,
    setActivity(nextActive) {
      active = nextActive;
      if (!active) close();
    },
    dispose() {
      stopClock();
      root.remove();
    },
  };
}

function renderEntries(parent: HTMLElement, entries: readonly PortfolioEntry[]): void {
  const list = document.createElement("div");
  list.className = "qiuner-os-card-grid";
  list.replaceChildren(...entries.map((entry) => createEntryCard(entry)));
  parent.append(list);
}

function createEntryCard(entry: PortfolioEntry): HTMLElement {
  const card = document.createElement("article");
  card.className = "qiuner-os-card";
  const media = entry.kind === "project" ? entry.media[0] : entry.media[0];
  if (media) {
    const image = document.createElement("img");
    image.src = media.src;
    image.alt = media.alt;
    image.loading = "lazy";
    card.append(image);
  }
  const title = document.createElement("h3");
  title.textContent = entry.title;
  const summary = document.createElement("p");
  summary.textContent = entry.summary;
  const tags = document.createElement("div");
  tags.className = "qiuner-os-tags";
  tags.replaceChildren(...entry.tags.slice(0, 4).map((tag) => {
    const item = document.createElement("span");
    item.textContent = tag;
    return item;
  }));
  card.append(title, summary, tags);
  if (entry.kind === "project") card.append(createLinkRow(entry));
  return card;
}

function createLinkRow(project: PortfolioProject): HTMLElement {
  const row = document.createElement("div");
  row.className = "qiuner-os-links";
  row.replaceChildren(...project.links.slice(0, 2).map((link) => {
    const anchor = document.createElement("a");
    anchor.href = link.href;
    anchor.target = "_blank";
    anchor.rel = "noreferrer";
    anchor.textContent = link.label;
    return anchor;
  }));
  return row;
}

function renderWorlds(parent: HTMLElement): void {
  const list = document.createElement("div");
  list.className = "qiuner-os-worlds";
  list.replaceChildren(...KNOWN_WORLD_IDS.map((id) => {
    const world = WORLD_NAMING[id];
    const anchor = document.createElement("a");
    anchor.href = `${window.location.pathname}?world=${getWorldUrlParam(id)}`;
    anchor.innerHTML = `<b>${world.chineseTitle}</b><span>${world.englishTitle}</span>`;
    return anchor;
  }));
  parent.append(list);
}

function renderTerminal(parent: HTMLElement): void {
  const terminal = document.createElement("form");
  terminal.className = "qiuner-os-terminal";
  terminal.innerHTML = `
    <output data-os-terminal-output></output>
    <label>
      <span>qiuner@portfolio:~$</span>
      <input data-os-terminal-input autocomplete="off" spellcheck="false" value="help" />
    </label>
  `;
  const output = terminal.querySelector<HTMLOutputElement>("[data-os-terminal-output]")!;
  const input = terminal.querySelector<HTMLInputElement>("[data-os-terminal-input]")!;
  const write = (line: string): void => {
    output.textContent = `${output.textContent}${line}\n`;
    output.scrollTop = output.scrollHeight;
  };
  const run = (rawCommand: string): void => {
    const command = rawCommand.trim().toLowerCase();
    write(`$ ${rawCommand.trim() || "help"}`);
    if (!command || command === "help") {
      write("commands: projects, opensource, worlds, github, stars, clear");
    } else if (command === "projects") {
      portfolioCollectionEntries("open-source").forEach((entry) => write(`- ${entry.title}: ${entry.summary}`));
    } else if (command === "opensource") {
      portfolioCollectionEntries("internship").forEach((entry) => write(`- ${entry.title}: ${entry.summary}`));
    } else if (command === "worlds") {
      KNOWN_WORLD_IDS.forEach((id) => write(`- ${WORLD_NAMING[id].chineseTitle} / ${getWorldUrlParam(id)}`));
    } else if (command === "github") {
      write(portfolio.person.links.find((link) => link.id === "github")?.href ?? "https://github.com/Qiuner");
    } else if (command === "stars") {
      const stars = portfolio.person.githubStarSources.reduce((total, item) => total + item.stars, 0);
      write(`tracked stars: ${stars}`);
    } else if (command === "clear") {
      output.textContent = "";
    } else {
      write(`unknown command: ${rawCommand}`);
    }
  };
  terminal.addEventListener("submit", (event) => {
    event.preventDefault();
    run(input.value);
    input.value = "";
  });
  parent.append(terminal);
  run("help");
  queueMicrotask(() => input.focus());
}
