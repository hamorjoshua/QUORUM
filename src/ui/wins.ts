import { candidates, type CandidateName, type replay } from '../engine/index.ts'

// Keep the first win independent of the current deal. Older saved victories have no date.
const key = 'quorum:wins:v1'
type Wins = Map<CandidateName, number | null>

export function loadWins(): Wins {
  const wins: Wins = new Map()
  try {
    const saved = JSON.parse(localStorage.getItem(key) ?? '{}')
    for (const { name } of candidates) {
      const time = saved?.[name]
      if (
        time === null ||
        (Number.isSafeInteger(time) && time > 0 && Number.isFinite(new Date(time).getTime()))
      ) {
        wins.set(name, time)
      }
    }
  } catch {
    // A missing or damaged record must never prevent play.
  }
  return wins
}

export function recordWin(
  wins: Wins,
  { patron, final }: ReturnType<typeof replay>,
  time: number | null,
) {
  if (final?.winner !== patron || wins.has(patron.name)) return true
  // Include wins earned in another tab since the game opened.
  for (const [name, first] of loadWins()) wins.set(name, first)
  if (wins.has(patron.name)) return true
  wins.set(patron.name, time)
  try {
    localStorage.setItem(key, JSON.stringify(Object.fromEntries(wins)))
    return true
  } catch {
    return false
  }
}
