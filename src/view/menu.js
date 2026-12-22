import { parks } from '../content/maps.js'
import { $ } from '../core/shared.js'
import { seats, seatColor, cats } from '../content/cats.js'
export function createMenu(runtime) {
  const { session } = runtime
  function showPark() {
    const map = parks[session.selectedMap]
    for (const b of document.querySelectorAll('.park')) {
      b.style.backgroundImage =
        'linear-gradient(90deg,#05161df5,#071b24c9 53%,#04131e33),url(maps/' + map.image + '.webp)'
      b.textContent = 'Map  ·  ' + map.name + '  ›'
      b.title = map.place + ' · Change location'
    }
  }
  function menu(name, msg = '') {
    session.screenMode = name
    runtime.audio.mix()
    document.querySelector('aside').dataset.view = name
    document.activeElement?.blur()
    for (const id of ['home', 'room', 'entry', 'how', 'gallery']) $(id).hidden = id !== name
    $('cancel').hidden = name === 'home'
    $('status').textContent = name === 'entry' ? '' : msg
    $('joinNote').textContent = msg || '2–8 players · One phone becomes the ghost.'
    $('enterRoom').disabled = $('code').readOnly = name === 'entry' && !!msg && session.joiningRoom
    $('enterRoom').textContent = $('enterRoom').disabled ? 'Joining…' : 'Join lobby'
    document.querySelector('aside').classList.toggle('compact', name !== 'home')
  }
  const screenButtons = document.querySelectorAll('button.expand')
  const isFull = () => !!(document.fullscreenElement || document.webkitFullscreenElement)
  let helpTimer
  function screenLabel() {
    const on = isFull(),
      label = on ? 'Exit fullscreen' : 'Fullscreen'
    const path = on ? 'M9 3v6H3m12-6v6h6M3 15h6v6m6 0v-6h6' : 'M9 3H3v6m12-6h6v6M3 15v6h6m6 0h6v-6'
    for (const btn of screenButtons) {
      btn.title = label
      btn.setAttribute('aria-label', label)
      btn.setAttribute('aria-pressed', String(on))
      btn.innerHTML =
        '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="' +
        path +
        '"/></svg><span>' +
        label +
        '</span>'
    }
  }
  async function toggleScreen() {
    const root = document.documentElement,
      help = $('screenHelp')
    help.hidden = true
    clearTimeout(helpTimer)
    try {
      if (isFull()) await (document.exitFullscreen || document.webkitExitFullscreen).call(document)
      else await (root.requestFullscreen || root.webkitRequestFullscreen).call(root)
      screenLabel()
    } catch {
      const ios =
        /iPhone|iPad|iPod/.test(navigator.userAgent) ||
        (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
      help.textContent =
        navigator.standalone || matchMedia('(display-mode: standalone)').matches
          ? 'Already running as a home screen app.'
          : ios
            ? 'For fullscreen, open this page in Safari, tap Share → Add to Home Screen, then launch it from there.'
            : 'Fullscreen is unavailable here. Open the game directly in your browser and use its fullscreen option.'
      help.hidden = false
      helpTimer = setTimeout(() => (help.hidden = true), 7000)
    }
  }
  let lastLineup = ''
  function updateStart() {
    $('start').disabled = !runtime.lobby.ready()
    $('start').textContent = runtime.lobby.ready()
      ? 'Start hunt  ▸'
      : session.guests.some(Boolean)
        ? 'Waiting for player 2…'
        : 'Join with a phone…'
  }
  function lineup() {
    const state =
      seats.join(',') +
      '|' +
      session.guests.map(Boolean).join() +
      session.pads.join(',') +
      '-' +
      session.paired
    if (state === lastLineup) return
    lastLineup = state
    updateStart()
    $('cast').innerHTML = seats
      .map((id, i) => {
        const col = seatColor(i)
        const active = session.pads[i] != null || session.guests[i]
        const name = session.guests[i]
          ? 'Phone'
          : session.pads[i] != null
            ? 'Pad ' + (session.pads[i] + 1)
            : 'Open'
        return (
          '<div class="seat ' +
          (active ? '' : 'off') +
          '" style="--color:' +
          col +
          '"><canvas class=cat width=240 height=240></canvas><span class=breed></span><span>P' +
          (i + 1) +
          ' · ' +
          name +
          '</span></div>'
        )
      })
      .join('')
    $('cast')
      .querySelectorAll('.breed')
      .forEach((el, i) => (el.textContent = cats[seats[i]].name))
    runtime.gallery.portraits()
    $('ticket').classList.toggle('ready', runtime.lobby.ready())
    $('tip').textContent =
      runtime.lobby.playerCount() + ' / 8 players · One random phone becomes the ghost · A joins as keeper'
  }
  function navigate(n) {
    let buttons = [...document.querySelectorAll('aside button')].filter(
      (b) => !b.disabled && b.offsetWidth && b.id !== 'full',
    )
    if (!$('full').hidden) buttons.push($('full'))
    const i = buttons.indexOf(document.activeElement)
    if (n === 0) (buttons[i] || buttons[0])?.click()
    else {
      runtime.audio.tone(490, 0.08, 600)
      buttons[i < 0 ? 0 : (i + n + buttons.length) % buttons.length]?.focus()
    }
  }
  function present(now, dt) {
    let m = session.game.mode,
      L = m === 'lobby',
      waiting = session.phone && (!session.paired || L || !session.game.human)
    $('mapView').textContent =
      !session.phone && session.game.human ? (session.overview ? 'Map' : 'Follow') : 'Map'
    $('ghostBuzz').hidden = !session.phone || !navigator.vibrate
    $('back').textContent = session.phone ? 'Leave' : 'Lobby · Esc'
    $('app').className = session.phone ? 'phone' : L ? 'lobby' : ''
    $('role').textContent = session.phone
      ? 'Ghost · Avoid light'
      : session.game.human
        ? 'Keepers'
        : 'Practice hunt'
    $('modal').hidden = !(waiting || m === 'end' || m === 'pause')
    $('again').hidden = session.phone
    $('touch').hidden = !session.phone || waiting || runtime.input.usingPad || m !== 'play'
    if (!$('modal').hidden) {
      $('sub').textContent = waiting
        ? 'Stay on diamonds to haunt three seals · Avoid light'
        : m === 'pause'
          ? 'Intermission'
          : session.game.reason
      $('result').textContent = waiting
        ? !session.paired
          ? 'Waiting for TV'
          : 'Ready · Waiting for start'
        : m === 'pause'
          ? session.game.human && !runtime.lobby.ready()
            ? 'Rejoin · ' + session.code
            : 'Paused'
          : session.game.won
            ? 'Keepers win!'
            : 'Ghost wins!'
      $('again').textContent = m === 'pause' ? 'Resume' : 'Play again'
    }
    for (let [id, v] of [
      ['dash', session.game.ghost.d],
      ['boo', session.game.ghost.b],
    ])
      $(id).textContent = v ? Math.ceil(v) : id === 'dash' ? 'Dash' : 'Boo!'
    if (!session.phone && L) {
      if (session.screenMode === 'room') runtime.menu.lineup()
      else if (session.screenMode === 'gallery') runtime.gallery.gallery(now)
    } else runtime.render.draw(now, dt, session.phone ? runtime.phone.phoneView(dt) : session.game)
  }
  function bind() {
    for (const b of document.querySelectorAll('.park'))
      b.onclick = () => {
        if (session.game.mode !== 'lobby' || session.phone) return
        session.selectedMap = (session.selectedMap + 1) % parks.length
        showPark()
        runtime.round.reset('lobby')
      }
    showPark()
    $('rules').onclick = () => menu('how')
    for (const btn of screenButtons) btn.onclick = toggleScreen
    for (const event of ['fullscreenchange', 'webkitfullscreenchange'])
      document.addEventListener(event, screenLabel)
    screenLabel()
    $('mapView').onclick = () => {
      session.overview = !session.overview
    }
    // Independent clocks for input, per-connection snapshots and low-rate probes.
  }
  return {
    isFull,
    menu,
    get lastLineup() {
      return lastLineup
    },
    set lastLineup(value) {
      lastLineup = value
    },
    updateStart,
    present,
    navigate,
    lineup,
    bind,
  }
}
