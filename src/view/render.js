import {
  flashLevel,
  tilt,
  W,
  H,
  lensFor,
  $,
  T,
  gentle,
  violet,
  lime,
  fright,
  shiver,
  VW,
  VH,
  dist,
  mint,
} from '../core/shared.js'
import { parks } from '../content/maps.js'
import { scenery } from '../view/scenery.js'
import { seatColor, seats } from '../content/cats.js'
export function createRender(runtime) {
  const { session } = runtime
  function platforms() {
    for (const r of runtime.world.rails) {
      const { x, y, angle, next, stop } = runtime.world.carriage(r, session.game.time)
      if (!stop) {
        c.save()
        c.setLineDash([6, 13])
        line(x, y, next.x, next.y, '#8ffae697', 3)
        c.restore()
      }
      glow(x, y, 112, '#73f6d459')
      slab(x - 51, y - 51, 102, 102, 0, 13, '#c2924d', '#61412a', '#453421')
      box(x - 44, y - 53, 92, 89, '#153638', 7)
      for (const i of [-37, 37]) for (const j of [-37, 37]) dot(x + i, y - 9 + j, 4, '#ffdc83')
      c.save()
      c.translate(x, y - 9)
      c.rotate(angle)
      if (stop) dot(0, 0, 12, '#99ffe5', 4)
      else for (const i of [-19, 4]) for (const j of [-1, 1]) line(i, j * 17, i + 16, 0, '#99ffe5', 6)
      c.restore()
    }
  }
  function lightRooms() {
    const level = flashLevel(session.game.flash)
    if (!level) return
    c.save()
    c.scale(session.cam.z, session.cam.z * tilt)
    c.translate(-session.cam.x, -session.cam.y)
    c.globalCompositeOperation = 'screen'
    c.globalAlpha = level
    glow(W * 0.32, H * 0.18, W * 0.68, '#c8e6ffa8')
    glow(W * 0.78, H * 0.74, W * 0.48, '#adcfff85')
    for (const [x, y] of runtime.gallery.lamps) glow(x, y, 235, '#ffe3a98c')
    c.restore()
  }
  function chartShadow(ctx, m) {
    if (m.phase !== 'play') return
    const flash = flashLevel(m.flash)
    const night = ctx.createRadialGradient(m.x, m.y, 120, m.x, m.y, 1040)
    night.addColorStop(0, '#03041116')
    night.addColorStop(0.5, '#02041094')
    night.addColorStop(1, '#01030ac7')
    ctx.save()
    ctx.globalAlpha = 1 - 0.83 * flash
    ctx.fillStyle = night
    ctx.fillRect(0, 0, W, H)
    ctx.globalAlpha = 1
    if (flash) {
      ctx.fillStyle = 'rgba(170,206,255,' + flash * 0.26 + ')'
      ctx.fillRect(0, 0, W, H)
    }
    if (fogSeed === m.seed) {
      ctx.save()
      ctx.globalAlpha = 0.53
      ctx.drawImage(shade, 0, 0, W, H)
      ctx.restore()
    }
    if (!m.stunned) {
      const { half, range: r } = lensFor(runtime.input.controllerInput())
      const beam = ctx.createRadialGradient(m.x, m.y, 15, m.x, m.y, r + 12)
      beam.addColorStop(0, '#fff2ae')
      beam.addColorStop(0.72, '#ffc15dab')
      beam.addColorStop(1, '#ffc15d1a')
      ctx.beginPath()
      ctx.moveTo(m.x, m.y)
      for (let i = -20; i <= 20; i++) {
        const a = m.a + (i * half) / 20,
          d = runtime.world.ray(m, a, r)
        ctx.lineTo(m.x + Math.cos(a) * d, m.y + Math.sin(a) * d)
      }
      ctx.fillStyle = beam
      ctx.fill()
    }
    ctx.restore()
  }
  const paint = $('screen1').getContext('2d')
  const bg = document.createElement('canvas')
  bg.width = W
  bg.height = H
  let c = paint
  function box(x, y, w, h, col, r = 0) {
    c.fillStyle = col
    c.beginPath()
    c.roundRect(x, y, w, h, r)
    c.fill()
  }
  function dot(x, y, r, col, width = 0) {
    c.beginPath()
    c.arc(x, y, r, 0, T)
    if (width) {
      c.strokeStyle = col
      c.lineWidth = width
      c.stroke()
    } else {
      c.fillStyle = col
      c.fill()
    }
  }
  function poly(points, col) {
    c.beginPath()
    for (let p of points) c.lineTo(...p)
    c.closePath()
    c.fillStyle = col
    c.fill()
  }
  function line(x, y, X, Y, col, w = 2) {
    c.beginPath()
    c.moveTo(x, y)
    c.lineTo(X, Y)
    c.lineWidth = w
    c.strokeStyle = col
    c.lineCap = 'butt'
    c.stroke()
  }
  function glow(x, y, r, col) {
    let g = c.createRadialGradient(x, y, 0, x, y, r)
    g.addColorStop(0, col)
    g.addColorStop(1, 'transparent')
    dot(x, y, r, g)
  }
  function label(s, x, y, size, color = '#fff') {
    c.fillStyle = color
    c.font = 'bold ' + size + 'px monospace'
    c.textAlign = 'center'
    c.fillText(s, x, y)
  }
  // Oblique projection for extruded walls, plinths and sculpture meshes.
  function slab(x, y, w, h, z, depth, top, front, side) {
    let a = x + z * 0.16,
      b = y - z * 0.73,
      u = depth * 0.16,
      v = depth * 0.73
    poly(
      [
        [a, b],
        [a + u, b - v],
        [a + u, b + h - v],
        [a, b + h],
      ],
      side,
    )
    poly(
      [
        [a, b + h],
        [a + w, b + h],
        [a + w + u, b + h - v],
        [a + u, b + h - v],
      ],
      front,
    )
    box(a + u, b - v, w, h, top)
    line(a + u, b + h - v, a + w + u, b + h - v, '#fdf9ff7d', 2)
  }
  const plates = {}
  const emptyScenery = []
  const chartPlate = document.createElement('canvas')
  let chartSeed = -1
  function tracePark(ctx) {
    if (chartSeed !== runtime.world.seedSeen) {
      chartSeed = runtime.world.seedSeen
      chartPlate.width = runtime.world.cols
      chartPlate.height = H / runtime.world.cell
      const map = chartPlate.getContext('2d')
      map.fillStyle = '#091522'
      map.fillRect(0, 0, runtime.world.cols, H / runtime.world.cell)
      map.fillStyle = '#596762'
      for (let i = 0; i < runtime.world.ground.length; i++)
        if (runtime.world.ground[i])
          map.fillRect(i % runtime.world.cols, Math.floor(i / runtime.world.cols), 1, 1)
    }
    ctx.drawImage(chartPlate, 0, 0, W, H)
  }
  function paintFloor() {
    const ctx = bg.getContext('2d'),
      key = parks[runtime.world.seedSeen % parks.length].image
    runtime.gallery.lamps.length = 0
    for (const a of runtime.world.art) runtime.gallery.lamps.push([a.x, a.y])
    if (!plates[key]) {
      const img = (plates[key] = new Image())
      img.onload = () => {
        if (parks[runtime.world.seedSeen % parks.length].image === key) paintFloor()
      }
      img.src = 'maps/' + key + '.webp'
    }
    const img = plates[key]
    if (img.naturalWidth) {
      ctx.drawImage(img, 0, 0, W, H)
      if (typeof scenery !== 'undefined') scenery.build(ctx, runtime.world.seedSeen % parks.length)
    } else tracePark(ctx)
  }
  function paintHUD() {
    let sec = Math.max(0, Math.ceil(session.game.time))
    $('clock').textContent = Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0')
    $('suns').textContent = 'Keepers  ' + runtime.simulation.scores(1) + ' / 3'
    $('moons').textContent = 'Ghost  ' + runtime.simulation.scores(-1) + ' / 3'
    $('caught').textContent = 'Capture ' + Math.floor(session.game.charge * 25) + '%'
    $('role').textContent = session.phone ? 'Hold rings · Haunt 3' : 'Hold rings · Restore 3'
  }
  const explored = document.createElement('canvas')
  const shade = document.createElement('canvas')
  for (const layer of [explored, shade]) {
    layer.width = W / 4
    layer.height = H / 4
  }
  let fogSeed = null
  function conePath(p, half, range, steps) {
    const path = new Path2D()
    path.moveTo(p.x, p.y)
    for (let i = 0; i <= steps; i++) {
      const a = p.a + half * ((2 * i) / steps - 1),
        d = runtime.world.ray(p, a, range)
      path.lineTo(p.x + Math.cos(a) * d, p.y + Math.sin(a) * d)
    }
    path.closePath()
    return path
  }
  function fog(team, show) {
    const memory = explored.getContext('2d'),
      mask = shade.getContext('2d')
    if (fogSeed !== session.game.seed) {
      memory.clearRect(0, 0, explored.width, explored.height)
      fogSeed = session.game.seed
    }
    mask.save()
    mask.fillStyle = '#03081a'
    mask.fillRect(0, 0, shade.width, shade.height)
    mask.globalCompositeOperation = 'destination-out'
    mask.globalAlpha = 0.44
    mask.drawImage(explored, 0, 0)
    mask.globalAlpha = 1
    mask.scale(0.25, 0.25)
    memory.save()
    memory.scale(0.25, 0.25)
    memory.fillStyle = 'black'
    function pool(x, y, r, amount) {
      const grad = mask.createRadialGradient(x, y, r * 0.32, x, y, r)
      grad.addColorStop(0, 'rgba(0,0,0,' + amount + ')')
      grad.addColorStop(1, 'transparent')
      mask.fillStyle = grad
      mask.fillRect(x - r, y - r, r * 2, r * 2)
    }
    for (const s of session.game.seals) pool(s.x, s.y, 168, 0.74)
    for (const [x, y] of runtime.gallery.lamps) pool(x, y, 144, 0.5)
    for (const p of team) {
      const vicinity = conePath(p, Math.PI, 208, 68)
      memory.fill(vicinity)
      mask.save()
      mask.clip(vicinity)
      pool(p.x, p.y, 209, 0.94)
      mask.restore()
      pool(p.x, p.y - 58, 128, 1)
      if (p.stun) continue
      const { half, range } = lensFor(p)
      const light = conePath(p, half, range, 66)
      memory.fill(light)
      mask.fillStyle = '#000'
      mask.fill(light)
    }
    if (show) pool(session.game.ghost.x, session.game.ghost.y - 54, 155, Math.min(1, show * 1.8))
    memory.restore()
    mask.restore()
    c.save()
    c.scale(session.cam.z, session.cam.z * tilt)
    c.translate(-session.cam.x, -session.cam.y)
    c.globalAlpha = (session.handheld ? 0.68 : 0.32) * (1 - 0.48 * flashLevel(session.game.flash))
    c.drawImage(shade, 0, 0, W, H)
    c.restore()
  }
  function warning(p, t) {
    if (!p.fear || p.stun) return
    const level = p.fear,
      color = level >= 4 ? '#ff856c' : '#ffda85',
      y = p.y + 42
    c.save()
    c.translate(p.x, y)
    c.scale(1, 0.84)
    glow(0, 0, 44, color + '5c')
    const v = gentle.matches ? 0 : (t / runtime.haptics.pulses[level][1]) % 1
    dot(0, 0, 19, '#111426')
    dot(0, 0, 19, color, 3)
    c.globalAlpha = 1 - v
    dot(0, 0, 21 + v * 25, color, 2 + level * 0.45)
    c.globalAlpha = 1
    label(level >= 4 ? '!' : '?', 0, 10, 30, color)
    c.restore()
  }
  function beam(p) {
    const { range: r, half: f } = lensFor(p)
    const cone = conePath(p, f, r, 84)
    c.save()
    c.clip(cone)
    c.globalCompositeOperation = 'screen'
    const color = c.createRadialGradient(p.x, p.y, 9, p.x, p.y, r)
    color.addColorStop(0, '#fffce2')
    color.addColorStop(0.34, '#ffdc8cb0')
    color.addColorStop(0.78, '#ffc47163')
    color.addColorStop(1, '#ffbb4220')
    c.fillStyle = color
    c.fill(cone)
    // A soft core with a brighter spot where the beam meets the first surface.
    const reach = runtime.world.ray(p, p.a, r),
      cs = Math.cos(p.a),
      sn = Math.sin(p.a)
    c.translate(p.x, p.y)
    c.rotate(p.a)
    c.scale(1, f * 0.72)
    glow(reach * 0.75, 0, reach * 0.78, p.focus ? '#fff4ceb0' : '#ffe49d88')
    glow(reach, 0, Math.min(103, reach * 0.44), reach < r ? '#fff5c9ef' : '#ffe9ae6e')
    c.restore()
  }
  function caughtSpirit(g, t, alpha) {
    const x = g.x,
      y = g.y - 51
    c.save()
    c.globalAlpha = alpha
    const energy = gentle.matches ? 0 : Math.sin(t * 0.019)
    glow(x, y, 142 + energy * 12, '#ffd17084')
    for (let j = 0; j < 12; j++) {
      const angle = (j * T) / 12 + 0.2 * energy,
        phase = gentle.matches ? 0.55 : (t / 590 + j * 0.379) % 1
      const radius = 57 + phase * 60,
        dx = Math.cos(angle),
        dy = Math.sin(angle)
      const u = x + dx * radius,
        v = y + dy * radius
      c.globalAlpha = alpha * Math.sin(phase * Math.PI)
      line(u, v, u + dx * 13, v + dy * 13, '#fff1b1', 4)
      dot(u, v, 3, '#fff')
    }
    c.restore()
  }
  function drawSeal(s, t) {
    const { x, y, v, owner } = s,
      col = owner < 0 ? violet : owner > 0 ? lime : '#fff1c1'
    glow(x, y, 150, owner ? col + '80' : '#6aeccd64')
    dot(x, y, 86, col, 3)
    dot(x, y, 76, '#0b1415b0')
    dot(x, y, 67, '#cca979', 2)
    for (let k = 0; k < 12; k++) {
      let a = (k * T) / 12 + t / 6300
      dot(x + 78 * Math.cos(a), y + 78 * Math.sin(a), 4, col)
    }
    if (v && (v > 0 || owner || (session.phone && !session.handheld) || session.game.lit)) {
      c.beginPath()
      c.arc(x, y, 79, -Math.PI / 2, T * Math.abs(v) - Math.PI / 2)
      c.lineWidth = 12
      c.strokeStyle = v > 0 ? lime : violet
      c.stroke()
    }
    if (!runtime.gallery.engine || owner)
      runtime.gallery.portrait(
        c,
        owner > 0 ? 9 : owner < 0 ? 8 : 14,
        x,
        y - 10 + 6 * Math.sin(t / 330 + s.i),
        105,
      )
  }
  function keeper(p, i, t) {
    const col = seatColor(i),
      { x, y, a } = p
    c.save()
    c.translate(x, y)
    glow(0, 0, 111, '#ffba5066')
    c.save()
    c.scale(1, 0.5)
    dot(0, 2, 40, '#040916bb')
    dot(0, 2, 42, col, 5)
    c.restore()
    const step = p.walk ? Math.sin(t / 72) : 0
    c.save()
    if (p.stun) {
      const { jump, shake, squash } = fright(p.stun)
      c.translate(4 * shake, -jump * 84)
      c.scale(1 - squash * 0.5, 1 + squash)
      c.rotate(shake * 0.13)
    }
    if (p.fear && !p.stun) {
      const w = shiver(p, t)
      c.translate(w * 5, 0)
      c.rotate(w * 0.15)
    }
    c.rotate(step * 0.085)
    if (Math.cos(a) < 0) c.scale(-1, 1)
    runtime.gallery.catPortrait(c, seats[i], -4, -39 - Math.abs(step) * 6, 111, 98)
    c.restore()
    const ax = Math.cos(a) * 49,
      ay = Math.sin(a) * 43 - 13
    if (!p.stun) {
      glow(ax, ay, 56, '#ffc857bb')
      runtime.gallery.portrait(c, 9, ax, ay, 47, 40)
      glow(ax, ay, 23, '#ffdd787e')
    } else label('✧ ✧', 0, 36, 26)
    c.restore()
    if (session.game.keepers.filter((k) => k.active).length > 1) {
      let Y = y < 133 ? y + 39 : y - 113
      dot(x, Y, 22, '#0c1018')
      dot(x, Y, 19, col)
      label(i + 1, x, Y + 10, 27, '#171117')
    }
  }
  function spirit(g, t) {
    const hit = session.game.lit && !gentle.matches
    const h = g.y - 39 + Math.sin(t / 270) * 11 - (hit ? 14 : 0)
    glow(g.x, h, 150, '#82efdbbc')
    for (let j = 0; j < 9; j++)
      dot(g.x + Math.sin(j * 19 + t / 790) * 60, h + 60 - ((j * 41 + t / 24) % 120), 2, '#e8ffefbe')
    c.save()
    c.translate(g.x + (hit ? 6 * Math.sin(t * 0.044) : 0), h)
    c.rotate(hit ? 0.15 * Math.sin(t * 0.026) : 0.04 * Math.sin(t * 0.004))
    for (const side of [-1, 1])
      poly(
        [
          [side * 11, -30],
          [side * 36, -62],
          [side * 33, -20],
        ],
        '#88e4d7',
      )
    dot(0, 0, 43, hit ? '#ffedc1' : '#bbfff0')
    for (let j = 0; j < 6; j++) dot(-35 + j * 14, 32 + 6 * Math.sin(j + t * 0.009), 15, '#78dacf')
    c.save()
    c.translate(Math.cos(g.a) * 10, Math.sin(g.a) * 8)
    dot(0, -5, 31, '#152438')
    for (let i of [-1, 1]) {
      if (hit) line(i * 8, -8, i * 21, -14, '#fff4bf', 5)
      else {
        c.beginPath()
        c.ellipse(i * 13, -8, 5, 10, 0, 0, T)
        c.fillStyle = '#ffefb7'
        c.fill()
      }
    }
    dot(0, 6, hit ? 6 : 3, '#95fff1')
    c.restore()
    for (const i of [-1, 1]) dot(i * (hit ? 28 : 46), hit ? -6 : 16, 10, '#d6fff7')
    poly(
      [
        [0, 24],
        [7, 33],
        [0, 43],
        [-7, 33],
      ],
      '#ffbc56',
    )
    c.restore()
  }
  function camera(team, dt, ghost) {
    if (!session.phone && session.game.human && !session.overview) {
      // Give spectators a stable cutaway of the entire house.
      session.cam.z = Math.min((VW - 128) / W, (VH - 92) / (H * tilt))
      session.cam.x = (W - VW / session.cam.z) / 2
      session.cam.y = (H - VH / (session.cam.z * tilt)) / 2 - 40
      return
    }
    if (session.handheld) {
      const p = session.game.keepers[session.remoteSlot],
        ease = session.cam.z ? 1 - Math.exp(-dt * 12) : 1
      session.cam.z = innerHeight > innerWidth ? 1.48 : 1.86
      const w = VW / session.cam.z,
        h = VH / (session.cam.z * tilt)
      // Allow margins at the museum boundary so portrait cropping never loses the cat.
      const look = innerHeight > innerWidth ? 54 : 92
      session.cam.x += (p.x + Math.cos(p.a) * look - w / 2 - session.cam.x) * ease
      session.cam.y += (p.y + Math.sin(p.a) * 56 - h / 2 - session.cam.y) * ease
      return
    }
    const points = session.phone ? [ghost] : team
    if (!points.length)
      points.push({
        x: W / 2,
        y: H / 2,
      })
    let xs = points.map((p) => p.x),
      ys = points.map((p) => p.y)
    const l = Math.min(...xs),
      r = Math.max(...xs),
      a = Math.min(...ys),
      b = Math.max(...ys)
    let full =
      (!session.phone && session.game.human ? false : session.overview) || session.game.mode === 'end'
    const margin = session.phone ? 145 : 0
    let z = full
      ? session.phone
        ? Math.min(VW / (W + margin * 2), VH / ((H + margin * 2) * tilt))
        : VW / W
      : Math.min(VW / (r - l + 865), VH / ((b - a + 620) * tilt), session.phone ? 1.65 : 1.73)
    if (!session.phone) z = Math.max(VW / W, z)
    let ease = session.cam.z ? Math.min(1, dt * 6) : 1
    session.cam.z = session.cam.z > z ? z : session.cam.z + (z - session.cam.z) * ease
    let w = VW / session.cam.z,
      h = VH / (session.cam.z * tilt)
    session.cam.x = Math.max(
      -margin,
      Math.min(W + margin - w, session.cam.x + ((r + l - w) / 2 - session.cam.x) * ease),
    )
    session.cam.y = Math.max(
      -margin,
      Math.min(H + margin - h, session.cam.y + ((b + a - h) / 2 - session.cam.y) * ease),
    )
    if (session.phone && full) {
      session.cam.x = (W - w) / 2
      session.cam.y = (H - h) / 2
    }
  }
  // A private heading marker stays locked to the dash direction, even at rest.
  function ghostHeading(g) {
    c.save()
    c.translate(g.x, g.y - 44)
    c.rotate(g.a)
    const d = 101
    glow(d - 12, 0, 35, '#4effcd9e')
    c.beginPath()
    c.moveTo(d, 0)
    c.lineTo(d - 27, -15)
    c.lineTo(d - 20, 0)
    c.lineTo(d - 27, 15)
    c.closePath()
    c.lineJoin = 'round'
    c.strokeStyle = '#082b32'
    c.lineWidth = 6
    c.stroke()
    c.fillStyle = g.d ? '#a5dcd5' : '#fff2af'
    c.fill()
    c.restore()
  }
  function radar(team, game) {
    if (session.cam.z <= VW / W + 0.015) return
    let f = session.phone ? 0.099 : 0.091,
      w = W * f,
      h = H * f,
      x = VW - w - 25,
      y = 23
    if (
      team.some(
        (p) =>
          (p.x - session.cam.x) * session.cam.z > x - 85 &&
          (p.y - session.cam.y) * session.cam.z * tilt < y + h + 100,
      )
    )
      x = 25
    c.save()
    c.translate(x, y)
    c.scale(f, f)
    box(-90, -90, W + 180, H + 180, '#05161aeb', 50)
    tracePark(c)
    for (let s of game.seals) {
      c.save()
      c.translate(s.x, s.y)
      c.rotate(0.785)
      box(-59, -59, 118, 118, s.owner === 1 ? lime : s.owner ? violet : '#fff')
      c.restore()
    }
    for (let p of team) dot(p.x, p.y, 64, seatColor(game.keepers.indexOf(p)))
    if (session.phone && !session.handheld) {
      const g = game.ghost
      c.save()
      c.translate(g.x, g.y)
      c.rotate(g.a)
      dot(0, 0, 86, violet)
      poly(
        [
          [70, 0],
          [-40, -44],
          [-17, 0],
          [-40, 44],
        ],
        '#09292a',
      )
      c.restore()
    }
    c.strokeStyle = '#ffffff92'
    c.lineWidth = 13
    c.strokeRect(session.cam.x, session.cam.y, VW / session.cam.z, VH / (session.cam.z * tilt))
    c.restore()
  }
  function draw(t, dt, gameView = session.game) {
    const game = gameView
    let { mode, keepers, ghost: g } = game
    const show = session.handheld
      ? game.mist
      : session.phone || mode === 'end'
        ? 1
        : runtime.protocol.visibleGhost(game)
    box(0, 0, VW, VH, '#040b12')
    if (!runtime.gallery.tried && runtime.gallery.getEngine()) paintFloor()
    if (runtime.world.seedSeen !== game.seed) {
      runtime.world.generate(game.seed)
      paintFloor()
    }
    let team = keepers.filter((p) => p.active)
    camera(team, dt, game.ghost)
    c.save()
    c.scale(session.cam.z, session.cam.z * tilt)
    c.translate(-session.cam.x, -session.cam.y)
    c.drawImage(bg, 0, 0)
    if (typeof scenery !== 'undefined' && plates[parks[game.seed % parks.length].image]?.naturalWidth)
      scenery.draw(c, game.seed % parks.length, gentle.matches ? 0 : 180 - game.time, session.cam)
    // Thin bands of drifting mist in the window light.
    for (const room of runtime.world.chambers) {
      const x = room.window,
        y = room.y
      if (
        x + 380 < session.cam.x ||
        x - 380 > session.cam.x + VW / session.cam.z ||
        y + 480 < session.cam.y ||
        y > session.cam.y + VH / (session.cam.z * tilt)
      )
        continue
      c.save()
      c.translate(x, y + 164)
      c.scale(1, 0.45)
      for (let i = 0; i < 3; i++)
        glow(Math.sin(t / 5200 + i + x) * 129, Math.cos(i * 3 + y + t / 7200) * 136, 210, '#a4d6ff16')
      c.restore()
    }
    platforms()
    for (let [x, y] of runtime.gallery.lamps) {
      if (
        x < session.cam.x - 140 ||
        x > session.cam.x + VW / session.cam.z + 140 ||
        y < session.cam.y - 130 ||
        y > session.cam.y + VH / (session.cam.z * tilt) + 140
      )
        continue
      glow(x, y, 42 + 5 * Math.sin(x + t * 0.007) + 3 * Math.sin(y + t * 0.018), '#ffb838aa')
      dot(x, y, 5, '#fff3b2')
    }
    for (let k = 0; k < 230; k++) {
      let a = (k * 417.71 + Math.sin(t / 3400 + k) * 29) % W,
        b = (k * 175.43 + H - ((t * 0.007) % H)) % H
      dot(a, b, 2, '#ffeab873')
    }
    for (let s of game.seals) drawSeal(s, t)
    for (let p of team)
      if (!p.stun && (!session.handheld || dist(p, keepers[session.remoteSlot]) < 800)) beam(p)
    if (g.b > 6.4) dot(g.x, g.y, (7 - g.b) * 225, violet, 5)
    if (runtime.gallery.engine) {
      for (let p of team) {
        let col = seatColor(keepers.indexOf(p))
        glow(p.x, p.y, 110, col + '44')
        dot(p.x, p.y, 46, '#02061580')
        dot(p.x, p.y, 47, col, 4)
      }
      if (show) {
        c.globalAlpha = show
        glow(g.x, g.y, 145, '#71ffdcaa')
        c.globalAlpha = 1
      }
      c.restore()
      runtime.gallery.engine.play(
        c,
        game,
        session.cam,
        tilt,
        emptyScenery,
        emptyScenery,
        emptyScenery,
        show,
        t,
      )
      c.save()
      c.scale(session.cam.z, session.cam.z * tilt)
      c.translate(-session.cam.x, -session.cam.y)
      for (let p of team) {
        let i = keepers.indexOf(p),
          col = seatColor(i),
          y = p.y < 123 ? p.y + 48 : p.y - 99
        if (p.stun) y -= fright(p.stun).jump * 70
        if (session.handheld && i === session.remoteSlot) {
          glow(p.x, y, 32, col + 'bb')
          label('YOU', p.x, y, 23, '#fff2ca')
        } else if (team.length > 1 || p.stun) {
          dot(p.x, y, 22, '#0c1018')
          dot(p.x, y, 19, col)
          label(p.stun ? '✧' : i + 1, p.x, y + 10, 27, '#171117')
        }
        if (!p.stun) glow(p.x + Math.cos(p.a) * 52, p.y + Math.sin(p.a) * 49 - 21, 32, '#ffe98dad')
      }
    } else {
      keepers.forEach((p, i) => {
        if (p.active) keeper(p, i, t)
      })
      if (show) {
        c.globalAlpha = show
        spirit(g, t)
        c.globalAlpha = 1
      }
    }
    c.restore()
    if ((!session.phone || session.handheld) && mode !== 'end')
      fog(session.handheld ? [keepers[session.remoteSlot]] : team, show)
    lightRooms()
    c.save()
    c.scale(session.cam.z, session.cam.z * tilt)
    c.translate(-session.cam.x, -session.cam.y)
    if (session.phone && !session.handheld && g.d > 3.62 && !gentle.matches) {
      const fade = (g.d - 3.62) / 0.38
      c.save()
      c.globalAlpha = fade
      for (let j = 1; j <= 8; j++) {
        const x = g.x - Math.cos(g.a) * j * 21,
          y = g.y - Math.sin(g.a) * j * 21 - 37 + Math.sin(j) * 9
        glow(x, y, 48 - j * 3, '#75ffdfb0')
        dot(x, y, 9 - j, '#dcfff4')
      }
      dot(g.x, g.y, (1 - fade) * 95 + 26, mint, 4)
      c.restore()
    }
    if (show && game.lit) caughtSpirit(g, t, show)
    if (session.phone && !session.handheld && mode === 'play') ghostHeading(g)
    if (mode === 'play' && (!session.phone || session.handheld))
      for (const p of session.handheld ? [keepers[session.remoteSlot]] : team) warning(p, t)
    c.restore()
    if (!session.handheld) {
      radar(team, game)
      paintHUD()
    }
    if (mode === 'play') huntCue(game, team, t)
  }
  // Use only the current viewer's snapshot, including redacted keeper frames.
  function huntCue(view, team, t) {
    const ghost = session.phone && !session.handheld
    const open = view.seals.filter((s) => !s.owner)
    const player = ghost ? view.ghost : session.handheld ? view.keepers[session.remoteSlot] : team[0]
    if (!player || !open.length) return
    const here = open.find((s) => dist(player, s) < 88)
    const final = open.length === 1
    let msg = ''
    if (view.time > 177)
      msg = ghost
        ? 'YOU ARE THE GHOST  ·  Dash through walls'
        : session.handheld
          ? 'KEEPER  ·  Hold rings or catch the ghost'
          : 'Hold three rings or catch the ghost'
    else if (here && (ghost || session.handheld || !view.human)) {
      const amount = here.v * (ghost ? -1 : 1)
      msg =
        ghost && view.lit
          ? 'In the light!'
          : player.stun
            ? 'Stunned'
            : amount < 0
              ? 'Clearing seal'
              : (ghost ? 'Haunting ' : 'Restoring ') + Math.floor(amount * 100) + '%'
    } else if (final) msg = 'Final seal'
    if (final && !here) {
      const s = open[0],
        dx = (s.x - session.cam.x) * session.cam.z - VW / 2,
        dy = (s.y - session.cam.y) * session.cam.z * tilt - VH / 2
      const scale = Math.max(1, Math.abs(dx) / (VW / 2 - 85), Math.abs(dy) / (VH / 2 - 115))
      const x = VW / 2 + dx / scale,
        y = VH / 2 + dy / scale
      c.save()
      c.translate(x, y)
      c.rotate(scale > 1 ? Math.atan2(dy, dx) : Math.PI / 2)
      const a = scale > 1 ? 0 : -123 + (gentle.matches ? 0 : 8 * Math.sin(t / 250))
      glow(a, 0, 64, '#ffbf3bcc')
      c.fillStyle = '#fff2ad'
      c.beginPath()
      c.moveTo(a + 24, 0)
      c.lineTo(a - 17, 24)
      c.lineTo(a - 7, 0)
      c.lineTo(a - 17, -24)
      c.fill()
      c.restore()
    }
    if (msg) {
      const width = msg.length * 20 + 65
      box((VW - width) / 2, 75, width, 64, '#09181bf2', 26)
      label(msg, VW / 2, 119, 32, ghost ? mint : '#ffe4a9')
    }
  }
  return {
    draw,
    paintFloor,
    tracePark,
    chartShadow,
  }
}
