import { box, easedBox, group, mat, mesh, plane, tex } from './kit.js'
import { ivory, steel, stud, tube, white } from './fixtures.js'
import { stairwell, stairTurn, stairMid, storey, stairCeiling } from './floor.js'
import {
  buttHinge,
  doorOak,
  door,
  lever,
  ochre,
  plaque,
  quarter,
  timber,
  jamb,
  stone,
} from './lobbyFixtures.js'

const { left, right, back, front, width, doorway, first, count, rise, tread } = stairwell
const center = (front + stairMid) * 0.5
const depth = front - back
const run = count * tread
const wellWidth = right - left
const stile = mat(0x594637, 0.36, 0.32)
const wall = mat(0xf1e6cf, 0.83, 0, {
  bumpMap: tex('paint.jpg', 2.2, 2.8, false),
  bumpScale: 0.00058,
  userData: { finish: 'wall', noSupport: true },
})
const nose = mat(0x827567, 0.37, 0.55, { userData: { noSupport: true } })
const grip = mat(0x393630, 0.72, 0, { userData: { noSupport: true } })
const paint = mat(0x68533c, 0.35, 0.13, { userData: { noSupport: true } })

function flight(p, sign, block) {
  const facing = sign > 0
  const base = facing ? 0 : storey / 2
  const x = facing ? first : stairTurn
  const z = facing ? center : (back + stairMid) / 2
  const a = group(p, x, base, z, facing ? 0 : Math.PI)
  const span = depth / 2
  for (let i = 0; i < count; i++) {
    const h = rise * (i + 1)
    const u = i * tread
    stone(a, u + tread / 2, h - 0.035, 0, tread, 0.07, span)
    stone(a, u + 0.01, h - (rise + 0.048) / 2, 0, 0.033, rise - 0.034, span)
    box(a, nose, u + 0.019, h - 0.013, 0, 0.075, 0.027, span, 0.005)
    for (const at of [0.002, 0.014, 0.026, 0.038]) box(a, grip, u + at, h + 0.0005, 0, 0.006, 0.002, span)
  }
  for (const side of [-1, 1]) {
    const rail = group(a, 0, 0, side * (span * 0.5 - 0.114))
    const top = count * rise + 0.964
    tube(
      rail,
      paint,
      [
        [-0.26, 1.01, side * 0.116],
        [-0.26, 1.01, 0.024 * side],
        [-0.24, 1.01, 0],
        [-0.045, 1.01, 0],
        [0.027, 1.036, 0],
        [run - 0.17, top - 0.02, 0],
        [run - 0.095, top, 0],
        [run + 0.132, top, 0],
        [run + 0.155, top, side * 0.025],
        [run + 0.155, top, side * 0.116],
      ],
      0.022,
      16,
    )
    for (const u of [0.11, run * 0.5, run - 0.19]) {
      const y = 1.023 + (u * rise) / tread
      stud(rail, nose, u, y - 0.076, 0.102 * side, 0.038, 0.018, 20)
      tube(
        rail,
        nose,
        [
          [u, y - 0.076, side * 0.114],
          [u, y - 0.076, 0],
          [u, y, 0],
        ],
        0.009,
        10,
      )
    }
    const incline = Math.atan2(rise, tread)
    box(
      a,
      nose,
      run / 2,
      (count / 2 + 0.72) * rise,
      (side * (span - 0.024)) / 2,
      Math.hypot(run, count * rise) + 0.12,
      0.177,
      0.032,
    ).rotation.z = incline
    block((stairTurn + first) / 2, z + side * (span / 2 - 0.058), run + 0.35, 0.146, true)
  }
}

function landingLight(p, x, y, z) {
  const light = group(p, x, y, z)
  mesh(light, easedBox(0.16, 0.93, 0.062, 0.012), white, 0, 0, 0)
  const milk = mat(0xfff0ce, 0.4, 0, { emissive: 0xffebc2, emissiveIntensity: 3.1 })
  mesh(light, easedBox(0.137, 0.86, 0.081, 0.024), milk, 0, 0, 0.053).userData.lampArea = 0.57
  for (const s of [-1, 1]) box(light, steel, 0, 0.431 * s, 0.049, 0.154, 0.019, 0.096, 0.006)
}

export function mainStairs(p, block) {
  const halfWidth = width / 2
  const entrance = group(p, left, 0, doorway, -quarter)
  const height = 2.158
  for (const side of [-1, 1]) {
    timber(entrance, jamb, side * (halfWidth + 0.027), height / 2, 0, 0.065, height, 0.19, 0.006)
    box(entrance, stile, side * (halfWidth - 0.009), height / 2, 0.048, 0.021, height, 0.079)
    box(entrance, ivory, side * (halfWidth - 0.028), height / 2, -0.046, 0.02, height, 0.123)
    block(left, doorway + side * (halfWidth + 0.015), 0.211, 0.108, true)
  }
  timber(entrance, jamb, 0, height + 0.031, 0, width + 0.124, 0.072, 0.19, 0.004)
  box(entrance, stile, 0, height - 0.008, 0, width, 0.022, 0.168)
  box(entrance, steel, 0, 0.004, 0, width, 0.008, 0.22)
  box(entrance, ochre, 0, (height + 2.98) / 2, -0.04, width, 2.98 - height, 0.08)
  const leaf = group(entrance, 0, 0, 0.04)
  timber(leaf, doorOak, 0, 1.082, 0, width - 0.054, 2.119, 0.048)
  box(leaf, nose, 0, 0.129, 0.029, width - 0.081, 0.205, 0.009)
  for (const y of [0.254, 1.073, 1.896]) buttHinge(leaf, steel, halfWidth - 0.024, y, 0.024, -1)
  lever(group(leaf, -halfWidth + 0.119, 1.02, 0.024), 1)
  plaque(leaf, 'STAIRS', 0, 1.55, 0.03, 0.21, 0.08)
  const inside = group(leaf, 0, 0, 0, Math.PI)
  box(inside, steel, 0, 1.02, 0.044, width - 0.17, 0.102, 0.055, 0.008)
  box(inside, grip, -0.006, 1.02, 0.077, width - 0.23, 0.079, 0.036, 0.009)
  mesh(inside, easedBox(0.3, 0.076, 0.083, 0.008), nose, -0.31, 2.03, 0.069)
  block(left - 0.04, doorway, 0.12, width, true)
  const midX = (right + left) / 2
  for (const z of [back, front]) {
    plane(p, wall, midX, stairCeiling / 2, z, wellWidth, stairCeiling, z === front ? Math.PI : 0)
    block(midX, z, wellWidth, 0.06, true)
  }
  plane(p, wall, right, stairCeiling / 2, stairMid, depth, stairCeiling, -quarter)
  block(right, stairMid, 0.045, depth, true)
  plane(p, wall, left, (stairCeiling + 2.98) / 2, stairMid, depth, stairCeiling - 2.98, quarter)
  plane(
    p,
    wall,
    left + 0.085,
    1.49,
    (back + doorway - halfWidth) / 2,
    doorway - halfWidth - back,
    2.98,
    quarter,
  )
  plane(
    p,
    wall,
    left + 0.085,
    1.49,
    (front + doorway + halfWidth) / 2,
    front - doorway - halfWidth,
    2.98,
    quarter,
  )
  plane(p, wall, midX, stairCeiling, stairMid, wellWidth, depth, 0, quarter)
  const newel = stairTurn - 0.05
  box(
    p,
    wall,
    (left + 0.04 + newel) / 2,
    stairCeiling / 2,
    stairMid,
    newel - left - 0.04,
    stairCeiling,
    0.119,
  )
  block((left + newel) / 2, stairMid, newel - left, 0.122, true)
  for (const [x, top, z, w, d] of [
    [(left + first) / 2, 0, center, first - left, depth / 2],
    [(right + stairTurn) / 2, storey / 2, stairMid, right - stairTurn, depth],
    [(left + first) / 2, storey, (back + stairMid) / 2, first - left, depth / 2],
  ]) {
    stone(p, x, top - 0.075, z, w, 0.15, d)
  }
  flight(p, 1, block)
  flight(p, -1, block)
  const upper = group(p, left + 0.012, storey, (back + stairMid) / 2, quarter)
  door(upper, 1, 2.15, doorOak)
  plaque(upper, '2', 0, 1.62, 0.063, 0.175, 0.205)
  landingLight(p, 11.52, 2.44, stairMid + 0.06)
  landingLight(group(p, right, 0, stairMid, -quarter), 0, 3.98, 0)
  landingLight(p, 12.29, 5.15, back)
  const strip = mat(0xfff6d7, 0.51, 0, { emissive: 0xffedd4, emissiveIntensity: 2.45 })
  for (const z of [back + 0.78, front - 0.78]) {
    mesh(p, easedBox(1.23, 0.085, 0.255, 0.01), white, midX, stairCeiling - 0.043, z)
    mesh(p, easedBox(1.21, 0.064, 0.236, 0.022), strip, midX, stairCeiling - 0.109, z).userData.lampArea =
      0.63
  }
}
