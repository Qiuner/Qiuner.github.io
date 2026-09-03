// Archipelago World Binding：把 Portfolio Project 与 Experience 映射成岛屿。
// 主题、排序和视觉角色属于这里，内容语义仍由 Content Kernel 拥有。
import {
  portfolio,
  portfolioEntryById,
  portfolioEntries,
  type PortfolioEntryId,
} from "../../content/portfolio";

export type ArchipelagoTheme = "forest" | "volcano" | "snow" | "kame";

export interface ArchipelagoIslandSource {
  id: string;
  entryId: PortfolioEntryId;
  kind: "project" | "experience";
  published: true;
  name: string;
  builder: string;
  description: string;
  theme: ArchipelagoTheme;
  projects: {
    id: string;
    name: string;
    url: string;
    cover?: string;
  }[];
  photos: {
    id: string;
    url: string;
    caption?: string;
    alt: string;
  }[];
}

interface ArchipelagoBindingEntry {
  entryId: PortfolioEntryId;
  name?: string;
  theme: ArchipelagoTheme;
}

const BINDING_OVERRIDES: Partial<
  Record<PortfolioEntryId, Pick<ArchipelagoBindingEntry, "name" | "theme">>
> = {
  "claude-nexus": { theme: "volcano" },
  "ai-application-roadmap": { theme: "forest" },
  "isometric-contributions-plus": { theme: "snow" },
  "ride-to-shaoshan": { name: "韶山远行岛", theme: "kame" },
};

const THEMES: readonly ArchipelagoTheme[] = ["forest", "volcano", "snow", "kame"];

function defaultTheme(entryId: PortfolioEntryId): ArchipelagoTheme {
  let hash = 0;
  for (const char of entryId) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return THEMES[hash % THEMES.length];
}

export const archipelagoBinding: readonly ArchipelagoBindingEntry[] =
  portfolioEntries().map((entry) => ({
    entryId: entry.id,
    name: BINDING_OVERRIDES[entry.id]?.name,
    theme: BINDING_OVERRIDES[entry.id]?.theme ?? defaultTheme(entry.id),
  }));

export function createArchipelagoIslandSources(): ArchipelagoIslandSource[] {
  const seen = new Set<string>();

  return archipelagoBinding.map((binding) => {
    if (seen.has(binding.entryId)) {
      throw new Error(`Duplicate Archipelago binding: ${binding.entryId}`);
    }
    seen.add(binding.entryId);

    const entry = portfolioEntryById(binding.entryId);
    const cover = entry.media.find((media) => media.role === "cover");

    if (entry.kind === "project" && entry.links.length === 0) {
      throw new Error(
        `Archipelago project has no navigable link: ${entry.id}`,
      );
    }

    return {
      id: entry.id,
      entryId: entry.id,
      kind: entry.kind,
      published: true,
      name: binding.name ?? entry.title,
      builder: portfolio.person.name,
      description: entry.description,
      theme: binding.theme,
      projects: entry.kind === "project"
        ? entry.links.map((link) => ({
            id: `${entry.id}-${link.id}`,
            name: link.label,
            url: link.href,
            cover: cover?.src,
          }))
        : [],
      photos: entry.media.map((media) => ({
        id: media.id,
        url: media.src,
        caption: media.caption,
        alt: media.alt,
      })),
    };
  });
}
