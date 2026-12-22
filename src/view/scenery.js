// Small orthographic scene renderer. The ground plan is 768 × 512.
// Points are [east, south, height]. This also runs on phones without WebGL.
export const scenery = (() => {
  const tau = Math.PI * 2,
    { sin, cos, sqrt, hypot } = Math
  let c,
    time,
    lean = 0
  const project = ([x, y, z = 0]) => [x + z * lean, y - z * 0.83]
  const path = (points) => {
    c.beginPath()
    for (const p of points) c.lineTo(...p)
  }
  function stroke(points, color, width) {
    path(points)
    c.strokeStyle = color
    c.lineWidth = width
    c.stroke()
  }
  function fill(points, color) {
    path(points)
    c.fillStyle = color
    c.fill()
  }
  function oval(x, y, w, h, color) {
    c.beginPath()
    c.ellipse(x, y, w, h, 0, 0, tau)
    c.fillStyle = color
    c.fill()
  }
  const halos = new Map()
  function flare(x, y, r, color) {
    if (!halos.has(color)) {
      const img = document.createElement('canvas')
      img.width = img.height = 64
      const brush = img.getContext('2d'),
        g = brush.createRadialGradient(32, 32, 0, 32, 32, 32)
      g.addColorStop(0, color)
      g.addColorStop(1, color.slice(0, 7) + '00')
      brush.fillStyle = g
      brush.fillRect(0, 0, 64, 64)
      halos.set(color, img)
    }
    c.drawImage(halos.get(color), x - r, y - r, r * 2, r * 2)
  }
  function lamp(x, y, r, color = '#ff982f') {
    flare(x, y, r * 5, color + '96')
    oval(x, y, r, r * 1.15, '#ffefac')
  }
  function beam(a, b, width, color, edge) {
    const p = project(a),
      q = project(b)
    stroke([p, q], color, width)
    if (edge)
      stroke(
        [
          [p[0] - 0.2, p[1] - 0.4],
          [q[0] - 0.2, q[1] - 0.4],
        ],
        edge,
        width * 0.35,
      )
  }
  // The train, cabins and timber bases share oriented, shaded solid geometry.
  function block(point, x, y, z, w, d, h, palette) {
    const v = []
    for (const k of [z, z + h])
      for (const j of [y - d / 2, y + d / 2])
        for (const i of [x - w / 2, x + w / 2]) v.push(project(point(i, j, k)))
    for (const [a, b, e, f, col] of [
      [0, 1, 5, 4, 1],
      [1, 3, 7, 5, 2],
      [3, 2, 6, 7, 0],
      [2, 0, 4, 6, 2],
      [4, 5, 7, 6, 3],
      [0, 2, 3, 1, 1],
    ]) {
      const p = v[a],
        q = v[b],
        r = v[e]
      if ((q[0] - p[0]) * (r[1] - p[1]) > (q[1] - p[1]) * (r[0] - p[0])) fill([p, q, r, v[f]], palette[col])
    }
  }
  const red = ['#cc3231', '#7a2033', '#911831', '#ff7051'],
    gold = ['#ffb740', '#944221', '#b96120', '#ffe892']
  const blue = ['#286ba2', '#15375c', '#183665', '#54ccef'],
    glass = ['#ffcb72', '#6b372c', '#ff9337', '#fff6bc']
  const wood = ['#7e4533', '#2d1821', '#532630', '#b97640']
  function pine(x, y, h) {
    oval(x, y, h * 0.31, h * 0.09, '#040c1c77')
    beam([x, y, 0], [x, y, h * 0.65], h * 0.06, '#392329')
    for (let j = 0; j < 4; j++) {
      const z = h * (0.1 + j * 0.19),
        r = h * (0.29 - j * 0.044)
      const tip = project([x, y, z + h * 0.44])
      for (let i = 0; i < 6; i++) {
        const p = (a) => project([x + r * cos(a), y + r * 0.36 * sin(a), z])
        const a = (tau * i) / 6
        fill(
          [p(a), p(a + tau / 6), tip],
          ['#133437', '#0c242b', '#254843', '#386055', '#264940', '#122e31'][i],
        )
      }
    }
  }
  // A closed cubic spline through two hills, the return run and the brake turn.
  const knots = [
    [86, 92, 10],
    [105, 66, 36],
    [137, 65, 57],
    [182, 62, 20],
    [218, 64, 43],
    [251, 61, 55],
    [296, 57, 21],
    [354, 58, 12],
    [368, 74, 13],
    [337, 82, 16],
    [285, 88, 22],
    [228, 104, 51],
    [184, 103, 33],
    [132, 102, 15],
    [102, 102, 9],
  ]
  const count = knots.length * 16
  const rail = Array.from({ length: count }, (_, i) => {
    const k = Math.floor(i / 16),
      t = (i % 16) / 16
    const [a, b, d, e] = [-1, 0, 1, 2].map((n) => knots[(k + n + knots.length) % knots.length])
    return b.map(
      (v, j) =>
        v +
        t *
          0.5 *
          (d[j] - a[j] + t * (2 * a[j] - 5 * v + 4 * d[j] - e[j] + t * (3 * v - 3 * d[j] + e[j] - a[j]))),
    )
  })
  const length = [0],
    clock = [0]
  for (let i = 0; i < count; i++) {
    const a = rail[i],
      b = rail[(i + 1) % count],
      ds = hypot(...b.map((v, j) => v - a[j]))
    length.push(length[i] + ds)
    clock.push(clock[i] + ds / sqrt(61 - (a[2] + b[2]) / 2))
  }
  function segment(table, value) {
    let i = 0,
      j = count
    while (i + 1 < j) {
      const m = (i + j) >> 1
      if (table[m] <= value) i = m
      else j = m
    }
    return [i, (value - table[i]) / (table[j] - table[i])]
  }
  // Local forward, horizontal axle and roof normal follow the grade of the rails.
  function frame(i, t = 0) {
    const a = rail[i],
      b = rail[(i + 1) % count],
      u = rail[(i + count - 1) % count],
      v = rail[(i + 2) % count]
    const [dx, dy, dz] = a.map((_, j) => (b[j] - u[j]) * (1 - t) + (v[j] - a[j]) * t)
    const flat = hypot(dx, dy),
      len = hypot(flat, dz),
      cx = dx / flat,
      cy = dy / flat
    const [x, y, z] = a.map((n, j) => n + (b[j] - n) * t)
    return (f, s, h) => [
      x + (cx * (f * flat - h * dz)) / len - cy * s,
      y + (cy * (f * flat - h * dz)) / len + cx * s,
      z + (f * dz + h * flat) / len,
    ]
  }
  function track(from, to) {
    for (let i = from; i < to; i += 4) {
      const a = rail[i],
        b = rail[(i + 4) % count],
        base = (p) => [p[0], p[1], 0]
      beam(base(a), a, 3, '#361d21', '#c6733e')
      beam(base(a), b, 1.6, '#723923', '#e39855')
      beam(base(b), a, 1.3, '#562822', '#ba6c3a')
      for (let h = 8; h < Math.min(a[2], b[2]); h += 10) beam([a[0], a[1], h], [b[0], b[1], h], 1, '#925732')
    }
    for (let i = from; i < to; i++) {
      const p = frame(i)
      beam(p(0, -5, -1), p(0, 5, -1), 2, '#512a23', '#b27334')
    }
    for (const side of [-4, 4]) {
      const points = []
      for (let i = from; i <= to; i++) points.push(project(frame(i % count)(0, side, 0)))
      stroke(points, '#371c20', 3.1)
      stroke(points, '#f4b965', 1.25)
      for (let i = 1; i < points.length; i += 4) lamp(...points[i], 0.88)
    }
  }
  function train(front) {
    const loop = length[count],
      u = (clock[count] * (time % 9.8)) / 9.8
    const [k, f] = segment(clock, u)
    const head = length[k] + f * (length[k + 1] - length[k])
    for (let j = 4; j >= 0; j--) {
      const [i, t] = segment(length, (head + loop - j * 12) % loop)
      if (i >= 128 !== front) continue
      const p = frame(i, t)
      const [x, y] = project(p(0, 0, 5))
      flare(x, y, 14, '#ff712077')
      block(p, 0, 0, 0, 11, 9, 2, wood)
      block(p, 0, 0, 2, 10, 10, 5, j % 2 ? gold : red)
      block(p, 0, 0, 4, 10.5, 10.5, 1, glass)
      block(p, -1, 0, 7, 6, 7, 1, ['#161626', '#161626', '#161626', '#27162a'])
      block(p, -4, 0, 7, 2, 9, 3, red)
      for (const s of [-3, 3]) {
        lamp(...project(p(2, s, 7)), 0.8)
        const [hx, hy] = project(p(-1, s * 0.74, 10))
        oval(hx, hy, 1.9, 2.2, '#442137')
        oval(hx, hy - 0.7, 1.85, 1.3, '#ef9946')
      }
      if (!j) for (const s of [-3, 3]) lamp(...project(p(5, s, 6)), 1.6)
    }
  }
  function foliage(x, y, r) {
    const g = c.createRadialGradient(x - r * 0.4, y - r * 0.5, 0, x, y, r)
    g.addColorStop(0, '#567344')
    g.addColorStop(0.55, '#273e30')
    g.addColorStop(1, '#091e25')
    oval(x, y, r, r, g)
    for (let j = 0; j < 46; j++) {
      const a = j * 2.4,
        d = sqrt(j / 46) * r
      oval(x + d * cos(a), y + d * sin(a), r * 0.16, r * 0.14, sin(a) < -0.2 ? '#afc75630' : '#02182b45')
    }
  }
  function coasterBase() {
    c.save()
    path([
      [76, 101],
      [89, 62],
      [95, 23],
      [114, 13],
      [148, 17],
      [173, 35],
      [190, 32],
      [219, 5],
      [252, -7],
      [283, 1],
      [314, 26],
      [348, 20],
      [372, 36],
      [387, 65],
      [349, 89],
      [298, 94],
      [239, 121],
      [140, 111],
      [89, 109],
    ])
    c.clip()
    const g = c.createLinearGradient(0, 0, 0, 108)
    g.addColorStop(0, '#112336')
    g.addColorStop(1, '#392421')
    c.fillStyle = g
    c.fillRect(55, 0, 350, 124)
    for (let j = 0; j < 4; j++)
      for (let i = 0; i < 25; i++)
        pine(76 + i * 13 + sin(i + j) * 5, 27 + j * 21 + cos(i * 17) * 7, 25 + sin(i * 5) * 9)
    c.restore()
    for (let i = 0; i < 32; i++) {
      const x = 95 + i * 8.7,
        y = x < 220 ? 103 + (x - 95) * 0.08 : 115 - (x - 220) * 0.24
      foliage(x, y + sin(i * 246) * 3, 6 + 2 * cos(i))
    }
    for (const [x, y, h] of [
      [94, 69, 52],
      [150, 54, 43],
      [181, 51, 34],
      [310, 54, 58],
      [328, 59, 46],
      [355, 67, 46],
      [380, 72, 36],
    ])
      pine(x, y, h)
    track(0, 128)
  }
  // Cache front trestles separately so the returning train passes behind them.
  let trestles
  function frontTrack() {
    if (!trestles) {
      const dest = c
      trestles = document.createElement('canvas')
      trestles.width = 1320
      trestles.height = 480
      c = trestles.getContext('2d')
      c.scale(4, 4)
      c.translate(-65, 0)
      c.lineCap = 'round'
      c.lineJoin = 'round'
      track(128, count)
      c = dest
    }
    c.drawImage(trestles, 65, 0, 330, 120)
  }
  function wheelBase(x, y, city) {
    // A recessed woodland or harbor backdrop behind the open spokes.
    const g = c.createRadialGradient(x, y, 5, x, y, 66)
    g.addColorStop(0, city ? '#24255a' : '#40212e')
    g.addColorStop(1, city ? '#0a1833' : '#091d23')
    oval(x, y, 63, 60, g)
    c.save()
    c.clip()
    if (city) {
      for (let i = 0; i < 75; i++) {
        const a = x + sin(i * 74) * 59,
          b = y - 53 + i * 1.52
        stroke(
          [
            [a, b],
            [a + 8, b],
          ],
          '#488aff50',
          0.8,
        )
      }
    } else for (let i = 0; i < 26; i++) pine(x - 63 + i * 5, y + 30 + sin(i * 2) * 22, 38 + sin(i * 5) * 21)
    c.restore()
    if (!city) {
      for (let i = 0; i < 29; i++) {
        const a = (tau * i) / 29
        foliage(x + 58 * cos(a), y + 54 * sin(a), 5 + 2 * cos(4 * i))
      }
      for (const dir of [-1, 1])
        for (let j = 0; j < 3; j++) pine(x + dir * (47 + j * 6), y + 16 * sin(j * 4) + 21, 33 + j * 7)
    } else {
      for (let i = -4; i <= 4; i++) {
        const u = x + 14 * i
        beam([u, y - 47, 0], [u, y - 47, 11 + i * 3], 3, '#302334', '#c8834c')
        lamp(u, y - 56 - i * 2.5, 1.1)
      }
    }
    oval(x, y + 57, 54, 9, '#170f1d97')
    for (const a of [-1, 1]) {
      beam(
        [x + 30 * a, y + 58, 0],
        [x, y + 58, 70],
        6,
        city ? '#3a467e' : '#831f29',
        city ? '#b3cdff' : '#fb9447',
      )
      beam([x + 30 * a, y + 58, 0], [x, y + 58, 70], 1, '#ffe4a3')
    }
  }
  function wheel(x, y, city) {
    const a = (time * tau) / (city ? 27 : 21),
      r = 54,
      n = 12,
      angle = city ? -0.21 : 0.19
    const point = (u, v, h) => [
      x + u * cos(angle) - v * sin(angle),
      y + 58 + u * sin(angle) + v * cos(angle),
      70 + h,
    ]
    const rim = (t, d, s = 1) => point(r * s * cos(t), d, r * s * sin(t))
    const color = city ? '#85bfff' : '#ffad45'
    flare(x, y, 76, city ? '#6143fb65' : '#ff6d164d')
    for (const d of [-5, 5]) {
      for (const s of [0.9, 1]) {
        const ring = Array.from({ length: 65 }, (_, i) => project(rim(a + (i * tau) / 64, d, s)))
        stroke(ring, city ? '#38377f' : '#6f3423', 3)
        stroke(ring, d > 0 ? color : '#c98258', 1.45)
      }
      for (let i = 0; i < n; i++) {
        const t = a + (i * tau) / n
        beam(point(0, d, 0), rim(t, d), 1.6, d > 0 ? color : '#975236', '#ffebbd')
        beam(rim(t, d, 0.9), rim(t + tau / n, d), 0.9, color)
        if (d > 0) {
          beam(rim(t, -5), rim(t, 5), 2, color)
          for (let k = 1; k < 6; k++)
            lamp(
              ...project(rim(t + (k * tau) / (6 * n), d)),
              1.07 + 0.3 * cos(3 * time + i + k),
              city ? '#b982ff' : '#ff9900',
            )
          for (let k = 2; k <= 6; k++)
            lamp(...project(rim(t, d, k * 0.125)), 0.9, city ? '#9261ff' : '#ffa244')
        }
      }
    }
    for (const s of [-1, 1]) {
      beam(point(s * 26, 10, -70), point(0, 10, 0), 5, city ? '#829cd6' : '#ba3232', '#ffd995')
      for (let j = 1; j < 6; j++) lamp(...project(point((s * 26 * j) / 6, 10, (-70 * j) / 6)), 0.8)
    }
    const hub = project(point(0, 11, 0))
    for (const [r, col] of [
      [9, '#4a2232'],
      [8, color],
      [6, '#c04c32'],
      [4, '#fff3aa'],
    ])
      oval(...hub, r, r, col)
    flare(...hub, 24, city ? '#ee7affad' : '#ffb444e0')
    lamp(...hub, 3.3)
    for (let j = 0; j < 10; j++)
      lamp(hub[0] + 7 * cos(a + (j * tau) / 10), hub[1] + 7 * sin(a + (j * tau) / 10), 0.8)
    for (let i = 0; i < n; i++) {
      const t = a + (i * tau) / n
      // Gravity holds the cabin beneath its axle as the spokes rotate.
      const p = (u, v, h) => point(r * cos(t) + u + 0.32 * sin(2 * t), v, r * sin(t) + h)
      block(p, 0, 0, -11, 10, 9, 4, city ? blue : [red, gold, blue, red][i % 4])
      block(p, 0, 0, -7, 9, 8, 5, glass)
      block(p, 0, 0, -2, 11, 10, 1, city ? blue : red)
      for (const side of [-1, 1]) {
        const edge = (v) => project(p(side * 5.5, v, -1)),
          ridge = (v) => project(p(0, v, 2))
        fill(
          [edge(-5), edge(5), ridge(5), ridge(-5)],
          city ? (side > 0 ? '#3375a2' : '#86cafa') : side > 0 ? '#bd3731' : '#ff8054',
        )
        beam(p(side * 5.5, 5, -1), p(0, 5, 2), 0.9, '#ffe498')
        lamp(...project(p(side * 5, 5, -1)), 1)
      }
      flare(...project(p(0, 4, -5)), 8, '#ffbb52a0')
      for (const u of [-4, 0, 4]) beam(p(u, 4, -7), p(u, 4, -2), 0.8, '#562637')
      lamp(...project(p(0, 5, -1)), 0.83)
    }
  }
  // Travelling surface waves and bright breaking crests inside each shoreline.
  function pool(boundary, x, y, w, h, surf = false) {
    c.save()
    path(boundary)
    c.clip()
    const g = c.createLinearGradient(x, y, x, y + h)
    g.addColorStop(0, '#06475d')
    g.addColorStop(0.55, '#118999')
    g.addColorStop(1, '#4ce1d2')
    c.fillStyle = g
    c.fillRect(x, y, w, h)
    for (let k = 0; k < 8; k++) {
      const phase = (k + time * 0.68) % 8,
        v = phase / 8
      const crest = []
      for (let i = 0; i <= w; i += 2) {
        const swell =
          sin(i * 0.08 + time * 0.91 + k) * 2 +
          sin(i * 0.24 - time * 1.8) * 0.68 +
          sin(i * 0.42 + time) * 0.41
        crest.push([x + i, y + h * v + swell + (surf ? 3 * sin(i * 0.042 + v * 4) : 0)])
      }
      const large = surf && k % 2 === 0
      stroke(crest, '#07547265', large ? 6 : 1.8)
      stroke(crest, large ? '#7afaffbd' : '#8ffde372', large ? 3 : 1)
      if (large) {
        stroke(crest, '#e4ffff', 1.15)
        for (let i = 0; i < crest.length; i++) {
          const [a, b] = crest[i],
            f = sin(i * 12.67 + k * 17 + time * 2)
          oval(a + f, b + f * 1.3, 0.45 + 0.52 * (f + 1), 0.58 + 0.42 * f, '#efffffe0')
          oval(a, b + 2 + sin(i * 28 + time * 3) * 1.9, 0.78, 0.55, '#b2fffda3')
        }
      }
    }
    for (let i = 0; i < w * 2; i++) {
      const a = x + w * (0.5 + 0.49 * sin(121 * i)) + sin(time + i) * 2,
        b = y + h * (0.5 + 0.47 * cos(17 * i)) + sin(i + time * 2)
      stroke(
        [
          [a, b],
          [a + 1.5 + sin(i + time), b - 0.3],
        ],
        sin(time * 3 + i) > 0.68 ? '#deffffce' : '#9affff45',
        0.65,
      )
    }
    for (let j = 0; j < 6; j++)
      flare(x + w * (0.15 + 0.135 * j), y + h * 0.62 + sin(time + j) * 4, 16, '#8df7ed46')
    c.restore()
  }
  function splash(x, y, size) {
    for (let j = 0; j < 3; j++) {
      const f = (time * 1.28 + j / 3) % 1
      c.beginPath()
      c.ellipse(x, y, (0.12 + f) * size, (0.12 + f) * size * 0.42, 0, 0, tau)
      c.strokeStyle = 'rgba(198,255,255,' + 0.76 * (1 - f) + ')'
      c.lineWidth = 0.9
      c.stroke()
    }
    for (let i = 0; i < 20; i++) {
      const f = (time * 1.55 + i * 0.37) % 1
      const p = project([
        x + size * cos(i * 19) * f,
        y + size * 0.35 * sin(i * 19) * f,
        size * 1.8 * f * (1 - f),
      ])
      oval(...p, 0.56, 0.77, '#dfffffdb')
    }
  }
  function cascade(x, y, dx, dy, width) {
    for (let i = 0; i < width * 2; i++) {
      const f = (time * 1.55 + i * 0.137) % 1,
        u = (i * 0.51) % width
      const p = (v) => [x + u + dx * v, y + dy * v * v]
      stroke([p(f * 0.78), p(f * 0.78 + 0.22)], i % 3 ? '#c3ffffb9' : '#64d8ffba', 1.1)
    }
    splash(x + width * 0.5 + dx, y + dy, width * 0.38 + 4)
  }
  // Foam follows the curved chutes, accelerating into the landing pool.
  function chute() {
    const guide = [
      [697, 323],
      [676, 329],
      [668, 341],
      [662, 354],
      [649, 365],
      [627, 375],
      [617, 388],
      [612, 399],
    ]
    for (let lane = -1; lane <= 1; lane++)
      for (let i = 0; i < 16; i++) {
        const t = (((time * 0.89 + i / 16 + lane * 0.137) % 1) + 1) % 1
        const u = 7 * t ** 1.45,
          k = Math.floor(u),
          f = u - k,
          a = guide[k],
          b = guide[k + 1]
        const x = a[0] + (b[0] - a[0]) * f + lane * (3 + t * 11) + sin(37 * i) * 1.5
        const y = a[1] + (b[1] - a[1]) * f + lane * (1 + 3 * t)
        stroke(
          [
            [x, y],
            [x + (b[0] - a[0]) * 0.17, y + (b[1] - a[1]) * 0.17],
          ],
          '#b6faff99',
          0.7,
        )
      }
  }
  function waves() {
    chute()
    pool(
      [
        [571, 199],
        [580, 188],
        [600, 183],
        [656, 186],
        [683, 179],
        [716, 183],
        [731, 195],
        [745, 204],
        [741, 215],
        [706, 223],
        [692, 231],
        [648, 229],
        [595, 217],
      ],
      565,
      175,
      186,
      61,
      true,
    )
    pool(
      [
        [536, 112],
        [546, 102],
        [570, 98],
        [636, 105],
        [647, 114],
        [634, 126],
        [571, 127],
        [545, 122],
      ],
      532,
      96,
      120,
      36,
    )
    for (const x of [575, 596, 616]) cascade(x, 96, -2, 12, 6)
    pool(
      [
        [558, 410],
        [575, 396],
        [597, 394],
        [645, 406],
        [660, 419],
        [643, 438],
        [602, 433],
        [562, 421],
      ],
      555,
      392,
      110,
      48,
    )
    for (const x of [597, 611, 625]) cascade(x, 396 + (x - 597) * 0.27, -4, 9, 8)
    for (let j = 0; j < 8; j++) {
      const a = (j * tau) / 8
      for (let i = 0; i < 11; i++) {
        const f = (time * 0.94 + i / 11) % 1
        const p = project([385 + cos(a) * f * 26, 216 + sin(a) * f * 10, 34 * (1 - f) + 38 * f * (1 - f)])
        oval(...p, 0.62, 0.93, '#bcffffcd')
      }
    }
    splash(385, 216, 13)
  }
  function harbor() {
    for (const [x, y, w, h] of [
      [673, 271, 39, 69],
      [46, 465, 45, 26],
      [403, 478, 68, 27],
      [752, 223, 15, 59],
    ]) {
      for (let i = 0; i < 68; i++) {
        const u = x + w * sin(i * 31) * 0.9 + sin(time + i) * 2,
          v = y + h * cos(i * 113) * 0.47 + sin(time * 2 + i) * 1.5
        stroke(
          [
            [u, v],
            [u + 3 + cos(time * 2 + i) * 2, v],
          ],
          i % 4 ? '#79bfff80' : '#ffbb62cb',
          0.83,
        )
      }
    }
  }
  function mountain() {
    cascade(666, 28, -7, 34, 27)
    for (const [x, y] of [
      [650, 86],
      [128, 396],
      [586, 404],
    ]) {
      for (let i = 0; i < 42; i++) {
        const u = x + sin(i * 55) * 32,
          v = y + cos(i * 28) * 8 + sin(i + time * 2)
        stroke(
          [
            [u, v],
            [u + 3 + sin(i + time) * 1.8, v],
          ],
          '#b2fffe9a',
          0.76,
        )
      }
    }
    for (let i = 0; i < 140; i++) {
      const z = 15 + (i % 38)
      const p = project([
        (i * 137 + time * 5 + 6 * sin(time + i)) % 768,
        (i * 37 + time * (5 + (i % 9))) % 570,
        z,
      ])
      oval(...p, 0.45 + z * 0.01, 0.55 + z * 0.01, '#e2f6ff99')
    }
  }
  // Suspended lights sag between posts, with a small wind displacement at midspan.
  const spans = [
    [
      [237, 407, 310, 423],
      [458, 408, 555, 410],
      [275, 215, 339, 205],
      [433, 203, 507, 218],
    ],
    [
      [172, 126, 242, 103],
      [418, 113, 499, 105],
      [533, 254, 625, 286],
      [274, 378, 369, 369],
    ],
    [
      [194, 182, 266, 214],
      [496, 211, 579, 220],
      [327, 291, 431, 291],
      [336, 432, 434, 432],
    ],
  ]
  function festoon(x, y, u, v) {
    for (const [a, b] of [
      [x, y],
      [u, v],
    ]) {
      oval(a + 6, b + 1, 10, 2, '#04091777')
      beam([a, b, 0], [a, b, 31], 2.3, '#27161b', '#bb8350')
      lamp(...project([a, b, 32]), 1.7)
      flare(a, b, 14, '#ffb4424d')
    }
    const pts = []
    for (let i = 0; i <= 10; i++) {
      const f = i / 10,
        sag = 4 * f * (1 - f)
      pts.push(project([x + f * (u - x), y + f * (v - y) + sag * sin(time * 1.3 + x), 29 - 10 * sag]))
    }
    stroke(pts, '#281721', 0.9)
    for (let i = 1; i < 10; i++) {
      const [a, b] = pts[i]
      lamp(a, b + 1, 1.18 + 0.25 * sin(time * 2 + i), ['#ffb44c', '#ff7a45', '#4bfff7'][i % 3])
    }
  }
  function begin(ctx) {
    c = ctx
    c.save()
    c.scale(3120 / 768, 2160 / 512)
    c.lineCap = 'round'
    c.lineJoin = 'round'
  }
  function build(ctx, map) {
    begin(ctx)
    lean = 0
    if (map === 0) {
      coasterBase()
      wheelBase(388, 356, false)
    }
    if (map === 1) wheelBase(666, 193, true)
    c.restore()
  }
  function draw(ctx, map, elapsed, cam) {
    begin(ctx)
    time = Math.max(0, elapsed)
    const cx = (cam.x + 960 / cam.z) / 3120
    lean = Math.max(-0.06, Math.min(0.06, (cx - 0.5) * 0.18))
    const visible = (x, y, w, h) =>
      x + w > (cam.x * 768) / 3120 &&
      x < ((cam.x + 1920 / cam.z) * 768) / 3120 &&
      y + h > (cam.y * 512) / 2160 &&
      y < ((cam.y + 1350 / cam.z) * 512) / 2160
    if (map === 0) {
      if (visible(60, -25, 340, 160)) {
        lean = 0
        train(false)
        frontTrack()
        train(true)
        lean = (cx - 0.5) * 0.12
      }
      if (visible(310, 275, 155, 170)) wheel(388, 356, false)
      if (visible(340, 65, 430, 400)) waves()
    } else if (map === 1) {
      if (visible(584, 113, 165, 166)) wheel(666, 193, true)
      harbor()
    } else mountain()
    for (const span of spans[map]) if (visible(span[0] - 10, span[1] - 65, 145, 115)) festoon(...span)
    c.restore()
  }
  return { build, draw }
})()
