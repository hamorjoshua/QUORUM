import { replay, type Pair } from '../engine/index.ts'

const key = 'quorum:play:v1'

export type Session = { history: Pair[]; selection: string[] }

export function load(): Session {
  const empty = { history: [], selection: [] }
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return empty
    const { history, selection } = JSON.parse(raw)
    if (
      !Array.isArray(history) ||
      history.length > 5 ||
      !history.every((pair) => Array.isArray(pair) && pair.length === 2)
    )
      return empty
    const { pool, final } = replay(history)
    if (
      !Array.isArray(selection) ||
      selection.length > (final ? 0 : 2) ||
      new Set(selection).size !== selection.length ||
      !selection.every((name) => pool.some((p) => p.name === name))
    )
      return { history, selection: [] }
    return { history, selection }
  } catch {
    return empty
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
