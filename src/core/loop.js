export function createLoop(runtime) {
  const { session } = runtime
  let last = 0
  let prior = 0
  let mixedMode
  function loop(now) {
    let dt = Math.min(0.05, (now - last) / 1000)
    last = now
    runtime.input.poll()
    if (session.ritual) {
      runtime.round.rollDraw(now)
      prior = now
      requestAnimationFrame(loop)
      return
    }
    if (mixedMode !== session.game.mode) {
      mixedMode = session.game.mode
      runtime.audio.mix()
    }
    if (!session.phone && session.game.mode === 'play' && session.game.human && !runtime.lobby.hasKeepers()) {
      session.game.mode = 'pause'
      session.emptyPause = true
    }
    if (
      !session.phone &&
      session.emptyPause &&
      session.game.mode === 'pause' &&
      runtime.lobby.ready() &&
      now - session.lastPacket < 1500
    ) {
      session.emptyPause = false
      session.game.mode = 'play'
    }
    if (!session.phone && session.game.mode === 'play') {
      let left = Math.min(0.2, (now - (prior || now)) / 1000)
      while (left > 0 && session.game.mode === 'play') {
        let step = Math.min(left, 0.035)
        runtime.simulation.tick(step, runtime.input.commands(now), runtime.audio.effect)
        runtime.ambience.houseSounds(session.game)
        left -= step
      }
    }
    prior = now
    if (session.handheld) {
      runtime.phone.chartLoop(now, dt)
      requestAnimationFrame(loop)
      return
    }
    runtime.menu.present(now, dt)
    requestAnimationFrame(loop)
  }
  return { loop }
}
