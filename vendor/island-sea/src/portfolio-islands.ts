import { createArchipelagoIslandSources } from '../../../src/worlds/archipelago/binding'
import { layoutIslandWorld, type IslandDef } from './data/islands'

// The copied island implementation now consumes the Portfolio through the
// Archipelago World Binding. Its original geometry and sailing code stay intact.
export function loadPortfolioIslands(): IslandDef[] {
  return layoutIslandWorld(createArchipelagoIslandSources())
}
