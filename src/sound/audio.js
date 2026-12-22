export function createAudio(runtime) {
  const { session } = runtime
  let ac
  let musicBus
  let fxBus
  const sound = {
    music: true,
    effects: true,
  }
  function showSound() {
    for (const b of document.querySelectorAll('[data-sound]')) {
      const k = b.dataset.sound
      b.textContent = (k === 'music' ? '♫ Music' : 'Effects') + (sound[k] ? ' on' : ' off')
      b.setAttribute('aria-pressed', sound[k])
    }
    mix()
  }
  function mix() {
    if (!ac) return
    const audible = !document.hidden
    if (!audible || !sound.music || session.phone || session.screenMode === 'entry')
      musicBus.gain.setTargetAtTime(0, ac.currentTime, 0.025)
    runtime.music.startTrack()
    runtime.music.score()
    mixRain()
    fxBus.gain.setTargetAtTime(sound.effects && audible ? 1 : 0, ac.currentTime, 0.012)
  }
  function unlock(e) {
    const eventTarget = e?.target?.closest?.('button')
    if (!window.AudioContext && !window.webkitAudioContext) return
    try {
      if (!ac) {
        ac = new (window.AudioContext || window.webkitAudioContext)()
        musicBus = ac.createGain()
        fxBus = ac.createGain()
        for (const bus of [musicBus, fxBus]) {
          bus.gain.value = 0
          bus.connect(ac.destination)
        }
        loadRecordings()
        runtime.music.setupScore()
        if (eventTarget?.id !== 'joinGame') mix()
        else fxBus.gain.value = sound.effects ? 1 : 0
      }
      if (ac.state !== 'running') ac.resume().catch(() => {})
      if (runtime.music.song?.paused && eventTarget?.id !== 'joinGame') runtime.music.startTrack()
    } catch {}
  }
  function voice(bus, hz, at, len, vol, wave = 'sine', attack = 0.008, end = hz) {
    const o = ac.createOscillator(),
      v = ac.createGain()
    o.type = wave
    o.frequency.setValueAtTime(hz, at)
    o.frequency.exponentialRampToValueAtTime(end, at + len)
    v.gain.setValueAtTime(0.00001, at)
    v.gain.linearRampToValueAtTime(vol, at + attack)
    v.gain.exponentialRampToValueAtTime(0.00001, at + len)
    o.connect(v)
    v.connect(bus)
    o.start(at)
    o.stop(at + len + 0.02)
  }
  // Short filtered air bursts and sliding harmonics share the device's FX mute.
  let airBuffer
  function effect(name, step = 0) {
    if (name === 'keepersWin' || name === 'ghostWins') return tone(name === 'keepersWin' ? 740 : 150, 0.8)

    if (!ac || !sound.effects || document.hidden || ac.state !== 'running') return
    const t = ac.currentTime + 0.005
    function note(hz, end, len, vol, delay = 0, wave = 'sine', attack = 0.008) {
      voice(fxBus, hz, t + delay, len, vol, wave, attack, end)
    }
    function air(from, to, len, level, delay = 0) {
      if (!airBuffer) {
        airBuffer = ac.createBuffer(1, ac.sampleRate, ac.sampleRate)
        const data = airBuffer.getChannelData(0)
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
      }
      const src = ac.createBufferSource(),
        filter = ac.createBiquadFilter(),
        v = ac.createGain(),
        at = t + delay
      src.buffer = airBuffer
      filter.type = 'bandpass'
      filter.Q.value = 1.25
      filter.frequency.setValueAtTime(from, at)
      filter.frequency.exponentialRampToValueAtTime(to, at + len)
      v.gain.setValueAtTime(0, at)
      v.gain.linearRampToValueAtTime(level, at + 0.028)
      v.gain.exponentialRampToValueAtTime(0.0001, at + len)
      src.connect(filter)
      filter.connect(v)
      v.connect(fxBus)
      src.start(at)
      src.stop(at + len)
    }
    switch (name) {
      case 'roll':
        note(450 + step * 32, 330, 0.104, 0.068, 0, 'triangle')
        note(1460 + step * 24, 1270, 0.073, 0.03)
        break
      case 'scare':
        accent(true)
        break
      case 'boo':
        accent(false)
        break
      case 'dash':
        air(2900, 210, 0.52, 0.24)
        note(810, 99, 0.3, 0.078, 0, 'triangle')
        break
      case 'storm':
        runtime.ambience.foley('switch', 0.125, 0.045)
        runtime.ambience.foley('arc', 0.093, 0.109)
        runtime.ambience.foley('switch', 0.088, 0.385)
        thunder()
        break
      case 'restore':
        ;[523, 659, 784, 1047].forEach((f, i) => note(f, f, 1, 0.068, 0.105 * i))
        break
      case 'haunt':
        air(480, 1800, 0.85, 0.13)
        ;[587, 440, 349, 147].forEach((f, i) => note(f, f * 0.88, 1.25, 0.086, 0.126 * i, 'triangle', 0.032))
        break
      case 'beam':
        note(730, 1190, 0.26, 0.048)
        note(1460, 2200, 0.29, 0.023, 0.04)
        break
    }
  }
  // Compare primitive values because the network decoder reuses its state object.
  function tone(hz, sec, end = hz, delay = 0) {
    if (!ac || !sound.effects) return
    voice(fxBus, hz, ac.currentTime + delay, sec, 0.085, 'sine', 0.005, end)
  }
  // Stream only on the shared screen. Media playbackRate keeps the original pitch
  // on browsers supporting time stretching, with no decoded songs held in memory.
  // Separate clips keep the cat audible over the short orchestral accents.
  // Silas by Dan Crosby, CC BY-SA 3.0. Instrument credits and edits in README.
  const clips = {}
  let nextSting = 0
  function loadRecordings() {
    for (const id of ['silas', 'sting', 'sting2', 'boo']) fetchClip(id)
  }
  // Ambience stays on the TV. The only proximity sound on a phone uses the
  // same coarse fear band already sent to that keeper. No left/right cues.
  function sample(id, level, delay = 0) {
    if (!clips[id]) return
    const player = ac.createBufferSource(),
      gain = ac.createGain()
    player.buffer = clips[id]
    gain.gain.value = level
    player.connect(gain).connect(fxBus)
    player.start(ac.currentTime + 0.005 + delay)
  }
  // Only the host and local practice need the weather recordings.
  const thunderNames = ['clap', 'strike', 'rumble', 'crack', 'dry']
  let rainSource
  let rainGain
  let lastThunder = ''
  let thunderBag = []
  const pendingClips = new Set()
  async function fetchClip(id) {
    if (clips[id] || pendingClips.has(id)) return
    pendingClips.add(id)
    try {
      const res = await fetch('audio/' + id + '.mp3')
      if (!res.ok) throw Error(res.status)
      clips[id] = await ac.decodeAudioData(await res.arrayBuffer())
      if (id === 'rain') mixRain()
    } catch (err) {
      console.warn('Audio unavailable', id, err)
    } finally {
      pendingClips.delete(id)
    }
  }
  function mixRain() {
    const active =
      !session.phone &&
      (session.screenMode === 'room' || (session.screenMode === 'home' && session.game.mode === 'play'))
    const audible = active && sound.effects && !document.hidden
    if (sound.effects && (active || session.screenMode === 'entry' || session.phone)) {
      for (const id of runtime.ambience.playerClips) fetchClip('foley/' + id)
    }
    if (audible) {
      for (const id of runtime.ambience.roomClips) fetchClip('foley/' + id)
      fetchClip('rain')
      for (const id of thunderNames) fetchClip(id)
      if (clips.rain && !rainSource) {
        rainSource = ac.createBufferSource()
        rainGain = ac.createGain()
        rainSource.buffer = clips.rain
        rainSource.loop = true
        rainGain.gain.value = 0
        rainSource.connect(rainGain).connect(fxBus)
        rainSource.start()
      }
    }
    if (rainGain)
      rainGain.gain.setTargetAtTime(
        audible ? (session.game.mode === 'play' ? 0.105 : 0.065) : 0,
        ac.currentTime,
        0.4,
      )
  }
  function thunder() {
    if (session.phone) return
    if (!thunderBag.length) thunderBag = thunderNames.filter((id) => clips[id])
    if (!thunderBag.length) return
    const options = thunderBag.filter((id) => id !== lastThunder)
    const pool = options.length ? options : thunderBag
    lastThunder = pool[Math.floor(Math.random() * pool.length)]
    thunderBag.splice(thunderBag.indexOf(lastThunder), 1)
    sample(lastThunder, 0.38, 0.075)
  }
  function accent(hit) {
    runtime.music.duckUntil = ac.currentTime + (hit ? 1.55 : 0.48)
    runtime.music.score()
    // TV and ghost hear the cry on Boo. Only struck keepers hear it on their phones.
    if (!hit || session.handheld) runtime.ambience.foley('cry', 0.185)
    if (hit) {
      runtime.ambience.foley('ghost', 0.42)
      sample(nextSting++ % 2 ? 'sting2' : 'sting', 0.22)
      sample('silas', 0.58, 0.24)
    } else sample('boo', 0.34)
  }
  function bind() {
    for (const kind of Object.keys(sound)) {
      try {
        sound[kind] = localStorage.getItem('museum-' + kind) !== 'off'
      } catch {}
      for (const group of document.querySelectorAll('.sound')) {
        const b = document.createElement('button')
        b.className = 'glass'
        b.dataset.sound = kind
        b.onclick = () => {
          unlock()
          sound[kind] = !sound[kind]
          try {
            localStorage.setItem('museum-' + kind, sound[kind] ? 'on' : 'off')
          } catch {}
          showSound()
          if (sound[kind]) tone(660, 0.14)
        }
        group.append(b)
      }
    }
    showSound()
    document.addEventListener('visibilitychange', mix)
    addEventListener('keydown', unlock, true)
    addEventListener(
      'click',
      (e) => {
        const b = e.target.closest('button')
        if (!b || b.dataset.sound) return
        unlock(e)
        const back = ['cancel', 'back', 'exitPad', 'prevCat'].includes(b.id)
        tone(back ? 520 : 680, 0.1, back ? 290 : 930)
        tone(back ? 330 : 1020, 0.17, back ? 260 : 980, 0.045)
      },
      true,
    )
  }
  return {
    clips,
    get ac() {
      return ac
    },
    set ac(value) {
      ac = value
    },
    get musicBus() {
      return musicBus
    },
    set musicBus(value) {
      musicBus = value
    },
    get fxBus() {
      return fxBus
    },
    set fxBus(value) {
      fxBus = value
    },
    sample,
    thunder,
    thunderNames,
    sound,
    effect,
    tone,
    mix,
    unlock,
    bind,
  }
}
