import { dist } from '../core/shared.js'
export function createMusic(runtime) {
  const { session } = runtime
  // Stream only on the shared screen. Media playbackRate keeps the original pitch
  // on browsers supporting time stretching, with no decoded songs held in memory.
  const songs = ['audio/ghouls.mp3', 'audio/mansion.mp3', 'audio/manor.mp3']
  const decks = []
  let song
  let filter
  let roundIndex = -1
  let lastRound = -2
  let loadedSong = -1
  let wanted = 0
  let fade = null
  let pressure = 0
  let duckUntil = 0
  function threat(state) {
    if (state.mode !== 'play') return 0
    const g = state.ghost
    let closest = Infinity
    for (const cat of state.keepers) if (cat.active) closest = Math.min(closest, dist(cat, g))
    const x = Math.max(0, Math.min(1, (560 - closest) / 480))
    const proximity = x * x * (3 - 2 * x)
    const attack = closest < 350 && g.b > 5.9 ? 1 : closest < 500 && g.d > 3.48 ? 0.84 : 0
    return Math.max(proximity, attack)
  }
  function startTrack() {
    if (!song) return
    if (session.phone || session.screenMode === 'entry' || document.hidden || !runtime.audio.sound.music) {
      for (const d of decks) d.audio.pause()
      return
    }
    if (lastRound !== roundIndex) {
      lastRound = roundIndex
      wanted = roundIndex <= 0 ? session.selectedMap : (loadedSong + 1) % songs.length
    }
    if (fade && fade.old.audio.paused && !fade.old.audio.ended) {
      fade.time = runtime.audio.ac.currentTime
      fade.old.audio.play().catch(() => {})
    }
    if (loadedSong !== wanted && !fade) changeTrack(wanted)
    else if (song.paused) song.play().catch(() => {})
  }
  function prepare(d, i) {
    if (d.track === i) return
    d.track = i
    d.audio.src = songs[i]
    d.audio.preload = 'auto'
  }
  function changeTrack(i) {
    const old = decks.find((d) => d.audio === song)
    const next = loadedSong < 0 ? old : decks.find((d) => d !== old)
    prepare(next, i)
    next.audio.currentTime = 0
    next.audio.playbackRate = song.playbackRate
    if (next !== old) {
      next.gain.gain.value = 0
      fade = {
        old,
        next,
        elapsed: 0,
        time: runtime.audio.ac.currentTime,
      }
    }
    song = next.audio
    loadedSong = i
    song.play().catch(() => {})
  }
  function setupScore() {
    filter = runtime.audio.ac.createBiquadFilter()
    filter.type = 'lowpass'
    filter.Q.value = -4
    filter.connect(runtime.audio.musicBus)
    for (let j = 0; j < 2; j++) {
      const audio = new Audio(),
        gain = runtime.audio.ac.createGain()
      audio.preservesPitch = true
      audio.webkitPreservesPitch = true
      runtime.audio.ac.createMediaElementSource(audio).connect(gain).connect(filter)
      decks.push({
        audio,
        gain,
        track: -1,
      })
    }
    song = decks[0].audio
    setInterval(score, 100)
  }
  function blend(rate) {
    const now = runtime.audio.ac.currentTime
    for (const d of decks) if (Math.abs(d.audio.playbackRate - rate) > 0.003) d.audio.playbackRate = rate
    if (fade) {
      const { old, next } = fade
      // Keep the outgoing track up until the incoming stream actually starts.
      if (song.readyState >= 3 && !song.paused) fade.elapsed += Math.min(0.2, now - fade.time)
      fade.time = now
      const f = Math.min(1, fade.elapsed / 3.5)
      old.gain.gain.setTargetAtTime(Math.cos((f * Math.PI) / 2), now, 0.055)
      next.gain.gain.setTargetAtTime(Math.sin((f * Math.PI) / 2), now, 0.055)
      if (f === 1) {
        old.audio.pause()
        fade = null
        if (wanted !== loadedSong) changeTrack(wanted)
      }
      return
    }
    const remaining = (song.duration - song.currentTime) / rate
    const i = (loadedSong + 1) % songs.length
    if (remaining < 14)
      prepare(
        decks.find((d) => d.audio !== song),
        i,
      )
    if (song.ended || remaining <= 4.4) changeTrack((wanted = i))
  }
  function score() {
    if (
      !song ||
      session.phone ||
      session.screenMode === 'entry' ||
      document.hidden ||
      !runtime.audio.sound.music
    )
      return
    const target = threat(session.game)
    // Danger rises quickly, then ebbs slowly as the ghost leaves the room.
    pressure += (target - pressure) * (target > pressure ? 0.22 : 0.052)
    const rate = session.game.mode === 'play' ? 0.96 + pressure * 0.24 : 1
    blend(rate)
    const t = runtime.audio.ac.currentTime
    filter.frequency.setTargetAtTime(session.game.mode === 'play' ? 6700 + pressure * 11500 : 17500, t, 0.25)
    const base =
      session.game.mode === 'pause'
        ? 0.09
        : session.game.mode === 'draw'
          ? 0.16
          : session.game.mode === 'play'
            ? 0.33 + pressure * 0.1
            : 0.3
    const duck = t < duckUntil
    runtime.audio.musicBus.gain.setTargetAtTime(base * (duck ? 0.32 : 1), t, duck ? 0.028 : 0.26)
  }
  // Separate clips keep the cat audible over the short orchestral accents.
  // Silas by Dan Crosby, CC BY-SA 3.0. Instrument credits and edits in README.
  return {
    threat,
    blend,
    startTrack,
    score,
    decks,
    get filter() {
      return filter
    },
    set filter(value) {
      filter = value
    },
    get song() {
      return song
    },
    set song(value) {
      song = value
    },
    get pressure() {
      return pressure
    },
    set pressure(value) {
      pressure = value
    },
    get duckUntil() {
      return duckUntil
    },
    set duckUntil(value) {
      duckUntil = value
    },
    get loadedSong() {
      return loadedSong
    },
    set loadedSong(value) {
      loadedSong = value
    },
    get roundIndex() {
      return roundIndex
    },
    set roundIndex(value) {
      roundIndex = value
    },
    setupScore,
  }
}
