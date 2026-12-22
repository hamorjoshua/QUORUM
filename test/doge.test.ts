import assert from 'node:assert/strict'
import test from 'node:test'
import { appoint, candidates, elect, opening, replay } from '../src/engine/index.ts'
import { catalog } from '../src/engine/catalog.ts'
import { contender, councillor } from '../src/ui/cards.ts'
import { dogeVotes } from '../src/ui/doge.ts'

test('bands stay plain until a rival is chosen, then follow the matchup', () => {
  const board = opening('Elena', 0)
  const before = structuredClone(board)
  assert.equal(dogeVotes(board).votes.size, 0)
  const { votes } = dogeVotes(board, 'Vittore')
  assert.deepEqual([...votes.keys()], ['Lorenzo', 'Beatrice', 'Marco', 'Agnese', 'Sofia'])
  assert.equal(votes.get('Sofia')?.side, 'patron')
  assert.equal(votes.get('Marco')?.side, 'abstain')
  assert.equal(dogeVotes(board, 'Beatrice').votes.get('Sofia')?.side, 'rival')
  assert.deepEqual(board, before)
})

test('an appointment changes preferences based on seat counts and creates a binding favor', () => {
  const first = opening('Elena', 0)
  const next = appoint(first, ['Sofia', 'Vittore']).board
  const { votes } = dogeVotes(next, 'Vittore')
  assert.equal(votes.get('Sofia')?.side, 'rival')
  assert.equal(votes.get('Beatrice')?.side, 'patron')
  assert.equal(dogeVotes(next, 'Marco').votes.get('Sofia')?.side, 'patron')
  assert.equal(dogeVotes(next, 'Sofia').votes.size, 0)
  const later = appoint(next, ['Agnese', 'Vittore']).board
  // Agnese replaces Daria, so Harbor now has two seats and Arsenal has one.
  assert.equal(dogeVotes(later, 'Vittore').votes.get('Beatrice')?.side, 'rival')
})

test('district badges, the current ballot and Doge support are independent', () => {
  const board = replay([['Sofia', 'Vittore']], 'Elena')
  const { votes } = dogeVotes(board, 'Marco')
  const sofia = board.seats[4]!
  const card = councillor(sofia, 'Vittore', 'Vittore', true, votes.get('Sofia'))
  assert.match(card, /class="suit Cathedral"/)
  assert.match(card, /class="paper" data-doge="patron"/)
  assert.match(card, /class="vote">Vittore</)
  assert.match(card, /aria-label="[^"]*Elena over Marco/)
  const lorenzo = board.pool[0]!
  assert.doesNotMatch(contender(lorenzo, false, 0), /data-doge/)
  for (const played of [true, false]) {
    const html = contender(lorenzo, played, 0, votes.get(lorenzo.name))
    assert.match(html, /class="paper" data-doge="patron"/)
    assert.match(html, /aria-label="[^"]*Elena over Marco/)
  }
})

test('the actual sixth ballot replaces any preview, including when voters abstain', () => {
  let abstentions = 0
  for (const { name } of candidates) {
    for (const [seed] of catalog[name]) {
      let board = opening(name, seed)
      while (board.pool.length > 1) {
        const [a, b] = board.pool
        board = appoint(board, [a!.name, b!.name]).board
      }
      const { votes, rival } = dogeVotes(board, 'someone else')
      assert.equal(rival, board.pool[0])
      const actual = elect(board)!.votes
      abstentions += actual.filter((choice) => choice === null).length
      assert.deepEqual(
        board.seats.map((s) => votes.get(s.name)?.side),
        actual.map((choice) => (choice === name ? 'patron' : choice ? 'rival' : 'abstain')),
      )
    }
  }
  assert.ok(abstentions > 0)
})
