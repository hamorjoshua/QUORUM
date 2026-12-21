import { appoint, elect, type Board } from '../src/engine/index.ts'

// Enumerate unordered pairs, sharing earlier ballots across all their continuations.
export function countRoutes(initial: Board) {
  let wins = 0
  let total = 0
  let openings = 0
  const rivals = new Set<string>()
  function visit(board: Board) {
    const final = elect(board)
    if (final) {
      total++
      if (final.winner === board.patron) {
        wins++
        rivals.add(final.loser.name)
      }
      return
    }
    const { pool } = board
    for (const [i, a] of pool.entries()) {
      for (const b of pool.slice(i + 1)) {
        const before = wins
        visit(appoint(board, [a.name, b.name]).board)
        if (board === initial && wins > before) openings++
      }
    }
  }
  visit(initial)
  return { wins, total, openings, rivals: rivals.size }
}
