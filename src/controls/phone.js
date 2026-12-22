import { $, lime, violet, T, dist, pace } from '../core/shared.js'
import { seatColor, seats, cats } from '../content/cats.js'
export function createPhone(runtime) {
  const { session } = runtime
  function phoneStart(m) {
    const visible = !!m.start,
      keeper = m.slot != null
    $('padStart').hidden = !keeper || !visible
    $('padStart').disabled = m.start !== 2
    $('padStart').textContent = m.start === 1 ? 'Waiting for player 2…' : 'Start hunt ▸'
    $('focusPad').hidden = keeper && visible
  }
  let chartSeals = []
  function drawChart(m) {
    if (!Number.isInteger(m.seed) || !m.owners) return
    if (runtime.world.seedSeen !== m.seed || !chartSeals.length) chartSeals = runtime.world.generate(m.seed)
    const ctx = $('chart').getContext('2d')
    ctx.save()
    ctx.scale(0.2, 0.2)
    runtime.render.tracePark(ctx)
    for (const r of runtime.world.rails) {
      const { x, y, next } = runtime.world.carriage(r, m.time)
      ctx.strokeStyle = '#478f85'
      ctx.lineWidth = 16
      ctx.beginPath()
      ctx.moveTo(x, y)
      ctx.lineTo(next.x, next.y)
      ctx.stroke()
      ctx.fillStyle = '#63ae9f'
      ctx.fillRect(x - 51, y - 51, 102, 102)
    }
    chartSeals.forEach(({ x, y }, i) => {
      ctx.save()
      ctx.translate(x, y)
      ctx.rotate(Math.PI / 4)
      ctx.fillStyle = m.owners[i] === 1 ? lime : m.owners[i] ? violet : '#fff1cd'
      ctx.fillRect(-50, -50, 100, 100)
      ctx.restore()
    })
    runtime.render.chartShadow(ctx, m)
    ctx.translate(m.x, m.y)
    ctx.rotate(m.a)
    const col = seatColor(m.slot)
    ctx.fillStyle = col
    ctx.strokeStyle = '#061017'
    ctx.lineWidth = 20
    ctx.beginPath()
    ctx.arc(0, 0, 80, 0, T)
    ctx.fill()
    ctx.stroke()
    ctx.lineWidth = 12
    ctx.strokeStyle = 'white'
    ctx.stroke()
    ctx.fillStyle = '#10111b'
    ctx.beginPath()
    ctx.moveTo(55, 0)
    ctx.lineTo(-32, -39)
    ctx.lineTo(-32, 39)
    ctx.fill()
    ctx.restore()
  }
  // The TV confirms choices, including races between phones.
  let pickerKey = ''
  function showPicker(slot, occupied) {
    const key = JSON.stringify([slot, seats, occupied])
    if (key === pickerKey) return
    pickerKey = key
    const grid = $('catChoices')
    grid.replaceChildren()
    cats.forEach((cat, index) => {
      const owner = seats.indexOf(index),
        mine = owner === slot
      const taken = !mine && owner >= 0 && occupied[owner]
      const button = document.createElement('button')
      button.type = 'button'
      button.dataset.cat = cat.id
      button.disabled = taken
      button.style.setProperty('--coat', cat.color)
      button.setAttribute('aria-pressed', String(mine))
      const img = runtime.gallery.faces[index].cloneNode()
      img.alt = ''
      const label = document.createElement('span')
      label.textContent = cat.name
      const tag = document.createElement('small')
      tag.textContent = mine ? '✓ Yours' : taken ? 'P' + (owner + 1) : ''
      button.append(img, label, tag)
      button.onclick = () => {
        if (!mine)
          runtime.connection.send({
            pickCat: index,
          })
      }
      grid.append(button)
    })
  }
  function padStatus(m) {
    if (!Number.isInteger(m.slot) || m.slot < 0 || m.slot > 7) return
    if (padFrame?.seed !== m.seed || padFrame?.phase !== m.phase) resetView()
    padFrame = m
    $('remotePad').classList.toggle('choosing', m.phase === 'lobby')
    const live = m.phase === 'play' && !!m.scene
    setKeeperView(live)
    if (!live || runtime.world.seedSeen !== m.seed || !chartSeals.length) drawChart(m)
    clearTimeout(session.timer)
    session.phone = session.handheld = true
    session.remoteSlot = m.slot
    $('padNumber').textContent = (m.phase === 'lobby' ? 'Player ' : 'Keeper ') + (session.remoteSlot + 1)
    if (m.phase === 'lobby') $('padNumber').textContent += ' · ' + cats[seats[session.remoteSlot]].name
    $('padNumber').style.color = seatColor(session.remoteSlot)
    $('padStatus').textContent =
      m.phase === 'play'
        ? m.stunned
          ? 'Stunned!'
          : live
            ? keeperScore(m)
            : 'You’re the arrow · Diamonds are seals'
        : m.phase === 'end'
          ? m.result
          : m.phase === 'pause'
            ? 'Paused'
            : 'Ghost drawn at start'
    if (m.phase === 'lobby') $('padStatus').textContent = 'Choose your cat · Ghost drawn at start'
    $('remotePad').hidden = false
    $('app').hidden = true
  }
  // Smooth remote poses between snapshots. Predict the local player only, using
  // the same wall collision function as the TV. Never mutate received snapshots.
  let localPose = null
  let remotePoses = []
  let padFrame = null
  let chartAt = 0
  function resetView() {
    localPose = null
    remotePoses = []
    padFrame = null
    chartAt = 0
  }
  function blendPose(p, target, dt) {
    if (!p || dist(p, target) > 100)
      return {
        ...target,
      }
    const a = 1 - Math.exp(-dt * 22)
    const turn = target.a - p.a
    return {
      ...target,
      x: p.x + (target.x - p.x) * a,
      y: p.y + (target.y - p.y) * a,
      a: p.a + Math.atan2(Math.sin(turn), Math.cos(turn)) * a,
    }
  }
  function prediction(target, input, dt, pad) {
    const now = performance.now(),
      age = Math.max(0, now - session.lastPacket)
    if (!localPose || target.stunned || age > 320 || dist(localPose, target) > 125) {
      localPose = {
        ...target,
      }
      return localPose
    }
    const speed = pad ? (input.focus ? pace.focus : pace.keeper) : pace.ghost
    let { x, y } = input
    if (!pad && target.d > 3.78)
      return (localPose = {
        ...target,
      })
    const rate = speed
    const aim =
      pad && (input.u || input.v) ? Math.atan2(input.v, input.u) : x || y ? Math.atan2(y, x) : target.a
    // Bound speculative movement. Correct drift from turns, platforms and late input.
    const goal = {
      ...target,
      a: aim,
    }
    const lead = Math.min(0.16, (age + (session.channel?.net?.rtt || 0)) / 1000)
    for (let left = lead; left > 0; left -= 0.025)
      runtime.world.move(goal, x, y, rate * Math.min(left, 0.025))
    runtime.world.move(localPose, x, y, rate * dt)
    localPose = blendPose(localPose, goal, dt * 0.49)
    return localPose
  }
  function phoneView(dt) {
    if (session.game.mode !== 'play' || runtime.world.seedSeen !== session.game.seed) return session.game
    const ghost = prediction(session.game.ghost, runtime.input.ghostInput(), dt, false)
    remotePoses = session.game.keepers.map((p, i) => blendPose(remotePoses[i], p, dt))
    return {
      ...session.game,
      ghost,
      keepers: remotePoses,
    }
  }
  let floorSeed = null
  let keeperLive = false
  function setKeeperView(live) {
    if (!live) runtime.haptics.stopPulse()
    if (live === keeperLive) return
    keeperLive = live
    const root = $('remotePad')
    root.classList.toggle('live', live)
    root.classList.remove('mapping')
    $('padMap').textContent = 'Map'
    if (live) root.prepend($('screen1'))
    else $('touch').before($('screen1'))
    session.cam.z = 0
    floorSeed = null
  }
  function keeperScore(m) {
    const sec = Math.max(0, Math.ceil(m.time))
    return (
      '☀ ' +
      m.owners.filter((o) => o > 0).length +
      '   ·   ' +
      Math.floor(sec / 60) +
      ':' +
      String(sec % 60).padStart(2, '0') +
      '   ·   ☾ ' +
      m.owners.filter((o) => o < 0).length
    )
  }
  // Visibility is local on a keeper phone and shared on the TV. The persistent
  // mask remembers architecture. Moving characters never get baked into it.
  function chartLoop(now, dt) {
    if (!padFrame || padFrame.phase !== 'play' || now < chartAt) return
    const step = chartAt ? Math.min(0.065, (now - chartAt + 32) / 1000) : dt
    chartAt = now + 32
    const input = runtime.input.controllerInput(),
      view = prediction(padFrame, input, step, true)
    if (!keeperLive || $('remotePad').classList.contains('mapping')) drawChart(view)
    if (!keeperLive) return
    if (floorSeed !== view.seed) {
      floorSeed = view.seed
      runtime.gallery.getEngine()
      runtime.render.paintFloor()
      session.cam.z = 0
    }
    const frame = {
      mode: 'play',
      human: true,
      seed: view.seed,
      ghost: {},
      seals: chartSeals.map((s) => ({
        ...s,
      })),
      keepers: Array.from(
        {
          length: 8,
        },
        () => ({}),
      ),
      mist: view.scene[view.scene.length - 1] / 100,
    }
    runtime.protocol.unpackState(frame, view.scene)
    // Advance the local carriage clock between snapshots, never past a short outage.
    frame.time = Math.max(0, frame.time - Math.min(0.16, Math.max(0, now - session.lastPacket) / 1000))
    remotePoses = frame.keepers.map((p, i) =>
      i === session.remoteSlot
        ? {
            ...p,
            x: view.x,
            y: view.y,
            a: view.a,
            active: true,
            focus: input.focus,
            walk: !p.stun && !!(input.x || input.y),
          }
        : blendPose(remotePoses[i], p, step),
    )
    frame.keepers = remotePoses
    const own = frame.keepers[session.remoteSlot]
    if (now - session.lastPacket < 650)
      runtime.ambience.catBreath(frame.seed, frame.time, own.fear >= 3 && !own.stun)
    runtime.haptics.pulse(own.fear, now)
    session.game = frame
    runtime.render.draw(now, step)
  }
  function bind() {
    $('padStart').onclick = () =>
      runtime.connection.send({
        startHunt: true,
      })
    // The chosen player's seat stays reserved while its connection carries ghost frames.
    $('padMap').onclick = () => {
      const open = $('remotePad').classList.toggle('mapping')
      $('padMap').textContent = open ? 'Close' : 'Map'
    }
  }
  return {
    setKeeperView,
    phoneStart,
    resetView,
    get keeperLive() {
      return keeperLive
    },
    set keeperLive(value) {
      keeperLive = value
    },
    showPicker,
    padStatus,
    chartLoop,
    phoneView,
    bind,
  }
}
