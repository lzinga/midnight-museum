import { cats, seats } from '../content/cats.js'
import { createMuseum } from '../view/models.js'
import { $ } from '../core/shared.js'
export function createGallery(runtime) {
  const faces = cats.map((cat) => {
    const img = new Image()
    img.onload = portraits
    img.src = 'assets/cats/' + cat.id + '.png'
    return img
  })
  function catPortrait(ctx, index, x, y, h, w = h) {
    const img = faces[index]
    if (img?.naturalWidth) ctx.drawImage(img, x - w / 2, y - h / 2, w, h)
  }
  const atlas = new Image()
  function portrait(ctx, id, x, y, h, w = h) {
    if (!atlas.naturalWidth) return
    const row = id >> 2,
      top = [0, 318, 623, 940][row],
      end = [313, 619, 938, 1262][row]
    const a = [0, 329, 624, 923, 1245],
      j = id % 4
    ctx.drawImage(atlas, a[j] + 2, top, a[j + 1] - a[j] - 4, end - top, x - w / 2, y - h / 2, w, h)
  }
  function portraits() {
    document.querySelectorAll('.cat').forEach((el, i) => {
      const ctx = el.getContext('2d')
      ctx.clearRect(0, 0, 240, 240)
      avatar(ctx, seats[i], 240)
    })
  }
  const lamps = []
  let engine = null
  let tried = false
  function getEngine() {
    if (!tried) {
      tried = true
      try {
        engine = createMuseum(cats, seats)
        engine.renderer.domElement.addEventListener('webglcontextlost', () => {
          engine = null
          runtime.render.paintFloor()
        })
      } catch (e) {
        console.warn('Using illustrated mode', e)
      }
    }
    return engine
  }
  function avatar(ctx, i, size) {
    catPortrait(ctx, i, size / 2, size / 2, size)
  }
  let chosen = 0
  let turn = 0
  let dragX = null
  let lastView = -100
  function selectCat(delta) {
    chosen = (chosen + delta + cats.length) % cats.length
    turn = 0
    $('number').textContent = 'Cat ' + (chosen + 1) + '   /   ' + cats.length
    $('breed').textContent = cats[chosen].name
    $('coat').textContent = cats[chosen].coat
  }
  function gallery(t) {
    if (t - lastView < 33) return
    lastView = t
    const ctx = $('figure').getContext('2d')
    ctx.clearRect(0, 0, 600, 600)
    if (getEngine()) ctx.drawImage(engine.view(chosen, t, turn + 0.32 * Math.sin(t / 1100), 600), 0, 0)
    else avatar(ctx, chosen, 600)
  }
  function bind() {
    atlas.src = 'assets/sprites.png'
    atlas.onload = portraits
    $('roster').onclick = () => {
      runtime.menu.menu('gallery')
      selectCat(0)
    }
    $('prevCat').onclick = () => selectCat(-1)
    $('nextCat').onclick = () => selectCat(1)
    $('figure').onpointerdown = (e) => {
      dragX = e.clientX
      e.target.setPointerCapture(e.pointerId)
    }
    $('figure').onpointermove = (e) => {
      if (dragX != null) {
        turn += (e.clientX - dragX) * 0.017
        dragX = e.clientX
      }
    }
    $('figure').onlostpointercapture = () => (dragX = null)
  }
  return {
    getEngine,
    lamps,
    faces,
    avatar,
    selectCat,
    portraits,
    portrait,
    get engine() {
      return engine
    },
    set engine(value) {
      engine = value
    },
    catPortrait,
    get tried() {
      return tried
    },
    set tried(value) {
      tried = value
    },
    gallery,
    bind,
  }
}
