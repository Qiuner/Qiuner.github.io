// 跨世界覆盖模块只校验 Portfolio Entry 是否得到投影或被明确省略。
// 它不创建场景对象，也不进入 Runtime、World Session 或帧循环。
import type { PortfolioEntryId } from "../content/portfolio";
import type { KnownWorldId } from "./worlds.config";

export interface WorldEntryProjectionRef {
  readonly entryId: PortfolioEntryId;
  readonly role: string;
}

export interface WorldEntryOmission {
  readonly entryId: PortfolioEntryId;
  readonly reason: string;
}

export interface WorldBindingCoverage {
  readonly worldId: KnownWorldId;
  readonly projections: readonly WorldEntryProjectionRef[];
  readonly omissions: readonly WorldEntryOmission[];
}

export function assertWorldBindingCoverage(
  entryIds: readonly PortfolioEntryId[],
  worldIds: readonly KnownWorldId[],
  bindings: readonly WorldBindingCoverage[],
): void {
  const expectedEntries = new Set<string>(entryIds);
  const expectedWorlds = new Set<string>(worldIds);
  const seenWorlds = new Set<string>();

  for (const binding of bindings) {
    if (!expectedWorlds.has(binding.worldId)) {
      throw new Error(`Unknown World Binding coverage: ${binding.worldId}`);
    }
    if (seenWorlds.has(binding.worldId)) {
      throw new Error(`Duplicate World Binding coverage: ${binding.worldId}`);
    }
    seenWorlds.add(binding.worldId);

    const covered = new Set<string>();
    for (const projection of binding.projections) {
      if (!expectedEntries.has(projection.entryId)) {
        throw new Error(
          `${binding.worldId} projects unknown Portfolio Entry: ${projection.entryId}`,
        );
      }
      if (covered.has(projection.entryId)) {
        throw new Error(
          `${binding.worldId} covers Portfolio Entry more than once: ${projection.entryId}`,
        );
      }
      covered.add(projection.entryId);
    }

    for (const omission of binding.omissions) {
      if (!expectedEntries.has(omission.entryId)) {
        throw new Error(
          `${binding.worldId} omits unknown Portfolio Entry: ${omission.entryId}`,
        );
      }
      if (!omission.reason.trim()) {
        throw new Error(
          `${binding.worldId} omits Portfolio Entry without reason: ${omission.entryId}`,
        );
      }
      if (covered.has(omission.entryId)) {
        throw new Error(
          `${binding.worldId} both projects and omits Portfolio Entry: ${omission.entryId}`,
        );
      }
      covered.add(omission.entryId);
    }

    for (const entryId of expectedEntries) {
      if (!covered.has(entryId)) {
        throw new Error(
          `${binding.worldId} has no projection or omission for Portfolio Entry: ${entryId}`,
        );
      }
    }
  }

  for (const worldId of expectedWorlds) {
    if (!seenWorlds.has(worldId)) {
      throw new Error(`World has no Binding coverage: ${worldId}`);
    }
  }
}
