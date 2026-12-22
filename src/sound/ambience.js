import { dist } from '../core/shared.js'
export function createAmbience(runtime, random = Math.random) {
  const { session } = runtime
  // Ambience stays on the TV. The only proximity sound on a phone uses the
  // same coarse fear band already sent to that keeper. No left/right cues.
  const roomClips = [
    'wood1',
    'wood2',
    'frame',
    'glass',
    'bell',
    'tick',
    'tock',
    'voices',
    'voices2',
    'switch',
    'arc',
  ]
  const playerClips = ['ghost', 'cry', 'breath', 'breath2']
  function foley(id, gain, delay = 0) {
    if (
      !runtime.audio.ac ||
      !runtime.audio.sound.effects ||
      document.hidden ||
      runtime.audio.ac.state !== 'running'
    )
      return
    runtime.audio.sample('foley/' + id, gain, delay)
  }
  let breathSeed
  let breathAt = 0
  let breathVariant = 0
  function catBreath(seed, remaining, afraid) {
    const elapsed = 180 - remaining
    if (seed !== breathSeed) {
      breathSeed = seed
      breathAt = 0
    }
    if (!afraid || elapsed < breathAt) return
    breathAt = elapsed + 6 + random() * 5
    foley(breathVariant++ % 2 ? 'breath2' : 'breath', 0.078)
  }
  let house
  function houseSounds(state) {
    const elapsed = 180 - state.time,
      second = Math.max(0, Math.ceil(state.time))
    if (house?.seed !== state.seed)
      house = {
        seed: state.seed,
        second: 180,
        visited: new Set(),
        scan: 0,
        step: 1.2,
        whisper: 5,
        rattle: 4,
        nearFrame: false,
        pending: null,
        wood: 0,
        voice: 0,
      }
    const h = house
    if (second !== h.second) {
      h.second = second
      if ([120, 60, 30, 0].includes(second)) foley('bell', second === 0 ? 0.16 : 0.079)
      else if (second <= 12) foley(second % 2 ? 'tick' : 'tock', 0.079)
    }
    if (elapsed < h.scan) return
    h.scan = elapsed + 0.12
    const cats = state.keepers.filter((p) => p.active)
    if (elapsed >= h.step && cats.some((p) => p.walk && !p.stun)) {
      foley(h.wood++ % 2 ? 'wood2' : 'wood1', 0.046)
      h.step = elapsed + 3.5 + random() * 5
    }
    // Only a TV-controlled cat needs its breathing here. Remote cats hear it privately.
    catBreath(
      state.seed,
      state.time,
      state.keepers.some(
        (p, i) => p.active && !p.stun && p.fear >= 3 && (!state.human || session.pads[i] != null),
      ),
    )
    // First crossing into a room, once per team. The ghost never triggers a whisper.
    for (const room of runtime.world.chambers) {
      if (
        h.visited.has(room) ||
        !cats.some((p) => p.x >= room.x && p.x < room.x + room.w && p.y >= room.y && p.y < room.y + room.h)
      )
        continue
      h.visited.add(room)
      if (elapsed < h.whisper) continue
      h.whisper = elapsed + 13 + random() * 6
      foley(h.voice++ % 2 ? 'voices2' : 'voices', 0.057)
    }
    // A passing ghost can disturb a wall display. Wait a variable interval
    // before playing the rattle, independent of movement speed or distance.
    const g = state.ghost,
      near = runtime.world.art.some((o) => o.type < 5 && dist(o, g) < 245)
    if (near && !h.nearFrame && elapsed >= h.rattle && random() < 0.68) {
      h.pending = elapsed + 0.75 + random() * 1.65
      h.rattle = elapsed + 12 + random() * 9
    }
    h.nearFrame = near
    if (h.pending != null && elapsed >= h.pending) {
      h.pending = null
      foley('frame', 0.051)
      foley('glass', 0.032, 0.074)
    }
  }
  return {
    roomClips,
    houseSounds,
    catBreath,
    foley,
    playerClips,
  }
}
