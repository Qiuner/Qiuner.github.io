import type { WorldRegistry } from "../runtime/contracts";
import { archipelagoManifest } from "./archipelago/manifest";
import { cosmicManifest } from "./cosmic/manifest";

export const worldRegistry = {
  cosmic: {
    manifest: cosmicManifest,
    load: async () => (await import("./cosmic")).cosmicWorld,
  },
  archipelago: {
    manifest: archipelagoManifest,
    load: async () => (await import("./archipelago")).archipelagoWorld,
  },
} satisfies WorldRegistry;
