// 江湖人物行为合同验证讲述者拥有日常活动，并会对靠近的访客作出回应。
// 测试只观察 Binding 与 DOM 状态，不验证具体美术帧或浏览器动画插值。
import { afterEach, describe, expect, it, vi } from "vitest";
import { createJianghuBinding } from "../../src/worlds/jianghu/binding";
import {
  classifyJianghuBehavior,
  createJianghuAgentBehavior,
} from "../../src/worlds/jianghu/jianghu-behaviors";
import {
  JIANGHU_PORTAL_AGENT_ID,
} from "../../src/worlds/jianghu/jianghu-agents.config";
import { JianghuScene } from "../../src/worlds/jianghu/jianghu-scene";

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe("Jianghu narrator behavior", () => {
  it("classifies new Entries by semantic data without Entry-specific config", () => {
    const project = {
      kind: "project",
      id: "future-tool",
      title: "Future Tool",
      summary: "A future project.",
      description: "A future project without Jianghu-specific configuration.",
      metrics: [],
      links: [],
      media: [],
      tags: ["Open Source"],
    } as const;
    const research = { ...project, id: "future-research", tags: ["Research"] } as const;
    const experience = {
      kind: "experience",
      id: "future-journey",
      title: "Future Journey",
      summary: "A future journey.",
      description: "A future experience without Jianghu-specific configuration.",
      moments: [],
      media: [],
      tags: ["Journey"],
    } as const;

    expect(classifyJianghuBehavior(project, [])).toBe("builder");
    expect(classifyJianghuBehavior(research, [])).toBe("researcher");
    expect(classifyJianghuBehavior(project, ["internship"])).toBe("contributor");
    expect(classifyJianghuBehavior(experience, [])).toBe("traveler");
    expect(createJianghuAgentBehavior(project, [], [400, 300])).toMatchObject({
      archetype: "builder",
      idleMode: "work",
    });
    expect(createJianghuAgentBehavior(project, [], [400, 300]).activityAnchors).toHaveLength(2);
  });

  it("gives every Portfolio narrator local activities and keeps social scenes intentional", () => {
    const binding = createJianghuBinding();
    const narrators = binding.agents.filter((agent) => agent.entryId);

    expect(narrators.every((agent) => agent.behavior.activityAnchors.length >= 2)).toBe(true);
    expect(new Set(narrators.map((agent) => agent.behavior.archetype))).toEqual(
      new Set(["builder", "researcher", "contributor", "traveler"]),
    );
    expect(binding.scenes).toHaveLength(3);
    expect(binding.scenes).toContainEqual([
      "entry-dsh-desktop-contribution",
      "entry-dsh-tui-contribution",
      "桌面端的改动，我整理了一份给你。",
    ]);
  });

  it("renders one reusable action prop for every behavior archetype", () => {
    const binding = createJianghuBinding();
    const scene = new JianghuScene("/", undefined, undefined, binding);
    document.body.append(scene.root);

    for (const agent of binding.agents) {
      const element = scene.root.querySelector<HTMLElement>(
        `[data-jianghu-agent="${agent.id}"]`,
      );
      expect(element?.dataset.behaviorArchetype).toBe(agent.behavior.archetype);
      expect(element?.querySelectorAll(".jianghu-action-prop")).toHaveLength(1);
    }
    expect(
      scene.root.querySelector(`[data-behavior-archetype="guide"]`),
    ).not.toBeNull();
    scene.dispose();
  });

  it("turns the nearby guide toward the guest and greets once", () => {
    vi.useFakeTimers();
    const scene = new JianghuScene("/");
    document.body.append(scene.root);
    scene.update(0, 0);

    const guide = scene.root.querySelector<HTMLElement>(
      `[data-jianghu-agent="${JIANGHU_PORTAL_AGENT_ID}"]`,
    );
    const bubble = guide?.querySelector<HTMLElement>(".jianghu-bubble");

    expect(guide?.classList.contains("is-near-guest")).toBe(true);
    expect(bubble?.hidden).toBe(false);
    expect(bubble?.textContent).toContain("下一座世界");
    scene.dispose();
  });

  it("moves one narrator to an activity point and lets them perform there", () => {
    vi.spyOn(Math, "random").mockReturnValue(0);
    const scene = new JianghuScene("/");
    document.body.append(scene.root);
    scene.update(0, 0);
    scene.update(5, 0);

    const narrator = scene.root.querySelector<HTMLElement>(
      '[data-jianghu-agent="entry-claude-nexus"]',
    );
    expect(narrator?.classList.contains("is-walking")).toBe(true);

    scene.update(7.8, 0);
    expect(narrator?.classList.contains("is-walking")).toBe(false);
    expect(narrator?.classList.contains("is-performing")).toBe(true);
    scene.dispose();
  });

  it("advances a manually observed scene on the World frame clock", () => {
    vi.spyOn(Math, "random").mockReturnValue(0);
    const scene = new JianghuScene("/");
    document.body.append(scene.root);
    scene.update(1, 0);
    scene.root
      .querySelector<HTMLButtonElement>("[data-jianghu-handoff]")
      ?.click();

    scene.update(3.8, 0);
    expect(scene.root.querySelectorAll(".jianghu-agent.is-performing")).toHaveLength(1);
    scene.dispose();
  });
});
