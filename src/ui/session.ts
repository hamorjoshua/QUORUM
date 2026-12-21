import { candidates, replay, type CandidateName, type Pair } from '../engine/index.ts'

const key = 'quorum:play:v1'

export type Session = {
  candidate: CandidateName
  history: Pair[]
  selection: string[]
  rightFirst?: boolean
}

export function newGame(previous?: CandidateName, random = Math.random): Session {
  const choices = candidates.filter((p) => p.name !== previous)
  const candidate = choices[Math.floor(random() * choices.length)]!.name
  return { candidate, history: [], selection: [] }
}

export function load(): Session {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return newGame()
    // Earlier saves always backed Elena and omitted the candidate.
    const { candidate = 'Elena', history, selection, rightFirst } = JSON.parse(raw)
    if (
      !Array.isArray(history) ||
      history.length > 5 ||
      !history.every((pair) => Array.isArray(pair) && pair.length === 2)
    )
      return newGame()
    const { pool, final } = replay(history, candidate)
    if (
      !Array.isArray(selection) ||
      selection.length > (final ? 0 : 2) ||
      new Set(selection).size !== selection.length ||
      !selection.every((name) => pool.some((p) => p.name === name))
    )
      return { candidate, history, selection: [] }
    return rightFirst === true && selection.length
      ? { candidate, history, selection, rightFirst }
      : { candidate, history, selection }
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
