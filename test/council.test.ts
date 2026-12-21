import assert from 'node:assert/strict'
import test from 'node:test'
import { patron, preview, replay, type Pair } from '../src/engine/index.ts'

test('the senior member votes before retiring and a favor overrides preference on a later ballot', () => {
  const { seats, pool, ballots } = replay([['Vittore', 'Sofia']])
  assert.equal(ballots[0]!.votes[0], 'Vittore')
  assert.equal(ballots[0]!.retiring.name, 'Pietro')
  assert.equal(seats[4]!.name, 'Sofia')
  assert.equal(seats[4]!.owes, 'Vittore')
  assert.equal(preview(seats, pool, ['Vittore', 'Agnese']).votes[4], 'Vittore')
  assert.throws(() => preview(seats, pool, ['Vittore', 'Sofia']))
  assert.throws(() => preview(seats, pool, ['Vittore', 'Vittore']))
})

test('the same five councillors can elect a different Doge', () => {
  const common: Pair[] = [
    ['Vittore', 'Sofia'],
    ['Agnese', 'Vittore'],
    ['Beatrice', 'Vittore'],
  ]
  const finish = (against: string) =>
    replay([...common, ['Lorenzo', against], ['Beatrice', 'Marco']])
  const a = finish('Marco'),
    b = finish('Beatrice')
  assert.deepEqual(
    a.seats.map((s) => s.name),
    b.seats.map((s) => s.name),
  )
  assert.deepEqual(a.pool, b.pool)
  assert.deepEqual(a.final?.votes, ['Elena', 'Marco', 'Elena', 'Marco', 'Marco'])
  assert.deepEqual(b.final?.votes, ['Elena', 'Marco', 'Elena', 'Elena', 'Marco'])
  assert.equal(a.final?.winner.name, 'Marco')
  assert.equal(b.final?.winner, patron)
})

test('every pairing sequence completes, regardless of nomination order', () => {
  let wins = 0,
    losses = 0
  function walk(history: Pair[]) {
    const { pool, seats, final } = replay(history)
    assert.equal(seats.length, 5)
    assert.equal(pool.length, 6 - history.length)
    if (final) {
      assert.equal(history.length, 5)
      assert.equal(final.votes[4], pool[0]!.name)
      if (final.winner === patron) wins++
      else losses++
      return
    }
    for (const [i, a] of pool.entries()) {
      for (const b of pool.slice(i + 1)) {
        const result = preview(seats, pool, [a.name, b.name])
        assert.deepEqual(result, preview(seats, pool, [b.name, a.name]))
        if (result.tie) assert.ok(result.winner.age > result.loser.age)
        walk([...history, [a.name, b.name]])
      }
    }
  }
  walk([])
  assert.deepEqual([wins, losses], [331, 2369])
})
