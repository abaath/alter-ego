export type EvolutionStage = 1 | 2 | 3 | 4

/** Avatar stage from level: 1 (levels 1-4), 2 (5-9), 3 (10-14), 4 (15+). Invalid input gives 1. */
export function evolutionStage(level: number): EvolutionStage {
  if (!Number.isFinite(level)) return 1
  if (level >= 15) return 4
  if (level >= 10) return 3
  if (level >= 5) return 2
  return 1
}
