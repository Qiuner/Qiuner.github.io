// 覆盖配置从五个 World Binding 的真实投影结果汇总，不维护平行的 present 清单。
// 只有明确不呈现的 Portfolio Entry 才由所属 World 提供 omission。
import { portfolioEntries, type PortfolioEntryId } from "../content/portfolio";
import { archipelagoBinding } from "./archipelago/binding";
import { cosmicBinding } from "./cosmic/binding";
import { createJianghuBinding } from "./jianghu/binding";
import { lineworkBinding, lineworkOmissions } from "./linework/binding";
import { studioBinding, studioOmissions } from "./studio/binding";
import type { WorldBindingCoverage } from "./binding-coverage";

const entryIdForExhibit = (
  binding: (typeof lineworkBinding)[number] | (typeof studioBinding)[number],
): PortfolioEntryId =>
  binding.kind === "project" ? binding.portfolioId : binding.entryId;

export function createWorldBindingCoverages(): readonly WorldBindingCoverage[] {
  const jianghu = createJianghuBinding();
  return [
    {
      worldId: "cosmic",
      projections: [
        ...cosmicBinding.projects.map((item) => ({
          entryId: item.portfolioId,
          role: item.visual,
        })),
        ...cosmicBinding.collaborations.map((item) => ({
          entryId: item.portfolioId,
          role: "collaboration-station",
        })),
        ...cosmicBinding.experiences.map((item) => ({
          entryId: item.portfolioId,
          role: item.visual,
        })),
      ],
      omissions: [],
    },
    {
      worldId: "archipelago",
      projections: archipelagoBinding.map((item) => ({
        entryId: item.entryId,
        role: "island",
      })),
      omissions: [],
    },
    {
      worldId: "jianghu",
      projections: jianghu.agents.flatMap((agent) =>
        agent.entryId
          ? [{ entryId: agent.entryId as PortfolioEntryId, role: "storyteller" }]
          : [],
      ),
      omissions: [],
    },
    {
      worldId: "linework",
      projections: lineworkBinding.map((item) => ({
        entryId: entryIdForExhibit(item),
        role: item.id,
      })),
      omissions: lineworkOmissions,
    },
    {
      worldId: "studio",
      projections: studioBinding.map((item) => ({
        entryId: entryIdForExhibit(item),
        role: item.id,
      })),
      omissions: studioOmissions,
    },
  ];
}

export const portfolioEntryIds = portfolioEntries().map((entry) => entry.id);
