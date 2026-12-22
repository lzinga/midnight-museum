export function createFeedback(runtime) {
  // Compare primitive values because the network decoder reuses its state object.
  let audioFrame
  function phoneEffects(m) {
    const s = m.state,
      seed = s?.seed ?? m.seed
    const phase = s?.mode ?? m.phase
    if (phase !== 'play') {
      if (phase !== 'pause') audioFrame = null
      return
    }
    const next = {
      seed,
      flash: s?.flash ?? m.flash ?? 0,
      stunned: !!m.stunned,
      boo: s?.ghost.b || 0,
      dash: s?.ghost.d || 0,
      lit: !!s?.lit,
      owners: m.owners || s.seals.map((o) => o.owner || 0),
    }
    const prev = audioFrame
    audioFrame = next
    if (next.stunned && (!prev?.stunned || prev.seed !== seed)) runtime.audio.effect('scare')
    if (!prev || prev.seed !== seed) return
    if (next.flash > 0 && next.flash > prev.flash + 0.05) runtime.haptics.lightningBuzz(performance.now())
    if (next.boo > prev.boo + 1) runtime.audio.effect('boo')
    if (next.dash > prev.dash + 1) runtime.audio.effect('dash')
    if (next.lit && !prev.lit) runtime.audio.effect('beam')
    next.owners.forEach((side, i) => {
      if (side && !prev.owners[i]) runtime.audio.effect(side > 0 ? 'restore' : 'haunt')
    })
  }
  return {
    phoneEffects,
    get audioFrame() {
      return audioFrame
    },
    set audioFrame(value) {
      audioFrame = value
    },
  }
}
