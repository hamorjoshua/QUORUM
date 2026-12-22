// Seats are ordered by tenure.
type District = 'Harbor' | 'Arsenal' | 'Cathedral'
type Trade = 'Merchant' | 'Judge' | 'Captain' | 'Physician'
type Preference =
  | 'Merchants'
  | 'Judges'
  | 'Older'
  | 'Younger'
  | 'Rarer trade'
  | 'Smaller district'
  | 'Closest age'
  | 'Home district'
  | 'More favors'
  | 'Fewer favors'

export type Person = {
  name: string
  age: number
  trade: Trade
  district: District
}
export type Politician = Person & { favors: Preference }
export type Seat = Politician & { owes?: string }
export type Pair = readonly [string, string]

// Keep both lists in order. Saved deals use their positions.
export const councillors: readonly Seat[] = [
  { name: 'Quirino', age: 67, trade: 'Judge', district: 'Cathedral', favors: 'Older' },
  { name: 'Daria', age: 46, trade: 'Merchant', district: 'Arsenal', favors: 'Judges' },
  { name: 'Ugo', age: 61, trade: 'Captain', district: 'Harbor', favors: 'Younger' },
  {
    name: 'Orsola',
    age: 55,
    trade: 'Physician',
    district: 'Cathedral',
    favors: 'Smaller district',
  },
  { name: 'Jacopo', age: 43, trade: 'Judge', district: 'Arsenal', favors: 'Merchants' },
  { name: 'Zita', age: 64, trade: 'Physician', district: 'Cathedral', favors: 'Closest age' },
  { name: 'Karlo', age: 56, trade: 'Captain', district: 'Harbor', favors: 'Fewer favors' },
  { name: 'Chiara', age: 42, trade: 'Merchant', district: 'Arsenal', favors: 'Home district' },
]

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
  { name: 'Nico', age: 28, trade: 'Physician', district: 'Harbor', favors: 'Closest age' },
  { name: 'Flavia', age: 35, trade: 'Captain', district: 'Cathedral', favors: 'Home district' },
  { name: 'Yusuf', age: 48, trade: 'Merchant', district: 'Arsenal', favors: 'More favors' },
  { name: 'Hanna', age: 59, trade: 'Judge', district: 'Harbor', favors: 'Fewer favors' },
  { name: 'Tomaso', age: 54, trade: 'Captain', district: 'Harbor', favors: 'Older' },
  { name: 'Giulia', age: 44, trade: 'Physician', district: 'Cathedral', favors: 'Closest age' },
  { name: 'Ruggero', age: 69, trade: 'Physician', district: 'Cathedral', favors: 'Fewer favors' },
  { name: 'Irene', age: 38, trade: 'Judge', district: 'Arsenal', favors: 'Home district' },
  { name: 'Paolo', age: 47, trade: 'Captain', district: 'Arsenal', favors: 'More favors' },
] as const satisfies readonly Politician[]

export type CandidateName = (typeof candidates)[number]['name']

export function favorsOwed(seats: readonly Seat[], nominee: string) {
  return seats.filter((s) => s.owes === nominee).length
}

export function seatCount(seats: readonly Seat[], field: 'trade' | 'district', nominee: Person) {
  return seats.filter((s) => s[field] === nominee[field]).length
}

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
        return -seatCount(seats, 'trade', candidate)
      case 'Smaller district':
        return -seatCount(seats, 'district', candidate)
      case 'Closest age':
        return -Math.abs(seat.age - candidate.age)
      case 'Home district':
        return Number(candidate.district === seat.district)
      case 'More favors':
      case 'Fewer favors': {
        const owed = favorsOwed(seats, candidate.name)
        return seat.favors === 'More favors' ? owed : -owed
      }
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

// The same seed always deals the same councillors in retirement order and the same hand.
export function opening(candidate: CandidateName, seed: number) {
  const patron = candidates.find((p) => p.name === candidate)
  if (!patron) throw new Error('Unknown candidate for Doge.')
  const pool: Politician[] = candidates.filter((p) => p !== patron)
  const seats = [...councillors]
  if (seed === 0) {
    // Before variable deals, only the original seven could stand for Doge.
    if (!candidates.slice(0, 7).includes(patron)) throw new Error('Unknown original candidate.')
  } else {
    let state = Math.imul(seed, 2654435761)
    function shuffle<T>(cards: T[]) {
      for (let i = cards.length - 1; i > 0; i--) {
        state = (Math.imul(1664525, state) + 1013904223) >>> 0
        const j = Math.floor((state / 2 ** 32) * (i + 1))
        ;[cards[i], cards[j]] = [cards[j]!, cards[i]!]
      }
    }
    shuffle(seats)
    shuffle(pool)
  }
  return { patron, seats: seats.slice(0, 5), pool: pool.slice(0, 6) }
}

export type Board = ReturnType<typeof opening>

export function appoint(board: Board, pair: Pair) {
  const { seats, pool, patron } = board
  const result = preview(seats, pool, pair)
  return {
    ballot: { ...result, retiring: seats[0]! },
    board: {
      patron,
      seats: [...seats.slice(1), { ...result.winner, owes: result.loser.name }],
      pool: pool.filter((p) => p !== result.winner),
    },
  }
}

export function elect({ seats, patron, pool }: Board) {
  return pool.length === 1 ? tally(seats, patron, pool[0]!) : null
}

// Replaying at most five choices keeps the save small and the ledger and board in sync.
export function replay(history: readonly Pair[], candidate: CandidateName, seed = 0) {
  let board = opening(candidate, seed)
  const ballots = history.map((pair) => {
    const next = appoint(board, pair)
    board = next.board
    return next.ballot
  })
  return { ...board, ballots, final: elect(board) }
}
