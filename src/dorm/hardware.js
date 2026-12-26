import * as T from 'three'
import { box, cylinder, group, mat } from '../kit.js'
import { X, Y, right, at, points, pairs, triples, fillet, ring, turn, sweep, rail, eased } from './forms.js'
export const trim = mat(0xeee8d8, 0.4)
export const plastic = mat(0xf2eee3, 0.34)
export const dark = mat(0x2f2a25, 0.72)
export const rubber = mat(0x3a332d, 0.58)
export const chrome = mat(0xd6d8d7, 0.16, 0.74)
export const steel = mat(0xc1c1bc, 0.33, 0.66)
const brushedPlate = mat(0xbab8b0, 0.55, 0.3)

export function screw(p, x, y, z) {
  turn(p, steel, x, y, z, pairs([0.0036, 0, 0.0036, 0.0007, 0, 0.0014]), 8, 0).rotation.x = right
  box(p, dark, x, y, z + 0.0013, 0.0054, 0.0007, 0.0004).rotation.z = 0.5
}

export function wallPlate(p, x, y, z, angle, w = 0.071, gap = 0) {
  const plate = group(p, x, y, z, angle)
  eased(plate, brushedPlate, 0, 0, 0.0022, w, 0.116, 0.0044, 0.0018)
  for (const a of gap ? [-gap, gap] : [0])
    for (const b of gap ? [-0.03, 0.03] : [0]) screw(plate, a, b, 0.0044)
  return plate
}

export function toggle(p, x) {
  eased(p, plastic, x, 0, 0.0047, 0.0106, 0.0246, 0.0014, 0.0004)
  eased(p, plastic, x, 0.004, 0.0105, 0.0066, 0.0105, 0.0155, 0.0018).rotation.x = -0.46
}

export function duplex(p, x, y, z, angle) {
  const plate = wallPlate(p, x, y, z, angle)
  for (const y of [-0.0195, 0.0195]) {
    const face = ring(28, (a) => {
      const q = at(0.0172 * Math.cos(a), 0.0172 * Math.sin(a))
      q.y = T.MathUtils.clamp(q.y, -0.0142, 0.0142)
      return q
    })
    const receptacle = sweep(plate, plastic, triples([0, 0, 0.003, 0, 0, 0.0063]), face, Y)
    receptacle.position.y = y
    for (const s of [-1, 1])
      box(plate, dark, 0.0063 * s, y + 0.003, 0.0063, 0.0019, s < 0 ? 0.0088 : 0.0072, 0.0005)
    cylinder(plate, dark, 0, y - 0.0082, 0.0063, 0.0024, 0.0005, 10).rotation.x = right
  }
}

export function hinge(p, x, y, z) {
  const barrel = []
  for (let i = 0; i < 5; i++) {
    const h = 0.0205 * i - 0.051
    barrel.push([0.0055, h], [0.0068, h + 0.0005], [0.0068, h + 0.0195], [0.0055, h + 0.02])
  }
  const pin = points([[0, -0.056], [0.0045, -0.054], ...barrel, [0.0045, 0.0535], [0, 0.0555]])
  turn(p, steel, x, y, z, pin, 12, 0)
}

export function pull(p, x, y, z, angle = 0) {
  const grip = group(p, x, y, z)
  grip.rotation.z = angle
  rail(
    grip,
    steel,
    [
      [0, -0.056, 0],
      [0, -0.056, 0.033],
      [0, 0.056, 0.033],
      [0, 0.056, 0],
    ],
    0.0046,
    0.011,
    X,
    { sides: 8 },
  )
  for (const end of [-0.056, 0.056]) {
    const flange = turn(grip, steel, 0, end, 0, pairs([0.0072, 0, 0.0072, 0.0018, 0.0046, 0.003]), 12, 0.0006)
    flange.rotation.x = right
  }
}
export function cove(p, x0, z0, x1, z1) {
  const section = pairs([0, 0, 0.0145, 0, 0.0052, 0.0105, 0.0035, 0.097, 0, 0.099])
  sweep(p, rubber, [at(x0, 0, z0), at(x1, 0, z1)], fillet(section, 0.002, true, 2), Y)
}
