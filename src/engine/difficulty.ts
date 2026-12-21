import type { CandidateName } from './index.ts'

// The exhaustive replay test verifies these counts. No search runs on the player's device.
export const totalRoutes = 15 * 10 * 6 * 3 * 1
export const winningRoutes = {
  Elena: 331,
  Lorenzo: 166,
  Beatrice: 537,
  Marco: 80,
  Agnese: 260,
  Vittore: 85,
  Sofia: 702,
} as const satisfies Record<CandidateName, number>

// Each step halves the share of nomination sequences needed for the previous tier.
export function difficulty(name: CandidateName) {
  const wins = winningRoutes[name]
  if (wins >= totalRoutes / 6) return { label: 'Easy', level: 1 }
  if (wins >= totalRoutes / 12) return { label: 'Standard', level: 2 }
  if (wins >= totalRoutes / 24) return { label: 'Hard', level: 3 }
  return { label: 'Expert', level: 4 }
}
