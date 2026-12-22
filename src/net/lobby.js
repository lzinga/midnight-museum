import { $ } from '../core/shared.js'
export function createLobby(runtime) {
  const { session } = runtime
  const hasKeepers = () => session.guests.some(Boolean) || session.pads.some((id) => id != null)
  function playerCount() {
    return (
      session.guests.filter(Boolean).length +
      session.pads.filter((id) => id != null).length +
      (session.paired ? 1 : 0)
    )
  }
  function ready() {
    if (session.paired) return hasKeepers()
    return session.ghostSlot < 0 && session.guests.some((g) => g?.conn.open) && playerCount() >= 2
  }
  const holds = Array(8).fill(null)
  const token = () =>
    Array.from(crypto.getRandomValues(new Uint32Array(4)), (v) => v.toString(16).padStart(8, '0')).join('')
  const identity = (c) => (/^[a-f0-9]{32}$/.test(c?.metadata?.seat) ? c.metadata.seat : null)
  function available(i) {
    return (
      i !== session.ghostSlot &&
      !session.guests[i] &&
      session.pads[i] == null &&
      !(holds[i]?.until > performance.now())
    )
  }
  function addPad(id) {
    if (!session.guests.some(Boolean) && session.ghostSlot < 0 && playerCount() >= 7) return
    let i = session.guests.findIndex((_, i) => available(i))
    if (i >= 0) session.pads[i] = id
  }
  // A storm can reveal a silhouette, but only flashlight contact adds capture.
  function notifySlot(i) {
    const guest = session.guests[i]
    if (!guest) return
    const scene =
      session.game.mode === 'play' && guest.conn.metadata?.view3d
        ? runtime.protocol.keeperScene(session.game, i)
        : undefined
    const { x, y, a, stun } = session.game.keepers[i]
    runtime.protocol.publish(
      guest.conn,
      {
        scene,
        slot: i,
        phase: session.game.mode,
        stunned: stun > 0,
        result: session.game.reason,
        seed: session.game.seed,
        x: Math.round(x),
        y: Math.round(y),
        a: +a.toFixed(2),
        time: +session.game.time.toFixed(2),
        flash: +session.game.flash.toFixed(2),
        owners: session.game.seals.map((s) => s.owner || 0),
      },
      true,
    )
  }
  // Join order is assigned only after the TV accepts a seat. A replacement
  // connection inherits the old seat's priority if it is still connected.
  // Join order is assigned only after the TV accepts a seat. A replacement
  // connection inherits the old seat's priority if it is still connected.
  let joinNumber = 0
  function joinOrder(conn, old) {
    if (conn.metadata?.v === runtime.protocol.wireVersion)
      runtime.protocol.linkState(conn).order = old?.net?.order || ++joinNumber
  }
  function firstPhone() {
    const players = [session.channel, ...session.guests.map((g) => g?.conn)].filter(
      (c) => c?.open && c.net?.order,
    )
    return players.sort((a, b) => a.net.order - b.net.order)[0]
  }
  // The chosen player's seat stays reserved while its connection carries ghost frames.
  function asPlayer(conn) {
    runtime.protocol.linkState(conn).base = null
    return {
      conn,
      at: performance.now(),
      input: {
        x: 0,
        y: 0,
        u: 0,
        v: 0,
      },
    }
  }
  function returnGhost() {
    if (session.ghostSlot < 0) return
    if (session.channel?.open) session.guests[session.ghostSlot] = asPlayer(session.channel)
    session.ghostSlot = -1
    session.ghostSeat = null
    session.channel = null
    session.paired = false
    session.remote = {}
    session.autoPaused = false
    $('hint').textContent = 'Scan to join'
    runtime.menu.lastLineup = ''
  }
  function drawGhost() {
    returnGhost()
    const phones = session.guests.flatMap((g, i) => (g?.conn.open ? [i] : []))
    const others = phones.filter((i) => identity(session.guests[i].conn) !== session.previousGhost)
    const pool = others.length ? others : phones
    if (!pool.length) return false
    session.ghostSlot = pool[Math.floor(Math.random() * pool.length)]
    session.channel = session.guests[session.ghostSlot].conn
    session.guests[session.ghostSlot] = null
    session.previousGhost = session.ghostSeat = identity(session.channel)
    runtime.protocol.linkState(session.channel).base = null
    session.paired = true
    session.lastPacket = performance.now()
    session.nextSend = 0
    session.latest = ''
    return true
  }
  function acceptKeeper(conn) {
    const id = identity(conn)
    const saved = id
      ? session.guests.findIndex(
          (g, i) => identity(g?.conn) === id || (holds[i]?.id === id && holds[i].until > performance.now()),
        )
      : -1
    const i = saved >= 0 ? saved : [0, 1, 2, 3, 4, 5, 6, 7].find(available)
    if (i === undefined) {
      conn.send({
        full: true,
      })
      setTimeout(() => conn.close(), 500)
      return
    }
    const old = session.guests[i]?.conn
    joinOrder(conn, old)
    holds[i] = null
    session.guests[i] = asPlayer(conn)
    old?.close()
    notifySlot(i)
  }
  function updateSeats(now) {
    for (let i = 0; i < 8; i++) {
      const g = session.guests[i]
      if (!g) continue
      if (now - g.at > 10000) {
        runtime.connection.lost(g.conn)
        continue
      }
      const n = runtime.protocol.linkState(g.conn)
      runtime.protocol.probe(g.conn, now)
      if (now >= n.due || n.mode !== session.game.mode) {
        notifySlot(i)
        n.due =
          now + (session.game.mode === 'play' ? [80, 120, 180][runtime.protocol.quality(g.conn, now)] : 400)
      }
    }
  }
  return {
    joinOrder,
    firstPhone,
    ready,
    playerCount,
    returnGhost,
    drawGhost,
    acceptKeeper,
    addPad,
    get joinNumber() {
      return joinNumber
    },
    set joinNumber(value) {
      joinNumber = value
    },
    holds,
    available,
    identity,
    notifySlot,
    token,
    updateSeats,
    hasKeepers,
  }
}
