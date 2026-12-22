import { $ } from '../core/shared.js'
export function createHaptics(runtime) {
  const { session } = runtime
  const pulses = [
    [0, 0],
    [18, 1100],
    [27, 810],
    [38, 565],
    [53, 375],
    [72, 235],
  ]
  let buzzOn = true
  let pulseAt = 0
  let lastFear = 0
  let lightningUntil = 0
  function stopPulse() {
    if ((lastFear || lightningUntil) && navigator.vibrate)
      try {
        navigator.vibrate(0)
      } catch {}
    pulseAt = lastFear = lightningUntil = 0
  }
  function lightningBuzz(now) {
    if (!buzzOn || document.hidden || !navigator.vibrate || now < lightningUntil) return
    try {
      navigator.vibrate([68, 54, 36])
    } catch {
      return
    }
    lightningUntil = now + 240
    pulseAt = now + 320
    lastFear = 0
  }
  function pulse(level, now) {
    // Do not let a proximity pulse or an all-clear cancel the lightning pattern.
    if (now < lightningUntil && buzzOn && runtime.phone.keeperLive && !document.hidden) return
    lightningUntil = 0
    if (
      !level ||
      !buzzOn ||
      !runtime.phone.keeperLive ||
      document.hidden ||
      now - session.lastPacket > 650 ||
      !navigator.vibrate
    )
      return stopPulse()
    if (now >= pulseAt || (lastFear !== level && level > lastFear)) {
      const [duration, interval] = pulses[level]
      try {
        navigator.vibrate(duration)
      } catch {}
      pulseAt = now + interval
    }
    lastFear = level
  }
  function buzzLabel() {
    $('ghostBuzz').textContent = buzzOn ? 'Buzz on' : 'Buzz off'
    $('ghostBuzz').setAttribute('aria-pressed', String(buzzOn))
    $('buzz').hidden = !navigator.vibrate
    $('buzz').textContent = buzzOn ? 'Buzz on' : 'Buzz off'
    $('buzz').setAttribute('aria-pressed', String(buzzOn))
  }
  function bind() {
    try {
      buzzOn = localStorage.getItem('museum-buzz') !== 'off'
    } catch {}
    $('ghostBuzz').onclick = $('buzz').onclick = () => {
      buzzOn = !buzzOn
      if (!buzzOn) stopPulse()
      try {
        localStorage.setItem('museum-buzz', buzzOn ? 'on' : 'off')
      } catch {}
      buzzLabel()
    }
    buzzLabel()
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) stopPulse()
    })
  }
  return {
    get pulseAt() {
      return pulseAt
    },
    set pulseAt(value) {
      pulseAt = value
    },
    get buzzOn() {
      return buzzOn
    },
    set buzzOn(value) {
      buzzOn = value
    },
    pulse,
    stopPulse,
    lightningBuzz,
    pulses,
    bind,
  }
}
