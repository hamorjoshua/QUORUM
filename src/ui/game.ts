import '../frame/frame.css'
import './style.css'
import { start } from '../frame/start.ts'
import {
  patron,
  preview,
  replay,
  type Person,
  type Pair,
  type Politician,
} from '../engine/index.ts'
import { load, save } from './session.ts'

const state = load()
const el = (selector: string) => document.querySelector<HTMLElement>(selector)!
const dialog = document.querySelector('dialog')!
const rules = `<h3>Elect Elena as Doge</h3>
<p>As Chancellor, you choose who stands for election. You never cast a vote. Build a council that gives Elena more votes than the last contender.</p>
<h3>Hold a ballot</h3>
<p>Pick two contenders to preview the votes. The winner replaces the first councillor on the list after that councillor votes. The loser can run again.</p>
<h3>Read the council</h3>
<p>Each councillor has a preference. Smaller district and rarer trade favor whoever has fewer representatives on the current council. If neither candidate has an edge, that councillor abstains. An equal tally goes to the older candidate.</p>
<h3>Track favors</h3>
<p>Every winner owes the person they defeated a vote whenever they stand again. A favor overrides a preference, even in the election for Doge.</p>
<h3>The sixth ballot</h3>
<p>After the fifth seat changes hands, the council votes automatically. Use Undo to explore another path. The game saves your progress on this device.</p>`

const symbols = {
  Harbor:
    'M12 7v14M7 11h10M3 14l1 4 3-2m-3 1c4 5 12 5 16 0m-3-1 3 2 1-4M14.5 5a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0',
  Arsenal: 'M4 21h16M6 21V10L4 8V3h3v3h3V3h4v3h3V3h3v5l-2 2v11M6 11h12m-8 10v-4a2 2 0 0 1 4 0v4',
  Cathedral:
    'M3 21h18M5 18h14M7 14v4m5-4v4m5-4v4M4 14h16M6 14c0-5 2-6 6-9 4 3 6 4 6 9M12 2v3m-2-1h4',
}
function identity(p: Person) {
  return `<span class="badge ${p.district}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${symbols[p.district]}"/></svg></span>
    <span class="identity"><strong>${p.name}</strong> <span class="age">${p.age}</span><small>${p.trade} · ${p.district}</small></span>`
}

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

function contender(p: Politician) {
  const picked = state.selection.includes(p.name)
  return `<button class="card" data-pick="${p.name}" aria-pressed="${picked}">
    ${identity(p)}<span class="preference">Favors ${p.favors.toLowerCase()}</span>
  </button>`
}

function render() {
  const { seats, pool, final, ballots } = replay(state.history)
  const number = ballots.length + 1
  const selected = state.selection
  const result =
    final ?? (selected.length === 2 ? preview(seats, pool, [selected[0]!, selected[1]!]) : null)
  const outcome = final ? 'Final vote' : result ? 'Projected vote' : 'Favors'
  const progress = Array.from(
    { length: 6 },
    (_, i) => `<i class="${i < number ? 'lit' : ''}"></i>`,
  ).join('')
  el('#top').innerHTML = `<div><span class="label">Your candidate for Doge</span>
    <div class="goal"><strong>${patron.name}</strong> · ${patron.trade} · ${patron.district} · ${patron.age}</div></div>
    <div class="progress"><span class="label">Ballot ${number} of 6</span><div aria-hidden="true">${progress}</div></div>`

  el('#board').innerHTML =
    `<div class="line"><h2>The council</h2><span class="label">${outcome}</span></div>` +
    seats
      .map((s, i) => {
        const owes = pool.some((p) => p.name === s.owes)
        const pledged = !!s.owes && (final ? owes : selected.includes(s.owes))
        const reason = pledged ? 'Favor owed' : s.favors
        const note = result ? reason : owes ? 'Owes ' + s.owes : i === 0 ? 'Retires next' : ''
        return `<div class="seat">${identity(s)}
        <div class="vote ${pledged || (!result && owes) ? 'pledged' : ''}">${result ? (result.votes[i] ?? 'Abstains') : s.favors}
          ${note ? `<small>${note}</small>` : ''}</div></div>`
      })
      .join('')

  const undo = `<button class="undo" data-action="undo" ${!selected.length && !ballots.length ? 'disabled' : ''}>↶ Undo</button>`
  if (final) {
    el('#bottom').innerHTML =
      `<div class="verdict" role="status"><span class="label">${final.winner === patron ? 'Victory' : 'Defeat'}</span>
      <h2>${final.winner.name} elected Doge</h2>
      <p>${score(final)} against ${final.loser.name}. ${final.winner === patron ? 'Your candidate won the council.' : 'Elena lost the council vote.'}</p></div>
      <div class="actions">${undo}<button data-action="ledger">Ledger</button><button class="primary" data-action="reset">Play again</button></div>`
    return
  }
  const before = ballots.at(-1)
  const headline = result
    ? `${result.winner.name} wins ${score(result)}`
    : selected.length
      ? 'Choose a rival'
      : 'Choose two contenders'
  const detail = result
    ? `${result.winner.name} will owe ${result.loser.name} a vote.`
    : before
      ? `${before.winner.name} took ${before.retiring.name}’s seat.`
      : 'The last contender will face Elena.'
  el('#bottom').innerHTML = `<div class="line"><h2>Contenders</h2>${undo}</div>
    <div class="cards">${pool.map(contender).join('')}</div>
    <div class="actions"><div role="status"><b>${headline}</b><small>${detail}</small></div>
      <button class="primary" data-action="vote" ${result ? '' : 'disabled'}>Hold ballot</button></div>`
}

function open(title: string, content: string) {
  el('#dialog-title').textContent = title
  el('article').innerHTML = content
  dialog.showModal()
  dialog.scrollTop = 0
}

document.addEventListener('click', (event) => {
  const button = (event.target as Element).closest('button')
  if (!button) return
  const { action, pick } = button.dataset
  const { selection, history } = state
  if (action === 'help') return open('How to play', rules)
  if (action === 'ledger') return open('Ballot ledger', ledger())
  if (action === 'close') return dialog.close()
  if (action === 'restart')
    return open(
      'Restart this council?',
      `<p>This clears the current ballots and restores the same twelve people.</p>
    <div class="actions"><button data-action="close">Cancel</button><button class="primary" data-action="reset">Restart</button></div>`,
    )
  if (action === 'reset') {
    dialog.close()
    state.history = []
    state.selection = []
  } else if (action === 'undo') {
    if (selection.length) selection.pop()
    else history.pop()
  } else if (action === 'vote' && selection.length === 2) {
    const pair: Pair = [selection[0]!, selection[1]!]
    history.push(pair)
    state.selection = []
  } else if (pick) {
    if (selection.includes(pick)) selection.splice(selection.indexOf(pick), 1)
    else {
      if (selection.length === 2) selection.shift()
      selection.push(pick)
    }
  } else return
  el('#temporary').hidden = save(state)
  render()
  if (action === 'reset' || action === 'vote') el('main').scrollTop = 0
  if (event.detail === 0) {
    const target = pick ? `[data-pick="${pick}"]` : `[data-action="${action}"]:enabled`
    ;(document.querySelector<HTMLElement>(target) ?? el('#bottom')).focus({ preventScroll: true })
  }
})

render()
start()
