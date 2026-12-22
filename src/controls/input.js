import { rules } from '../core/rules.js'
import { tilt as mapTilt } from '../core/shared.js'
import { $, VW, VH } from '../core/shared.js'
export function createInput(runtime) {
  const { session } = runtime
  let keys = {}
  let mouse
  let joy = {
    x: 0,
    y: 0,
  }
  let actions = {}
  let usingPad = false
  const sticks = [
    {
      x: 0,
      y: 0,
    },
    {
      x: 0,
      y: 0,
    },
  ]
  function clearSticks() {
    for (let stick of sticks) {
      stick.x = stick.y = 0
      stick.pointer = null
    }
    for (let id of ['movePad', 'aimPad']) $(id).firstChild.style.transform = ''
  }
  function controllerInput() {
    const p = devices.find(Boolean)
    return {
      x: axis(p, 0) || sticks[0].x || key('KeyD') - key('KeyA'),
      y: axis(p, 1) || sticks[0].y || key('KeyS') - key('KeyW'),
      u: axis(p, 2) || sticks[1].x || key('ArrowRight') - key('ArrowLeft'),
      v: axis(p, 3) || sticks[1].y || key('ArrowDown') - key('ArrowUp'),
      focus: btn(p, 7) || !!keys.Space || $('focusPad').getAttribute('aria-pressed') === 'true',
    }
  }
  const key = (k) => +!!keys[k]
  const axis = (p, i) => (Math.abs(p?.axes[i]) > 0.18 ? p.axes[i] : 0)
  const btn = (p, i) => !!p?.buttons[i]?.pressed
  let devices = []
  let prev = {}
  function poll() {
    try {
      devices = Array.from(navigator.getGamepads?.() || [])
    } catch {
      devices = []
    }
    let mapDown = devices.some((p) => btn(p, 4))
    if (mapDown && !prev.mapDown) {
      if (runtime.phone.keeperLive) $('padMap').click()
      else session.overview = !session.overview
    }
    prev.mapDown = mapDown
    if (session.phone) return
    session.pads = session.pads.map((i) => (devices[i] ? i : null))
    for (let p of devices)
      if (p) {
        let i = p.index,
          old = prev[i] || {},
          now = {
            a: btn(p, 0),
            b: btn(p, 1),
            start: btn(p, 9),
            up: btn(p, 12) || axis(p, 1) < -0.6,
            down: btn(p, 13) || axis(p, 1) > 0.6,
          }
        prev[i] = now
        let a = now.a && !old.a,
          b = now.b && !old.b,
          go = now.start && !old.start
        if (session.game.mode === 'lobby') {
          if (now.up && !old.up) runtime.menu.navigate(-1)
          if (now.down && !old.down) runtime.menu.navigate(1)
          if (session.screenMode === 'room') {
            if (b) {
              if (session.pads.includes(i)) session.pads[session.pads.indexOf(i)] = null
              else runtime.connection.leave()
            }
            if (a && !session.pads.includes(i)) runtime.lobby.addPad(i)
            else if (go) runtime.round.start()
            else if (a && document.activeElement?.offsetWidth && document.activeElement.tagName === 'BUTTON')
              document.activeElement.click()
          } else if (b) runtime.connection.leave()
          else if (a || go) {
            if (
              session.screenMode === 'home' &&
              document.activeElement === $('practice') &&
              !session.pads.includes(i)
            )
              runtime.lobby.addPad(i)
            runtime.menu.navigate(0)
          }
        } else {
          if (a && !session.pads.includes(i)) runtime.lobby.addPad(i)
          if (go) {
            if (session.game.mode === 'end') runtime.round.start()
            else runtime.round.pause()
          }
          if (b && session.game.mode !== 'play') runtime.round.reset('lobby')
        }
      }
  }
  function ghostInput() {
    let p = devices.find(Boolean),
      x = axis(p, 0),
      y = axis(p, 1)
    if (x || y || btn(p, 0) || btn(p, 1)) usingPad = true
    if (!p) usingPad = false
    return {
      x: x || joy.x || key('KeyD') - key('KeyA'),
      y: y || joy.y || key('KeyS') - key('KeyW'),
      d: btn(p, 0) || actions.d || keys.Space,
      b: btn(p, 1) || actions.b || keys.KeyB,
    }
  }

  // Translate keyboards, pads and network messages into the same commands.
  function commands(now) {
    const fresh = (at) => now - at < rules.inputTimeoutMs
    const ghost = fresh(session.lastInput) ? session.remote : {}
    session.remote = { x: ghost.x, y: ghost.y }
    const keepers = session.game.keepers.map((cat, i) => {
      const pad = devices[session.pads[i]],
        guest = session.guests[i]
      if (guest) return fresh(guest.at) ? guest.input : {}
      const practice = !session.game.human && i === 0
      if (!pad && !practice) return null
      const cmd = { x: axis(pad, 0), y: axis(pad, 1), u: axis(pad, 2), v: axis(pad, 3), focus: btn(pad, 7) }
      if (practice) {
        cmd.x ||= key('KeyD') - key('KeyA')
        cmd.y ||= key('KeyS') - key('KeyW')
        cmd.u ||= key('ArrowRight') - key('ArrowLeft')
        cmd.v ||= key('ArrowDown') - key('ArrowUp')
        cmd.focus ||= keys.Space
        if (cmd.u || cmd.v) mouse = null
        const { cam } = session
        if (mouse && cam.z)
          cmd.pointer = { x: mouse.x / cam.z + cam.x, y: mouse.y / (cam.z * mapTilt) + cam.y }
      }
      return cmd
    })
    return { ghost, keepers }
  }
  function bind() {
    for (const [index, id] of ['movePad', 'aimPad'].entries()) {
      const el = $(id),
        s = sticks[index]
      function drag(e) {
        if (s.pointer !== e.pointerId) return
        let r = el.getBoundingClientRect(),
          x = e.clientX - r.left - r.width / 2,
          y = e.clientY - r.top - r.height / 2
        let k = Math.max(r.width * 0.32, Math.hypot(x, y))
        s.x = x / k
        s.y = y / k
        el.firstChild.style.transform = 'translate(' + s.x * 75 + '%,' + s.y * 75 + '%)'
      }
      el.onpointerdown = (e) => {
        if (s.pointer != null) return
        s.pointer = e.pointerId
        el.setPointerCapture(e.pointerId)
        drag(e)
      }
      el.onpointermove = drag
      el.onlostpointercapture = (e) => {
        if (s.pointer === e.pointerId) {
          s.x = s.y = 0
          s.pointer = null
          el.firstChild.style.transform = ''
        }
      }
    }
    addEventListener('blur', clearSticks)
    $('exitPad').onclick = () => runtime.connection.leave()
    $('focusPad').onclick = () => {
      let el = $('focusPad')
      el.setAttribute('aria-pressed', String(el.getAttribute('aria-pressed') !== 'true'))
    }
    window.onkeydown = (e) => {
      if (e.target.dataset?.sound && ['Enter', 'Space'].includes(e.code)) return
      if (e.code === 'KeyM' && !e.repeat && e.target.tagName !== 'INPUT') {
        if (runtime.phone.keeperLive) $('padMap').click()
        else session.overview = !session.overview
      }
      if (e.target.tagName === 'INPUT') {
        if (e.key === 'Escape') runtime.connection.leave()
        return
      }
      if (!session.phone && session.game.mode === 'lobby') {
        if (e.code === 'Enter' && session.screenMode === 'entry' && e.target.tagName === 'BUTTON') return
        if (e.code === 'Escape') {
          runtime.connection.leave()
          return
        }
        if (session.screenMode === 'gallery' && ['ArrowRight', 'ArrowLeft'].includes(e.code)) {
          runtime.gallery.selectCat(e.code === 'ArrowLeft' ? -1 : 1)
          return
        }
        if (['ArrowUp', 'ArrowDown', 'Enter'].includes(e.code)) {
          e.preventDefault()
          if (e.code === 'Enter' && session.screenMode === 'room' && e.target.tagName !== 'BUTTON')
            runtime.round.start()
          else runtime.menu.navigate(e.code === 'Enter' ? 0 : e.code === 'ArrowUp' ? -1 : 1)
          return
        }
      }
      runtime.audio.unlock()
      keys[e.code] = true
      if (e.repeat || session.phone) return
      if (e.code === 'Escape') runtime.round.reset('lobby')
      if (e.code === 'KeyP') runtime.round.pause()
      if (e.code === 'Enter') {
        e.preventDefault()
        if (session.game.mode === 'pause') runtime.round.pause()
        else if (session.game.mode !== 'play') runtime.round.start()
      }
      if (e.code === 'Space') e.preventDefault()
    }
    window.onkeyup = (e) => (keys[e.code] = false)
    window.onblur = () => {
      keys = {}
      actions = {}
      joy = {
        x: 0,
        y: 0,
      }
    }
    window.onpointerdown = runtime.audio.unlock
    addEventListener('touchend', runtime.audio.unlock, {
      passive: true,
    })
    $('screen1').onpointermove = (e) => {
      let r = e.target.getBoundingClientRect()
      mouse = {
        x: ((e.clientX - r.left) * VW) / r.width,
        y: ((e.clientY - r.top) * VH) / r.height,
      }
    }
    for (let [name, action] of [
      ['dash', 'd'],
      ['boo', 'b'],
      ['stick', 'move'],
    ]) {
      const el = $(name)
      function drag(e) {
        const r = el.getBoundingClientRect(),
          x = e.clientX - r.left - r.width / 2,
          y = e.clientY - r.top - r.height / 2,
          k = Math.max(r.width * 0.28, Math.hypot(x, y))
        joy = {
          x: x / k,
          y: y / k,
        }
        el.firstChild.style.transform = 'translate(' + joy.x * 58 + '%,' + joy.y * 58 + '%)'
      }
      el.onpointerdown = (e) => {
        usingPad = false
        el.setPointerCapture(e.pointerId)
        if (action === 'move') drag(e)
        else {
          actions[action] = true
          runtime.connection.send(ghostInput())
        }
      }
      el.onpointermove = (e) => {
        if (action === 'move' && el.hasPointerCapture(e.pointerId)) drag(e)
      }
      el.onlostpointercapture = () => {
        if (action === 'move') {
          joy = {
            x: 0,
            y: 0,
          }
          el.firstChild.style.transform = ''
        } else actions[action] = false
      }
    }
  }
  return {
    get devices() {
      return devices
    },
    set devices(value) {
      devices = value
    },
    commands,
    controllerInput,
    clearSticks,
    get actions() {
      return actions
    },
    set actions(value) {
      actions = value
    },
    get joy() {
      return joy
    },
    set joy(value) {
      joy = value
    },
    get keys() {
      return keys
    },
    set keys(value) {
      keys = value
    },
    ghostInput,
    get mouse() {
      return mouse
    },
    set mouse(value) {
      mouse = value
    },
    axis,
    key,
    btn,
    poll,
    get usingPad() {
      return usingPad
    },
    set usingPad(value) {
      usingPad = value
    },
    bind,
  }
}
