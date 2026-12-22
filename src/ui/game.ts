import '../frame/frame.css'
import './style.css'
import './cards.css'
import { start } from '../frame/start.ts'
import {
  candidates,
  preview,
  replay,
  seatCount,
  type CandidateName,
  type Pair,
} from '../engine/index.ts'
import { catalog } from '../engine/catalog.ts'
import { difficulty, tiers, totalRoutes } from '../engine/difficulty.ts'
import {
  contender,
  councillor,
  detail,
  districtBadge,
  finalist,
  portrait,
  preference,
  voteDetail,
} from './cards.ts'
import { dogeVotes } from './doge.ts'
import { nominate, slots, type Side } from './hand.ts'
import { capture, moveCards, handleCards, liftCard } from './motion.ts'
import { dealFor, load, newGame, save } from './session.ts'
import { loadWins, recordWin } from './wins.ts'

let state = load()
let against: string | undefined
const wins = loadWins()
const crown = `<span class="crown" aria-hidden="true"><svg viewBox="0 0 24 24">
  <path d="M2 6l5.6 4.3L12 3l4.4 7.3L22 6l-2.5 10h-15zM5 18h14v2H5z"/>
</svg></span>`
const el = (selector: string) => document.querySelector<HTMLElement>(selector)!
const dialog = document.querySelector('dialog')!

function rules() {
  const districtKey = (['Harbor', 'Arsenal', 'Cathedral'] as const)
    .map((district) => `<span>${districtBadge(district)}${district}</span>`)
    .join('')
  return `<h3>Elect ${state.candidate} as Doge</h3>
<p>You back one candidate for Doge. Choose a candidate using the circular arrow or let the game pick one at random. As Chancellor, you nominate pairs from your six cards. You never vote. After five appointments, the last contender faces ${state.candidate} on the sixth ballot.</p>
<h3>Handle the cards</h3>
<p>Tap two cards or drag them to the ballot. Tap a nominee to take them back. Hold a card to inspect it, or press I when it has keyboard focus. Tap any councillor to see how they vote.</p>
<h3>Read the vote</h3>
<p>Age is at the top left. The symbol at the bottom right of each portrait shows the district. Inspect any card to read its district name.</p>
<div class="district-key">${districtKey}</div>
<p>Trade appears under the name. The band at the foot of a card shows the usual voting preference.</p>
<p>Each councillor adds one seat to their trade and one to their district. Smaller district and rarer trade favor the nominee with fewer matching seats on the current council.</p>
<p>Home district means a councillor favors their own district. Closest age means the nominee nearest their own age.</p>
<p>Tap a councillor to count seats in their trade and district. Choose two nominees to see the votes below each preference, then tap a councillor to compare the nominees. Anyone with no preference abstains. The older nominee wins a tie.</p>
<h3>Preview the Doge vote</h3>
<p>Tap <b>Doge vote</b> beside your hand and choose a possible rival. ${dogeKey(state.candidate)}</p>
<p>${dogeExplanation} Tap the two names to switch rivals or hide the preview. The preview ends if your chosen rival takes a seat.</p>
<h3>Hold the ballot</h3>
<p>The leftmost councillor votes, then retires. The winner joins on the right. The loser returns to your hand. Only the five people you seat will vote for Doge. The gold label shows who stays for that vote.</p>
<h3>Watch the seals</h3>
<p>The letter on a red seal is the initial of the person owed a vote. Everyone in the deal has a different initial. Tap the councillor to see the full name.</p>
<p>The winner must back the person they defeated whenever they run again, even against ${state.candidate}. A line through a preference means a favor decided this vote. Once both are seated, the seal disappears.</p>
<p>More favors and Fewer favors count how many sitting councillors owe each nominee a vote. The councillor’s own debt always comes first.</p>
<h3>Difficulty</h3>
<p>Each candidate has 32 hands at the same difficulty. Harder candidates have fewer ways to win. Tap your candidate’s portrait to see the count for this hand.</p>
<h3>Play again</h3>
<p>A gold crown marks each candidate you’ve elected Doge on this device. You keep the crown even if you undo the last ballot. Tap the circular arrow to see who you’ve elected.</p>
<p>Progress saves on this device. Undo lets you try another route. Retry repeats this deal. New hand changes the cards and council for ${state.candidate}. Random draw picks a different candidate.</p>`
}

type Result = ReturnType<typeof preview> | NonNullable<ReturnType<typeof replay>['final']>
function score(r: Result) {
  return `${r.forWinner}–${r.forLoser}${r.tie ? ' by age' : ''}`
}

function ledger() {
  const { ballots, final } = table()
  const entries = ballots.map(
    (r, i) => `<h3>${i + 1} · ${r.winner.name} over ${r.loser.name} · ${score(r)}</h3>
    <p>${r.retiring.name} retired. ${r.winner.name} owes ${r.loser.name} a vote.</p>`,
  )
  if (final)
    entries.push(
      `<h3>6 · ${final.winner.name} elected Doge</h3><p>${score(final)} against ${final.loser.name}.</p>`,
    )
  return entries.reverse().join('') || '<p>Your first ballot will appear here.</p>'
}

function table() {
  const board = replay(state.history, state.candidate, state.seed)
  const { patron, seats, pool, final } = board
  const sides = final ? [patron.name, pool[0]!.name] : slots(state)
  const [left, right] = sides
  const result = final ?? (left && right ? preview(seats, pool, [left, right]) : null)
  return { ...board, sides, result, doge: dogeVotes(board, against) }
}

type Board = ReturnType<typeof table>

function candidatePortrait(person: Board['patron']) {
  if (!wins.has(person.name)) return portrait(person)
  return `<span class="elected">${portrait(person)}${crown}<span class="sr-only">Previously elected. </span></span>`
}

function top({ patron, ballots, final }: Board) {
  const number = ballots.length + 1
  const dots = Array.from(
    { length: 6 },
    (_, i) => `<i class="${i < number ? 'lit' : ''}"></i>`,
  ).join('')
  const goal = final
    ? `<span class="context">You backed </span>${patron.name}`
    : `Elect ${patron.name}<span class="context"> as Doge</span>`
  const grade = difficulty(patron.name)
  return `<button data-inspect="${patron.name}" class="patron" aria-haspopup="dialog">
    <span class="patron-face">${candidatePortrait(patron)}${districtBadge(patron.district)}</span>
    <span><span class="objective">${goal} <span class="grade">${grade}<span class="sr-only"> difficulty</span></span></span>
    <span class="goal">${patron.trade}<span class="sr-only"> from ${patron.district}</span> · Age ${patron.age}</span></span></button>
    <div class="progress"><span class="label">Ballot ${number} of 6</span><div aria-hidden="true">${dots}</div></div>`
}

function councilGroups(retiring: number, staying: number, voting: boolean) {
  if (!retiring) return ''
  if (!staying)
    return voting
      ? ''
      : '<span class="tenure opening">All five retire before the final ballot</span>'
  return `<span class="tenure" style="grid-column:span ${retiring}">${retiring === 1 ? 'Retires' : 'Retire in order'}</span>
    <span class="tenure staying" style="grid-column:span ${staying}">${staying === 1 ? 'Final voter' : 'Final voters'}</span>`
}

function council({ seats, pool, result, doge, final, ballots }: Board) {
  const heading = final ? 'Final votes' : result ? 'Projected votes' : 'The council'
  const retiring = seats.length - ballots.length
  const groups = councilGroups(retiring, ballots.length, !!result)
  return `<div class="line"><h2>${heading}</h2><span>${final ? 'Tap a vote for details' : seats[0]!.name + ' retires next'}</span></div>
    <div class="seats">${seats
      .map((s, i) => {
        const debt = pool.some((p) => p.name === s.owes) ? s.owes : undefined
        const choice = result?.votes[i]
        return councillor(s, debt, choice, i >= retiring, doge.votes.get(s.name))
      })
      .join('')}${groups}</div>`
}

function ballot({ patron, sides, pool, result, ballots, final, doge }: Board) {
  const before = ballots.at(-1)
  function slot(i: number) {
    const name = sides[i]
    const p = pool.find((p) => p.name === name)
    const card = final
      ? finalist(
          i === 0 ? patron : pool[0]!,
          result!.winner.name === name,
          i === 0 ? 'patron' : 'rival',
        )
      : p
        ? contender(p, true, i ? 2 : -2, doge.votes.get(p.name))
        : `<span class="empty" aria-hidden="true">${i ? 'II' : 'I'}</span>`
    return `<div class="slot" data-slot="${i}">${card}</div>`
  }
  let center: string
  if (final) {
    center = `<div class="verdict"><span class="label">${final.winner === patron ? 'Victory' : 'Defeat'}</span>
      <h2>${final.winner.name} elected Doge</h2><span>${score(final)}</span></div>`
  } else if (result) {
    center = `<b>${result.winner.name} wins ${score(result)}</b>
       <span>Owes ${result.loser.name} a vote</span>
       <button class="primary" data-action="vote">Hold ballot</button>`
  } else {
    const prompt = state.selection.length ? 'Choose a rival' : 'Nominate two'
    const last = before
      ? `${before.winner.name} took ${before.retiring.name}’s seat.`
      : 'Tap or drag to play. Hold to inspect.'
    center = `<span aria-hidden="true" class="ornament">✦</span><b>${prompt}</b>
      <span>${state.selection.length ? 'Tap a nominee to return it.' : last}</span>`
  }
  return `<div class="mat">${slot(0)}<div class="actions" role="status">${center}</div>${slot(1)}</div>`
}

function hand({ patron, pool, ballots, final, doge }: Board) {
  const undo = `<button class="undo" data-action="undo" ${!state.selection.length && !ballots.length ? 'disabled' : ''}>↶ Undo</button>`
  if (final) {
    const rival = pool[0]!.name
    const owed = ballots.filter((b) => b.loser.name === rival)
    const favors = owed.map(
      (b) =>
        `<button data-inspect="${b.winner.name}" aria-haspopup="dialog">${portrait(b.winner)}${b.winner.name}</button>`,
    )
    return `<div class="end">
      <div class="line"><h2>Favors called in</h2><span>${owed.length} of 5 votes</span></div>
      <p>${owed.length === 1 ? 'This councillor' : 'These councillors'} defeated ${rival} earlier and had to vote for ${rival} on the final ballot.</p>
      <div class="owed">${favors.join('')}</div>
      <div>${undo}<button data-action="reset">Retry</button>
      <button class="primary" data-action="restart" aria-haspopup="dialog">New game</button></div></div>`
  }
  const available = pool.filter((p) => !state.selection.includes(p.name))
  const length = available.length
  const split = length === 4 ? 2 : 3
  const matchup = doge.rival
    ? `<span class="sr-only">Doge vote · </span><span class="swatch" data-doge="patron">${patron.name}</span> vs <span class="swatch" data-doge="rival">${doge.rival.name}</span>`
    : 'Doge vote'
  return `<div class="line"><h2>Your hand</h2>
    <span id="handling" class="sr-only">Hold to inspect</span>
    <button class="matchup" data-action="doge" aria-haspopup="dialog">${matchup}<span aria-hidden="true">▾</span></button>${undo}</div>
    <div class="cards" data-count="${length}">
    ${
      available
        .map((p, i) => {
          const count = Math.min(split, length - Math.floor(i / split) * split)
          return contender(
            p,
            false,
            ((i % split) - (count - 1) / 2) * 2.4,
            doge.votes.get(p.name),
            (i - (length - 1) / 2) * 1.2,
          )
        })
        .join('') || `<p>The loser will face ${patron.name} for Doge.</p>`
    }
    </div>`
}

function render(action: string) {
  const from = capture()
  const view = table()
  if (view.doge.rival?.name !== against) against = undefined
  const recorded = recordWin(wins, view, action === 'vote' ? Date.now() : null)
  el('#temporary').hidden = save(state) && recorded
  el('#top').innerHTML = top(view)
  el('#board').innerHTML = council(view)
  el('#bottom').innerHTML = ballot(view) + hand(view)
  if (action === 'reset' || action === 'vote') el('main').scrollTop = 0
  moveCards(from, action)
}

function open(title: string, content: string) {
  el('#dialog-title').textContent = title
  el('article').innerHTML = content
  dialog.showModal()
  dialog.scrollTop = 0
}

function difficultyNotes(name: CandidateName) {
  const hands = catalog[name]
  const index = hands.findIndex(([seed]) => seed === state.seed)
  const winningRoutes = hands[index]![1]
  const notes = [
    `<strong>${difficulty(name)} · Hand ${index + 1} of ${hands.length}</strong>`,
    `From this opening hand, ${winningRoutes} of ${totalRoutes.toLocaleString('en-US')} possible nomination sequences elect ${name}.`,
  ]
  const first = wins.get(name)
  if (first !== undefined) {
    const caption =
      first === null
        ? `You’ve elected ${name} before.`
        : `First win · ${new Date(first).toLocaleDateString(undefined, { dateStyle: 'medium' })}`
    notes.push(`<span class="win-count">${crown}${caption}</span>`)
  }
  return notes
}

function councilNotes(board: Board, index: number) {
  const { patron, pool, seats, result, final, sides, ballots } = board
  const seat = seats[index]!
  const lines = [`Favors ${preference(seat)}.`]
  const choice = result?.votes[index]
  const owes = pool.some((x) => x.name === seat.owes) ? seat.owes : undefined
  if (!final) {
    const retirement = ballots.length + index + 1
    const tenure =
      retirement > seats.length
        ? 'Stays for the final ballot'
        : index === 0
          ? 'Retires after this ballot'
          : `Retires after ballot ${retirement}`
    lines.unshift(`<strong>${tenure}</strong>`)
  }
  if (owes && owes !== choice) lines.push(`Owes ${owes} a vote, even against ${patron.name}.`)
  if (!result) {
    const counts = (['trade', 'district'] as const).map(
      (field) =>
        `<span><b>${seat[field]}</b> ${seatCount(seats, field, seat)} of ${seats.length} seats</span>`,
    )
    lines.push(`<span class="comparison">${counts.join('')}</span>`)
    return lines
  }
  const comparison = sides.map((side) => {
    const nominee = side === result.winner.name ? result.winner : result.loser
    return `<span><b>${nominee.name}</b> ${voteDetail(seat, nominee, seats)}</span>`
  })
  lines.push(`<span class="comparison">${comparison.join('')}</span>`)
  const vote = choice
    ? `${final ? 'Voted' : 'Would vote'} for ${choice}${choice === owes ? ' to repay a favor' : ''}.`
    : `${final ? 'Abstained' : 'Abstains'} because both nominees rank equally.`
  lines.push(`Ballot ${ballots.length + 1} · ${vote}`)
  return lines
}

function inspect(name: string) {
  const board = table()
  const { patron, pool, seats, doge, final } = board
  const index = seats.findIndex((s) => s.name === name)
  const seat = seats[index]
  const p = seat ?? pool.find((c) => c.name === name)
  const lines = seat
    ? councilNotes(board, index)
    : p
      ? [`Favors ${preference(p)}.`]
      : difficultyNotes(patron.name)
  const support = doge.votes.get(name)
  if (!final && support) lines.push(support.label)
  if (!final && doge.rival?.name === name) lines.push(`Facing ${patron.name} in the Doge preview.`)
  const source =
    document.querySelector<HTMLElement>(`main [data-person="${name}"]`) ?? el('.patron .portrait')
  open(
    name,
    `${detail(p ?? patron, p?.favors ?? 'Your candidate for Doge', support?.side)}<div class="notes">${lines.map((s) => `<p>${s}</p>`).join('')}</div>`,
  )
  liftCard(source, dialog)
}

function dogeKey(name: string) {
  return `Green means a vote for <span class="swatch" data-doge="patron">${name}</span>. Copper means a vote for the <span class="swatch" data-doge="rival">rival</span>. Abstentions stay plain.`
}

const dogeExplanation =
  'The bands use today’s council and favors. Cards in hand or on the ballot show how they’d vote before owing a favor. The rival and retiring councillors sit out.'

function chooseRival() {
  const { patron, pool } = table()
  const options = pool.map(
    (p) => `<button data-against="${p.name}" aria-pressed="${p.name === against}">
    ${portrait(p)}<strong>${p.name}</strong></button>`,
  )
  open(
    'Preview the Doge vote',
    `<p>Who might face <b>${patron.name}</b> for Doge?</p>
    <div class="roster rivals">${options.join('')}</div>
    <p>${dogeKey(patron.name)}</p>
    <p>${dogeExplanation}</p>
    ${against ? '<div class="confirm"><button class="primary" data-against="">Hide preview</button></div>' : ''}`,
  )
}

function selectedCandidate(): CandidateName {
  const value = dialog.querySelector<HTMLInputElement>('.roster input:checked')?.value
  return candidates.find((p) => p.name === value)?.name ?? state.candidate
}

function chooseCandidate() {
  const rows = tiers.map((tier, i) => {
    const people = candidates.filter((p) => difficulty(p.name) === tier)
    const choices = people.map(
      (p) => `<label>
      <input type="radio" name="candidate" value="${p.name}" aria-label="${p.name}, ${tier}${wins.has(p.name) ? ', previously elected' : ''}" ${p.name === state.candidate ? 'checked' : ''}>
      ${candidatePortrait(p)}<strong>${p.name}</strong></label>`,
    )
    return `<h3>${tier}<span aria-hidden="true">${'✦'.repeat(i + 1)}</span></h3>${choices.join('')}`
  })
  const played = state.history.length || state.selection.length
  open(
    'Choose a candidate',
    `<p class="win-count">${crown}${wins.size} of ${candidates.length} elected</p>
    <div class="roster" role="radiogroup" aria-label="Candidates by difficulty">${rows.join('')}</div>
    ${played ? '<p class="notice">A new deal clears your ballots.</p>' : ''}
    <div class="confirm"><button data-action="reset" ${played ? '' : 'hidden'}>Retry</button>
    <button data-action="new">Random draw</button>
    <button class="primary" data-action="deal">New hand</button></div>`,
  )
  el('.roster').onchange = () => {
    const selected = selectedCandidate()
    const same = selected === state.candidate
    el('dialog [data-action="reset"]').hidden = !same || !played
    el('dialog [data-action="deal"]').textContent = same ? 'New hand' : `Back ${selected}`
  }
}

function change(action: string, pick?: string, side?: Side) {
  const { history, selection } = state
  if (action === 'undo') {
    if (selection.length) nominate(state, selection.at(-1)!)
    else history.pop()
  } else if (action === 'vote' && selection.length === 2) {
    const pair: Pair = [selection[0]!, selection[1]!]
    history.push(pair)
    state.selection = []
    delete state.rightFirst
  } else if (pick) nominate(state, pick, side)
  else return
  render(action)
}

dialog.addEventListener('click', (event) => {
  if (
    dialog.querySelector('.enlarged') &&
    (event.target === dialog || (event.target as Element).closest('.enlarged'))
  )
    dialog.close()
})
handleCards((pick, side) => change('pick', pick, side), inspect)

document.addEventListener('click', (event) => {
  const button = (event.target as Element).closest('button')
  if (!button) return
  const { action, pick, inspect: name } = button.dataset
  if (name) return inspect(name)
  if (action === 'help') return open('How to play', rules())
  if (action === 'ledger') return open('Ballot ledger', ledger())
  if (action === 'close') return dialog.close()
  if (action === 'doge') return chooseRival()
  if (button.dataset.against !== undefined) {
    against = button.dataset.against || undefined
    dialog.close()
    render('doge')
    if (event.detail === 0) el('.matchup').focus({ preventScroll: true })
    return
  }
  if (action === 'restart') return chooseCandidate()
  if (action === 'new' || action === 'reset' || action === 'deal') {
    against = undefined
    const { candidate, seed } = state
    if (action === 'new') state = newGame(candidate)
    else if (action === 'reset') state = { candidate, seed, history: [], selection: [] }
    else {
      const selected = selectedCandidate()
      state = dealFor(selected, selected === candidate ? seed : undefined)
    }
    dialog.close()
    render('reset')
    if (event.detail === 0) el('.patron').focus({ preventScroll: true })
    return
  }
  if (!action && !pick) return
  change(action ?? 'pick', pick)
  if (event.detail === 0) {
    const target = pick ? `[data-pick="${pick}"]` : `[data-action="${action}"]:enabled`
    ;(document.querySelector<HTMLElement>(target) ?? el('#bottom')).focus({ preventScroll: true })
  }
})

render(state.history.length || state.selection.length ? 'resume' : 'reset')
start()
