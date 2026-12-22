import { candidates, replay, type CandidateName, type Pair } from '../engine/index.ts'
import { catalog } from '../engine/catalog.ts'

const key = 'quorum:play:v1'

// Only candidates occur in the saved patron, nomination pairs and unfinished ballot.
const previousNames = new Map<string, CandidateName>([
  ['Lucia', 'Flavia'],
  ['Aldo', 'Yusuf'],
  ['Marta', 'Hanna'],
])

export type Session = {
  candidate: CandidateName
  seed: number
  history: Pair[]
  selection: string[]
  rightFirst?: boolean
}

export function dealFor(
  candidate: CandidateName,
  previousSeed?: number,
  random = Math.random,
): Session {
  const hands = catalog[candidate].filter(([seed]) => seed !== previousSeed)
  const [seed] = hands[Math.floor(random() * hands.length)]!
  return { candidate, seed, history: [], selection: [] }
}

export function newGame(previous?: CandidateName, random = Math.random): Session {
  const choices = candidates.filter((p) => p.name !== previous)
  const candidate = choices[Math.floor(random() * choices.length)]!.name
  return dealFor(candidate, undefined, random)
}

export function load(): Session {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return newGame()
    // The first release always backed Elena. The next seven deals all use seed zero.
    const {
      candidate = 'Elena',
      seed = 0,
      history,
      selection,
      rightFirst,
    } = JSON.parse(raw, (_, value) => previousNames.get(value) ?? value)
    const patron = candidates.find((p) => p.name === candidate)
    if (
      !patron ||
      !catalog[patron.name].some(([id]) => id === seed) ||
      !Array.isArray(history) ||
      history.length > 5 ||
      !history.every((pair) => Array.isArray(pair) && pair.length === 2)
    )
      return newGame()
    const { pool, final } = replay(history, candidate, seed)
    if (
      !Array.isArray(selection) ||
      selection.length > (final ? 0 : 2) ||
      new Set(selection).size !== selection.length ||
      !selection.every((name) => pool.some((p) => p.name === name))
    )
      return { candidate, seed, history, selection: [] }
    return rightFirst === true && selection.length
      ? { candidate, seed, history, selection, rightFirst }
      : { candidate, seed, history, selection }
  } catch {
    return newGame()
  }
}

export function save(state: Session) {
  try {
    localStorage.setItem(key, JSON.stringify(state))
    return true
  } catch {
    return false
  }
}
