import { dist } from './shared.js'
import { advanceGhost, advanceKeepers, resolveObjectives, scoreFor, rules } from './rules.js'

export function createSimulation({ session, world }) {
  let botPath = []
  // Find the nearest unclaimed seal by routing through path nodes and junctions.
  function bot(g, k) {
    if (botPath.length && dist(g, botPath[0]) < 12) botPath.shift()
    if (!botPath.length) {
      const root = world.at(g)
      let queue = [
          {
            i: root,
            steps: [],
          },
        ],
        seen = new Set([root])
      while (queue.length) {
        let { i, steps } = queue.shift()
        if (session.game.seals.some((s) => s.i === i && !s.owner)) {
          botPath = steps.length ? steps : [world.center(i)]
          break
        }
        for (let { to, door } of world.paths[i])
          if (!seen.has(to)) {
            seen.add(to)
            queue.push({
              i: to,
              steps: [...steps, door, world.center(to)],
            })
          }
      }
    }
    const aim = botPath[0] || g,
      r = Math.max(1, dist(g, aim))
    return {
      x: ((aim.x - g.x) / r) * 0.84,
      y: ((aim.y - g.y) / r) * 0.84,
      b: k.some((p) => p.active && dist(p, g) < 126),
    }
  }

  function tick(dt, commands, emit, random = Math.random) {
    const game = session.game
    if (game.mode !== 'play') return
    game.time -= dt
    world.ride(dt)
    game.flash = Math.max(0, game.flash - dt)
    if (game.time <= game.strike) {
      game.flash = 0.82
      game.strike -= 12 + random() * 17
      emit('storm')
    }
    const ghost = game.human ? commands.ghost : bot(game.ghost, game.keepers)
    advanceGhost(game, world, ghost, dt, emit)
    advanceKeepers(game, world, commands.keepers, dt, emit)
    resolveObjectives(game, dt, emit)
  }
  return {
    tick,
    scores: (side) => scoreFor(session.game, side),
    resetBot() {
      botPath = []
    },
  }
}
