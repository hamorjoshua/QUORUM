import '../frame/frame.css'
import './style.css'
import './cards.css'
import { start } from '../frame/start.ts'
import { patron, preview, replay, type Pair } from '../engine/index.ts'
import { contender, councillor, detail, finalist, portrait, preference } from './cards.ts'
import { nominate, slots, type Side } from './hand.ts'
import { capture, moveCards, handleCards, liftCard } from './motion.ts'
import { load, save } from './session.ts'

const state = load()
const el = (selector: string) => document.querySelector<HTMLElement>(selector)!
const dialog = document.querySelector('dialog')!
const rules = `<h3>Elect Elena as Doge</h3>
<p>As Chancellor, choose who stands for election. You never vote. After five appointments, the last contender faces Elena on the sixth ballot.</p>
<h3>Handle the cards</h3>
<p>Tap two cards or drag them to the ballot. Tap a nominee to take them back. Hold a card to inspect it, or press I when it has keyboard focus. Tap any councillor to see how they vote.</p>
<h3>Read the vote</h3>
<p>The number on a card is age. The shield marks the district. The colored band in your hand shows who that contender favors. Smaller district and rarer trade mean fewer seats on the current council.</p>
<p>Choose two nominees to see all five votes. Anyone with no preference abstains. The older nominee wins a tie.</p>
<h3>Hold the ballot</h3>
<p>The leftmost councillor votes, then retires. The winner joins on the right. The loser returns to your hand.</p>
<h3>Watch the seals</h3>
<p>A red seal marks a favor. The winner must back the person they defeated whenever they run again, even against Elena. Once both are seated, that debt no longer matters.</p>
<p>Progress saves on this device. Undo lets you try another route.</p>`

type Result = ReturnType<typeof preview> | NonNullable<ReturnType<typeof replay>['final']>
function score(r: Result) {
  return `${r.forWinner}–${r.forLoser}${r.tie ? ' by age' : ''}`
}

function ledger() {
  const { ballots, final } = replay(state.history)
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
  const board = replay(state.history)
  const { seats, pool, final } = board
  const sides = final ? [patron.name, pool[0]!.name] : slots(state)
  const [left, right] = sides
  const result = final ?? (left && right ? preview(seats, pool, [left, right]) : null)
  return { ...board, sides, result }
}

type Board = ReturnType<typeof table>

function top({ ballots, final }: Board) {
  const number = ballots.length + 1
  const dots = Array.from(
    { length: 6 },
    (_, i) => `<i class="${i < number ? 'lit' : ''}"></i>`,
  ).join('')
  return `<button data-inspect="Elena" class="patron" aria-haspopup="dialog">
    ${portrait(patron)}<span><span class="label">${final ? 'Your candidate' : 'Elect Elena as Doge'}</span>
    <span class="goal">${final ? 'Elena · ' : ''}Merchant · Harbor · 52</span></span></button>
    <div class="progress"><span class="label">Ballot ${number} of 6</span><div aria-hidden="true">${dots}</div></div>`
}

function council({ seats, pool, result, sides, final }: Board) {
  const heading = final ? 'Final votes' : result ? 'Projected votes' : 'The council'
  return `<div class="line"><h2>${heading}</h2><span>${final ? 'Tap a vote for details' : seats[0]!.name + ' retires next'}</span></div>
    <div class="seats">${seats
      .map((s, i) => {
        const debt = pool.some((p) => p.name === s.owes) ? s.owes : undefined
        const choice = result?.votes[i]
        return councillor(s, debt, choice, choice ? sides.indexOf(choice) + 1 : 0)
      })
      .join('')}</div>`
}

function ballot({ sides, pool, result, ballots, final }: Board) {
  const before = ballots.at(-1)
  function slot(i: number) {
    const name = sides[i]
    const p = pool.find((p) => p.name === name)
    const card = final
      ? finalist(i === 0 ? patron : pool[0]!, result!.winner.name === name)
      : p
        ? contender(p, true, i ? 2 : -2)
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
      : 'Tap or drag cards here.'
    center = `<span aria-hidden="true" class="ornament">✦</span><b>${prompt}</b>
      <span>${state.selection.length ? 'Tap a nominee to return it.' : last}</span>`
  }
  return `<div class="mat">${slot(0)}<div class="actions" role="status">${center}</div>${slot(1)}</div>`
}

function hand({ pool, ballots, final }: Board) {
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
      <div>${undo}<button data-action="ledger">Ledger</button>
      <button class="primary" data-action="reset">Play again</button></div></div>`
  }
  const available = pool.filter((p) => !state.selection.includes(p.name))
  const length = available.length
  const split = length === 4 ? 2 : 3
  return `<div class="line"><h2>Your hand</h2><span id="handling">Hold to inspect</span>${undo}</div>
    <div class="cards" data-count="${length}">
    ${
      available
        .map((p, i) => {
          const count = Math.min(split, length - Math.floor(i / split) * split)
          return contender(
            p,
            false,
            ((i % split) - (count - 1) / 2) * 2.4,
            (i - (length - 1) / 2) * 1.2,
          )
        })
        .join('') || '<p>The loser will face Elena for Doge.</p>'
    }
    </div>`
}

function render(action: string) {
  const from = capture()
  const view = table()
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

function inspect(name: string) {
  const { pool, seats, result, final } = table()
  const index = seats.findIndex((s) => s.name === name)
  const seat = seats[index]
  const p = seat ?? pool.find((c) => c.name === name)
  const choice = result?.votes[index]
  const owes = seat?.owes && pool.some((x) => x.name === seat.owes) ? seat.owes : undefined
  const lines = p ? [`Favors ${preference(p)}.`] : ['Your candidate for Doge.']
  if (owes) lines.push(`Owes ${owes} a vote whenever they run.`)
  if (seat && result) {
    lines.push(
      choice
        ? `${final ? 'Voted' : 'Would vote'} for ${choice}${choice === owes ? ' to repay a favor' : ''}.`
        : 'Abstains because both nominees rank equally.',
    )
  }
  if (index === 0 && !final) lines.push('Retires after this ballot.')
  const source =
    document.querySelector<HTMLElement>(`main [data-person="${name}"]`) ?? el('.patron .portrait')
  open(
    name,
    `${detail(p ?? patron, p?.favors ?? 'Candidate for Doge')}<div class="notes">${lines.map((s) => `<p>${s}</p>`).join('')}</div>`,
  )
  liftCard(source, dialog)
}

function change(action: string, pick?: string, side?: Side) {
  const { history, selection } = state
  if (action === 'reset') {
    dialog.close()
    state.history = []
    state.selection = []
    delete state.rightFirst
  } else if (action === 'undo') {
    if (selection.length) nominate(state, selection.at(-1)!)
    else history.pop()
  } else if (action === 'vote' && selection.length === 2) {
    const pair: Pair = [selection[0]!, selection[1]!]
    history.push(pair)
    state.selection = []
    delete state.rightFirst
  } else if (pick) nominate(state, pick, side)
  else return
  el('#temporary').hidden = save(state)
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
  if (action === 'help') return open('How to play', rules)
  if (action === 'ledger') return open('Ballot ledger', ledger())
  if (action === 'close') return dialog.close()
  if (action === 'restart')
    return open(
      'Restart this council?',
      `<p>Clear all ballots and deal the same twelve people again?</p>
    <div class="confirm"><button data-action="close">Cancel</button><button class="primary" data-action="reset">Deal again</button></div>`,
    )
  if (!action && !pick) return
  change(action ?? 'pick', pick)
  if (event.detail === 0) {
    const target = pick ? `[data-pick="${pick}"]` : `[data-action="${action}"]:enabled`
    ;(document.querySelector<HTMLElement>(target) ?? el('#bottom')).focus({ preventScroll: true })
  }
})

render(state.history.length || state.selection.length ? 'resume' : 'reset')
start()
