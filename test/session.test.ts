import assert from 'node:assert/strict'
import test from 'node:test'
import { candidates, opening } from '../src/engine/index.ts'
import { catalog } from '../src/engine/catalog.ts'
import { dealFor, load, newGame, save } from '../src/ui/session.ts'

test('the first draw covers everyone and subsequent draws exclude only the current candidate', () => {
  const names = candidates.map((p) => p.name)
  for (const previous of [undefined, ...names]) {
    const eligible = names.filter((name) => name !== previous)
    const draws = eligible.map(
      (_, i) => newGame(previous, () => (i + 0.5) / eligible.length).candidate,
    )
    assert.deepEqual(draws, eligible)
  }
})

test('a fresh hand for a chosen candidate excludes only the previous deal', () => {
  for (const { name } of candidates) {
    const seeds = catalog[name].map(([seed]) => seed)
    for (const previous of [undefined, ...seeds]) {
      const eligible = seeds.filter((seed) => seed !== previous)
      const draws = eligible.map((_, i) =>
        dealFor(name, previous, () => (i + 0.5) / eligible.length),
      )
      assert.deepEqual(
        draws.map((d) => d.seed),
        eligible,
      )
      assert(draws.every((d) => d.candidate === name && !d.history.length && !d.selection.length))
    }
  }
})

test('restore legacy games as Elena and replay new saves against the right hand', (t) => {
  let raw = ''
  const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: () => raw,
      setItem: (_key: string, value: string) => {
        raw = value
      },
    },
  })
  t.after(() => {
    if (original) Object.defineProperty(globalThis, 'localStorage', original)
    else Reflect.deleteProperty(globalThis, 'localStorage')
  })

  const legacy = { history: [['Vittore', 'Sofia']], selection: ['Agnese'], rightFirst: true }
  raw = JSON.stringify(legacy)
  assert.deepEqual(load(), { ...legacy, candidate: 'Elena', seed: 0 })

  // A saved game can contain all three former names at once.
  raw = JSON.stringify({
    candidate: 'Lucia',
    seed: 800035,
    history: [['Tomaso', 'Aldo']],
    selection: ['Marta'],
    rightFirst: true,
  })
  const renamed = load()
  assert.deepEqual(renamed, {
    candidate: 'Flavia',
    seed: 800035,
    history: [['Tomaso', 'Yusuf']],
    selection: ['Hanna'],
    rightFirst: true,
  })
  assert(save(renamed))
  assert.deepEqual(load(), renamed)

  const fresh = newGame('Elena')
  assert(save(fresh))
  assert.deepEqual(load(), fresh)

  const hand = dealFor('Irene')
  const [a, b] = opening(hand.candidate, hand.seed).pool
  hand.history.push([a!.name, b!.name])
  assert(save(hand))
  assert.deepEqual(load(), hand)
  raw = JSON.stringify({ ...hand, seed: -1 })
  assert.deepEqual(load().history, [])

  const current = {
    candidate: 'Sofia',
    history: [['Elena', 'Marco']],
    selection: ['Beatrice'],
    rightFirst: true,
  } as const
  raw = JSON.stringify(current)
  assert.deepEqual(load(), { ...current, seed: 0 })
  raw = JSON.stringify({ ...current, selection: ['Sofia'] })
  assert.deepEqual(load(), { candidate: 'Sofia', seed: 0, history: current.history, selection: [] })
  raw = JSON.stringify({ ...current, candidate: 'Unknown' })
  const recovered = load()
  assert(candidates.some((p) => p.name === recovered.candidate))
  assert.deepEqual(recovered.history, [])
})
