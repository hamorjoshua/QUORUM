import type { CandidateName } from './index.ts'

export const totalRoutes = 15 * 10 * 6 * 3 * 1
export const tiers = ['Easy', 'Standard', 'Hard', 'Expert'] as const

// New deals must stay in the same difficulty band as the candidate's other hands.
const ratings = {
  Sofia: 'Easy',
  Beatrice: 'Easy',
  Yusuf: 'Easy',
  Paolo: 'Easy',
  Elena: 'Standard',
  Agnese: 'Standard',
  Irene: 'Standard',
  Giulia: 'Standard',
  Lorenzo: 'Hard',
  Flavia: 'Hard',
  Hanna: 'Hard',
  Tomaso: 'Hard',
  Marco: 'Expert',
  Vittore: 'Expert',
  Nico: 'Expert',
  Ruggero: 'Expert',
} as const satisfies Record<CandidateName, (typeof tiers)[number]>

export function difficulty(name: CandidateName) {
  return ratings[name]
}

export function band(wins: number) {
  if (wins >= totalRoutes / 6) return 'Easy'
  if (wins >= totalRoutes / 12) return 'Standard'
  if (wins >= totalRoutes / 24) return 'Hard'
  return 'Expert'
}
