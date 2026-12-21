import type { Person, Politician, Seat } from '../engine/index.ts'

// Each sheet reads across four columns and down three rows.
export const portraits = [
  'Lorenzo',
  'Beatrice',
  'Marco',
  'Agnese',
  'Vittore',
  'Sofia',
  'Pietro',
  'Daria',
  'Silvio',
  'Bianca',
  'Matteo',
  'Elena',
  'Nico',
  'Lucia',
  'Aldo',
  'Marta',
  'Tomaso',
  'Giulia',
  'Ruggero',
  'Irene',
  'Paolo',
  'Livia',
  'Bruno',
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

function face(p: Person, caption: string, reason?: string) {
  return `<span class="paper ${p.district}" aria-hidden="true"><span class="turn">
   <span class="front">
    <span class="picture">${portrait(p)}</span>
    <span class="age">${p.age}</span>
    <span class="suit"><svg viewBox="0 0 24 24"><path d="${symbols[p.district]}"/></svg></span>
    <strong>${p.name}</strong>
    <span class="trade">${p.trade} · ${p.district}</span>
    ${reason ? `<span class="reason">${reason}</span>` : ''}
    <span class="caption">${caption}</span>
   </span><span class="back"></span></span></span>`
}

export function contender(p: Politician, played: boolean, angle: number, fan = angle) {
  const leans = p.favors.includes(' ') ? p.favors : 'Favors ' + p.favors.toLowerCase()
  return `<button class="piece card" data-person="${p.name}" data-pick="${p.name}" style="--tilt:${angle}deg;--fan:${fan}deg"
    aria-label="${about(p)}. Favors ${preference(p)}. ${played ? 'Return to hand' : 'Nominate'}."
    aria-pressed="${played}" aria-describedby="handling">${face(p, leans)}</button>`
}

export function councillor(
  p: Seat,
  debt: string | undefined,
  choice: string | null | undefined,
  side: number,
) {
  const voting = choice !== undefined
  const rule =
    p.favors === 'Home district'
      ? p.district
      : p.favors === 'Closest age'
        ? `Near ${p.age}`
        : p.favors
  const caption = voting ? choice || 'Abstains' : debt ? 'Owes ' + debt : rule
  const reason = voting ? (debt && debt === choice ? 'Favor owed' : rule) : undefined
  const owes = debt ? `Owes ${debt} a vote. ` : ''
  const label = voting ? `${choice ? 'Votes for ' + choice : 'Abstains'}. ` : ''
  return `<button class="piece seat" data-person="${p.name}" data-inspect="${p.name}" data-vote="${side}"
    aria-label="${about(p)}. ${label}${owes}Favors ${preference(p)}. Inspect card." aria-haspopup="dialog">
    ${face(p, caption, reason)}${debt && (!voting || debt === choice) ? '<span class="seal" aria-hidden="true">✦</span>' : ''}
  </button>`
}

export function finalist(p: Person, won: boolean) {
  return `<button class="piece finalist" data-person="${p.name}" data-inspect="${p.name}" aria-haspopup="dialog"
    aria-label="${about(p)}. ${won ? 'Elected Doge' : 'Defeated'}. Inspect card.">${face(p, won ? 'Doge' : 'Runner-up')}</button>`
}

export function detail(p: Person, caption: string) {
  return `<div class="piece enlarged" role="img" aria-label="${about(p)}">${face(p, caption)}</div>`
}
