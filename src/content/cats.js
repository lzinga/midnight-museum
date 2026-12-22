// Each entry has its own portrait and colors. Reuse a pattern for similar breeds.
// Portraits are public game art. Keep original family photos outside the repo.
const cats = [
  {
    id: 'bombay',
    name: 'Bombay',
    coat: 'Midnight black · Honey',
    pattern: 0,
    fur: 0x282333,
    dark: 0x14111e,
    eye: 0xffb623,
    knit: 0xf2a31c,
    color: '#ffcb57',
  },
  {
    id: 'siamese',
    name: 'Siamese',
    coat: 'Seal point · Cornflower',
    pattern: 1,
    fur: 0xe4c9a2,
    dark: 0x533732,
    eye: 0x69caff,
    knit: 0x4988d9,
    color: '#94c3f1',
  },
  {
    id: 'ginger',
    name: 'American Shorthair',
    coat: 'Ginger tabby · Poppy',
    pattern: 2,
    fur: 0xd96b21,
    dark: 0x8e371b,
    eye: 0x9cdb61,
    knit: 0xda3545,
    color: '#ff7661',
  },
  {
    id: 'fold',
    name: 'Scottish Fold',
    coat: 'Blue grey · Sage',
    pattern: 3,
    fur: 0x8692a6,
    dark: 0x505870,
    eye: 0xffb433,
    knit: 0x65a84a,
    color: '#a5d77e',
  },
  {
    id: 'angora',
    name: 'Turkish Angora',
    coat: 'Snow white · Lilac',
    pattern: 4,
    fur: 0xf7efe7,
    dark: 0xa05e32,
    eye: 0x64c0cc,
    knit: 0xab61ce,
    color: '#dda8e7',
  },
  {
    id: 'bobtail',
    name: 'Japanese Bobtail',
    coat: 'Calico · Tangerine',
    pattern: 5,
    fur: 0xf9e8c7,
    dark: 0x322533,
    eye: 0xfebb4f,
    knit: 0xee741b,
    color: '#ff9b40',
  },
  {
    id: 'maine',
    name: 'Maine Coon',
    coat: 'Brown tabby · Oatmeal',
    pattern: 6,
    fur: 0xa26742,
    dark: 0x472a21,
    eye: 0x9bbc58,
    knit: 0xfff1c2,
    color: '#fff3cc',
  },
  {
    id: 'bluebell',
    name: 'Bluebell',
    coat: 'Fluffy Ragdoll · Blue lynx point · Rose',
    pattern: 7,
    fur: 0xe8dfcf,
    dark: 0x62575b,
    eye: 0x68d6ff,
    knit: 0xe66e97,
    color: '#ffacb7',
  },
  {
    id: 'plum',
    name: 'Plum',
    coat: 'Gray shorthair · Green eyes · Plum',
    pattern: 8,
    fur: 0x727883,
    dark: 0x444752,
    eye: 0x97e569,
    knit: 0x883d92,
    color: '#d791fb',
  },
]

// Seat numbers stay fixed for controls and the ghost draw. A free seat can
// exchange its default cat with a player without displacing anyone else.
const seats = Array.from({ length: 8 }, (_, i) => i)
function pickCat(slot, index, occupied) {
  if (
    !Number.isInteger(slot) ||
    slot < 0 ||
    slot >= seats.length ||
    !Number.isInteger(index) ||
    index < 0 ||
    index >= cats.length
  )
    return false
  const former = seats.indexOf(index)
  if (former === slot) return true
  if (former >= 0) {
    if (occupied[former]) return false
    seats[former] = seats[slot]
  }
  seats[slot] = index
  return true
}
function syncCats(order) {
  if (
    !Array.isArray(order) ||
    order.length !== seats.length ||
    new Set(order).size !== seats.length ||
    !order.every((i) => Number.isInteger(i) && i >= 0 && i < cats.length)
  )
    return false
  seats.splice(0, seats.length, ...order)
  return true
}
const seatColor = (i) => cats[seats[i]].color

export { cats, seats, pickCat, syncCats, seatColor }
