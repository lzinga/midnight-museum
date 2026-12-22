import { dist, W, H, T } from '../core/shared.js'
import { parks } from '../content/maps.js'
export function createWorld(runtime) {
  const { session } = runtime
  let nodes = []
  let den
  let paths = []
  let chambers = []
  let rails = []
  let seedSeen = -1
  let art = []
  const center = (i) => ({
    ...nodes[i],
  })
  const at = (p) => nodes.reduce((best, q, i) => (dist(q, p) < dist(nodes[best], p) ? i : best), 0)
  const cell = 8
  const cols = W / cell
  const ground = new Uint8Array((cols * H) / cell)
  const openAt = (x, y) =>
    x >= 0 && x < W && y >= 0 && y < H && ground[Math.floor(y / cell) * cols + Math.floor(x / cell)]
  function generate(seed) {
    seedSeen = seed
    session.cam.z = 0
    session.overview = false
    const map = parks[seed % parks.length]
    den = map.den
    nodes = map.nodes.map(([x, y, r = 19]) => ({
      x: (x * W) / 768,
      y: (y * H) / 512,
      r: r * 4,
    }))
    chambers = Array.from(
      {
        length: 9,
      },
      (_, i) => ({
        x: ((i % 3) * W) / 3,
        y: (Math.floor(i / 3) * H) / 3,
        w: W / 3,
        h: H / 3,
        window: (((i % 3) + 0.5) * W) / 3,
      }),
    )
    art = map.lights.map(([x, y]) => ({
      x: (x * W) / 768,
      y: (y * H) / 512,
      type: 1,
    }))
    paths = nodes.map(() => [])
    ground.fill(0)
    // Both movement and beams sample the same union of tapered paths.
    for (const line of map.lines)
      for (let j = 1; j < line.length; j++) {
        const i = line[j - 1],
          k = line[j],
          a = nodes[i],
          b = nodes[k],
          dx = b.x - a.x,
          dy = b.y - a.y
        const door = {
          x: a.x + dx / 2,
          y: a.y + dy / 2,
        }
        paths[i].push({
          to: k,
          door,
        })
        paths[k].push({
          to: i,
          door,
        })
        const r = Math.max(a.r, b.r)
        for (
          let y = Math.max(4, 4 + cell * Math.floor((Math.min(a.y, b.y) - r) / cell));
          y < Math.min(H, Math.max(a.y, b.y) + r);
          y += cell
        )
          for (
            let x = Math.max(4, 4 + cell * Math.floor((Math.min(a.x, b.x) - r) / cell));
            x < Math.min(W, Math.max(a.x, b.x) + r);
            x += cell
          ) {
            const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy)))
            if ((x - a.x - t * dx) ** 2 + (y - a.y - t * dy) ** 2 <= (a.r + t * (b.r - a.r)) ** 2)
              ground[Math.floor(y / cell) * cols + Math.floor(x / cell)] = 1
          }
      }
    rails = map.rides.map((ids) => {
      const stops = [center(ids[0])]
      for (let i = 1; i < ids.length; i++) {
        const a = nodes[ids[i - 1]],
          b = nodes[ids[i]],
          n = Math.ceil(Math.hypot(a.x - b.x, a.y - b.y) / 225)
        for (let j = 1; j <= n; j++)
          stops.push({
            x: a.x + ((b.x - a.x) * j) / n,
            y: a.y + ((b.y - a.y) * j) / n,
          })
      }
      const loop = stops.concat(stops.slice(1, -1).reverse())
      return {
        route: Array.from(
          {
            length: 151,
          },
          (_, i) => loop[i % loop.length],
        ),
      }
    })
    return map.goals.map((i) => ({
      ...center(i),
      i,
      v: 0,
      owner: 0,
    }))
  }
  function carriage(r, time) {
    const u = Math.max(0, Math.min(150, (180 - time) / 1.2)),
      i = Math.min(149, Math.floor(u))
    const a = r.route[i],
      b = r.route[i + 1],
      dx = b.x - a.x,
      dy = b.y - a.y
    const f = u - i,
      s = f - (0.48 * Math.sin(f * T)) / T
    return {
      x: a.x + dx * s,
      y: a.y + dy * s,
      angle: Math.atan2(dy, dx),
      next: b,
      stop: !dx && !dy,
    }
  }
  function ride(dt) {
    for (const r of rails) {
      const a = carriage(r, session.game.time + dt),
        b = carriage(r, session.game.time)
      for (const p of [...session.game.keepers, session.game.ghost]) {
        if ((p !== session.game.ghost && !p.active) || Math.abs(p.x - a.x) > 51 || Math.abs(p.y - a.y) > 51)
          continue
        const dx = b.x - a.x,
          dy = b.y - a.y,
          d = Math.hypot(dx, dy)
        if (d) move(p, dx / d, dy / d, d)
      }
    }
  }
  function move(p, x, y, s) {
    let k = s / Math.max(1, Math.hypot(x, y))
    let old = p.x,
      Y = p.y
    if (clear(p.x + x * k, p.y)) p.x += x * k
    if (clear(p.x, p.y + y * k)) p.y += y * k
    return Math.hypot(p.x - old, p.y - Y)
  }
  function clear(a, b) {
    if (a <= 38 || a >= W - 38 || b <= 38 || b >= H - 38) return false
    for (const [x, y] of [
      [18, 0],
      [-18, 0],
      [0, 18],
      [0, -18],
      [13, 13],
      [13, -13],
      [-13, 13],
      [-13, -13],
    ])
      if (!openAt(a + x, b + y)) return false
    return true
  }
  // Phase to the furthest legal landing. Never simulate a tick inside a wall.
  function phaseDash(g) {
    const dx = Math.cos(g.a),
      dy = Math.sin(g.a)
    for (let reach = 210; reach >= 12; reach -= 3) {
      const x = g.x + dx * reach,
        y = g.y + dy * reach
      if (!clear(x, y)) continue
      g.x = x
      g.y = y
      g.d = 4
      return true
    }
    return false
  }
  // Ray intersection with the same path mask as movement.
  function ray(p, a, max) {
    const x = Math.cos(a),
      y = Math.sin(a)
    for (let d = 0; d < max; d += 4) if (!openAt(p.x + x * d, p.y + y * d)) return d
    return max
  }
  return {
    cols,
    ground,
    clear,
    phaseDash,
    get paths() {
      return paths
    },
    set paths(value) {
      paths = value
    },
    get nodes() {
      return nodes
    },
    set nodes(value) {
      nodes = value
    },
    get den() {
      return den
    },
    set den(value) {
      den = value
    },
    get chambers() {
      return chambers
    },
    set chambers(value) {
      chambers = value
    },
    get rails() {
      return rails
    },
    set rails(value) {
      rails = value
    },
    carriage,
    move,
    generate,
    ray,
    ride,
    get seedSeen() {
      return seedSeen
    },
    set seedSeen(value) {
      seedSeen = value
    },
    cell,
    get art() {
      return art
    },
    set art(value) {
      art = value
    },
    center,
    at,
  }
}
