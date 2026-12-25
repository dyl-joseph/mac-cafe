import * as T from 'three'
import { cylinder, group, mat, mesh } from '../kit.js'
import { footprint } from '../contact.js'
import {
  X,
  Y,
  Z,
  right,
  at,
  pairs,
  triples,
  fillet,
  skin,
  ring,
  turn,
  aim,
  sweep,
  rail,
  eased,
  slab,
} from './forms.js'
import { plastic, dark, chrome, steel } from './hardware.js'
import { porcelain, glaze, paper, pitch, wallTile } from './surfaces.js'
import { hangingTowel } from './vanity.js'
export function grabBar(p, x0, x1, y, wallZ) {
  const z = wallZ - 0.055
  rail(
    p,
    steel,
    [
      [x0, y, wallZ],
      [x0, y, z],
      [x1, y, z],
      [x1, y, wallZ],
    ],
    0.016,
    0.034,
    Y,
    { sides: 16 },
  )
  const flange = pairs([0.0385, 0, 0.0385, 0.0035, 0.034, 0.0068, 0.0165, 0.0085])
  for (const x of [x0, x1]) aim(turn(p, steel, x, y, wallZ, flange, 24), 0, 0, -1)
}

function showerPan(p) {
  const left = -0.386,
    side = 0.417
  const curb = fillet(pairs([-0.42, 0, -0.42, 0.102, -0.356, 0.102, -0.346, 0.052]), 0.012, false, 3)
  const profile = [...curb, at(-0.33, 0.049), at(-0.27, 0.047)]
  for (let i = 1; i <= 6; i++) profile.push(at(-0.27 + 0.1 * i, 0.047))
  profile.push(at(0.38, 0.0475), at(0.401, 0.052), at(0.413, 0.064), at(side, 0.088))
  const xs = [left, left + 0.004, left + 0.016, left + 0.037]
  for (let i = 1; i < 8; i++) xs.push(left + 0.037 + i * 0.09)
  xs.push(side - 0.037, side - 0.016, side - 0.004, side)
  const rows = profile.map(({ x: z, y }) =>
    xs.map((x) => {
      const reach = Math.max(0, 0.037 - Math.min(x - left, side - x)) / 0.037
      const slope = z > -0.34 ? 0.022 * (Math.hypot(x, z) - 0.3) : 0
      return at(x, z > -0.34 ? Math.max(y + slope, 0.043 + 0.045 * reach ** 2.4) : y, z)
    }),
  )
  mesh(p, skin(rows), porcelain, 0, 0, 0)
  const strainer = pairs([0.046, 0, 0.046, 0.0035, 0.04, 0.0052, 0, 0.0048])
  turn(p, chrome, 0, 0.0395, 0, strainer, 28)
  for (const [n, r] of [
    [6, 0.013],
    [12, 0.026],
  ])
    for (let i = 0; i < n; i++) {
      const a = (2 * Math.PI * i) / n
      turn(p, dark, r * Math.cos(a), 0.0443, r * Math.sin(a), pairs([0.0031, 0.0003, 0, 0.0004]), 7, 0)
    }
}

function curtain(p, rod) {
  const white = mat(0xf3f0e9, 0.5, 0, { side: T.DoubleSide })
  const hooks = 7
  const x0 = -0.374,
    width = 0.29
  const phase = (a) => 2 * Math.PI * ((hooks - 1) * a + 0.13 * Math.sin(2 * Math.PI * a + 0.8))
  const rows = []
  for (let i = 0; i <= 16; i++) {
    const h = i / 16
    const low = 1 - h
    rows.push(
      Array.from({ length: 97 }, (_, j) => {
        const a = j / 96
        const wave = phase(a) + 0.35 * low * Math.sin(9 * a)
        const depth = (0.021 + 0.013 * low) * (0.78 + 0.34 * Math.sin(12.6 * a + 1.1))
        const between = 0.5 - 0.5 * Math.cos(phase(a))
        return at(
          x0 + width * a * (1 + 0.2 * low * a) + 0.0078 * Math.sin(2 * wave),
          0.148 + 1.819 * h - 0.011 * between * h ** 12 + 0.004 * low * Math.sin(17 * a),
          -0.366 + depth * Math.cos(wave) * (1 - 0.25 * h ** 9),
        )
      }),
    )
  }
  mesh(p, skin(rows), white, 0, 0, 0)
  const seam = rows.slice(-2).map((row, i) => row.map((q) => q.clone().add(at(0, i ? 0.0008 : 0.087, 0))))
  for (const s of [-1, 1])
    mesh(p, skin(seam.map((row) => row.map((q) => q.clone().add(at(0, 0, 0.0012 * s))))), white, 0, 0, 0)
  const eight = ring(28, (a) => {
    const lower = a > Math.PI
    const b = 2 * a - right
    return lower
      ? at(0, -0.0355 - 0.0135 * Math.sin(b), -0.0125 * Math.cos(b))
      : at(0, 0.0165 * Math.sin(b) - 0.0005, 0.0165 * Math.cos(b))
  })
  for (let i = 0; i < hooks; i++) {
    const a = i / (hooks - 1)
    const j = Math.round(a * 96)
    const { x, z } = rows.at(-1)[j]
    const hook = sweep(p, plastic, [...eight, eight[0]], 0.0021, X, { sides: 6 })
    hook.position.set(x, rod + 0.0005, z * 0.12 - 0.364 * 0.88)
    hook.rotation.y = 0.22 * Math.sin(5.1 * i + 0.4)
  }
}

export function shower(p) {
  p.name = 'Shower'
  slab(p, wallTile(), -0.403, 1.065, 0.0085, 0.034, 2.13, 0.823, 1 / (8 * pitch))
  const nose = Array.from({ length: 9 }, (_, i) =>
    at(0.0175 * Math.cos((Math.PI * i) / 8), 0.0165 * Math.sin((Math.PI * i) / 8)),
  )
  sweep(
    p,
    glaze,
    triples([-0.4025, 0, -0.403, -0.4025, 2.13, -0.403]),
    nose.map(({ x, y }) => at(y, x)),
    X,
  )
  eased(p, glaze, -0.4025, 2.134, 0.0, 0.0355, 0.009, 0.84, 0.0035)
  showerPan(p)
  const back = 0.416
  const rod = 2.004
  const bar = cylinder(p, chrome, 0.0155, rod, -0.364, 0.0127, 0.803, 16)
  bar.rotation.z = right
  const flange = pairs([0.034, 0, 0.034, 0.004, 0.027, 0.0085, 0.0165, 0.011, 0.0155, 0.019, 0.0127, 0.019])
  for (const s of [-1, 1]) aim(turn(p, chrome, s < 0 ? -0.386 : back, rod, -0.364, flange, 24), -s, 0, 0)
  curtain(p, rod)

  aim(
    turn(p, chrome, 0, 1.985, back, pairs([0.03, 0, 0.029, 0.004, 0.019, 0.01, 0.011, 0.012]), 24),
    0,
    0,
    -1,
  )
  rail(
    p,
    chrome,
    [
      [0, 1.985, back],
      [0, 1.985, 0.345],
      [0, 1.932, 0.281],
    ],
    0.0106,
    0.045,
    X,
    { sides: 12 },
  )
  const head = group(p, 0, 1.94, 0.291)
  aim(head, 0, -0.64, -0.77)
  const bell = pairs([
    0, 0.0755, 0.032, 0.0755, 0.0345, 0.079, 0.0405, 0.079, 0.0415, 0.071, 0.036, 0.05, 0.0235, 0.036, 0.0165,
    0.0315, 0.0165, 0.024, 0.0195, 0.0205, 0.0195, 0.0125, 0.0155, 0.005, 0.0106, 0,
  ])
  turn(head, chrome, 0, 0, 0, bell.toReversed(), 28, 0.002)
  for (const [n, r] of [
    [1, 0],
    [6, 0.011],
    [12, 0.022],
  ])
    for (let i = 0; i < n; i++) {
      const a = (2 * Math.PI * i) / n
      turn(
        head,
        dark,
        r * Math.cos(a),
        0.0755,
        r * Math.sin(a),
        pairs([0.0021, 0, 0.0014, 0.0014, 0, 0.0016]),
        6,
        0,
      )
    }

  const valve = group(p, 0, 1.09, back)
  const plate = pairs([
    0.0865, 0, 0.0865, 0.0025, 0.081, 0.0065, 0.056, 0.0105, 0.032, 0.0125, 0.0295, 0.0185, 0.0265, 0.0205,
    0.0245, 0.044, 0.0215, 0.049, 0, 0.0515,
  ])
  aim(turn(valve, chrome, 0, 0, 0, plate, 40, 0.0025), 0, 0, -1)
  const grip = ring(12, (a) => at(0.0062 * Math.cos(a), 0.0105 * Math.sin(a)))
  rail(
    valve,
    chrome,
    [
      [0, 0.004, -0.04],
      [0, -0.042, -0.047],
      [0, -0.098, -0.066],
    ],
    grip,
    0.025,
    X,
    {
      step: 0.01,
      taper: (d, length) =>
        d > length - 0.007 ? Math.sqrt(1 - ((d - length + 0.007) / 0.0076) ** 2) : 1.1 - (0.25 * d) / length,
    },
  )
  for (const s of [-1, 1]) {
    const cap = aim(
      turn(valve, steel, 0.062 * s, 0, -0.0085, pairs([0.0042, 0, 0.0036, 0.0016, 0, 0.0022]), 10, 0),
      0,
      0,
      -1,
    )
    cap.position.z = -0.0088
  }

  const wing = group(p, back, 0, 0, right)
  grabBar(wing, -0.27, 0.19, 0.93, 0)
  const dish = group(wing, -0.06, 1.3, 0)
  const tab = fillet(pairs([-0.027, -0.02, 0.027, -0.02, 0.024, 0.078, -0.024, 0.078]), 0.019, true, 5)
  const edges = [
    [0, 1],
    [0.007, 1],
    [0.0105, 0.93],
    [0.0115, 0.82],
  ]
  const layers = edges.map(([z, k]) =>
    tab.map((q) => at(q.x * k, 0.03 + (q.y - 0.03) * (0.5 + 0.5 * k), -z)).reverse(),
  )
  const face = T.ShapeUtils.triangulateShape(tab, []).map(([a, b, c]) =>
    [a, b, c].map((i) => tab.length - 1 - i),
  )
  mesh(dish, skin(layers, true, face), porcelain, 0, 0, 0)
  const saucer = pairs([
    0, -0.026, 0.024, -0.022, 0.052, -0.004, 0.0655, 0.004, 0.0665, 0.009, 0.062, 0.0105, 0.054, 0.004, 0.036,
    -0.004, 0, -0.0065,
  ])
  turn(dish, porcelain, 0, 0, -0.002, saucer, 36, 0.004, 1.08)
  for (const a of [-0.018, 0, 0.018]) eased(dish, porcelain, a, -0.0035, -0.032, 0.004, 0.005, 0.04, 0.0015)
}

function egg(hw, front, back, y, square = 2.1) {
  const middle = -0.06
  return ring(56, (a) => {
    const c = Math.cos(a),
      s = Math.sin(a)
    const k = 2 / (s > 0 ? square : 2.1)
    const reach = s > 0 ? back - middle : middle - front
    return at(hw * Math.sign(c) * Math.abs(c) ** k, y, middle + reach * Math.sign(s) * Math.abs(s) ** k)
  })
}

export function toilet(p) {
  p.name = 'Toilet'
  const shape = [
    [0.116, -0.166, 0.243, 0, 3.4],
    [0.117, -0.167, 0.244, 0.011, 3.4],
    [0.112, -0.161, 0.239, 0.021, 3.4],
    [0.102, -0.148, 0.226, 0.055, 3.2],
    [0.0975, -0.143, 0.216, 0.11, 3],
    [0.102, -0.151, 0.21, 0.17, 2.9],
    [0.12, -0.187, 0.211, 0.225, 2.9],
    [0.145, -0.244, 0.22, 0.28, 3],
    [0.165, -0.294, 0.235, 0.325, 3.2],
    [0.1765, -0.32, 0.249, 0.36, 3.4],
    [0.181, -0.33, 0.256, 0.382, 3.5],
    [0.18, -0.329, 0.255, 0.393, 3.5],
    [0.174, -0.322, 0.248, 0.3995, 3.4],
    [0.158, -0.306, 0.205, 0.4, 3],
    [0.126, -0.28, 0.058, 0.3995],
    [0.1185, -0.272, 0.051, 0.394],
    [0.1185, -0.272, 0.051, 0.372],
    [0.13, -0.284, 0.061, 0.361],
    [0.1255, -0.276, 0.052, 0.325],
    [0.103, -0.232, 0.03, 0.27],
    [0.074, -0.178, 0.004, 0.222],
    [0.046, -0.13, -0.02, 0.182],
    [0, -0.06, -0.06, 0.172],
  ]
  mesh(
    p,
    skin(
      shape.map((row) => egg(...row)),
      true,
    ),
    porcelain,
    0,
    0,
    0,
  )
  const water = [egg(0.0862, -0.2, 0.0145, 0.241), egg(0, -0.06, -0.06, 0.241)]
  mesh(p, skin(water, true), mat(0xc3cfca, 0.04), 0, 0, 0)
  footprint(p, 0, 0, 0.04, 0.228, 0.405, 0.08)
  for (const s of [-1, 1])
    turn(
      p,
      porcelain,
      0.1,
      0.016,
      0.1,
      pairs([0.0165, -0.004, 0.016, 0.009, 0.011, 0.0165, 0, 0.0185]),
      18,
      0.003,
    ).position.x *= s

  const angles = [0, 0.4, 1.2, 2.4, 4, 7]
  for (let a = 14; a < 153; a += 9.2) angles.push(a)
  const seat = [...angles.map((a) => a + 13), ...angles.map((a) => 347 - a).reverse()].map((degrees) => {
    const a = T.MathUtils.degToRad(degrees)
    const c = Math.cos(a)
    return at(0.1505 * Math.sin(a), 0.4175, -0.062 - (c > 0 ? 0.24 : 0.158) * c)
  })
  const cushion = ring(18, (a) => {
    const c = Math.cos(a),
      s = Math.sin(a)
    return at(0.0325 * Math.sign(c) * Math.abs(c) ** 0.8, 0.0098 * Math.sign(s) * Math.abs(s) ** 0.7)
  })
  sweep(p, plastic, seat, cushion, Y, {
    taper: (d, length) => {
      const end = Math.min(d, length - d) / 0.014
      return end < 1 ? 0.45 + 0.55 * Math.sqrt(1 - (1 - end) ** 2) : 1
    },
  })
  for (const s of [-1, 1]) {
    eased(p, plastic, 0.07 * s, 0.412, 0.121, 0.032, 0.026, 0.044, 0.006)
    eased(p, plastic, 0.105 * s, 0.4037, -0.2, 0.014, 0.009, 0.026, 0.003)
  }

  const z = 0.222,
    face = 0.346
  const stack = pairs([
    0, 0, 0.034, 0, 0.034, 0.005, 0.0275, 0.0095, 0.0265, 0.031, 0.0193, 0.0345, 0.0193, 0.334, 0.0238, 0.336,
    0.0238, 0.361, 0.0205, 0.365, 0.0205, 0.394, 0.0275, 0.398, 0.0275, 0.424, 0.0225, 0.428, 0.0235, 0.44,
    0.035, 0.451, 0.0375, 0.462, 0.0375, 0.488, 0.0335, 0.492, 0.0335, 0.499, 0.0362, 0.502, 0.0362, 0.524,
    0.0315, 0.5345, 0.012, 0.5395, 0, 0.54,
  ])
  turn(p, chrome, 0, 0.3985, z, stack, 28, 0.002)
  const axis = 0.869
  const nut = pairs([0.0205, 0.03, 0.0205, 0.046, 0.0165, 0.05, 0.0125, 0.058, 0, 0.06])
  aim(turn(p, chrome, 0, axis, z, nut, 20), 1, 0, 0)
  rail(
    p,
    chrome,
    [
      [0.055, axis, z],
      [0.09, axis - 0.001, z],
      [0.139, axis - 0.012, z],
    ],
    0.0068,
    0.02,
    Z,
    {
      step: 0.007,
      sides: 12,
      taper: (d, length) =>
        d > length - 0.007 ? Math.sqrt(1 - ((d - length + 0.007) / 0.0076) ** 2) : 0.78 + (0.42 * d) / length,
    },
  )
  const stop = -0.128
  aim(
    turn(
      p,
      chrome,
      0,
      axis,
      z,
      pairs([0.0165, 0.03, 0.0165, 0.052, 0.0235, 0.054, 0.0235, 0.075, 0.0165, 0.078, 0.0165, 0.12]),
      22,
    ),
    -1,
    0,
    0,
  )
  const valve = pairs([
    0, -0.034, 0.017, -0.032, 0.0235, -0.024, 0.0245, 0.021, 0.0205, 0.025, 0.0205, 0.03, 0.0225, 0.032,
    0.0215, 0.043, 0.012, 0.0475, 0, 0.048,
  ])
  turn(p, chrome, stop, axis, z, valve, 24, 0.003)
  aim(
    turn(
      p,
      chrome,
      stop,
      axis,
      z,
      pairs([0.0165, 0.02, 0.0165, 0.03, 0.0225, 0.032, 0.0225, 0.05, 0.0155, 0.053, 0.0155, 0.124]),
      22,
    ),
    0,
    0,
    1,
  )
  aim(
    turn(p, chrome, stop, axis, face, pairs([0.0365, 0, 0.035, 0.004, 0.022, 0.0125, 0.0155, 0.0135]), 26),
    0,
    0,
    -1,
  )
  grabBar(p, -0.352, 0.216, 0.795, face)
}

export function paperHolder(p) {
  for (const z of [-0.069, 0.069]) {
    aim(
      turn(
        p,
        chrome,
        0,
        0,
        z,
        pairs([
          0.0195, 0, 0.0195, 0.003, 0.0135, 0.0075, 0.0075, 0.011, 0.0068, 0.07, 0.0098, 0.075, 0.0108, 0.083,
          0.0085, 0.091, 0, 0.0935,
        ]),
        18,
      ),
      -1,
      0,
      0,
    )
  }
  aim(cylinder(p, chrome, -0.083, 0, 0, 0.0062, 0.13, 12), 0, 0, 1)
  const roll = pairs([
    0.0205, -0.052, 0.0525, -0.052, 0.0538, -0.0505, 0.0538, 0.0505, 0.0525, 0.052, 0.0205, 0.052, 0.0205,
    0.05, 0.0195, 0.05, 0.0195, -0.05, 0.0205, -0.052,
  ])
  aim(turn(p, paper, -0.083, -0.0135, 0, roll, 36, 0.0006), 0, 0, 1)
  const tail = pairs([-0.137, -0.012, -0.1374, -0.045, -0.1358, -0.085, -0.1335, -0.112])
  const sheet = fillet(tail, 0.02).map((q) =>
    [-0.0515, -0.025, 0.004, 0.03, 0.0515].map((z) =>
      at(q.x + 0.0012 * Math.sin(50 * z - 30 * q.y), q.y + 0.03 * z * (q.y < -0.1), z),
    ),
  )
  const back = sheet.map((row) => row.map((q) => q.clone().add(at(0.0006, 0, 0))))
  mesh(p, skin(sheet), paper, 0, 0, 0)
  mesh(p, skin(back.reverse()), paper, 0, 0, 0)
}

export function towelBar(p, w) {
  for (const s of [-1, 1]) {
    eased(p, chrome, (s * w) / 2, 0, 0.004, 0.05, 0.05, 0.008, 0.0026)
    eased(p, chrome, (s * w) / 2, 0, 0.037, 0.024, 0.024, 0.062, 0.003)
  }
  const bar = eased(p, chrome, 0, 0, 0.055, w - 0.02, 0.0165, 0.0165, 0.002)
  bar.name = 'Towel bar'
  hangingTowel(group(p, -0.028, 0, 0.055), 0.285, 0.505, 0.44)
}

export function robeHook(p, x, y, z, angle) {
  const hook = group(p, x, y, z, angle)
  eased(hook, chrome, 0, 0, 0.004, 0.044, 0.05, 0.008, 0.003)
  for (const s of [-1, 1])
    rail(
      hook,
      chrome,
      [
        [0.004 * s, 0.002, 0.006],
        [0.008 * s, -0.012, 0.031],
        [0.013 * s, 0.012, 0.041],
      ],
      0.0048,
      0.014,
      X,
      { sides: 8 },
    )
}
