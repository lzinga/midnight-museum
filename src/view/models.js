import { calmMotion, shiver, fright } from '../core/shared.js'
export function createMuseum(roster, slots) {
  const T = MuseumThree,
    { mergeGeometries, RoundedBoxGeometry } = T
  const renderer = new T.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'high-performance' })
  const world = new T.Scene(),
    stage = new T.Scene(),
    lens = new T.OrthographicCamera(-75, 75, 75, -75, 0.1, 8000)
  const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.73, metalness: 0.03 })
  const glow = new T.MeshBasicMaterial({ vertexColors: true })
  const shapes = new Map(),
    tmp = new T.Object3D()
  function shape(key, maker) {
    if (!shapes.has(key)) {
      let g = maker()
      if (g.index) g = g.toNonIndexed()
      g.deleteAttribute('uv')
      shapes.set(key, g)
    }
    return shapes.get(key)
  }
  const orb = shape('o', () => new T.SphereGeometry(1, 16, 12)),
    bead = shape('b', () => new T.SphereGeometry(1, 9, 6)),
    cube = shape('c', () => new T.BoxGeometry()),
    round = shape('r', () => new RoundedBoxGeometry(1, 1, 1, 2, 0.16)),
    cone = shape('e', () => new T.ConeGeometry(1, 1, 12)),
    drum = shape('d', () => new T.CylinderGeometry(1, 1, 1, 16)),
    ring = shape('t', () => new T.TorusGeometry(1, 0.1, 6, 24)),
    gem = shape('g', () => new T.OctahedronGeometry(1))
  function batch(parent) {
    const dest = new T.Group()
    parent.add(dest)
    let bins = [[], []]
    function add(geo, col, x, y, z, w, h, d, rx = 0, ry = 0, rz = 0, lit = false) {
      tmp.position.set(x, y, z)
      tmp.scale.set(w, h, d)
      tmp.rotation.set(rx, ry, rz)
      tmp.updateMatrix()
      const g = geo.clone().applyMatrix4(tmp.matrix),
        color = new T.Color(col),
        attr = new Float32Array(g.attributes.position.count * 3)
      for (let i = 0; i < attr.length; i += 3) color.toArray(attr, i)
      g.setAttribute('color', new T.BufferAttribute(attr, 3))
      bins[+lit].push(g)
    }
    function finish() {
      bins.forEach((bin, i) => {
        if (bin.length) dest.add(new T.Mesh(mergeGeometries(bin), i ? glow : mat))
      })
      bins = null
      return dest
    }
    return [add, finish]
  }
  for (let scene of [world, stage]) {
    scene.add(new T.HemisphereLight(0xfff5e7, 0xa297ae, 1.63))
    for (let [color, p, x, y, z] of [
      [0xffdea1, 2.05, -4, 7, 5],
      [0x92cfff, 2.1, 1, 4, -5],
      [0xffae74, 0.5, 5, 2, 2],
    ]) {
      const light = new T.DirectionalLight(color, p)
      light.position.set(x, y, z)
      scene.add(light)
    }
  }
  const white = 0xfff2dd,
    black = 0x201b26
  const cats = roster.map(({ pattern: i, fur, dark, eye, knit }) => {
    const root = new T.Group()
    let [a, end] = batch(root)
    a(orb, knit, 0, 34, 0, 24, 24, 19)
    for (let j = 0; j < 28; j++) {
      let u = (j * Math.PI) / 14
      a(bead, knit, Math.cos(u) * 24, 46, Math.sin(u) * 20, 2.6, 5.6, 2.5)
      a(bead, knit, Math.cos(u) * 20.6, 21, Math.sin(u) * 17, 1.8, 3.5, 1.7)
    }
    for (let y of [20, 23, 43, 46, 49]) a(drum, knit, 0, y, 0, y < 30 ? 21 : 25, 3, y < 30 ? 17 : 21)
    for (let s of [-1, 1]) {
      for (let x = 0; x < 4; x++)
        for (let y = 0; y < 3; y++)
          a(
            bead,
            knit,
            s * (x * 4 + 2),
            27 + y * 5,
            18 - x * x * 0.72,
            1.4,
            3,
            1.2,
            0,
            0,
            0.35 * s * (y % 2 ? -1 : 1),
          )
    }
    for (let y of [27, 36]) a(bead, 0x784326, 0, y, 19, 2.4, 2.4, 2)
    a(bead, 0xffbf3c, 0, 43, 23, 5, 5, 5)
    a(cube, 0x532619, 0, 42, 28, 1, 4, 1)
    end()
    const arms = [-1, 1].map((s) => {
      const [a, end] = batch(root)
      a(orb, knit, 0, -7, 0, 8, 15, 9, 0.14, 0, s * 0.35)
      a(bead, fur, s * 4, -17, 5, 7, 7, 7)
      const joint = end()
      joint.position.set(s * 22, 41, 5)
      return joint
    })
    const legs = [-1, 1].map((s) => {
      let [b, done] = batch(root)
      b(orb, fur, s * 11, -4, 0, 9, 11, 8)
      b(orb, i === 1 || i === 7 ? dark : fur, s * 11, -10, 4, 10, 6, 12)
      let leg = done()
      leg.position.y = 16
      return leg
    })
    let [tailPart, doneTail] = batch(root)
    for (let k = 0; k < (i === 5 ? 4 : 10); k++) {
      let r = (i === 6 || i === 7 ? 10 : 5.5) * (1 - k * 0.025)
      tailPart(
        bead,
        k > 7 || (i === 2 && k % 3 === 0) ? dark : fur,
        Math.sin(k * 0.24) * 28,
        3 * k - 4 * Math.sin(k * 0.5),
        -k * 3.4,
        r,
        r + 1,
        r,
      )
    }
    const tail = doneTail()
    tail.position.set(7, 22, -12)
    ;[a, end] = batch(root)
    a(orb, fur, 0, 0, 0, 35, 30, 29)
    const fluffy = [4, 6, 7].includes(i)
    for (let s of [-1, 1]) {
      let ear = i === 1 || i === 6 || i === 7 ? 39 : i === 3 ? 15 : 31,
        ec = i === 7 || i === 1 ? dark : fur
      if (i === 8) {
        ear = 36
        ec = dark
        a(orb, 0x646875, s * 14, 3, 21, 14, 14, 6, 0, 0.44 * s, -s * 0.5)
      }
      if (i === 5) ec = s < 0 ? 0xd77928 : black
      a(cone, ec, s * 23, 22, 0, 14, ear, 12, 0, 0, -s * 0.33)
      a(cone, i === 8 ? 0x9a7780 : 0xea938a, s * 23, 22, 6, 9, ear * 0.76, 7, 0, 0, -s * 0.33)
      if (i === 3) a(orb, fur, s * 26, 18, 9, 11, 9, 12, 0, 0, s * 0.6)
      if (i === 6) a(cone, dark, s * 29, 38, 0, 3, 17, 3, 0, 0, -s * 0.21)
      if (fluffy)
        for (let k = 0; k < 3; k++)
          a(cone, fur, s * (31 - k * 2), -2 - k * 7, 0, 11, 19, 12, 0.1, 0, -s * (1.7 + k * 0.22))
      if (i === 2 || i === 6)
        for (let k = 0; k < 2; k++) a(orb, dark, s * 30, -5 - k * 7, 10, 6, 2, 7, 0, 0, -s * 0.24)
      if (i === 1 || i === 7 || (i === 5 && s > 0))
        a(orb, i === 5 ? black : dark, 14 * s, 1, 20, 14, 16, 7, 0, 0.45 * s, -s * 0.5)
      a(orb, 0x241921, 14 * s, -1, 25, 9.8, 11, 5)
      a(orb, eye, 14 * s, -1, 26, 9, 10.1, 5)
      a(orb, 0x0c0912, 14 * s, 0, 27, i === 8 ? 5 : 6.2, i === 8 ? 7.5 : 9, 5)
      a(bead, 0xffffff, 14 * s - 2.2, 4, 32, 2.5, 2.5, 1, 0, 0, 0, true)
      a(bead, white, 14 * s + 2, -4, 32, 1, 1, 0.6)
      a(
        orb,
        i === 8 ? 0x989ca4 : i === 0 ? 0x534850 : i === 1 ? 0x966856 : white,
        s * 5,
        -11,
        26.7,
        6.6,
        5.7,
        3,
      )
      for (let j = 0; j < 2; j++)
        a(cube, 0xffeacd, s * 25, -11 - j * 4, 24, 24, 0.65, 0.6, 0, s * 0.25, s * (0.1 - j * 0.22))
    }
    if (i === 7) {
      // Bluebell's cream bib, feathered cheeks, lynx points and blue irises.
      for (let j = -5; j <= 5; j++) {
        const x = j * 5.2,
          y = -25 + Math.abs(j) * 1.8
        a(orb, j % 2 ? 0xfff5df : 0xebdecc, x, y, 10, 8, 11, 9, 0.2, 0, j * 0.16)
        a(cone, 0xffefda, x * 1.16, y - 6, 12, 6, 17, 6, 0, 0, Math.PI + j * 0.14)
      }
      for (const s of [-1, 1]) {
        for (let k = 0; k < 3; k++) {
          a(orb, 0x99867a, s * (29 - k), -3 - k * 5, 14, 6, 1.6, 4, 0, s * 0.35, -s * 0.21)
          a(cone, 0xe7ddcd, s * (30 - k * 1.3), -5 - k * 6, 8, 6, 20, 7, 0, 0, -s * (2 + k * 0.14))
        }
        a(orb, 0x928279, 16 * s, 12, 18, 10, 5, 6, -0.3, s * 0.55, -s * 0.52)
        a(orb, 0x493f40, 14 * s, -1, 25, 10.3, 11, 5)
        a(orb, eye, 14 * s, -1, 27, 9, 9.7, 5)
        a(orb, 0x172739, 14 * s, 0, 28.6, 6.1, 7.4, 5)
        a(bead, 0xffffff, 14 * s - 2.3, 4, 33.3, 2.4, 2.4, 1, 0, 0, 0, true)
        a(bead, 0xc1fbff, 14 * s + 2, -4, 33, 1, 1, 0.6)
      }
    }
    if (i === 2 || i === 6 || i === 3 || i === 7)
      for (let j = -1; j <= 1; j++) a(orb, dark, j * 8, 19, 20, 2.6, 9, 3, 0.68, 0, -j * 0.22)
    if (i === 5) a(orb, 0xe0873e, -16, 15, 17, 12, 9, 7, -0.3, -0.4)
    a(orb, i === 8 ? 0x373341 : i === 7 ? 0x9e6862 : 0xe98388, 0, -8, 31, 3.6, 2.45, 2)
    const head = end()
    head.position.y = 74
    let [flash, finish] = batch(root)
    flash(drum, 0x653d23, 0, 0, 31, 6, 22, 6, Math.PI / 2)
    flash(drum, 0xe6ac44, 0, 0, 44, 9, 8, 9, Math.PI / 2)
    flash(drum, 0xffefb4, 0, 0, 49, 7, 3, 7, Math.PI / 2, 0, 0, true)
    const lamp = finish()
    lamp.position.y = 28
    root.add(head)
    world.add(root)
    return { root, head, arms, legs, tail, lamp }
  })
  // The moth-wisp has a separate face, articulated sleeves and a rippling hem.
  const ghost = new T.Group()
  world.add(ghost)
  const pieces = [],
    hands = []
  function wispPart(geo, col, x, y, z, w, h, d, lit = false) {
    const m = lit
      ? new T.MeshBasicMaterial({ color: col, transparent: true })
      : new T.MeshStandardMaterial({
          color: col,
          emissive: 0x145c60,
          emissiveIntensity: 0.38,
          transparent: true,
          roughness: 0.64,
        })
    const obj = new T.Mesh(geo, m)
    obj.position.set(x, y, z)
    obj.scale.set(w, h, d)
    ghost.add(obj)
    pieces.push(obj)
    return obj
  }
  const hood = wispPart(orb, 0xb5ffed, 0, 16, 0, 44, 43, 39)
  const skirt = new T.CylinderGeometry(29, 49, 55, 48, 8, true)
  const hem = wispPart(skirt, 0x71dddb, 0, -12, 0, 1, 1, 1)
  const verts = skirt.attributes.position,
    rest = verts.array.slice()
  hem.material.side = T.DoubleSide
  wispPart(orb, 0x122034, 0, 16, 25, 33, 30, 18, true)
  const eyes = [],
    tufts = []
  for (const side of [-1, 1]) {
    eyes.push(wispPart(orb, 0xffefb7, side * 13, 19, 42, 5, 10, 3, true))
    wispPart(orb, 0xe78094, side * 21, 9, 38, 5, 2, 2, true)
    hands.push(wispPart(orb, 0xeaffef, side * 45, -3, 10, 11, 12, 21))
    const tip = wispPart(cone, 0x8ce6d7, side * 22, 49, -3, 12, 31, 13)
    tip.rotation.z = -side * 0.58
    tufts.push(tip)
  }
  const mouth = wispPart(orb, 0x85fff0, 0, 7, 43, 4, 2, 2, true)
  const brooch = wispPart(gem, 0xffc364, 0, -17, 39, 8, 12, 6, true)
  wispPart(ring, 0xd49c55, 0, -17, 38, 11, 13, 10)
  function haunt(g, t, alpha, hit) {
    ghost.visible = alpha > 0
    if (!ghost.visible) return
    const u = t * 0.001,
      flare = hit ? 1 : 0
    const kick = calmMotion() ? 0 : flare
    ghost.position.set(
      g.x + kick * 6 * Math.sin(u * 44),
      69 + 7 * Math.sin(u * 3.7) + kick * (14 + 6 * Math.sin(u * 24)),
      g.y,
    )
    ghost.rotation.set(
      -0.55 - kick * 0.22,
      Math.PI / 2 - g.a,
      0.07 * Math.sin(u * 3) + kick * 0.16 * Math.sin(u * 26),
      'YXZ',
    )
    ghost.scale.set(1 + flare * 0.09, 1 - kick * 0.11, 1)
    for (const m of pieces) m.material.opacity = alpha
    hood.material.emissive.setHex(hit ? 0xff9938 : 0x145c60)
    hem.material.emissive.setHex(hit ? 0xe89442 : 0x145c60)
    for (let j = 0; j < 2; j++) {
      const s = j ? 1 : -1
      eyes[j].scale.y = hit ? 2.5 : Math.max(1, 10 - 12 * Math.pow(Math.max(0, Math.sin(u * 1.9)), 90))
      eyes[j].rotation.z = hit ? s * 0.54 : 0
      hands[j].position.set(s * (45 - 18 * flare), -4 + flare * 23 + 6 * Math.sin(u * 4 + s), 10 + flare * 34)
      hands[j].rotation.x = 0.41 + Math.sin(u * 3 + s) * 0.25 - flare * 0.76
      tufts[j].rotation.z = -s * (0.52 + 0.09 * Math.sin(u * 4) + kick * 0.58)
    }
    mouth.scale.y = hit ? 7 : g.b > 6.45 ? 8 : 2
    brooch.rotation.y = u * 1.5
    for (let i = 0; i < verts.count; i++) {
      const x = rest[3 * i],
        y = rest[3 * i + 1],
        z = rest[3 * i + 2],
        a = Math.atan2(x, z),
        f = (27.5 - y) / 55
      const sway = f * (5 * Math.sin(5 * a + u * 4) + kick * 5 * Math.cos(8 * a - u * 11))
      verts.setXYZ(
        i,
        x + Math.sin(a) * sway + f * 6 * Math.sin(u * 3),
        y + f * f * 8 * Math.cos(7 * a + u * 3),
        z + Math.cos(a) * sway,
      )
    }
    verts.needsUpdate = true
  }
  const seals = Array.from({ length: 5 }, () => {
    let [a, finish] = batch(world)
    a(gem, 0x43dace, 0, 0, 0, 24, 36, 24)
    a(ring, 0xffb944, 0, 0, 0, 30, 40, 28)
    a(ring, 0xffdf84, 0, 42, 0, 6, 7, 9)
    return finish()
  })
  let structure = null,
    seed = -1
  function build(walls, art, lamps) {
    if (structure) {
      world.remove(structure)
      structure.traverse((m) => m.geometry?.dispose())
    }
    let [put, ready] = batch(world)
    const wood = 0x20383e,
      brass = 0xbe8548
    const posts = new Set()
    for (let [x, z, w, d, isCase] of walls) {
      if (isCase) continue
      let u = x + w / 2,
        v = z + d / 2
      put(cube, 0x1a3339, u, 22, v, w, 44, d)
      put(cube, brass, u, 43, v, w + 3, 3, d + 3)
      put(cube, wood, u, 49, v, w + 5, 9, d + 5)
      put(cube, 0x366165, u, 54, v, w - 6, 2, d - 6)
      if (w > 300 || d > 300) continue
      let vertical = d > w
      for (let sign of [-1, 1])
        posts.add([u + (vertical ? 0 : 120 * sign), v + (vertical ? 120 * sign : 0)].join(','))
      if (!vertical) for (let k = 0; k < 5; k++) put(cube, 0x284349, x + 44 + k * 48, 21, v + 19, 41, 35, 4)
    }
    for (let pair of posts) {
      let [x, z] = pair.split(',').map(Number)
      put(cube, wood, x, 31, z, 46, 62, 46)
      put(cube, brass, x, 62, z, 51, 5, 51)
      put(cube, 0x295353, x, 68, z, 45, 7, 45)
      if (lamps.some(([u, v]) => u - 9 === x && v + 48 === z)) {
        put(drum, brass, x, 75, z, 14, 7, 14)
        put(bead, 0xffdd83, x, 92, z, 12, 17, 12, 0, 0, 0, true)
        put(cone, brass, x, 110, z, 9, 11, 9)
        put(bead, 0xffedb6, x, 94, z, 13, 16, 13, 0, 0, 0, true)
      } else put(bead, brass, x, 75, z, 8, 8, 8)
    }
    for (const { x, y: z, type } of art) {
      const slant = Math.sin(x + z) * 0.064
      const part = (color, u, y, v, w, h, d, rot = 0) =>
        put(cube, color, x + u, y, z + v, w, h, d, 0, slant + rot)
      const trim = 0xbb8958,
        oak = 0x532f27
      if (type === 9) {
        put(cube, 0x162936, x, 61, z, 153, 130, 17)
        for (let i of [-1, 1])
          for (let j of [-1, 1]) {
            put(
              cube,
              j === 1 ? 0xc7ebff : 0x80accf,
              x + i * 33,
              66 + j * 27,
              z + 11,
              57,
              48,
              4,
              0,
              0,
              0,
              true,
            )
          }
        put(cube, 0x44717d, x, 14, z + 15, 166, 10, 32)
        for (let j of [-1, 1]) put(cube, 0x263d48, x + 80 * j, 67, z + 12, 18, 133, 22, 0, 0, 0.04 * j)
      } else if (type === 0) {
        part(oak, 0, 62, 0, 162, 118, 47)
        for (let i = 0; i < 3; i++) {
          part(trim, 0, 5 + 39 * i, 17, 168, 6, 24)
          for (let j = 0; j < 13; j++) {
            const h = 20 + ((j * 7 + i * 11) % 13)
            put(
              cube,
              [0x793237, 0x367375, 0x725079, 0xbf823a][(i + j) % 4],
              x - 68 + j * 11,
              8 + 39 * i + h / 2,
              z + 23,
              9,
              h,
              14,
              0,
              0,
              j % 5 === 1 ? 0.12 : 0,
            )
          }
        }
        part(oak, 0, 124, 0, 170, 10, 56)
      } else if (type === 1) {
        part(oak, 0, 42, 0, 155, 84, 48)
        part(black, 0, 53, 25, 139, 12, 19)
        for (let i = -10; i <= 10; i++) {
          part(white, i * 6.4, 60, 26, 5.6, 4, 15)
          if (i % 3) part(black, i * 6.4 + 3, 64, 21, 3, 4, 10)
        }
        part(trim, 0, 87, 0, 163, 4, 57)
        part(white, 0, 103, 6, 43, 28, 4)
      } else if (type === 2) {
        put(round, 0x63313a, x, 30, z, 145, 46, 65)
        put(round, 0x722a34, x, 55, z - 19, 155, 65, 22)
        for (let j of [-1, 1]) {
          put(round, 0x94424a, x + j * 33, 48, z + 7, 60, 14, 42)
          put(round, 0x722a34, x + j * 73, 44, z + 3, 16, 42, 57)
        }
      } else if (type === 3) {
        part(oak, 0, 38, 0, 161, 76, 54)
        for (let i = 0; i < 3; i++) {
          part(0x784125, 0, 15 + i * 22, 27, 155, 19, 4)
          for (let j of [-1, 1]) put(bead, trim, x + 37 * j, 15 + i * 22, z + 30, 4, 4, 4)
        }
        put(orb, 0x54878a, x, 96, z, 19, 27, 19)
        put(drum, trim, x, 120, z, 11, 8, 11)
      } else if (type === 4) {
        for (let j of [-1, 1]) part(oak, 51 * j, 25, 0, 12, 50, 46)
        part(0x8b5131, 0, 53, 0, 157, 8, 60)
        for (let i = 0; i < 4; i++) part(i % 2 ? 0x78334a : 0x254a54, -39, 62 + i * 8, 4, 45, 7, 30, i * 0.14)
        put(drum, trim, x + 44, 74, z, 5, 40, 5)
        put(cone, 0xffbb64, x + 44, 108, z, 22, 38, 22, 0, 0, 0, true)
      } else if (type === 5) {
        put(drum, oak, x, 22, z, 26, 42, 26)
        for (let i = -2; i <= 2; i++)
          put(
            orb,
            i % 2 ? 0x30564a : 0x457a60,
            x + i * 14,
            64,
            z + Math.sin(i) * 15,
            11,
            33,
            12,
            0,
            0,
            -i * 0.49,
          )
      } else if (type === 6) {
        put(drum, trim, x, 26, z, 8, 52, 8)
        put(orb, 0x285e65, x, 73, z, 36, 36, 36)
        put(ring, brass, x, 73, z, 41, 41, 41, 0.23, 0.55)
      } else {
        part(oak, 0, 55, 0, 54, 110, 38)
        put(drum, white, x, 86, z + 23, 20, 5, 20, Math.PI / 2)
        part(black, 0, 91, 27, 3, 13, 2)
        part(black, 6, 85, 27, 13, 3, 2)
        put(bead, trim, x, 33, z + 20, 11, 11, 5)
      }
    }
    structure = ready()
  }
  function render(scene, w, h, width, height, x, z, slope) {
    if (renderer.domElement.width !== w || renderer.domElement.height !== h) renderer.setSize(w, h, false)
    Object.assign(lens, { left: -width / 2, right: width / 2, top: height / 2, bottom: -height / 2 })
    lens.position.set(x, 4000 * slope, z + 4000 * Math.sqrt(1 - slope * slope))
    lens.lookAt(x, 0, z)
    lens.updateProjectionMatrix()
    renderer.render(scene, lens)
    return renderer.domElement
  }
  function pose(cat, t, step, yaw) {
    cat.root.rotation.set(0, yaw, 0)
    cat.root.scale.setScalar(1)
    cat.tail.rotation.x = 0
    cat.arms.forEach((a) => a.rotation.set(0, 0, 0))
    cat.head.rotation.set(-0.19, 0.12 * Math.sin(t / 710), step * 0.045)
    cat.head.position.y = 74 + 2 * Math.sin(t / 330)
    cat.legs.forEach((l, j) => (l.rotation.x = step * (j ? 1 : -1) * 0.68))
    cat.tail.rotation.y = 0.5 * Math.sin(t / 410)
  }
  function view(i, t, angle, size) {
    let cat = cats[i]
    stage.add(cat.root)
    cat.root.visible = true
    cat.root.position.set(0, -55, 0)
    cat.lamp.visible = false
    pose(cat, t, 0, angle)
    let canvas = render(stage, size, size, 135, 135, 0, 0, 0.22)
    world.add(cat.root)
    return canvas
  }
  function play(ctx, game, cam, tilt, walls, art, lamps, show, t) {
    if (seed !== game.seed) {
      seed = game.seed
      build(walls, art, lamps)
    }
    cats.forEach((cat, i) => {
      let p = game.keepers[slots.indexOf(i)]
      cat.root.visible = !!p?.active
      if (!p?.active) return
      let step = p.walk ? Math.sin(t / 85) : 0
      cat.root.position.set(p.x, Math.abs(step) * 4, p.y)
      let yaw = Math.atan2(Math.cos(p.a), Math.sin(p.a) + 0.86)
      pose(cat, t, step, yaw)
      cat.head.rotation.x = -0.6
      cat.head.rotation.y = -yaw * 0.19
      cat.lamp.rotation.y = Math.PI / 2 - p.a - yaw
      cat.lamp.visible = !p.stun
      if (!p.stun && p.fear) {
        const w = shiver(p, t)
        cat.root.position.x += w * 5
        cat.root.rotation.z = w * 0.094
        cat.head.rotation.z -= w * 0.19
        cat.tail.rotation.x = p.fear * 0.14
        cat.arms.forEach((arm, j) => (arm.rotation.z = (j ? 1 : -1) * p.fear * 0.13 + w * 0.16))
      }
      if (p.stun) {
        const { jump, flinch, shake, squash } = fright(p.stun)
        cat.root.position.y = jump * 78
        cat.root.scale.set(1 - squash * 0.5, 1 + squash, 1)
        cat.root.rotation.z = shake * 0.09
        cat.head.rotation.x -= flinch * 0.35
        cat.head.rotation.z = shake * 0.19
        cat.tail.rotation.x = flinch * 1.05
        cat.arms.forEach((a, j) => a.rotation.set(-0.74 * flinch, 0, (j ? 1 : -1) * flinch * 1.96))
        cat.legs.forEach((l, j) => (l.rotation.x = jump * (j ? 1.05 : -0.76)))
      }
    })
    haunt(game.ghost, t, show, game.lit)
    seals.forEach((o, i) => {
      let s = game.seals[i]
      o.visible = !s.owner
      o.position.set(s.x, 45 + 7 * Math.sin(t / 340 + i), s.y)
      o.rotation.y = t / 760
    })
    const w = 1920 / cam.z,
      h = 1080 / cam.z
    const width = innerWidth < 950 ? 960 : 1440
    ctx.drawImage(
      render(world, width, (width * 9) / 16, w, h, cam.x + w / 2, cam.y + h / (2 * tilt), tilt),
      0,
      0,
      1920,
      1080,
    )
  }
  return { view, play, renderer }
}
