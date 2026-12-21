import assert from 'node:assert/strict'
import test from 'node:test'
import { difficulty, totalRoutes, winningRoutes } from '../src/engine/difficulty.ts'
import { candidates, preview, replay, type Pair } from '../src/engine/index.ts'

test('the senior member votes before retiring and a favor overrides preference on a later ballot', () => {
  const { seats, pool, ballots } = replay([['Vittore', 'Sofia']], 'Elena')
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
    replay([...common, ['Lorenzo', against], ['Beatrice', 'Marco']], 'Elena')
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
  assert.equal(b.final?.winner, b.patron)
})

test('the difficulty scale groups candidates by the number of winning routes', () => {
  assert.equal(totalRoutes, 2700)
  assert.deepEqual(
    candidates.map(({ name }) => [name, difficulty(name).label, difficulty(name).level]),
    [
      ['Elena', 'Standard', 2],
      ['Lorenzo', 'Hard', 3],
      ['Beatrice', 'Easy', 1],
      ['Marco', 'Expert', 4],
      ['Agnese', 'Standard', 2],
      ['Vittore', 'Expert', 4],
      ['Sofia', 'Easy', 1],
    ],
  )
})

for (const candidate of candidates) {
  test(`${candidate.name} can win and lose across all 2,700 appointment sequences`, () => {
    const { patron, pool, seats } = replay([], candidate.name)
    assert.equal(patron, candidate)
    assert.equal(new Set([patron, ...pool, ...seats].map((p) => p.name)).size, 12)
    assert.throws(() => replay([[candidate.name, pool[0]!.name]], candidate.name))
    let wins = 0,
      losses = 0
    function walk(history: Pair[]) {
      const { pool, seats, final } = replay(history, candidate.name)
      assert.equal(seats.length, 5)
      assert.equal(pool.length, 6 - history.length)
      if (final) {
        assert.equal(history.length, 5)
        assert.equal(final.votes[4], pool[0]!.name)
        assert([final.winner, final.loser].includes(candidate))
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
    assert.equal(wins + losses, totalRoutes)
    assert.equal(wins, winningRoutes[candidate.name])
    assert(wins > 0 && losses > 0)
  })
}
