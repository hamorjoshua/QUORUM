import assert from 'node:assert/strict'
import test, { type TestContext } from 'node:test'
import { replay, type Pair } from '../src/engine/index.ts'
import { loadWins, recordWin } from '../src/ui/wins.ts'

const start: Pair[] = [
  ['Vittore', 'Sofia'],
  ['Agnese', 'Vittore'],
  ['Beatrice', 'Vittore'],
]
const finish = (against: string) =>
  replay([...start, ['Lorenzo', against], ['Beatrice', 'Marco']], 'Elena')
const victory = finish('Beatrice')
const defeat = finish('Marco')
const key = 'quorum:wins:v1'

function storage(t: TestContext, blocked = false) {
  const values = new Map<string, string>()
  const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    get() {
      if (blocked) throw new Error('Unavailable')
      return {
        getItem: (k: string) => values.get(k) ?? null,
        setItem: (k: string, value: string) => values.set(k, value),
      }
    },
  })
  t.after(() => {
    if (original) Object.defineProperty(globalThis, 'localStorage', original)
    else Reflect.deleteProperty(globalThis, 'localStorage')
  })
  return values
}

test('only electing the backed candidate earns a crown and the first date persists', (t) => {
  const stored = storage(t)
  stored.set('quorum:play:v1', 'separate game')
  const wins = loadWins()
  assert(recordWin(wins, replay(start, 'Elena'), 10))
  assert(recordWin(wins, defeat, 20))
  assert.equal(wins.size, 0)
  assert.equal(stored.has(key), false)
  assert(recordWin(wins, victory, 30))
  assert.deepEqual([...loadWins()], [['Elena', 30]])
  assert(recordWin(wins, replay([], 'Elena'), null))
  assert(recordWin(wins, defeat, 40))
  assert(recordWin(loadWins(), victory, 50))
  assert.deepEqual([...loadWins()], [['Elena', 30]])
  assert.equal(stored.get('quorum:play:v1'), 'separate game')
})

test('recover a saved victory without inventing a date or losing another tab’s win', (t) => {
  const stored = storage(t)
  const wins = loadWins()
  stored.set(key, JSON.stringify({ Sofia: 42 }))
  assert(recordWin(wins, victory, null))
  assert(recordWin(loadWins(), victory, 50))
  assert.deepEqual(
    [...loadWins()],
    [
      ['Elena', null],
      ['Sofia', 42],
    ],
  )
})

test('ignore malformed entries and allow wins after a damaged record', (t) => {
  const stored = storage(t)
  stored.set(key, JSON.stringify({ Unknown: null, Elena: 'bad', Sofia: 10, Marco: -1, Nico: 9e15 }))
  assert.deepEqual([...loadWins()], [['Sofia', 10]])
  stored.set(key, 'bad-json')
  const wins = loadWins()
  assert.equal(wins.size, 0)
  assert(recordWin(wins, victory, 50))
  assert.equal(loadWins().get('Elena'), 50)
})

test('blocked storage still allows a crown for this session', (t) => {
  storage(t, true)
  const wins = loadWins()
  assert.equal(recordWin(wins, victory, 30), false)
  assert.equal(wins.get('Elena'), 30)
})
