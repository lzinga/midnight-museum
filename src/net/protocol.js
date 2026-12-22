import { lampPulse, dist, $ } from '../core/shared.js'
import { relayOrigin } from '../net/relay.js'
import { seats } from '../content/cats.js'
export function createProtocol(runtime) {
  const { session } = runtime
  // A storm can reveal a silhouette, but only flashlight contact adds capture.
  function visibleGhost(s) {
    const storm = s.mode === 'play' ? 0.48 * lampPulse(s.flash) : 0
    return Math.max(s.mist || 0, storm, Math.min(1, Math.max(0, (s.ghost.b - 6.38) * 3)))
  }
  function keeperScene(s, i) {
    const p = s.keepers[i],
      g = s.ghost,
      d = dist(p, g)
    const alpha =
      p.active && d < 900 && runtime.world.ray(p, Math.atan2(g.y - p.y, g.x - p.x), d) >= d
        ? visibleGhost(s)
        : 0
    // Redact before encoding. Neither full snapshots nor patches expose a hidden pose.
    const safe = {
      ...s,
      keepers: s.keepers.map((cat, j) =>
        j === i
          ? cat
          : {
              ...cat,
              fear: 0,
            },
      ),
      ghost: alpha
        ? g
        : {
            x: 0,
            y: 0,
            a: 0,
            b: 0,
            d: 0,
          },
      seals: s.seals.map((o) =>
        o.v < 0 && !o.owner && !s.lit
          ? {
              ...o,
              v: 0,
            }
          : o,
      ),
    }
    return [...packState(safe), Math.round(alpha * 100)]
  }
  // The TV owns the simulation. Each ordered channel has its own baseline and clock.
  const wireVersion = 2
  function linkState(conn) {
    return (conn.net ??= {
      seq: 0,
      base: null,
      fullAt: 0,
      due: 0,
      probeAt: 0,
      rtt: null,
      jitter: 0,
      slowUntil: 0,
      route: '',
    })
  }
  function quality(conn, now) {
    const n = linkState(conn)
    const latency = (n.rtt || 0) + n.jitter
    return now < n.slowUntil || latency > 220 ? 2 : latency > 100 ? 1 : 0
  }
  async function checkRoute(conn) {
    const n = linkState(conn)
    if (relayOrigin) {
      n.route = 'Relay'
      return
    }
    try {
      const stats = await conn.peerConnection.getStats()
      let pair
      stats.forEach((s) => {
        if (s.type === 'transport' && s.selectedCandidatePairId) pair = stats.get(s.selectedCandidatePairId)
        if (!pair && s.type === 'candidate-pair' && s.nominated && s.state === 'succeeded') pair = s
      })
      if (pair) {
        const types = [pair.localCandidateId, pair.remoteCandidateId].map((k) => stats.get(k)?.candidateType)
        if (types.every(Boolean)) n.route = types.includes('relay') ? 'Relay' : 'Direct'
      }
    } catch {} // Some mobile browsers omit ICE statistics.
  }
  function probe(conn, now) {
    const n = linkState(conn)
    if (now < n.probeAt) return
    if (n.pending) n.slowUntil = now + 2500
    const id = Math.round(now)
    if (
      runtime.connection.transmit(conn, {
        probe: id,
      })
    ) {
      n.pending = id
      n.probeAt = now + 1500
      if (!n.checked || now - n.checked > 15000) {
        n.checked = now
        checkRoute(conn)
      }
    }
  }
  function networkMessage(conn, m) {
    const n = linkState(conn)
    if (Number.isSafeInteger(m.probe)) {
      runtime.connection.transmit(conn, {
        echo: m.probe,
      })
      return true
    }
    if (m.echo !== undefined) {
      if (n.pending && m.echo === n.pending) {
        const sample = Math.max(1, performance.now() - n.pending)
        n.pending = 0
        if (n.rtt != null) n.jitter = 0.7 * n.jitter + 0.3 * Math.abs(sample - n.rtt)
        n.rtt = n.rtt == null ? sample : 0.7 * n.rtt + 0.3 * sample
      }
      return true
    }
    if (m.sync === 1 && session.screenMode === 'room') {
      n.fullAt = 0
      return true
    }
    return false
  }
  function connectionLabel(conn, at, now) {
    const n = linkState(conn)
    if (now - at > 1800) return 'Waiting for data'
    if (n.rtt == null) return 'Measuring…'
    const health = ['Good', 'Fair', 'Slow'][quality(conn, now)]
    return [n.route, health, Math.round(n.rtt) + ' ms'].filter(Boolean).join(' · ')
  }
  function displayNetwork(now) {
    const devices = session.phone
      ? []
      : session.guests.flatMap((g, i) => (g ? [[g.conn, g.at, 'P' + (i + 1)]] : []))
    if (session.channel) devices.push([session.channel, session.lastPacket, session.phone ? '' : 'Ghost'])
    // During play show the worst link so the shared HUD stays compact.
    const score = ([c, at]) => Math.max(now - at > 1800 ? 1e5 : 0, quality(c, now) * 1000 + (c.net?.rtt || 0))
    const worst = devices.sort((a, b) => score(b) - score(a))[0]
    let label = ''
    if (worst) {
      const [conn, at, name] = worst
      label = (name ? name + ' · ' : '') + connectionLabel(conn, at, now)
    }
    const node = session.handheld ? $('padNet') : $('link')
    node.textContent = label
    node.hidden = !label
    if (session.screenMode === 'room' && session.game.mode === 'lobby') {
      if (session.channel) $('hint').textContent = connectionLabel(session.channel, session.lastPacket, now)
      session.guests.forEach((g, i) => {
        const slot = $('cast').children[i]?.lastElementChild
        if (!g || !slot) return
        const ms = g.conn.net?.rtt
        slot.textContent =
          'P' + (i + 1) + ' · ' + (now - g.at > 1800 ? 'Waiting' : ms ? Math.round(ms) + ' ms' : 'Phone')
      })
    }
  }
  // Quantize for comparison only. Full frames retain the complete game structure.
  // The vector contains only fields that can change during a round.
  // Quantize for comparison only. Full frames retain the complete game structure.
  // The vector contains only fields that can change during a round.
  function packState(s) {
    const g = s.ghost,
      q = Math.round
    const v = [
      q(s.time * 100),
      q(s.charge * 1000),
      +s.lit,
      q(s.flash * 100),
      q(s.strike * 100),
      q(g.x * 4),
      q(g.y * 4),
      q(g.a * 100),
      q(g.d * 100),
      q(g.b * 100),
    ]
    for (const seal of s.seals) v.push(q(seal.v * 1000), seal.owner || 0)
    for (const p of s.keepers)
      v.push(
        q(p.x * 4),
        q(p.y * 4),
        q(p.a * 100),
        q(p.stun * 100),
        (p.active ? 1 : 0) | (p.walk ? 2 : 0) | (p.focus ? 4 : 0) | ((p.fear || 0) << 3),
      )
    return v
  }
  function unpackState(s, v) {
    let i = 0
    s.time = v[i++] / 100
    s.charge = v[i++] / 1000
    s.lit = !!v[i++]
    s.flash = v[i++] / 100
    s.strike = v[i++] / 100
    const g = s.ghost
    g.x = v[i++] / 4
    g.y = v[i++] / 4
    g.a = v[i++] / 100
    g.d = v[i++] / 100
    g.b = v[i++] / 100
    for (const seal of s.seals) {
      seal.v = v[i++] / 1000
      seal.owner = v[i++]
    }
    for (const p of s.keepers) {
      p.x = v[i++] / 4
      p.y = v[i++] / 4
      p.a = v[i++] / 100
      p.stun = v[i++] / 100
      const bits = v[i++]
      p.active = !!(bits & 1)
      p.walk = !!(bits & 2)
      p.focus = !!(bits & 4)
      p.fear = bits >> 3
    }
  }
  function packPad(p) {
    return [
      p.x,
      p.y,
      Math.round(p.a * 100),
      +p.stunned,
      Math.round(p.time * 100),
      Math.round(p.flash * 100),
      ...p.owners,
      ...(p.scene || []),
    ]
  }
  function publish(conn, s, pad = false) {
    const n = linkState(conn),
      now = performance.now(),
      mode = pad ? s.phase : s.mode
    const full = pad
      ? s
      : {
          state: s,
        }
    if (conn.metadata?.v !== wireVersion) {
      n.mode = mode
      return runtime.connection.transmit(conn, full)
    }
    const values = pad ? packPad(s) : packState(s)
    const seq = n.seq + 1
    const key =
      !n.base || n.base.length !== values.length || n.seed !== s.seed || n.mode !== mode || now >= n.fullAt
    let msg
    if (key)
      msg = {
        ...full,
        seq,
      }
    else {
      const d = []
      for (let i = 0; i < values.length; i++) if (values[i] !== n.base[i]) d.push(i, values[i])
      msg = {
        seq,
        d,
      }
    }
    if (key || mode === 'lobby') msg.cats = seats.slice()
    if (mode === 'lobby') msg.occupied = seats.map((_, i) => !runtime.lobby.available(i))
    if (mode === 'draw' && session.ritual)
      msg.draw = {
        winner: session.ritual.winner,
        slots: session.ritual.slots,
        elapsed: Math.round(now - session.ritual.at),
      }
    if (mode === 'lobby' && runtime.lobby.firstPhone() === conn) msg.start = runtime.lobby.ready() ? 2 : 1
    // Never advance the baseline when congestion skips a send.
    if (!runtime.connection.transmit(conn, msg)) return false
    n.base = values
    n.seq = seq
    n.seed = s.seed
    n.mode = mode
    if (key) n.fullAt = now + 2000
    return true
  }
  function decodeFrame(conn, m) {
    const n = linkState(conn)
    if (!Number.isSafeInteger(m.seq)) return m
    if (m.seq <= n.seq) return null
    if (m.state || m.slot != null) {
      if (m.state && (!Array.isArray(m.state.keepers) || !Array.isArray(m.state.seals) || !m.state.ghost))
        return null
      if (m.slot != null && !Array.isArray(m.owners)) return null
      n.pad = m.slot != null
      n.frame = n.pad ? m : m.state
      n.base = n.pad ? packPad(m) : packState(m.state)
      n.seq = m.seq
      n.waiting = false
      return m
    }
    if (!n.base || m.seq !== n.seq + 1 || !Array.isArray(m.d) || m.d.length % 2) {
      if (!n.waiting)
        n.waiting = runtime.connection.transmit(conn, {
          sync: 1,
        })
      return null
    }
    const v = n.base
    for (let i = 0; i < m.d.length; i += 2) {
      const k = m.d[i]
      if (!Number.isInteger(k) || k < 0 || k >= v.length || !Number.isFinite(m.d[i + 1])) return null
      v[k] = m.d[i + 1]
    }
    n.seq = m.seq
    if (n.pad)
      return {
        ...n.frame,
        start: m.start,
        x: v[0],
        y: v[1],
        a: v[2] / 100,
        stunned: !!v[3],
        time: v[4] / 100,
        flash: v[5] / 100,
        owners: v.slice(6, 11),
        scene: n.frame.scene ? v.slice(11) : undefined,
      }
    unpackState(n.frame, v)
    return {
      state: n.frame,
      start: m.start,
    }
  }

  // Smooth remote poses between snapshots. Predict the local player only, using
  // the same wall collision function as the TV. Never mutate received snapshots.
  return {
    packState,
    unpackState,
    keeperScene,
    visibleGhost,
    quality,
    linkState,
    publish,
    decodeFrame,
    wireVersion,
    probe,
    networkMessage,
    displayNetwork,
  }
}
