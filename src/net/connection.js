import { $ } from '../core/shared.js'
import { seats, pickCat, syncCats } from '../content/cats.js'
import { relayOrigin, RoomSocket } from '../net/relay.js'
export function createConnection(runtime) {
  const { session } = runtime
  const prefix = 'midnightmuseum-manor03-'
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  const sessionKey = 'museum-seat'
  function remember(value) {
    try {
      if (value) sessionStorage.setItem(sessionKey, JSON.stringify(value))
      else sessionStorage.removeItem(sessionKey)
    } catch {}
  }
  function savedSeat() {
    try {
      return JSON.parse(sessionStorage.getItem(sessionKey))
    } catch {
      return null
    }
  }
  async function keepAwake() {
    if (!navigator.wakeLock || document.hidden || (session.wake && !session.wake.released) || !session.peer)
      return
    try {
      const lock = await navigator.wakeLock.request('screen')
      if (!session.peer || (session.wake && !session.wake.released)) await lock.release()
      else session.wake = lock
    } catch {}
  }
  function clearConnection() {
    runtime.round.hideDraw()
    runtime.feedback.audioFrame = null
    session.joiningRoom = false
    session.ghostSlot = -1
    session.ghostSeat = null
    session.previousGhost = null
    runtime.phone.setKeeperView(false)
    runtime.lobby.joinNumber = 0
    runtime.phone.phoneStart({})
    runtime.phone.resetView()
    $('link').hidden = $('padNet').hidden = true
    clearTimeout(session.timer)
    clearTimeout(session.retryTimer)
    clearTimeout(session.signalTimer)
    const old = session.peer
    seats.forEach((_, i) => (seats[i] = i))
    session.guests.fill(null)
    runtime.lobby.holds.fill(null)
    session.handheld = false
    session.remoteSlot = -1
    runtime.input.clearSticks()
    $('remotePad').hidden = true
    $('app').hidden = false
    session.peer = null
    session.channel = null
    session.paired = false
    session.remote = {}
    session.phone = false
    session.autoPaused = false
    session.latest = ''
    session.nextSend = 0
    runtime.input.actions = {}
    runtime.input.joy = {
      x: 0,
      y: 0,
    }
    runtime.input.keys = {}
    session.wake?.release().catch(() => {})
    session.wake = null
    old?.destroy()
  }
  function leave() {
    if (session.phone)
      send({
        bye: true,
      })
    remember(null)
    clearConnection()
    runtime.round.reset('lobby')
    runtime.menu.menu('home')
    setInvite('')
  }
  function fail(msg) {
    const joining = session.screenMode === 'entry'
    leave()
    runtime.menu.menu(joining ? 'entry' : 'home', msg)
  }
  // The TV owns the simulation. Each ordered channel has its own baseline and clock.
  function transmit(conn, data) {
    if (!conn?.open || !['open', 1].includes(conn.dataChannel?.readyState)) return false
    if (conn.dataChannel.bufferedAmount > (relayOrigin ? 12000 : 3200)) {
      runtime.protocol.linkState(conn).slowUntil = performance.now() + 2500
      return false
    }
    try {
      conn.send(data)
      return true
    } catch {
      lost(conn)
      return false
    }
  }
  function send(data) {
    return transmit(session.channel, data)
  }
  function retry(reason) {
    if (!session.peer || session.screenMode !== 'entry') return
    clearConnection()
    session.game.mode = 'lobby'
    if (navigator.onLine !== false && ++session.attempts > 6)
      return fail(reason + ' Refresh the TV, create a new room and scan again.')
    session.joiningRoom = true
    runtime.menu.menu('entry', reason + ' Retrying ' + session.attempts + '/6…')
    function resume() {
      if (navigator.onLine === false) {
        runtime.menu.menu('entry', 'Offline · Waiting for network…')
        session.retryTimer = setTimeout(resume, 800)
        return
      }
      openRoom(false, Math.max(1, session.attempts))
    }
    session.retryTimer = setTimeout(resume, Math.min(5000, 450 * 2 ** (session.attempts - 1)))
  }
  function pauseForGhost() {
    if (session.game.human && session.game.mode === 'play') {
      session.autoPaused = true
      session.game.mode = 'pause'
    }
  }
  function lost(conn, bye = false) {
    const index = session.guests.findIndex((g) => g?.conn === conn)
    if (index >= 0) {
      const id = runtime.lobby.identity(conn)
      if (id && !bye)
        runtime.lobby.holds[index] = {
          id,
          until: performance.now() + 45000,
        }
      session.guests[index] = null
      conn.close()
      return
    }
    if (session.channel !== conn) return
    if (session.screenMode === 'entry') return retry('Connection lost.')
    session.channel = null
    session.paired = false
    session.remote = {}
    conn.close()
    pauseForGhost()
    if (bye) {
      session.autoPaused = false
      session.emptyPause = false
      runtime.round.reset('lobby')
    }
    $('start').disabled = true
    $('start').textContent = 'Waiting for players…'
    $('hint').textContent = 'Scan to join'
  }
  function attach(conn, owner) {
    conn.on('error', () => lost(conn))
    conn.on('close', () => lost(conn))
    conn.on('open', () => {
      if (session.peer !== owner) return conn.close()
      if (session.screenMode === 'entry') $('joinNote').textContent = 'Connected · Waiting for a seat…'
      if (
        session.screenMode === 'room' &&
        (session.ghostSlot < 0 || !session.ghostSeat || runtime.lobby.identity(conn) !== session.ghostSeat)
      )
        return runtime.lobby.acceptKeeper(conn)
      const old = session.channel
      if (
        old &&
        (!runtime.lobby.identity(conn) || runtime.lobby.identity(conn) !== runtime.lobby.identity(old))
      ) {
        conn.send({
          busy: true,
        })
        setTimeout(() => conn.close(), 500)
        return
      }
      if (session.screenMode === 'room') runtime.lobby.joinOrder(conn, old)
      session.channel = conn
      session.lastPacket = performance.now()
      session.nextSend = 0
      old?.close()
      if (session.screenMode === 'room') {
        session.paired = true
        session.remote = {}
        runtime.menu.updateStart()
        $('hint').textContent = 'Ghost connected'
        runtime.protocol.publish(conn, session.game)
      }
    })
    conn.on('data', (m) => {
      if (!m || owner !== session.peer || runtime.protocol.networkMessage(conn, m)) return
      if (m.pickCat != null && session.screenMode === 'room') {
        const i = session.guests.findIndex((g) => g?.conn === conn)
        if (i >= 0 && session.game.mode === 'lobby') {
          pickCat(
            i,
            m.pickCat,
            seats.map((_, j) => !runtime.lobby.available(j)),
          )
          runtime.lobby.notifySlot(i)
        }
        return
      }
      if (m.startHunt && session.screenMode === 'room') {
        if (session.game.mode === 'lobby' && runtime.lobby.ready() && conn === runtime.lobby.firstPhone())
          runtime.round.start()
        return
      }
      if (m.bye && session.screenMode === 'room') return lost(conn, true)
      const guest = session.guests.find((g) => g?.conn === conn)
      if (guest) {
        if ([m.x, m.y, m.u, m.v].every((v) => Number.isFinite(v) && Math.abs(v) <= 1)) {
          guest.at = performance.now()
          guest.input = {
            x: m.x,
            y: m.y,
            u: m.u,
            v: m.v,
            focus: !!m.focus,
          }
        }
        return
      }
      if (session.channel !== conn) return
      session.lastPacket = performance.now()
      if (session.screenMode === 'entry') {
        const draw = m.draw,
          order = m.cats,
          occupied = m.occupied
        m = runtime.protocol.decodeFrame(conn, m)
        if (!m) return
        if (order) syncCats(order)
        if (m.phase === 'lobby' && m.slot != null && Array.isArray(occupied))
          runtime.phone.showPicker(m.slot, occupied)
        if (m.full) return fail('All eight places are taken. Try again when someone leaves.')
        if (m.state && session.handheld) {
          runtime.phone.setKeeperView(false)
          runtime.phone.resetView()
          runtime.input.clearSticks()
          session.handheld = false
          session.remoteSlot = -1
          $('remotePad').hidden = true
          $('app').hidden = false
          session.latest = ''
          session.nextSend = 0
        }
        if (m.slot != null && !session.handheld) {
          runtime.input.actions = {}
          runtime.input.joy = {
            x: 0,
            y: 0,
          }
          runtime.phone.resetView()
          session.latest = ''
          session.nextSend = 0
        }
        if (!session.phone && (m.slot != null || m.state)) {
          session.attempts = 0
          remember({
            code: session.code,
            seat: session.seat,
          })
          setInvite(session.code)
        }
        if (draw) runtime.round.showDraw(draw, m.slot ?? draw.winner, draw.elapsed)
        else if (session.ritual) runtime.round.hideDraw()
        if (m.slot != null || m.state) runtime.feedback.phoneEffects(m)
        if (m.state && m.state.mode !== 'play') runtime.haptics.stopPulse()
        runtime.phone.phoneStart(m)
        if (m.slot != null) return runtime.phone.padStatus(m)
        if (m.busy) return fail('This room already has a ghost.')
        if (!m.state || !Array.isArray(m.state.seals) || !Array.isArray(m.state.keepers) || !m.state.ghost)
          return
        if (session.game.seed !== m.state.seed || session.game.mode !== m.state.mode)
          runtime.phone.resetView()
        clearTimeout(session.timer)
        session.phone = session.paired = true
        session.game = m.state
      } else if ([m.x, m.y].every((v) => Number.isFinite(v) && Math.abs(v) <= 1)) {
        if (session.autoPaused && session.game.mode === 'pause' && runtime.lobby.ready()) {
          session.game.mode = 'play'
          session.autoPaused = false
        }
        session.remote = {
          x: m.x,
          y: m.y,
          d: !!m.d || session.remote.d,
          b: !!m.b || session.remote.b,
        }
        session.lastInput = session.lastPacket
      }
    })
  }
  // Set this to the deployed Worker origin (wss://...) to use relayed rooms.
  function openRoom(hosting, attempt = 0) {
    clearConnection()
    session.joiningRoom = !hosting
    runtime.menu.menu(
      hosting ? 'pending' : 'entry',
      hosting
        ? 'Creating room…'
        : attempt
          ? 'Reconnecting to ' + session.code + ' · ' + attempt + '/6'
          : 'Connecting to room…',
    )
    if (hosting) session.pads.fill(null)
    if (hosting)
      session.code = Array.from(crypto.getRandomValues(new Uint8Array(6)), (n) => alphabet[n % 32]).join('')
    else if (!attempt) {
      session.code = $('code').value.trim().toUpperCase()
      if (!/^[A-Z0-9]{6}$/.test(session.code)) {
        session.joiningRoom = false
        return runtime.menu.menu('entry', 'Enter six letters or numbers.')
      }
      const saved = savedSeat()
      session.attempts = 0
      session.seat = saved?.code === session.code ? saved.seat : runtime.lobby.token()
    }
    const target = prefix + session.code
    let p
    // Trickle ICE starts with local candidates. Keep direct and relay routes eligible.
    const config = {
      iceTransportPolicy: 'all',
      iceCandidatePoolSize: 0,
      iceServers: [
        {
          urls: 'stun:stun.cloudflare.com:3478',
        },
        {
          urls: 'stun:stun.l.google.com:19302',
        },
        {
          urls: 'stun:stun1.l.google.com:19302',
        },
        {
          urls: ['turn:eu-0.turn.peerjs.com:3478', 'turn:us-0.turn.peerjs.com:3478'],
          username: 'peerjs',
          credential: 'peerjsp',
        },
      ],
    }
    try {
      p = session.peer = relayOrigin
        ? new RoomSocket(hosting, session.code, {
            role: 'keeper',
            seat: session.seat,
            v: runtime.protocol.wireVersion,
            view3d: true,
          })
        : new Peer(hosting ? target : 'museum-' + runtime.lobby.token(), {
            debug: 0,
            config,
          })
    } catch {
      return fail(
        relayOrigin
          ? 'Check the relay address.'
          : 'WebRTC unavailable. Try a recent Chrome or Safari browser.',
      )
    }
    keepAwake()
    session.timer = setTimeout(
      () => (hosting ? fail('Room creation timed out. Please retry.') : retry('Room service timed out.')),
      hosting ? 21000 : 12000,
    )
    p.on('open', () => {
      if (session.peer !== p) return
      if (!hosting) {
        clearTimeout(session.timer)
        $('joinNote').textContent =
          'Finding TV ' + session.code + '…' + (attempt ? ' · Retry ' + attempt + '/6' : '')
        session.timer = setTimeout(() => retry('No link to TV. Try the same home Wi-Fi.'), 16000)
        try {
          const conn = p.connect(target, {
            metadata: {
              role: 'keeper',
              seat: session.seat,
              v: runtime.protocol.wireVersion,
              view3d: true,
            },
            serialization: 'json',
            reliable: true,
          })
          attach(conn, p)
          const rtc = conn.peerConnection
          rtc?.addEventListener('signalingstatechange', () => {
            if (session.peer === p && !session.phone && rtc.remoteDescription)
              $('joinNote').textContent = 'TV found · Connecting devices…'
          })
        } catch {
          retry('Could not contact the TV.')
        }
        return
      }
      clearTimeout(session.timer)
      clearTimeout(session.signalTimer)
      clearTimeout(session.retryTimer)
      if (session.screenMode === 'room') {
        $('status').textContent = ''
        return
      }
      const url = new URL(location.href)
      url.search = '?room=' + session.code
      url.hash = 'join=' + session.code
      session.invite = url.href
      const qr = qrcode(0, 'M')
      qr.addData(session.invite)
      qr.make()
      $('digits').textContent = session.code
      $('qr').src = qr.createDataURL(6)
      $('start').disabled = true
      $('start').textContent = 'Waiting for players…'
      $('hint').textContent = 'Scan to join'
      $('copy').textContent = 'Copy invite link'
      runtime.menu.menu('room')
    })
    p.on('connection', (conn) => {
      if (hosting && session.peer === p) attach(conn, p)
      else conn.close()
    })
    // Losing the directory socket does not invalidate open WebRTC channels.
    function restoreDirectory() {
      if (p !== session.peer || !hosting || p.destroyed || p.open) return
      if (session.screenMode === 'room') $('status').textContent = 'Restoring room code…'
      clearTimeout(session.signalTimer)
      session.signalTimer = setTimeout(
        () => {
          if (p !== session.peer || p.destroyed || p.open) return
          if (p.disconnected) {
            p.reconnect()
            restoreDirectory()
          } else p.disconnect()
        },
        p.disconnected ? 1500 : 10000,
      )
    }
    p.on('disconnected', () => {
      if (session.peer !== p) return
      if (hosting) {
        if (session.screenMode === 'room') restoreDirectory()
      } else if (!session.phone) retry('Cannot reach the room service.')
    })
    p.on('error', (err) => {
      if (session.peer !== p) return
      if (hosting && session.screenMode === 'room') {
        restoreDirectory()
        return
      }
      if (hosting && err.type === 'unavailable-id' && attempt < 4) return openRoom(true, attempt + 1)
      if (
        hosting &&
        session.screenMode === 'pending' &&
        attempt < 3 &&
        ['network', 'socket-error', 'socket-closed'].includes(err.type)
      ) {
        clearTimeout(session.timer)
        clearTimeout(session.retryTimer)
        runtime.menu.menu('pending', 'Retrying room service…')
        session.retryTimer = setTimeout(
          () => {
            if (session.peer === p) openRoom(true, attempt + 1)
          },
          800 * 2 ** attempt,
        )
        return
      }
      if (!hosting) {
        if (!session.phone) {
          if (err.type === 'peer-unavailable' && attempt >= 2 && savedSeat()?.code !== session.code)
            return fail('Room not found. Check the TV code or refresh the TV and scan a new room.')
          retry(err.type === 'peer-unavailable' ? 'Room not found.' : 'Could not reach the TV.')
        }
        return
      }
      fail('Could not reach multiplayer (' + err.type + '). Check your internet and retry.')
    })
  }
  function refreshLink() {
    if (document.hidden) return
    keepAwake()
    if (session.phone && session.channel) {
      if (session.channel.dataChannel?.readyState === 'closed') return lost(session.channel)
      runtime.phone.resetView()
      session.latest = ''
      session.nextSend = 0
      transmit(session.channel, {
        sync: 1,
      })
    }
    if (session.screenMode === 'room' && session.peer?.disconnected && !session.peer.destroyed)
      session.peer.reconnect()
  }
  // Independent clocks for input, per-connection snapshots and low-rate probes.
  let nextDisplay = 0
  function setInvite(value) {
    const url = new URL(location.href)
    if (!value) url.searchParams.delete('room')
    url.hash = value ? 'join=' + value : ''
    try {
      history.replaceState(null, '', url)
    } catch {}
  }
  function readInvite() {
    if (
      session.peer ||
      session.joiningRoom ||
      session.game.mode !== 'lobby' ||
      !['home', 'entry'].includes(session.screenMode)
    )
      return
    const value =
      new URLSearchParams(location.hash.slice(1)).get('join') ||
      new URLSearchParams(location.search).get('room')
    if (!/^[a-z0-9]{6}$/i.test(value || '')) return
    const autoCode = value.toUpperCase()
    $('code').value = autoCode
    runtime.menu.menu('entry')
    const saved = savedSeat()
    if (saved?.code === autoCode) openRoom(false)
  }
  function bind() {
    $('host').onclick = () => openRoom(true)
    $('joinGame').onclick = () => {
      runtime.menu.menu('entry')
      $('code').focus()
    }
    $('entry').onsubmit = (e) => {
      e.preventDefault()
      runtime.audio.unlock()
      if (!session.joiningRoom) openRoom(false)
    }
    $('code').onpaste = (e) => {
      const raw = e.clipboardData?.getData('text') || ''
      const value = raw.match(/[?#&](?:room|join)=([a-z0-9]{6})\b/i)?.[1] || raw.replace(/[\s-]/g, '')
      if (/^[a-z0-9]{6}$/i.test(value)) {
        e.preventDefault()
        $('code').value = value.toUpperCase()
      }
    }
    $('cancel').onclick = leave
    $('practice').onclick = () => runtime.round.start()
    $('copy').onclick = async () => {
      try {
        await navigator.clipboard.writeText(session.invite)
        $('copy').textContent = 'Invite copied!'
      } catch {
        prompt('Copy the invite link', session.invite)
      }
    }
    window.addEventListener('pagehide', clearConnection)
    window.addEventListener('pageshow', (e) => {
      if (e.persisted) location.reload()
    })
    document.addEventListener('visibilitychange', refreshLink)
    addEventListener('online', refreshLink)
    // The TV alone selects the seat. Each screen rolls the same portraits against
    // the TV's elapsed time, including a phone reconnecting during the reveal.
    setInterval(() => {
      if (!session.peer) return
      const now = performance.now()
      if (session.screenMode === 'room') {
        runtime.lobby.updateSeats(now)
        if (session.channel && now - session.lastPacket > 3500) pauseForGhost()
      }
      if (now >= nextDisplay) {
        runtime.protocol.displayNetwork(now)
        nextDisplay = now + 500
      }
      if (session.channel && now - session.lastPacket > 10000) return lost(session.channel)
      if (!session.channel) return
      runtime.protocol.probe(session.channel, now)
      const level = runtime.protocol.quality(session.channel, now),
        n = runtime.protocol.linkState(session.channel)
      if (session.phone) {
        const input = session.handheld ? runtime.input.controllerInput() : runtime.input.ghostInput()
        for (const k of ['x', 'y', 'u', 'v']) if (k in input) input[k] = Math.round(input[k] * 100) / 100
        const key = JSON.stringify(input)
        const stop = !(input.x || input.y || input.u || input.v)
        if ((now >= session.nextSend || (key !== session.latest && (stop || now >= n.due))) && send(input)) {
          session.latest = key
          session.nextSend = now + 140
          n.due = now + [20, 40, 60][level]
        }
      } else if (session.paired && (now >= session.nextSend || session.latest !== session.game.mode)) {
        if (runtime.protocol.publish(session.channel, session.game)) {
          session.latest = session.game.mode
          session.nextSend = now + (session.game.mode === 'play' ? [40, 60, 100][level] : 350)
        }
      }
    }, 20)
    addEventListener('hashchange', readInvite)
    readInvite()
  }
  return {
    transmit,
    leave,
    send,
    lost,
    bind,
  }
}
