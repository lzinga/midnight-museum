import test from 'node:test'
import assert from 'node:assert/strict'
import { createSession } from '../src/core/session.js'
import { createWorld } from '../src/core/world.js'
import { resolveObjectives } from '../src/core/rules.js'
import { fearLevel } from '../src/core/shared.js'
import { createLobby } from '../src/net/lobby.js'
import { createProtocol } from '../src/net/protocol.js'
import { createHaptics } from '../src/controls/haptics.js'
import { createMusic } from '../src/sound/music.js'
import { createAudio } from '../src/sound/audio.js'
import { createAmbience } from '../src/sound/ambience.js'
import { createFeedback } from '../src/sound/feedback.js'

globalThis.document = { hidden: false, getElementById: () => ({}) }
globalThis.performance = { now: () => 100 }

function room() {
  const session = createSession()
  session.screenMode = 'room'
  session.game = snapshot()
  const runtime = {
    session,
    world: { ray: (_, a, d) => d },
    menu: {},
    connection: {
      transmit(conn, data) {
        if (conn.blocked) return false
        conn.queue.push(structuredClone(data))
        return true
      },
    },
  }
  runtime.lobby = createLobby(runtime)
  runtime.protocol = createProtocol(runtime)
  return Object.assign(session, runtime.lobby, runtime.protocol, { world: runtime.world })
}
const link = () => ({ open: true, close() {}, metadata: { v: 2 }, queue: [] })
function snapshot() {
  return {
    seed: 7,
    mode: 'play',
    time: 180,
    charge: 0,
    lit: false,
    flash: 0,
    strike: 167,
    ghost: { x: 300, y: 500, a: 0, d: 0, b: 0 },
    seals: Array.from({ length: 5 }, () => ({ owner: 0, v: 0 })),
    keepers: Array.from({ length: 8 }, () => ({ x: 210, y: 200, a: 0, stun: 0 })),
  }
}
test('skipped sends, missing deltas and phase changes', () => {
  const r = room(),
    tx = link(),
    rx = link(),
    game = snapshot()
  const send = () => {
    r.publish(tx, game)
    return tx.queue.shift()
  }
  const initial = send()
  r.decodeFrame(rx, initial)
  tx.blocked = true
  game.time = 179
  assert.equal(send(), undefined)
  tx.blocked = false
  game.keepers[7].active = true
  const delta = send()
  assert.equal(delta.seq, 2)
  assert.ok(JSON.stringify(delta).length < JSON.stringify(initial).length / 3)
  const updated = r.decodeFrame(rx, delta)
  assert.equal(updated.state.time, 179)
  assert.equal(updated.state.keepers[7].active, true)
  game.ghost.x = 375
  send()
  game.charge = 1
  assert.equal(r.decodeFrame(rx, send()), null)
  assert.equal(rx.queue[0].sync, 1)
  r.networkMessage(tx, rx.queue.shift())
  assert.equal(r.decodeFrame(rx, send()).state.ghost.x, 375)
  assert.equal(r.decodeFrame(rx, delta), null)
  game.mode = 'pause'
  assert.equal(send().state.mode, 'pause')
})
test('keeper phone gets start permission only in join order and only in lobby', () => {
  const r = room(),
    tx = link(),
    rx = link(),
    ghost = link()
  r.guests = [{ conn: tx }]
  r.joinOrder(tx)
  const pad = {
    seed: 7,
    slot: 1,
    stunned: false,
    phase: 'lobby',
    a: 0,
    x: 0,
    y: 0,
    time: 180,
    flash: 0,
    owners: [0, 0, 0, 0, 0],
  }
  const update = () => {
    r.publish(tx, pad, true)
    return r.decodeFrame(rx, tx.queue.shift())
  }
  assert.equal(update().start, 1)
  r.channel = ghost
  r.joinOrder(ghost)
  r.paired = true
  assert.equal(update().start, 2)
  pad.phase = 'play'
  pad.flash = 0.72
  pad.x = 420
  assert.equal(update().start, undefined)
  pad.x = 422
  const frame = update()
  assert.equal(frame.flash, 0.72)
  assert.equal(frame.x, 422)
  assert.ok(!('ghost' in frame))
  tx.open = false
  assert.equal(r.firstPhone(), ghost)
})
test('each channel slows and recovers independently', () => {
  const r = room(),
    a = link(),
    b = link()
  r.linkState(a).slowUntil = 3000
  assert.equal(r.quality(a, 100), 2)
  assert.equal(r.quality(b, 100), 0)
  assert.equal(r.quality(a, 3001), 0)
  r.linkState(b).rtt = 150
  assert.equal(r.quality(b, 3001), 1)
})
test('hosting and a ghost alone never supply a keeper', () => {
  const r = room()
  r.paired = true
  assert.equal(r.ready(), false)
  r.pads = [0]
  assert.equal(r.ready(), true)
  r.pads = [null]
  r.guests = [{ conn: link() }]
  assert.equal(r.ready(), true)
})
test('keeper deltas hide the ghost outside reveals and behind walls', () => {
  const r = room(),
    tx = link(),
    rx = link(),
    s = snapshot()
  s.keepers[0].active = true
  const pad = {
    slot: 0,
    phase: 'play',
    seed: 7,
    stunned: false,
    x: 210,
    y: 200,
    a: 0,
    time: 180,
    flash: 0,
    owners: [0, 0, 0, 0, 0],
  }
  function update() {
    r.publish(tx, { ...pad, scene: r.keeperScene(s, 0) }, true)
    const data = r.decodeFrame(rx, tx.queue.shift())
    const copy = snapshot()
    r.unpackState(copy, data.scene)
    return copy.ghost.x
  }
  assert.equal(update(), 0)
  s.flash = 0.69
  assert.ok(r.visibleGhost(s) > 0.3 && r.visibleGhost(s) < 0.5)
  assert.equal(update(), 300)
  r.world.ray = () => 20
  assert.equal(update(), 0)
  r.world.ray = (_, a, d) => d
  s.flash = 0
  s.mist = 0.6
  assert.equal(update(), 300)
  s.mist = 0
  assert.equal(update(), 0)
})
test('Washington maps keep the same playable routes, goals and platforms across rounds', () => {
  const r = createWorld({ session: createSession() })
  const layout = (seed) => ({
    seals: r.generate(seed),
    paths: r.paths,
    rails: r.rails,
    nodes: r.nodes,
    den: r.den,
  })
  const unique = new Set()
  for (let seed = 0; seed < 3; seed++) {
    const map = layout(seed),
      { paths, seals, rails, nodes, den } = map
    assert.deepEqual(map, layout(seed + 3))
    unique.add(JSON.stringify(nodes))
    assert.equal(new Set(seals.map((s) => s.i)).size, 5)
    assert.ok(seals.every((s) => s.i !== den && s.i !== 0))
    const seen = new Set([0])
    function check(a, b) {
      const d = Math.hypot(a.x - b.x, a.y - b.y)
      for (let t = 0; t <= 1; t += 6 / d)
        assert.ok(r.clear(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t), 'blocked path on ' + seed)
      assert.equal(r.ray(a, Math.atan2(b.y - a.y, b.x - a.x), d), d)
    }
    for (const cell of seen)
      for (const edge of paths[cell]) {
        seen.add(edge.to)
        check(nodes[cell], nodes[edge.to])
      }
    assert.equal(seen.size, nodes.length)
    for (let i = 0; i < 8; i++)
      assert.ok(r.clear(nodes[0].x + ((i % 4) - 1.5) * 46, nodes[0].y + (Math.floor(i / 4) - 0.5) * 56))
    assert.equal(rails.length, 3)
    for (const { route } of rails) {
      assert.equal(route.length, 151)
      for (let j = 1; j < route.length; j++) check(route[j - 1], route[j])
    }
  }
  assert.equal(unique.size, 3)
})
test('warning strength increases without sharing the hidden ghost position', () => {
  const r = room(),
    s = snapshot()
  s.flash = 0
  s.keepers[0].active = true
  const viewer = snapshot()
  s.keepers[1].fear = 4
  for (const [level, d] of [600, 475, 310, 210, 130, 54].entries()) {
    s.ghost.x = s.keepers[0].x + d
    s.ghost.y = s.keepers[0].y
    s.keepers[0].fear = fearLevel(d)
    r.unpackState(viewer, r.keeperScene(s, 0))
    assert.equal(viewer.keepers[0].fear, level)
    assert.equal(viewer.keepers[1].fear, 0)
    assert.equal(viewer.ghost.x, 0)
  }
})
test('a rider stays on a crossing platform as it turns', () => {
  const session = createSession()
  const world = createWorld({ session })
  world.generate(142)
  const car = world.rails[0],
    rider = { ...car.route[0], active: true }
  session.game = { time: 180, keepers: [rider], ghost: { x: 0, y: 0 } }
  for (let j = 1; j <= 5400; j++) {
    session.game.time = 180 - j / 30
    world.ride(1 / 30)
    const pos = world.carriage(car, session.game.time)
    assert.ok(Math.hypot(pos.x - rider.x, pos.y - rider.y) < 0.01)
  }
})
test('closer warnings shorten intervals and increase vibration duration', () => {
  const r = createHaptics({ session: { lastPacket: 0 }, phone: { keeperLive: true } })
  navigator.vibrate = (ms) => (r.ms = ms)
  let duration = 0,
    interval = Infinity
  for (let i = 1; i <= 5; i++) {
    r.pulse(i, 0)
    assert.ok(r.ms > duration && r.pulseAt < interval)
    duration = r.ms
    interval = r.pulseAt
  }
  r.pulse(5, 800)
  assert.equal(r.ms, 0)
})
test('eight lobby places include the ghost, rotate on rematch and preserve phone priority', () => {
  const r = room()
  const players = Array.from({ length: 9 }, (_, i) => {
    const c = link()
    c.metadata.seat = String(i + 1).repeat(32)
    c.send = (m) => (c.reject = m.full)
    return c
  })
  r.acceptKeeper(players[0])
  assert.equal(r.ready(), false)
  for (const c of players.slice(1, 8)) r.acceptKeeper(c)
  assert.equal(r.ready(), true)
  assert.ok(r.drawGhost())
  const first = r.channel
  assert.equal(r.playerCount(), 8)
  assert.equal(r.guests.filter(Boolean).length, 7)
  r.acceptKeeper(players[8])
  assert.ok(players[8].reject)
  r.addPad(3)
  assert.equal(r.pads.filter((x) => x != null).length, 0)
  assert.ok(r.drawGhost())
  assert.notEqual(r.channel, first)
  r.returnGhost()
  assert.equal(r.firstPhone(), players[0])
  assert.equal(r.guests.filter(Boolean).length, 8)
})
test('controller players keep their seats while the only private screen becomes ghost', () => {
  const r = room()
  r.pads = [0, 1]
  r.guests = [{ conn: link() }]
  assert.ok(r.drawGhost())
  assert.ok(r.ready())
  assert.equal(r.playerCount(), 3)
  assert.equal(r.guests[0], null)
})
test('phase dash crosses walls, stops inside the manor and leaves no invalid landings', () => {
  const r = createWorld({ session: createSession() })
  r.ground.fill(1)
  for (let i = 0; i < r.ground.length; i++) if (i % r.cols >= 25 && i % r.cols < 30) r.ground[i] = 0
  const p = { x: 152, y: 165, a: 0, d: 0 }
  assert.equal(r.move(p, 1, 0, 55), 0)
  assert.ok(r.phaseDash(p))
  assert.equal(p.x, 362)
  assert.equal(p.d, 4)
  assert.equal(r.phaseDash({ x: 40, y: 100, a: Math.PI }), false)
  for (let seed = 1; seed <= 30; seed++)
    for (const s of r.generate(seed))
      for (let i = 0; i < 32; i++) {
        const g = { ...s, a: (i * Math.PI) / 16 }
        r.phaseDash(g)
        assert.ok(r.clear(g.x, g.y))
      }
})
test('countering a partial seal is faster and a haunted seal restores dash', () => {
  const game = {
    human: true,
    ghost: { x: 0, y: 0, d: 3 },
    keepers: [{ active: true, x: 100, y: 100 }],
    seals: [{ x: 0, y: 0, v: 0.5 }],
    time: 120,
  }
  resolveObjectives(game, 1.5, () => {})
  assert.equal(game.seals[0].v, 0)
  resolveObjectives(game, 6, () => {})
  assert.equal(game.seals[0].owner, -1)
  assert.equal(game.ghost.d, 0)
})
test('the TV sends the same timed draw in full snapshots and deltas for both roles', () => {
  const r = room(),
    s = snapshot(),
    ghost = link(),
    keeper = link()
  s.mode = 'draw'
  r.ritual = { slots: [0, 2, 4], winner: 2, at: 10 }
  const pad = {
    phase: 'draw',
    slot: 0,
    seed: s.seed,
    x: 0,
    y: 0,
    a: 0,
    time: 180,
    flash: 0,
    owners: [0, 0, 0, 0, 0],
  }
  for (let i = 0; i < 2; i++) {
    r.publish(ghost, s)
    r.publish(keeper, pad, true)
    for (const c of [ghost, keeper]) {
      const packet = c.queue.shift()
      assert.deepEqual(packet.draw, { winner: 2, slots: [0, 2, 4], elapsed: 90 })
      assert.equal(packet.start, undefined)
    }
  }
})
test('a frightened phone cries once per stun and ignores other players', () => {
  const heard = [],
    r = { effect: (name) => heard.push(name) }
  const feedback = createFeedback({ audio: r })
  const pad = { phase: 'play', seed: 7, owners: [0, 0, 0, 0, 0], stunned: false }
  feedback.phoneEffects(pad)
  feedback.phoneEffects({ ...pad, scene: [1, 2, 3] })
  assert.deepEqual(heard, [])
  pad.stunned = true
  for (let i = 0; i < 12; i++) feedback.phoneEffects(pad)
  feedback.phoneEffects({ ...pad, phase: 'pause' })
  feedback.phoneEffects(pad)
  assert.deepEqual(heard, ['scare'])
  feedback.phoneEffects({ ...pad, stunned: false })
  feedback.phoneEffects(pad)
  assert.deepEqual(heard, ['scare', 'scare'])
})
test('ghost hears actions and claimed seals once per transition', () => {
  const heard = [],
    r = { effect: (name) => heard.push(name) },
    state = snapshot()
  const feedback = createFeedback({ audio: r })
  feedback.phoneEffects({ state })
  state.ghost.b = 7
  state.ghost.d = 4
  state.lit = true
  state.seals[0].owner = 1
  feedback.phoneEffects({ state })
  feedback.phoneEffects({ state })
  assert.deepEqual(heard, ['boo', 'dash', 'beam', 'restore'])
})
test('music follows the closest active keeper, eases away and responds to nearby attacks', () => {
  const r = createMusic({ session: createSession() })
  const s = snapshot()
  s.ghost.x = 0
  s.ghost.y = 0
  s.keepers = [
    { x: 0, y: 0, active: false },
    { x: 700, y: 0, active: true },
  ]
  assert.equal(r.threat(s), 0)
  s.keepers[1].x = 300
  const mild = r.threat(s)
  assert.ok(mild > 0 && mild < 0.84)
  s.ghost.d = 4
  assert.equal(r.threat(s), 0.84)
  s.ghost.b = 7
  assert.equal(r.threat(s), 1)
  s.keepers[1].x = 700
  assert.equal(r.threat(s), 0)
  s.keepers[0].active = true
  assert.equal(r.threat(s), 1)
  s.mode = 'pause'
  assert.equal(r.threat(s), 0)
})
test('tempo is bounded and music ducks under scare hits without changing phone playback', () => {
  const session = { screenMode: 'room', game: snapshot() }
  Object.assign(session.game.keepers[0], session.game.ghost, { active: true })
  const audio = {
    sound: { music: true },
    ac: { currentTime: 5 },
    musicBus: { gain: { setTargetAtTime: (x) => (audio.gain = x) } },
  }
  const r = createMusic({ session, audio })
  r.song = { playbackRate: 1 }
  r.decks.push({ audio: r.song })
  r.filter = { frequency: { setTargetAtTime() {} } }
  for (let i = 0; i < 40; i++) r.score()
  assert.ok(r.song.playbackRate > 1.19 && r.song.playbackRate <= 1.2)
  r.duckUntil = 6
  r.score()
  assert.ok(audio.gain < 0.15)
  audio.ac.currentTime = 7
  session.game.keepers[0].active = false
  r.score()
  assert.ok(audio.gain > 0.3 && r.song.playbackRate > 1.15)
  for (let i = 0; i < 100; i++) r.score()
  assert.ok(r.song.playbackRate >= 0.96 && r.song.playbackRate < 0.97)
  session.phone = true
  session.game.keepers[0].active = true
  const prior = r.song.playbackRate
  r.score()
  assert.equal(r.song.playbackRate, prior)
})
test('a single lightning double buzz reaches both roles without proximity interruptions', () => {
  for (const keeperLive of [true, false]) {
    const patterns = []
    navigator.vibrate = (ms) => patterns.push(structuredClone(ms))
    const r = createHaptics({ session: { lastPacket: 100 }, phone: { keeperLive } })
    const feedback = createFeedback({ haptics: r, audio: { effect() {} } })
    const state = snapshot()
    function frame(flash) {
      state.flash = flash
      feedback.phoneEffects(
        keeperLive ? { seed: state.seed, phase: 'play', owners: [0, 0, 0, 0, 0], flash } : { state },
      )
    }
    frame(0)
    frame(0.75)
    frame(0.65)
    if (keeperLive) {
      r.pulse(0, 135)
      r.pulse(5, 200)
    }
    assert.deepEqual(patterns, [[68, 54, 36]])
    if (keeperLive) {
      r.pulse(5, 450)
      assert.equal(patterns.at(-1), 72)
    }
    r.buzzOn = false
    r.stopPulse()
    frame(0)
    frame(0.82)
    assert.equal(patterns.filter(Array.isArray).length, 1)
  }
})
test('thunder cycles through all five recordings without consecutive repeats', () => {
  const sounds = [],
    session = createSession()
  const r = createAudio({ session })
  r.ac = {
    createBufferSource: () => ({
      connect(target) {
        return target
      },
      start() {
        sounds.push(this.buffer)
      },
    }),
    createGain: () => ({ gain: {}, connect() {} }),
  }
  for (const name of r.thunderNames) r.clips[name] = name
  for (let i = 0; i < 30; i++) r.thunder()
  for (let i = 0; i < 30; i += 5) assert.equal(new Set(sounds.slice(i, i + 5)).size, 5)
  assert.ok(sounds.every((id, i) => !i || id !== sounds[i - 1]))
  session.phone = true
  r.thunder()
  assert.equal(sounds.length, 30)
})
function soundRoom() {
  const events = []
  const env = {
    art: [{ type: 2, x: 500, y: 100 }],
    chambers: [0, 1, 2].map((i) => ({ x: 400 * i, y: 0, w: 400, h: 500 })),
    pads: [null],
    ac: { state: 'running' },
    sound: { effects: true },
    sample: (id) => events.push(id),
  }
  Object.assign(
    env,
    createAmbience({ session: env, world: env, audio: env }, () => 0.5),
  )
  const cat = { active: true, x: 100, y: 180, walk: false, stun: 0, fear: 0 }
  const state = { seed: 8, human: true, time: 180, keepers: [cat], ghost: { x: 1000, y: 200 } }
  return {
    env,
    events,
    cat,
    state,
    at(elapsed) {
      state.time = 180 - elapsed
      env.houseSounds(state)
    },
  }
}
test('movement and first room entry trigger sparse cues, with no directional data', () => {
  const { at, cat, events } = soundRoom()
  at(0)
  at(3)
  assert.deepEqual(events, [])
  cat.walk = true
  at(4)
  at(5)
  cat.walk = false
  cat.x = 460
  at(7)
  at(10)
  cat.x = 180
  at(28)
  cat.x = 460
  at(30)
  assert.deepEqual(events, ['foley/wood1', 'foley/voices'])
})
test('display rattles are delayed, rate limited and discarded between hunts', () => {
  const { at, state, events } = soundRoom()
  at(0)
  state.ghost.x = 470
  at(7)
  at(7.8)
  assert.deepEqual(events, [])
  state.ghost.x = 900
  at(9)
  state.ghost.x = 480
  at(10)
  at(15)
  assert.deepEqual(events, ['foley/frame', 'foley/glass'])
  state.ghost.x = 900
  at(26)
  state.ghost.x = 480
  at(27)
  state.seed++
  at(0)
  at(4)
  assert.equal(events.length, 2)
})
test('only local cats trigger TV breathing and the clock counts down once a second', () => {
  const { at, env, cat, events } = soundRoom()
  cat.fear = 5
  at(0)
  at(3)
  assert.deepEqual(events, [])
  env.pads[0] = 0
  at(4)
  at(5)
  cat.fear = 0
  at(60)
  at(60.3)
  at(168)
  at(169)
  at(169.2)
  at(180)
  assert.deepEqual(events, ['foley/breath', 'foley/bell', 'foley/tock', 'foley/tick', 'foley/bell'])
  env.sound.effects = false
  env.catBreath(9, 100, true)
  assert.equal(events.length, 5)
})
test('music waits for the next stream and resumes a muted crossfade without stacking tracks', () => {
  const r = {
    phone: false,
    selectedMap: 0,
    screenMode: 'room',
    sound: { music: true },
    document: { hidden: false },
    ac: { currentTime: 0 },
    Audio: class {
      paused = true
      readyState = 3
      duration = 130
      playbackRate = 1
      async play() {
        this.paused = false
      }
      pause() {
        this.paused = true
      }
    },
  }
  const music = createMusic({ session: r, audio: r })
  for (let i = 0; i < 2; i++)
    music.decks.push({
      audio: new r.Audio(),
      gain: {
        gain: {
          value: 1,
          setTargetAtTime(n) {
            this.value = n
          },
        },
      },
    })
  music.song = music.decks[0].audio
  music.startTrack()
  const [out, next] = music.decks
  assert.equal(out.audio.src, 'audio/ghouls.mp3')
  out.audio.currentTime = 127
  next.audio.readyState = 1
  const step = () => {
    r.ac.currentTime += 0.1
    music.blend(1.1)
  }
  step()
  step()
  assert.equal(out.gain.gain.value, 1)
  assert.equal(next.gain.gain.value, 0)
  next.audio.readyState = 3
  for (let i = 0; i < 18; i++) step()
  assert.ok(Math.abs(out.gain.gain.value ** 2 + next.gain.gain.value ** 2 - 1) < 1e-6)
  assert.equal(out.audio.playbackRate, next.audio.playbackRate)
  r.sound.music = false
  music.startTrack()
  assert.ok(music.decks.every((d) => d.audio.paused))
  r.sound.music = true
  music.startTrack()
  assert.ok(music.decks.every((d) => !d.audio.paused))
  for (let i = 0; i < 20; i++) step()
  assert.ok(out.audio.paused && !next.audio.paused)
  assert.equal(next.gain.gain.value, 1)
})
