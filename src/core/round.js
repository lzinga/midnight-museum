import { createRoundState } from './rules.js'
import { parks } from '../content/maps.js'
import { $, gentle } from '../core/shared.js'
import { seats } from '../content/cats.js'
export function createRound(runtime) {
  const { session } = runtime
  function reset(mode) {
    if (session.ritual) hideDraw()
    if (mode === 'lobby' && session.game?.human && session.ghostSlot >= 0) runtime.lobby.returnGhost()
    session.emptyPause = false
    if (mode === 'play') runtime.gallery.getEngine()
    const seed =
      (crypto.getRandomValues(new Uint32Array(1))[0] % 1000000000) * parks.length + session.selectedMap
    session.game = createRoundState(mode, seed, runtime.world)
    runtime.render.paintFloor()
    runtime.simulation.resetBot()
  }
  // The TV alone selects the seat. Each screen rolls the same portraits against
  // the TV's elapsed time, including a phone reconnecting during the reveal.
  const revealAt = 2460
  const drawDuration = 4350
  function showDraw(info, slot, elapsed = 0) {
    if (session.ritual) {
      // Catch up if the local animation was suspended between snapshots.
      session.ritual.at = Math.min(session.ritual.at, performance.now() - elapsed)
      return
    }
    session.ritual = {
      ...info,
      slot,
      at: performance.now() - elapsed,
      step: -1,
    }
    $('ritual').hidden = false
    $('ritual').classList.remove('chosen')
    $('drawTitle').textContent = 'Who will haunt?'
    $('drawHint').textContent = slot == null ? 'The museum is choosing…' : 'You are Player ' + (slot + 1)
  }
  function hideDraw() {
    session.ritual = null
    $('ritual').hidden = true
  }
  function rollDraw(now) {
    const r = session.ritual,
      age = Math.max(0, now - r.at)
    const final = age >= revealAt
    const steps = gentle.matches ? 1 : 16
    const step = final
      ? steps
      : Math.min(steps - 1, Math.floor(steps * (1 - Math.pow(1 - age / revealAt, 1.62))))
    if (step !== r.step) {
      r.step = step
      const index = r.slots.indexOf(r.winner)
      const i = r.slots[(index + step - steps + steps * r.slots.length) % r.slots.length]
      const ghost = final && (r.slot == null || r.slot === r.winner)
      const face = final && r.slot != null ? r.slot : i
      const mystery = !final && r.slots.length === 1 && step % 2 === 0
      $('drawCat').hidden = ghost
      $('drawCat').style.filter = mystery ? 'brightness(.12) drop-shadow(0 0 10px #91dfce)' : ''
      $('wisp').toggleAttribute('hidden', !ghost)
      if (!ghost) {
        const ctx = $('drawCat').getContext('2d')
        ctx.clearRect(0, 0, 240, 240)
        runtime.gallery.avatar(ctx, seats[face], 240)
        if (!gentle.matches)
          $('drawCat').animate?.(
            [
              {
                transform: 'scale(.84) rotate(-5deg)',
              },
              {
                transform: 'scale(1)',
              },
            ],
            {
              duration: final ? 380 : 105,
            },
          )
      }
      if (final) {
        $('ritual').classList.add('chosen')
        $('drawTitle').textContent = 'The hunt begins'
        $('drawName').textContent =
          r.slot == null
            ? 'Player ' + (r.winner + 1) + ' is the ghost!'
            : ghost
              ? 'You’re the ghost!'
              : 'You’re a keeper!'
        $('drawHint').textContent =
          r.slot == null
            ? 'Keepers, light your lanterns'
            : ghost
              ? 'Dash through walls · Boo to scare'
              : 'Light the ghost · Restore three seals'
        runtime.audio.effect(ghost ? 'haunt' : 'restore')
      } else {
        $('drawName').textContent = mystery ? 'Who’s there?' : 'Player ' + (i + 1)
        runtime.audio.effect('roll', step)
      }
    }
    if (!session.phone && age >= drawDuration) {
      hideDraw()
      if (!runtime.lobby.ready()) {
        reset('lobby')
        return
      }
      session.remote = {}
      session.lastInput = 0
      session.game.mode = 'play'
    }
  }
  function start() {
    if (
      session.ritual ||
      session.phone ||
      !(session.screenMode === 'home' || (session.screenMode === 'room' && runtime.lobby.ready()))
    )
      return
    if (session.screenMode === 'room' && !runtime.lobby.drawGhost()) return
    document.querySelector('footer span').textContent = session.paired
      ? 'Spectator · P pause · Esc lobby'
      : 'WASD move · Mouse or arrows aim · Space focus'
    session.autoPaused = false
    reset('play')
    session.game.human = session.paired
    runtime.input.mouse = null
    session.remote = {}
    runtime.music.roundIndex++
    runtime.music.pressure = 0
    runtime.music.duckUntil = 0
    runtime.music.startTrack()
    if (session.paired) {
      session.game.mode = 'draw'
      const slots = session.guests.flatMap((g, i) => (g?.conn.open || i === session.ghostSlot ? [i] : []))
      showDraw(
        {
          winner: session.ghostSlot,
          slots,
        },
        null,
      )
    } else runtime.audio.tone(550, 0.2)
  }
  function pause() {
    if (session.phone) return
    if (session.game.mode === 'play') session.game.mode = 'pause'
    else if (session.game.mode === 'pause' && (!session.game.human || runtime.lobby.ready()))
      session.game.mode = 'play'
  }
  function bind() {
    $('start').onclick = start
    $('again').onclick = () => (session.game.mode === 'pause' ? pause() : start())
    $('back').onclick = () => (session.phone ? runtime.connection.leave() : reset('lobby'))
  }
  return {
    start,
    reset,
    pause,
    hideDraw,
    showDraw,
    rollDraw,
    bind,
  }
}
