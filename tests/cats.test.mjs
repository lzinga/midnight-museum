import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { cats, seats, pickCat, syncCats } from '../src/content/cats.js'
test('every cat has a unique ID and a portrait for phones without WebGL', () => {
  assert.equal(new Set(cats.map((c) => c.id)).size, cats.length)
  for (const { id } of cats)
    assert.ok(existsSync(new URL('../assets/cats/' + id + '.png', import.meta.url)), id)
})
test('the TV protects other players, including a controller or a reconnecting phone', () => {
  syncCats([0, 1, 2, 3, 4, 5, 6, 7])
  const active = [true, true, true]
  const i = cats.findIndex((c) => c.id === 'bluebell')
  assert.ok(pickCat(0, i, active))
  assert.equal(seats[i], 0)
  assert.equal(pickCat(1, i, active), false)
  assert.equal(pickCat(0, 2, active), false)
  for (const id of [-1, 1.5, cats.length, '7', null]) assert.equal(pickCat(1, id, active), false)
  assert.equal(seats[0], i)
  assert.equal(new Set(seats).size, 8)
})
test('Plum is a ninth option without increasing the eight-player limit', () => {
  const initial = [0, 1, 2, 3, 4, 5, 6, 7]
  syncCats(initial)
  const plum = cats.findIndex((cat) => cat.id === 'plum')
  assert.equal(plum, 8)
  assert.ok(pickCat(2, plum, []))
  const order = seats.slice()
  syncCats(initial)
  assert.ok(syncCats(order))
  assert.equal(syncCats(Array(8).fill(0)), false)
  assert.equal(syncCats([8]), false)
  assert.deepEqual(seats, [0, 1, 8, 3, 4, 5, 6, 7])
})
