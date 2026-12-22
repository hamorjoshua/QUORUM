import assert from 'node:assert/strict'
import test from 'node:test'
import { nominate, slots } from '../src/ui/hand.ts'
import type { Session } from '../src/ui/session.ts'

function empty(): Session {
  return { candidate: 'Elena', seed: 0, history: [], selection: [] }
}

test('old saves fill the ballot from left to right', () => {
  const state = { ...empty(), selection: ['Agnese'] }
  assert.deepEqual(slots(state), ['Agnese', undefined])
  nominate(state, 'Sofia')
  assert.deepEqual(slots(state), ['Agnese', 'Sofia'])
  nominate(state, 'Marco')
  assert.deepEqual(slots(state), ['Marco', 'Sofia'])
  assert.deepEqual(state.selection, ['Sofia', 'Marco'])
})

test('pulling a card back leaves its rival in place and clears side on an empty ballot', () => {
  const state = empty()
  nominate(state, 'Vittore')
  nominate(state, 'Sofia')
  nominate(state, 'Vittore')
  assert.deepEqual(slots(state), [undefined, 'Sofia'])
  nominate(state, 'Sofia')
  assert.deepEqual(state, empty())
})

test('dropping on a full ballot replaces that side, regardless of order', () => {
  for (const first of [0, 1] as const) {
    for (const side of [0, 1] as const) {
      const state = empty()
      nominate(state, 'Vittore', first)
      assert.equal(slots(state)[first], 'Vittore')
      nominate(state, 'Sofia')
      const untouched = slots(state)[1 - side]
      nominate(state, 'Marco', side)
      assert.equal(slots(state)[side], 'Marco')
      assert.equal(slots(state)[1 - side], untouched)
      assert.deepEqual(state.selection, [untouched, 'Marco'])
      nominate(state, state.selection.at(-1)!)
      assert.equal(slots(state)[1 - side], untouched)
      assert.equal(slots(state)[side], undefined)
    }
  }
})
