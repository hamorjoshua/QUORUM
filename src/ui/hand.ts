import type { Session } from './session.ts'

export type Side = 0 | 1

// Selection order stays chronological for Undo. A drag can start on either side.
export function slots({ selection, rightFirst }: Session) {
  return rightFirst ? [selection[1], selection[0]] : [selection[0], selection[1]]
}

export function nominate(state: Session, name: string, side?: Side) {
  const selected = state.selection
  const index = selected.indexOf(name)
  if (index !== -1) {
    selected.splice(index, 1)
    if (index === 0) state.rightFirst = !state.rightFirst
  } else {
    if (!selected.length) state.rightFirst = side === 1
    if (selected.length === 2) {
      const replace = side === undefined ? 0 : selected.indexOf(slots(state)[side]!)
      selected.splice(replace, 1)
      if (replace === 0) state.rightFirst = !state.rightFirst
    }
    selected.push(name)
  }
  if (!selected.length || !state.rightFirst) delete state.rightFirst
}
