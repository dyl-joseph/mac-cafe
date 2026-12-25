import * as T from 'three'
import { canvas, cylinder, group, mat, mesh, plane, wood } from '../kit.js'
import { footprint } from '../contact.js'
import {
  X,
  Y,
  Z,
  right,
  at,
  points,
  pairs,
  triples,
  divide,
  fillet,
  skin,
  ring,
  turn,
  aim,
  sweep,
  rail,
  eased,
  metric,
  slab,
  outline,
  cloth,
} from './forms.js'
import {
  pull,
  trim,
  plastic,
  dark,
  rubber,
  chrome,
  steel,
  screw,
  wallPlate,
  toggle,
  duplex,
} from './hardware.js'
import { porcelain, teal, diffuser, hash, towelTeal, towelIvory, towelRose, laminate } from './surfaces.js'
function cabinet(p, w, front, back) {
  const oak = wood(0xe0ab70)
  oak.userData.finish = 'lacquer'
  const inner = front - 0.0125
  slab(p, rubber, 0, -0.005, 0, w, 0.01, 2 * front + 0.062)
  slab(p, dark, 0, 0.39, (inner + back) / 2, w - 0.004, 0.586, inner - back)
  slab(p, dark, 0, 0.748, inner - 0.008, w - 0.004, 0.134, 0.016)
  slab(p, rubber, 0, 0.05, (front - 0.074 + back) / 2, w - 0.004, 0.1, front - 0.074 - back)
  footprint(p, 0, 0, (front - 0.074 + back) / 2, w - 0.004, front - 0.074 - back, 0.004)
  const cove = fillet(pairs([0, 0, 0.017, 0, 0.005, 0.012, 0.0035, 0.092, 0, 0.093]), 0.002, true, 2)
  sweep(
    p,
    rubber,
    [-1, 1].map((side) => at((side * (w - 0.004)) / 2, 0, front - 0.074)),
    cove,
    Y,
  )
  const leafW = w / 4 - 0.0044
  for (let i = 0; i < 4; i++) {
    const x = ((i - 1.5) * w) / 4
    const h = 0.703
    const leaf = eased(p, oak, x, 0.101 + h / 2, front, leafW, h, 0.021, 0.0021)
    metric(leaf.geometry, leafW, h, 0.021, 0.8, true)
    const { uv } = leaf.geometry.attributes
    for (let k = 0; k < uv.count; k++)
      uv.setXY(k, uv.getX(k) + 0.17 * (i >> 1), 0.85 * (uv.getY(k) + (x + w) * 0.8))
    const gripX = x + (i % 2 ? -1 : 1) * (leafW / 2 - 0.038)
    const face = front + 0.0095
    pull(p, gripX, 0.688, face)
  }
}
const sinkZ = 0.047

function counterTop(p, w, depth, top) {
  const edge = 0.0065
  const nx = Math.ceil(w / 0.024),
    nz = Math.ceil(depth / 0.024)
  const rim = []
  const hw = w / 2,
    hd = depth / 2
  for (let i = 0; i < nx; i++) rim.push(at(hw - (i * w) / nx, 0, hd))
  for (let i = 0; i < nz; i++) rim.push(at(-hw, 0, hd - (i * depth) / nz))
  for (let i = 0; i < nx; i++) rim.push(at(-hw + (i * w) / nx, 0, -hd))
  for (let i = 0; i < nz; i++) rim.push(at(hw, 0, -hd + (i * depth) / nz))
  const inner = rim.map((q) => {
    const a = Math.atan2((q.z - sinkZ) / 0.182, q.x / 0.25)
    return at(0.249 * Math.cos(a), 0, sinkZ + 0.181 * Math.sin(a))
  })
  const drop = (inset, y) => rim.map((q) => at(q.x * (1 - inset / hw), y, q.z * (1 - inset / hd)))
  const flat = drop(edge, 0)
  const rows = [0, 0.009, 0.022, ...Array.from({ length: 32 }, (_, j) => (j + 1) / 32)].map((t) =>
    inner.map((q, i) => q.clone().lerp(flat[i], t)),
  )
  rows.push(
    drop(edge * 0.29, -edge * 0.29),
    drop(0, -edge),
    drop(0, -0.034),
    drop(0.003, -0.037),
    drop(0.05, -0.037),
  )
  const g = skin(rows.reverse(), true)
  const { position, uv } = g.attributes
  for (let i = 0; i < uv.count; i++) uv.setXY(i, position.getX(i), position.getZ(i) + position.getY(i))
  mesh(p, g, laminate(), 0, top, 0).name = 'Sink counter'
}

function basin(p, top) {
  const oval = (rx, rz, y, shift = 0) => ring(56, (a) => at(rx * Math.cos(a), y, shift + rz * Math.sin(a)))
  const rows = [
    [0.25, 0.182, 0],
    [0.2518, 0.1838, 0.0035],
    [0.2502, 0.1822, 0.0085],
    [0.245, 0.177, 0.0122],
    [0.2365, 0.1685, 0.0138],
    [0.2275, 0.1595, 0.0125],
    [0.22, 0.152, 0.0072],
    [0.2145, 0.1465, -0.004],
    [0.2085, 0.141, -0.022],
    [0.198, 0.133, -0.05],
    [0.181, 0.12, -0.082],
    [0.153, 0.1, -0.11, -0.003],
    [0.114, 0.075, -0.13, -0.009],
    [0.07, 0.049, -0.141, -0.015],
    [0.031, 0.031, -0.146, -0.018],
    [0.02, 0.02, -0.15, -0.018],
  ].map((row) => oval(...row))
  mesh(p, skin(rows, true), porcelain, 0, top, sinkZ)
  const z = sinkZ - 0.018
  const flange = pairs([0.018, -0.004, 0.021, 0.0025, 0.0295, 0.003, 0.0325, 0.0005])
  turn(p, chrome, 0, top - 0.1455, z, flange.toReversed(), 28, 0.001)
  turn(p, dark, 0, top - 0.1482, z, pairs([0.0205, 0, 0, 0.0002]), 20, 0)
  turn(p, chrome, 0, top - 0.1465, z, pairs([0.0155, 0, 0.0155, 0.0035, 0.011, 0.0062, 0, 0.0068]), 24)
  const overflow = turn(p, dark, 0, top - 0.032, sinkZ - 0.1378, pairs([0.0115, 0, 0, 0.0012]), 18, 0, 0.42)
  aim(overflow, 0, 0.26, 1)
}

function faucet(p, top, z) {
  const f = group(p, 0, top, z)
  const shell = (hw, hd, y) =>
    ring(40, (a) => {
      const c = Math.cos(a),
        s = Math.sin(a)
      return at(hw * Math.sign(c) * Math.abs(c) ** 0.55, y, hd * Math.sign(s) * Math.abs(s) ** 0.8)
    })
  const body = [
    [0.079, 0.027, 0],
    [0.0795, 0.0275, 0.004],
    [0.077, 0.0255, 0.0135],
    [0.0715, 0.021, 0.0205],
    [0.058, 0.0125, 0.0235],
    [0, 0, 0.0243],
  ]
  mesh(
    f,
    skin(
      body.map((row) => shell(...row)),
      true,
    ),
    chrome,
    0,
    0,
    0,
  )
  const arc = new T.CatmullRomCurve3(
    triples([
      0, 0.015, -0.002, 0, 0.056, 0, 0, 0.092, 0.018, 0, 0.103, 0.056, 0, 0.092, 0.098, 0, 0.073, 0.116,
    ]),
  )
  sweep(f, chrome, arc.getSpacedPoints(26), 0.0165, X, {
    sides: 18,
    taper: (s, length) => 1 - 0.32 * T.MathUtils.smoothstep(s / length, 0, 0.72),
  })
  turn(f, chrome, 0, 0.018, -0.002, pairs([0.023, 0, 0.0225, 0.007, 0.0168, 0.0135]), 24)
  const tip = aim(
    turn(
      f,
      chrome,
      0,
      0.0755,
      0.1142,
      pairs([0.0088, 0, 0.0126, 0, 0.0126, 0.0125, 0.0108, 0.0145]),
      20,
      0.0009,
    ),
    0,
    -0.73,
    0.68,
  )
  tip.rotation.x += Math.PI
  tip.position.set(0, 0.0635, 0.1245)
  aim(turn(f, dark, 0, 0.0637, 0.1243, pairs([0.0092, 0, 0, 0.0002]), 16, 0), 0, -0.73, 0.68)
  for (const s of [-1, 1]) {
    const hub = pairs([
      0.0195, 0, 0.0188, 0.012, 0.0165, 0.017, 0.0165, 0.027, 0.0178, 0.031, 0.0162, 0.0385, 0.009, 0.0425, 0,
      0.0432,
    ])
    turn(f, chrome, 0.051 * s, 0.018, 0, hub, 24, 0.002)
    const grip = ring(12, (a) => at(0.0044 * Math.cos(a), 0.0083 * Math.sin(a)))
    rail(
      f,
      chrome,
      [
        [0.051 * s, 0.05, 0],
        [0.083 * s, 0.054, 0],
        [0.12 * s, 0.063, 0],
      ],
      grip,
      0.02,
      Z,
      {
        step: 0.008,
        taper: (d, length) =>
          d > length - 0.006
            ? Math.sqrt(1 - ((d - length + 0.006) / 0.0066) ** 2)
            : 1.12 - (0.2 * d) / length,
      },
    )
  }
  cylinder(f, chrome, 0, 0.041, -0.0195, 0.0021, 0.042, 8)
  turn(f, chrome, 0, 0.06, -0.0195, pairs([0.0021, 0, 0.0052, 0.003, 0.0056, 0.0075, 0, 0.0105]), 14)
}

function dispenser(p, x, y, z) {
  const d = group(p, x, y, z, -0.42)
  footprint(d, 0, 0, 0, 0.065)
  const bottle = pairs([
    0, 0, 0.033, 0, 0.0355, 0.003, 0.0362, 0.012, 0.0362, 0.094, 0.034, 0.107, 0.027, 0.1165, 0.0165, 0.1205,
    0.0145, 0.1245, 0, 0.1245,
  ])
  turn(d, teal, 0, 0, 0, bottle, 32, 0.004)
  turn(
    d,
    steel,
    0,
    0.1225,
    0,
    pairs([
      0.0172, 0, 0.0172, 0.0125, 0.0135, 0.0155, 0.0055, 0.0165, 0.0042, 0.0165, 0.0042, 0.033, 0, 0.033,
    ]),
    24,
    0.001,
  )
  turn(
    d,
    steel,
    0,
    0.152,
    0,
    pairs([0.0062, 0, 0.0108, 0.0015, 0.0112, 0.0085, 0.0085, 0.0115, 0, 0.012]),
    20,
  )
  rail(
    d,
    steel,
    [
      [0, 0.1588, 0],
      [0, 0.1595, 0.026],
      [0, 0.1545, 0.047],
    ],
    0.0046,
    0.014,
    X,
    {
      sides: 10,
      taper: (s, length) => 1.15 - (0.42 * s) / length,
    },
  )
}

function foldedTowel(p, material, x, y, z, w, d, angle) {
  const towel = group(p, x, y, z, angle)
  footprint(towel, 0, 0, 0, w - 0.007, d - 0.021, 0.01)
  const thick = 0.0114
  const level = (i) => thick * (i + 0.53) * 1.03
  const back = -d / 2,
    front = d / 2
  const fold = (center, middle, radius, from, to) => {
    const n = 8
    return Array.from({ length: n + 1 }, (_, i) => {
      const a = T.MathUtils.lerp(from, to, i / n)
      return at(center + radius * 0.92 * Math.cos(a), middle + radius * Math.sin(a))
    })
  }
  const outer = (level(3) - level(0)) / 2,
    small = (level(1) - level(0)) / 2
  const middle = (level(0) + level(3)) / 2
  const line = divide(
    [
      at(back + 0.004, level(3)),
      ...fold(front - outer, middle, outer, right, -right),
      ...fold(back + small, level(0.5), small, -right, -3 * right),
      ...fold(front - outer + 0.003, middle, small, -right, right),
      at(back + 0.01, level(2)),
    ],
    0.026,
  )
  cloth(towel, material, line, w, thick, (q, u) => {
    const lift = q.y / level(3)
    const tier = Math.round(q.y / thick)
    const edge = Math.abs(u) ** 5
    q.x *= 1 - 0.01 * hash(tier + 40) - 0.012 * (1 - Math.abs(2 * lift - 1))
    q.y += lift * (0.0022 * Math.sin(3.1 * u + 11 * q.z) * (1 - edge) - 0.0052 * edge)
    q.y -= lift * 0.004 * T.MathUtils.smoothstep(-q.z, 0.06, d / 2)
    q.z += 0.0022 * Math.sin(4.3 * u + 1.7 * tier) * (q.z > 0 ? 1 : 1.7)
    return q
  })
}

export function hangingTowel(p, w, front, back) {
  const r = 0.0165
  const line = divide(
    [
      at(r, -front),
      ...Array.from({ length: 9 }, (_, i) =>
        at(r * Math.cos((Math.PI * i) / 8), r * Math.sin((Math.PI * i) / 8)),
      ),
      at(-r, -back),
    ],
    0.032,
  )
  const drape = (q, u) => {
    const hang = T.MathUtils.clamp(-q.y / front, 0, 1)
    const side = q.z > 0 ? 1 : -0.35
    const ripple = 0.5 + 0.32 * Math.sin(6.1 * u + 0.9 + 0.9 * hang) + 0.18 * Math.sin(12.5 * u - 1.3 * hang)
    const lap =
      0.0075 * T.MathUtils.smoothstep(u, 0.29, 0.36) - 0.004 * Math.exp(-(((u + 0.34) / 0.045) ** 2))
    q.z += side * (0.037 * ripple * hang ** 0.75 + lap)
    q.x *= 1 - 0.035 * hang * (1 - hang) + 0.018 * hang
    q.y += 0.006 * hang * Math.sin(2.4 * u + 0.6)
    return q
  }
  cloth(p, towelRose(), line, w, 0.0105, drape)
  for (const base of [0.052, 0.066]) {
    const rows = [0, 0.0015, 0.0075, 0.009].map((h, k) =>
      Array.from({ length: 21 }, (_, i) => {
        const u = i / 10 - 1
        const lift = k % 3 ? 0.0015 : -0.001
        return drape(at((u * (w - 0.004)) / 2, base + h - front, r + 0.0053 + lift), u)
      }),
    )
    mesh(p, skin(rows.reverse()), towelIvory(), 0, 0, 0)
  }
}

function vanityLight(p, z) {
  const light = group(p, 0, 2.046, z)
  const half = (side) => side.concat(side.toReversed().map(({ x, y }) => at(x, -y)))
  const pan = fillet(half(pairs([0, 0.0555, 0.012, 0.0555, 0.056, 0.0445])), 0.003, true, 2)
  sweep(light, trim, triples([-0.456, 0, 0, 0.456, 0, 0]), pan, Y)
  const lens = fillet(half(pairs([0.055, 0.041, 0.088, 0.041, 0.115, 0.02])), 0.017, true, 4)
  const { min, max } = new T.Box2().setFromPoints(lens)
  for (const q of lens) {
    q.x = 0.055 + (0.06 * (q.x - min.x)) / (max.x - min.x)
    q.y = -0.041 + (0.082 * (q.y - min.y)) / (max.y - min.y)
  }
  sweep(light, diffuser, triples([-0.455, 0, 0, 0.455, 0, 0]), lens, Y).userData.lampArea = 0.22
  const cap = fillet(
    half(pairs([0, 0.0565, 0.012, 0.0565, 0.057, 0.0475, 0.092, 0.0465, 0.1185, 0.023])),
    0.01,
    true,
    3,
  )
  for (const x of [-0.463, 0.463])
    sweep(
      light,
      chrome,
      points([
        [x - 0.008, 0, 0],
        [x + 0.008, 0, 0],
      ]),
      cap,
      Y,
    )
}

function shelf(p, x, y, z) {
  const s = group(p, x, y, z, right)
  const roll = group(s, -0.055, 0.043, 0.062, 0.03)
  const spiral = Array.from({ length: 78 }, (_, i) => {
    const t = i / 77,
      angle = 6.1 * Math.PI * t - 1.84
    const radius = 0.0368 - 0.032 * t
    return at(radius * Math.cos(angle), radius * Math.sin(angle))
  })
  cloth(roll, towelIvory(), spiral, 0.235, 0.0096, (q, u) => {
    q.x += 0.0012 * Math.sin(112 * q.z)
    q.z += 0.0015 * Math.sin(4 * u + 32 * q.y)
    q.y += 0.0012 * Math.cos(5 * u + 66 * q.z)
    return q
  })
  footprint(s, -0.055, 0.001, 0.062, 0.233, 0.038, 0.01)
  const w = 0.416
  const sheet = outline(
    fillet(pairs([0.0012, 0.028, 0.0012, 0, 0.118, 0, 0.118, -0.014, 0.111, -0.0145]), 0.0045),
    0.0018,
  )
  sweep(
    s,
    steel,
    points([
      [-w / 2, 0, 0],
      [w / 2, 0, 0],
    ]),
    sheet,
    Y,
  )
  const web = fillet(
    pairs([0, -0.001, 0.094, -0.001, 0.094, -0.008, 0.012, -0.052, 0, -0.052]),
    0.005,
    true,
    2,
  )
  for (const a of [-0.172, 0.172]) {
    sweep(
      s,
      steel,
      points([
        [a - 0.0012, 0, 0],
        [a + 0.0012, 0, 0],
      ]),
      web,
      Y,
    )
    eased(s, steel, a + 0.0085, -0.026, 0.0011, 0.019, 0.052, 0.0022, 0.0006)
    screw(s, a + 0.0095, -0.026, 0.0022)
  }
}

export function vanity(p, w, depth) {
  p.name = 'Vanity'
  const back = -depth / 2,
    top = 0.854
  cabinet(p, w, depth / 2 - 0.031, back)
  counterTop(p, w, depth, top)
  const splash = 0.019,
    rise = 0.11
  const board = (x, z, a, b) =>
    metric(eased(p, laminate(), x, top + rise / 2, z, a, rise, b, 0.0026).geometry, a, rise, b)
  board(0, back + splash / 2, w, splash)
  for (const s of [-1, 1]) board((s * (w - splash)) / 2, splash / 2, splash, depth - splash)
  const bead = pairs([0, 0, 0.004, 0, 0, 0.004])
  const x = w / 2 - splash,
    z = back + splash
  sweep(
    p,
    plastic,
    points([
      [-x, top, depth / 2 - 0.004],
      [-x, top, z],
      [x, top, z],
      [x, top, depth / 2 - 0.004],
    ]).reverse(),
    bead,
    Y,
  )
  basin(p, top)
  faucet(p, top, -0.179)
  footprint(p, 0, top, -0.179, 0.181, 0.053, 0.022)
  shelf(p, -w / 2, 1.53, -0.044)
  toggle(wallPlate(p, -w / 2, 1.358, 0.093, right, 0.071, 0.0001), 0)

  const glass = canvas(256, 256, (c) => {
    const grad = c.createLinearGradient(0, 0, 95, 256)
    for (const [stop, color] of [
      [0, '#e6e8e4'],
      [0.4, '#aabebd'],
      [0.58, '#c7d5d3'],
      [1, '#98a8a7'],
    ])
      grad.addColorStop(stop, color)
    c.fillStyle = grad
    c.fillRect(0, 0, 256, 256)
  })
  const mirror = mat(0xffffff, 0.13, 0.17, { map: glass })
  const surface = plane(p, mirror, 0, 1.48, back + 0.014, w - 0.005, 1.032)
  surface.name = 'Vanity mirror'
  slab(p, dark, 0, 1.48, back + 0.005, w - 0.006, 1.028, 0.01)
  const channel = outline(pairs([0.001, 0, 0.0205, 0, 0.0205, 0.0095]), 0.0016)
  sweep(
    p,
    steel,
    points([
      [-w / 2, 0.9652, back],
      [w / 2, 0.9652, back],
    ]),
    channel,
    Y,
  )
  for (const a of [-0.62, 0.62]) {
    eased(p, chrome, a, 1.9945, back + 0.0194, 0.022, 0.017, 0.0022, 0.0008)
    eased(p, chrome, a, 2.0015, back + 0.01, 0.022, 0.0024, 0.02, 0.0008)
  }
  vanityLight(p, back)
  duplex(p, w / 2, 1.14, 0.058, -right)
  dispenser(p, -0.37, top, -0.13)
  foldedTowel(p, towelIvory(), 0.595, top, 0.022, 0.33, 0.252, 0.035)
  foldedTowel(p, towelTeal(), 0.592, top + 0.0452, 0.026, 0.318, 0.24, -0.045)
  return surface
}
