// Seats are ordered by tenure.
type District = 'Harbor' | 'Arsenal' | 'Cathedral'
type Trade = 'Merchant' | 'Judge' | 'Captain' | 'Physician'
type Preference = 'Merchants' | 'Judges' | 'Older' | 'Younger' | 'Rarer trade' | 'Smaller district'

export type Person = {
  name: string
  age: number
  trade: Trade
  district: District
}
export type Politician = Person & { favors: Preference }
export type Seat = Politician & { owes?: string }
export type Pair = readonly [string, string]

const council: Seat[] = [
  { name: 'Pietro', age: 67, trade: 'Judge', district: 'Cathedral', favors: 'Older' },
  { name: 'Daria', age: 46, trade: 'Merchant', district: 'Arsenal', favors: 'Judges' },
  { name: 'Silvio', age: 61, trade: 'Captain', district: 'Harbor', favors: 'Younger' },
  {
    name: 'Bianca',
    age: 55,
    trade: 'Physician',
    district: 'Cathedral',
    favors: 'Smaller district',
  },
  { name: 'Matteo', age: 43, trade: 'Judge', district: 'Arsenal', favors: 'Merchants' },
]
// Set one card aside for Doge. The other six form the starting hand.
export const candidates = [
  { name: 'Elena', age: 52, trade: 'Merchant', district: 'Harbor', favors: 'Younger' },
  { name: 'Lorenzo', age: 57, trade: 'Merchant', district: 'Harbor', favors: 'Merchants' },
  {
    name: 'Beatrice',
    age: 41,
    trade: 'Physician',
    district: 'Arsenal',
    favors: 'Smaller district',
  },
  { name: 'Marco', age: 63, trade: 'Judge', district: 'Cathedral', favors: 'Judges' },
  { name: 'Agnese', age: 50, trade: 'Judge', district: 'Harbor', favors: 'Rarer trade' },
  { name: 'Vittore', age: 66, trade: 'Captain', district: 'Arsenal', favors: 'Merchants' },
  { name: 'Sofia', age: 32, trade: 'Merchant', district: 'Cathedral', favors: 'Younger' },
] as const satisfies readonly Politician[]

export type CandidateName = (typeof candidates)[number]['name']

export function vote(seat: Seat, a: Person, b: Person, seats: readonly Seat[]) {
  if (seat.owes === a.name || seat.owes === b.name) return seat.owes
  function rank(candidate: Person) {
    switch (seat.favors) {
      case 'Older':
        return candidate.age
      case 'Younger':
        return -candidate.age
      case 'Merchants':
        return Number(candidate.trade === 'Merchant')
      case 'Judges':
        return Number(candidate.trade === 'Judge')
      case 'Rarer trade':
        return -seats.filter((s) => s.trade === candidate.trade).length
      case 'Smaller district':
        return -seats.filter((s) => s.district === candidate.district).length
    }
  }
  const margin = rank(a) - rank(b)
  return margin === 0 ? null : margin > 0 ? a.name : b.name
}

function tally<T extends Person>(seats: Seat[], a: T, b: T) {
  const votes = seats.map((s) => vote(s, a, b, seats))
  const count = (p: Person) => votes.filter((v) => v === p.name).length
  const tie = count(a) === count(b)
  const [winner, loser] = (tie ? a.age > b.age : count(a) > count(b)) ? [a, b] : [b, a]
  return { winner, loser, votes, tie, forWinner: count(winner), forLoser: count(loser) }
}

export function preview(seats: Seat[], pool: Politician[], pair: Pair) {
  const a = pool.find((p) => p.name === pair[0])
  const b = pool.find((p) => p.name === pair[1])
  if (!a || !b || a === b) throw new Error('Choose two different contenders still in the running.')
  return tally(seats, a, b)
}

// Replaying at most five choices keeps the save small and the ledger and board in sync.
export function replay(history: readonly Pair[], candidate: CandidateName) {
  const patron = candidates.find((p) => p.name === candidate)
  if (!patron) throw new Error('Unknown candidate for Doge.')
  let seats = council
  let pool: Politician[] = candidates.filter((p) => p !== patron)
  const ballots = history.map((pair) => {
    const result = preview(seats, pool, pair)
    const retiring = seats[0]!
    seats = [...seats.slice(1), { ...result.winner, owes: result.loser.name }]
    pool = pool.filter((p) => p !== result.winner)
    return { ...result, retiring }
  })
  const final = pool.length === 1 ? tally(seats, patron, pool[0]!) : null
  return { patron, seats, pool, ballots, final }
}
