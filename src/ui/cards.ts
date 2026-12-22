import { favorsOwed, seatCount, type Person, type Politician, type Seat } from '../engine/index.ts'
import type { DogeVote } from './doge.ts'

// Each sheet reads across four columns and down three rows.
export const portraits = [
  'Lorenzo',
  'Beatrice',
  'Marco',
  'Agnese',
  'Vittore',
  'Sofia',
  'Quirino',
  'Daria',
  'Ugo',
  'Orsola',
  'Jacopo',
  'Elena',
  'Nico',
  'Flavia',
  'Yusuf',
  'Hanna',
  'Tomaso',
  'Giulia',
  'Ruggero',
  'Irene',
  'Paolo',
  'Zita',
  'Karlo',
  'Chiara',
]

const symbols = {
  Harbor:
    'M12 7v14M7 11h10M3 14l1 4 3-2m-3 1c4 5 12 5 16 0m-3-1 3 2 1-4M14.5 5a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0',
  Arsenal: 'M4 21h16M6 21V10L4 8V3h3v3h3V3h4v3h3V3h3v5l-2 2v11M6 11h12m-8 10v-4a2 2 0 0 1 4 0v4',
  Cathedral:
    'M3 21h18M5 18h14M7 14v4m5-4v4m5-4v4M4 14h16M6 14c0-5 2-6 6-9 4 3 6 4 6 9M12 2v3m-2-1h4',
}

export function portrait(person: Person) {
  const i = portraits.indexOf(person.name)
  const row = Math.floor((i % 12) / 4)
  return `<span class="portrait${i >= 12 ? ' venetian' : ''}" style="background-position:${((i % 4) * 100) / 3}% ${row * 50}%"></span>`
}

export function preference(person: Politician) {
  switch (person.favors) {
    case 'Older':
      return 'the older candidate'
    case 'Younger':
      return 'the younger candidate'
    case 'Smaller district':
      return 'the district with fewer seats'
    case 'Rarer trade':
      return 'the trade with fewer seats'
    case 'Closest age':
      return `the nominee closest to ${person.age} years old`
    case 'Home district':
      return `nominees from ${person.district}, their own district`
    case 'More favors':
      return 'the nominee owed more votes by the current council'
    case 'Fewer favors':
      return 'the nominee owed fewer votes by the current council'
    default:
      return person.favors.toLowerCase()
  }
}

function about(p: Person) {
  return `${p.name}, age ${p.age}, ${p.trade} from the ${p.district}`
}

// Show the ordinary comparison even when an obligation overrides it.
export function voteDetail(voter: Seat, nominee: Person, seats: readonly Seat[]) {
  switch (voter.favors) {
    case 'Older':
    case 'Younger':
      return `Age ${nominee.age}`
    case 'Closest age': {
      const gap = Math.abs(nominee.age - voter.age)
      return `${gap} ${gap === 1 ? 'year' : 'years'} apart`
    }
    case 'Home district':
      return nominee.district
    case 'Merchants':
    case 'Judges':
      return nominee.trade
    case 'Rarer trade':
    case 'Smaller district': {
      const field = voter.favors === 'Rarer trade' ? 'trade' : 'district'
      const count = seatCount(seats, field, nominee)
      return `${nominee[field]} · ${count} ${count === 1 ? 'seat' : 'seats'}`
    }
    case 'More favors':
    case 'Fewer favors': {
      const count = favorsOwed(seats, nominee.name)
      return `${count} ${count === 1 ? 'vote' : 'votes'} owed`
    }
  }
}

export function districtBadge(district: Person['district']) {
  return `<span class="suit ${district}" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="${symbols[district]}"/></svg></span>`
}

function face(p: Person, caption: string, side?: DogeVote['side'], enlarged = false) {
  return `<span class="paper"${side ? ` data-doge="${side}"` : ''} aria-hidden="true"><span class="turn">
   <span class="front">
    <span class="picture">${portrait(p)}${districtBadge(p.district)}</span>
    <span class="age">${p.age}</span>
    <strong>${p.name}</strong>
    <span class="trade">${p.trade}${enlarged ? ' · ' + p.district : ''}</span>
    <span class="caption">${caption}</span>
   </span><span class="back"></span></span></span>`
}

export function contender(
  p: Politician,
  played: boolean,
  angle: number,
  doge?: DogeVote,
  fan = angle,
) {
  const leans = p.favors.includes(' ') ? p.favors : 'Favors ' + p.favors.toLowerCase()
  return `<button class="piece card" data-person="${p.name}" data-pick="${p.name}" style="--tilt:${angle}deg;--fan:${fan}deg"
    aria-label="${about(p)}. Favors ${preference(p)}. ${doge ? doge.label + ' ' : ''}${played ? 'Return to hand' : 'Nominate'}."
    aria-pressed="${played}" aria-describedby="handling">${face(p, leans, doge?.side)}</button>`
}

export function councillor(
  p: Seat,
  debt: string | undefined,
  choice: string | null | undefined,
  finalVoter: boolean,
  doge?: DogeVote,
) {
  const rule = p.favors === 'Closest age' ? `Near ${p.age}` : p.favors
  const vote = choice === null ? 'Abstains' : choice
  const repaying = debt && debt === choice
  const tenure = finalVoter ? 'Final voter.' : 'Retires before the final ballot.'
  const owes = debt ? `Owes ${debt} a vote. ` : ''
  const seal = debt ? `<span class="seal" aria-hidden="true">${debt[0]!.toUpperCase()}</span>` : ''
  const label = choice
    ? `Votes for ${choice}. ${repaying ? 'Favor owed. ' : ''}`
    : choice === null
      ? 'Abstains. '
      : ''
  return `<button class="piece seat${repaying ? ' repaying' : ''}" data-person="${p.name}" data-inspect="${p.name}"
    aria-label="${about(p)}. ${tenure} ${label}${owes}Favors ${preference(p)}. ${doge ? doge.label + ' ' : ''}Inspect card." aria-haspopup="dialog">
    ${face(p, rule, doge?.side)}${seal}
    ${vote ? `<span class="vote">${vote}</span>` : ''}
  </button>`
}

export function finalist(p: Person, won: boolean, side: 'patron' | 'rival') {
  return `<button class="piece finalist" data-person="${p.name}" data-inspect="${p.name}" aria-haspopup="dialog"
    aria-label="${about(p)}. ${won ? 'Elected Doge' : 'Defeated'}. Inspect card.">${face(p, won ? 'Doge' : 'Runner-up', side)}</button>`
}

export function detail(p: Person, caption: string, side?: DogeVote['side']) {
  return `<div class="piece enlarged" role="img" aria-label="${about(p)}">${face(p, caption, side, true)}</div>`
}
