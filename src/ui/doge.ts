import { vote, type Board } from '../engine/index.ts'

export type DogeVote = {
  side: 'patron' | 'rival' | 'abstain'
  label: string
}

// A comparison uses the current council. A card in hand has no personal
// debt yet, so only its printed preference applies until it wins a seat.
export function dogeVotes({ patron, pool, seats }: Board, against?: string) {
  const rival = pool.length === 1 ? pool[0] : pool.find((p) => p.name === against)
  const votes = new Map<string, DogeVote>()
  if (rival) {
    // One original councillor retires for each appointment still to come.
    const staying = seats.slice(pool.length - 1)
    for (const voter of [...staying, ...pool]) {
      if (voter === rival) continue
      const choice = vote(voter, patron, rival, seats)
      const side = choice === patron.name ? 'patron' : choice === rival.name ? 'rival' : 'abstain'
      const context = pool.includes(voter) ? 'Preference for Doge' : 'Doge vote'
      const decision = choice
        ? `${choice} over ${choice === patron.name ? rival.name : patron.name}`
        : `Abstains between ${patron.name} and ${rival.name}`
      votes.set(voter.name, { side, label: `${context} · ${decision}.` })
    }
  }
  return { rival, votes }
}
