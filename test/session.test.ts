import assert from 'node:assert/strict'
import test from 'node:test'
import { candidates } from '../src/engine/index.ts'
import { load, newGame, save } from '../src/ui/session.ts'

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
  assert.deepEqual(load(), { ...legacy, candidate: 'Elena' })

  const fresh = newGame('Elena')
  assert(save(fresh))
  assert.deepEqual(load(), fresh)

  const current = {
    candidate: 'Sofia',
    history: [['Elena', 'Marco']],
    selection: ['Beatrice'],
    rightFirst: true,
  } as const
  raw = JSON.stringify(current)
  assert.deepEqual(load(), current)
  raw = JSON.stringify({ ...current, selection: ['Sofia'] })
  assert.deepEqual(load(), { candidate: 'Sofia', history: current.history, selection: [] })
  raw = JSON.stringify({ ...current, candidate: 'Unknown' })
  const recovered = load()
  assert(candidates.some((p) => p.name === recovered.candidate))
  assert.deepEqual(recovered.history, [])
})
