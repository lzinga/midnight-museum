import test from 'node:test'
import assert from 'node:assert/strict'
import { scenery as renderer } from '../src/view/scenery.js'
// Record positions rather than comparing platform-specific rasterized pixels.
function scene() {
  let positions = [],
    depth = 0
  function record(...args) {
    for (const value of args)
      if (typeof value === 'number') {
        assert.ok(Number.isFinite(value))
        positions.push(value)
      }
  }
  function ctx() {
    return {
      beginPath() {},
      stroke() {},
      fill() {},
      clip() {},
      scale() {},
      translate() {},
      save() {
        depth++
      },
      restore() {
        depth--
      },
      lineTo: record,
      ellipse: record,
      fillRect: record,
      drawImage: record,
      createRadialGradient: () => ({ addColorStop() {} }),
      createLinearGradient: () => ({ addColorStop() {} }),
    }
  }
  globalThis.document = {
    createElement: () => ({
      getContext: () => ({ ...ctx(), lineTo() {}, ellipse() {}, fillRect() {}, drawImage() {} }),
    }),
  }
  return (map, time, cam = { x: 0, y: 0, z: 0.6 }) => {
    positions = []
    if (time == null) renderer.build(ctx(), map)
    else renderer.draw(ctx(), map, time, cam)
    assert.equal(depth, 0)
    return positions
  }
}
test('scenery follows the hunt clock and repeats exactly when paused or rejoined', () => {
  const render = scene()
  for (let map = 0; map < 3; map++) {
    render(map, null)
    const frame = render(map, 0)
    assert.notDeepEqual(frame, render(map, 1.125))
    assert.deepEqual(frame, render(map, 0))
    for (const t of [9.79999, 9.8, 21, 180]) render(map, t)
  }
})
test('a keeper following the coaster skips distant rides', () => {
  const render = scene()
  assert.ok(render(0, 2, { x: 0, y: 0, z: 2 }).length < render(0, 2).length)
})
