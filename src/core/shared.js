const $ = (id) => document.getElementById(id)
const T = Math.PI * 2
const W = 3120
const H = 2160
const VW = 1920
const VH = 1080
const tilt = 0.8
const lime = '#ffca5a'
const violet = '#80ead8'
const sun = lime
const mint = '#76fbff'
const fright = (remaining) => {
  const t = 2 - remaining,
    f = Math.max(0, Math.min(1, (t - 0.065) / 0.49))
  const jump = 4 * f * (1 - f),
    flinch = Math.min(1, t * 9, remaining * 2)
  const shake = Math.sin(t * 44) * flinch * (1 - jump)
  const squash =
    jump * 0.17 -
    0.22 * Math.max(0, 1 - Math.abs(t - 0.06) / 0.06) -
    0.21 * Math.max(0, 1 - Math.abs(t - 0.57) / 0.12)
  return {
    jump,
    flinch,
    shake,
    squash,
  }
}
const gentle = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)') ?? { matches: false }
// Only the room lighting changes. The same short envelope controls the
// window light, wall sconces and partial silhouette on every screen.
function lampPulse(f) {
  if (!(f > 0)) return 0
  const elapsed = Math.max(0, 0.82 - f)
  const peak = (center, width) => Math.exp(-(((elapsed - center) / width) ** 2))
  return Math.min(1, peak(0.13, 0.105) + 0.61 * peak(0.395, 0.16)) * Math.min(1, f * 7)
}
function flashLevel(f) {
  return gentle.matches ? 0 : lampPulse(f)
}
const pace = {
  keeper: 285,
  focus: 175,
  ghost: 245,
}
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)
// Visibility is local on a keeper phone and shared on the TV. The persistent
// mask remembers architecture. Moving characters never get baked into it.
const lantern = {
  wide: {
    range: 340,
    half: 0.54,
  },
  focus: {
    range: 495,
    half: 0.27,
  },
}
const lensFor = (p) => (p.focus ? lantern.focus : lantern.wide)
function fearLevel(distance) {
  return distance >= 500
    ? 0
    : distance >= 380
      ? 1
      : distance >= 275
        ? 2
        : distance >= 180
          ? 3
          : distance >= 100
            ? 4
            : 5
}
const calmMotion = () => gentle.matches
const shiver = (p, t) =>
  gentle.matches
    ? 0
    : ((p.fear || 0) / 5) * Math.sin(t * 0.057 + p.y * 0.08) * (0.8 + 0.2 * Math.cos(t * 0.023))
export {
  $,
  T,
  W,
  H,
  VW,
  VH,
  tilt,
  lime,
  violet,
  sun,
  mint,
  fright,
  gentle,
  lampPulse,
  flashLevel,
  pace,
  dist,
  lantern,
  lensFor,
  fearLevel,
  calmMotion,
  shiver,
}
