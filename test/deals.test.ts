import assert from 'node:assert/strict'
import test from 'node:test'
import { countRoutes } from '../scripts/routes.ts'
import { catalog } from '../src/engine/catalog.ts'
import { band, difficulty, tiers, totalRoutes } from '../src/engine/difficulty.ts'
import { candidates, councillors, opening } from '../src/engine/index.ts'
import { councillor, portraits } from '../src/ui/cards.ts'

test('the 24 portraits cover every card, with four candidates per difficulty', () => {
  const names = [...candidates, ...councillors].map((p) => p.name)
  assert.equal(new Set(names).size, 24)
  assert.deepEqual([...portraits].sort(), names.sort())
  assert.equal(new Set(candidates.map((p) => p.age)).size, candidates.length)
  for (const tier of tiers) {
    assert.equal(candidates.filter((p) => difficulty(p.name) === tier).length, 4)
  }
  assert.equal(totalRoutes, 2700)
})

test('the seal identifies who is owed a vote, including during a different ballot', () => {
  const sofia = candidates.find((p) => p.name === 'Sofia')!
  const seat = { ...sofia, owes: 'Vittore' }
  for (const choice of [undefined, 'Vittore', 'Marco', null]) {
    const card = councillor(seat, seat.owes, choice, choice ? 1 : 0)
    assert.match(card, /class="seal"[^>]*>V<\/span>/)
    assert.match(card, /aria-label="[^"]*Owes Vittore a vote/)
    assert.equal(card.includes('Favor owed'), choice === 'Vittore')
    if (choice === undefined) assert.match(card, /class="caption">Younger</)
  }
  assert.doesNotMatch(councillor(seat, undefined, undefined, 0), /class="seal"|Owes/)
})

for (const { name } of candidates) {
  test(`${name} has 32 distinct, solvable deals at ${difficulty(name)}`, () => {
    const hands = new Set<string>()
    const councils = new Set<string>()
    const encountered = new Set<string>()
    assert.equal(catalog[name].length, 32)
    for (const [seed, expected] of catalog[name]) {
      const board = opening(name, seed)
      const { patron, pool, seats } = board
      const others = [...pool, ...seats].map((p) => p.name)
      const context = `${name} seed ${seed}`
      assert.equal(patron.name, name)
      assert.equal(pool.length, 6)
      assert.equal(seats.length, 5)
      assert.equal(new Set([name, ...others]).size, 12, context)
      assert.equal(new Set([name, ...others].map((n) => n[0]!.toUpperCase())).size, 12, context)
      councils.add(seats.map((p) => p.name).join(','))
      others.forEach((n) => encountered.add(n))
      hands.add(
        pool
          .map((p) => p.name)
          .sort()
          .join(','),
      )
      const { wins, total, openings, rivals } = countRoutes(board)
      assert.equal(total, totalRoutes, context)
      assert.equal(wins, expected, context)
      assert.equal(band(wins), difficulty(name), context)
      assert(wins >= 45 && wins <= 900, context)
      assert(openings >= 8, context)
      // Two of the original hands require a particular opponent on the sixth ballot.
      if (seed !== 0) assert(rivals >= 2, context)
    }
    assert.equal(hands.size, 32)
    assert.equal(councils.size, 32)
    assert.equal(encountered.size, 23)
  })
}
