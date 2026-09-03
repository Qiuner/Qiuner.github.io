// 跨世界覆盖合同验证每个 Portfolio Entry 都被五个 World 投影或明确省略。
// 测试只读取 Binding 数据，不加载 renderer、DOM 场景或 World Session。
import { describe, expect, it } from "vitest";
import { portfolioExperienceById } from "../../src/content/portfolio";
import { createArchipelagoIslandSources } from "../../src/worlds/archipelago/binding";
import { assertWorldBindingCoverage } from "../../src/worlds/binding-coverage";
import {
  createWorldBindingCoverages,
  portfolioEntryIds,
} from "../../src/worlds/binding-coverage.config";
import { createJianghuBinding } from "../../src/worlds/jianghu/binding";
import { JIANGHU_PORTAL_AGENT_ID } from "../../src/worlds/jianghu/jianghu-agents.config";
import { KNOWN_WORLD_IDS } from "../../src/worlds/worlds.config";

describe("Portfolio cross-world coverage", () => {
  it("covers every Entry in every World", () => {
    expect(() =>
      assertWorldBindingCoverage(
        portfolioEntryIds,
        KNOWN_WORLD_IDS,
        createWorldBindingCoverages(),
      ),
    ).not.toThrow();
  });

  it("projects the complete ride as one published Archipelago island", () => {
    const island = createArchipelagoIslandSources().find(
      (item) => item.entryId === "ride-to-shaoshan",
    );
    const experience = portfolioExperienceById("ride-to-shaoshan");

    expect(island).toMatchObject({
      id: "ride-to-shaoshan",
      name: "韶山远行岛",
      kind: "experience",
      published: true,
    });
    expect(island?.photos).toHaveLength(experience.media.length);
  });

  it("keeps one guide and creates one Jianghu narrator per Entry", () => {
    const binding = createJianghuBinding();
    const guide = binding.agents.filter(
      (agent) => agent.id === JIANGHU_PORTAL_AGENT_ID,
    );
    const narrators = binding.agents.filter((agent) => agent.entryId);

    expect(guide).toHaveLength(1);
    expect(narrators).toHaveLength(portfolioEntryIds.length);
    expect(narrators.map((agent) => agent.entryId)).toEqual(portfolioEntryIds);
  });
});
