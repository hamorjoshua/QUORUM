import assert from 'node:assert/strict'
import test from 'node:test'
import { countRoutes } from '../scripts/routes.ts'
import { catalog } from '../src/engine/catalog.ts'
import { band, difficulty, tiers, totalRoutes } from '../src/engine/difficulty.ts'
import { candidates, councillors, opening } from '../src/engine/index.ts'
import {
  contender,
  councillor,
  detail,
  districtBadge,
  finalist,
  portrait,
  portraits,
  voteDetail,
} from '../src/ui/cards.ts'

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

test('each district has a distinct symbol on the portrait in every card view', () => {
  const icons = new Set<string>()
  for (const person of [...candidates, ...councillors]) {
    const badge = districtBadge(person.district)
    const icon = badge.match(/<path d="([^"]+)"/)?.[1]
    assert.ok(icon)
    icons.add(icon)
    const picture = `<span class="picture">${portrait(person)}${badge}</span>`
    for (const card of [
      contender(person, false, 0),
      contender(person, true, 0),
      councillor(person, undefined, undefined, false),
      finalist(person, true),
      finalist(person, false),
    ]) {
      assert.ok(card.includes(picture))
      assert.ok(card.includes(`class="age">${person.age}</span>`))
      assert.ok(card.includes(`class="trade">${person.trade}</span>`))
      assert.ok(card.includes(`from the ${person.district}.`))
    }
    const enlarged = detail(person, person.favors)
    assert.ok(enlarged.includes(picture))
    assert.ok(enlarged.includes(`${person.trade} · ${person.district}`))
  }
  assert.equal(icons.size, 3)
})

test('the same printed card moves from the hand to the ballot', () => {
  for (const person of candidates) {
    const face = (played: boolean) => contender(person, played, 0).replace(/^<button[^>]*>/, '')
    assert.equal(face(true), face(false))
  }
})

test('the seal identifies who is owed a vote, including during a different ballot', () => {
  const sofia = candidates.find((p) => p.name === 'Sofia')!
  const seat = { ...sofia, owes: 'Vittore' }
  for (const choice of [undefined, 'Vittore', 'Marco', null]) {
    const card = councillor(seat, seat.owes, choice, true)
    assert.match(card, /class="seal"[^>]*>V<\/span>/)
    assert.match(card, /aria-label="[^"]*Owes Vittore a vote/)
    assert.equal(card.includes('Favor owed'), choice === 'Vittore')
    assert.match(card, /class="caption">Younger</)
    assert.match(card, /class="age">32</)
    assert.match(card, /class="trade">Merchant</)
    assert.match(card, /class="suit Cathedral"/)
    assert.match(card, /Final voter\./)
    assert.equal(card.includes('seat repaying'), choice === 'Vittore')
    assert.equal(card.match(/class="vote">([^<]+)</)?.[1], choice === null ? 'Abstains' : choice)
  }
  assert.doesNotMatch(councillor(seat, undefined, undefined, true), /class="seal"|Owes/)
})

test('the ordinary comparison uses the sitting council, even on a favor vote', () => {
  const [elena, lorenzo, beatrice, marco, agnese, vittore, sofia] = candidates
  const seats = [
    marco,
    agnese,
    { ...sofia, owes: vittore.name },
    lorenzo,
    { ...beatrice, owes: vittore.name },
  ]
  assert.equal(voteDetail(agnese, elena, seats), 'Merchant · 2 seats')
  assert.equal(voteDetail(agnese, vittore, seats), 'Captain · 0 seats')
  assert.equal(voteDetail(beatrice, vittore, seats), 'Arsenal · 1 seat')
  assert.equal(voteDetail(beatrice, elena, seats), 'Harbor · 2 seats')
  const more = { ...sofia, favors: 'More favors' } as const
  assert.equal(voteDetail(more, vittore, seats), '2 votes owed')
  assert.equal(voteDetail({ ...more, favors: 'Fewer favors' }, elena, seats), '0 votes owed')
  assert.equal(voteDetail(sofia, vittore, seats), 'Age 66')
  assert.equal(voteDetail({ ...marco, favors: 'Closest age' }, vittore, seats), '3 years apart')
  assert.equal(voteDetail({ ...marco, favors: 'Home district' }, vittore, seats), 'Arsenal')
  assert.equal(voteDetail(marco, elena, seats), 'Merchant')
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
