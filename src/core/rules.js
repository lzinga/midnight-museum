// Authoritative host rules. The network and renderer consume the resulting state.
// Keep this module free of DOM, audio, device input and wall-clock reads.
import { dist, pace, fearLevel, lensFor } from './shared.js'

export const rules = Object.freeze({
  seconds: 180,
  sealsToWin: 3,
  captureSeconds: 4,
  ringRadius: 88,
  restoreSeconds: 6,
  practiceHauntSeconds: 11,
  booRange: 135,
  booCooldown: 7,
  stunSeconds: 2,
  inputTimeoutMs: 400,
})

export function createRoundState(mode, seed, world, random = Math.random) {
  const seals = world.generate(seed)
  const origin = world.nodes[0]
  return {
    mode,
    seed,
    seals,
    time: rules.seconds,
    charge: 0,
    lit: false,
    mist: 0,
    flash: 0,
    strike: rules.seconds - 8 - random() * 7,
    ghost: { ...world.center(world.den), a: Math.PI, d: 0, b: 0 },
    keepers: Array.from({ length: 8 }, (_, i) => ({
      x: origin.x + ((i % 4) - 1.5) * 46,
      y: origin.y + (Math.floor(i / 4) - 0.5) * 56,
      a: 0,
      stun: 0,
    })),
  }
}

export function advanceGhost(game, world, command, dt, emit) {
  const ghost = game.ghost
  ghost.d = Math.max(0, ghost.d - dt)
  ghost.b = Math.max(0, ghost.b - dt)
  const { x = 0, y = 0, d, b } = command
  if (x || y) ghost.a = Math.atan2(y, x)
  if (d && !ghost.d && world.phaseDash(ghost)) emit('dash')
  else world.move(ghost, x, y, dt * pace.ghost)
  if (!b || ghost.b) return
  ghost.b = rules.booCooldown
  emit('boo')
  let hit = false
  for (const cat of game.keepers) {
    if (!cat.active) continue
    const distance = dist(cat, ghost)
    const angle = Math.atan2(cat.y - ghost.y, cat.x - ghost.x)
    if (distance >= rules.booRange || world.ray(ghost, angle, distance) < distance) continue
    cat.stun = rules.stunSeconds
    hit = true
  }
  if (hit) emit('scare')
}

export function advanceKeepers(game, world, commands, dt, emit) {
  const ghost = game.ghost
  let exposure = 0,
    reveal = 0,
    inSight = false
  game.keepers.forEach((cat, index) => {
    const cmd = commands[index]
    cat.active = !!cmd
    cat.fear = cmd ? fearLevel(dist(cat, ghost)) : 0
    cat.stun = Math.max(0, cat.stun - dt)
    if (!cmd || cat.stun) return
    const { x = 0, y = 0, u = 0, v = 0, pointer } = cmd
    cat.focus = !!cmd.focus
    cat.walk = world.move(cat, x, y, dt * (cat.focus ? pace.focus : pace.keeper)) > 0.01
    if (u || v) cat.a = Math.atan2(v, u)
    else if (pointer) cat.a = Math.atan2(pointer.y - cat.y, pointer.x - cat.x)
    else if (x || y) cat.a = Math.atan2(y, x)
    const angle = Math.atan2(ghost.y - cat.y, ghost.x - cat.x)
    const rangeToGhost = dist(cat, ghost)
    if (world.ray(cat, angle, rangeToGhost) < rangeToGhost) return
    inSight = true
    const lens = lensFor(cat)
    const delta = Math.acos(Math.cos(angle - cat.a))
    const edge = Math.max(rangeToGhost - lens.range, (delta - lens.half) * Math.max(rangeToGhost, 65))
    const light = Math.max(0, Math.min(1, (44 - edge) / 85))
    reveal = Math.max(reveal, light * light * (3 - 2 * light))
    if (delta < lens.half && rangeToGhost <= lens.range) exposure += cat.focus ? 1.6 : 1
  })
  if (exposure && !game.lit) emit('beam')
  game.lit = exposure > 0
  game.charge = Math.min(rules.captureSeconds, game.charge + exposure * dt)
  const ease = 1 - Math.exp(-dt * (reveal > game.mist ? 14 : 6))
  game.mist = inSight ? game.mist + (reveal - game.mist) * ease : 0
  if (game.mist < 0.01) game.mist = 0
}

export const scoreFor = (game, side) => game.seals.filter((s) => s.owner === side).length
export function resolveObjectives(game, dt, emit) {
  const count = game.keepers.filter((p) => p.active).length
  const hauntTime = game.human ? Math.max(4, 6.5 - 0.5 * count) : rules.practiceHauntSeconds
  for (const seal of game.seals) {
    if (seal.owner) continue
    const guards = game.keepers.filter((p) => p.active && !p.stun && dist(p, seal) < rules.ringRadius).length
    const haunting = !game.lit && dist(game.ghost, seal) < rules.ringRadius
    if (guards && !haunting)
      seal.v += (dt * (guards > 1 ? 1.25 : 1) * (seal.v < 0 ? 2 : 1)) / rules.restoreSeconds
    if (haunting && !guards) seal.v -= (dt * (seal.v > 0 ? 2 : 1)) / hauntTime
    if (Math.abs(seal.v) < 1) continue
    if (seal.v < 0) game.ghost.d = 0
    seal.v = seal.owner = Math.sign(seal.v)
    emit(seal.owner > 0 ? 'restore' : 'haunt')
  }
  const captured = game.charge >= rules.captureSeconds
  const restored = scoreFor(game, 1) >= rules.sealsToWin
  const haunted = scoreFor(game, -1) >= rules.sealsToWin
  if (!captured && !restored && !haunted && game.time > 0) return
  game.won = captured || restored
  game.reason = captured
    ? 'Ghost captured'
    : restored
      ? 'Three seals restored'
      : haunted
        ? 'Three seals haunted'
        : 'Midnight struck'
  game.mode = 'end'
  emit(game.won ? 'keepersWin' : 'ghostWins')
}
