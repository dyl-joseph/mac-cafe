import * as T from 'three'
import { easedBox, group, mat, mesh } from '../kit.js'
import { footprint } from '../contact.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { titles, region, sequence, keys } from './stationery.js'
import { worktop } from './furniture.js'
import { at as V } from './forms.js'
import { build, surfaceGrid, turned, rod, cord, webbing } from './props.js'
const { PI, abs, cos, exp, max, min, sin, sqrt } = Math
const panel = -0.2862

function hardback(p, name, { thickness: t, height: h, depth: d }, zone) {
  const half = t / 2,
    board = 0.0026,
    square = 0.003,
    round = min(0.0065, t * 0.15)
  const back = d / 2 - round
  const outline = [
    [-half, -d / 2, 0],
    [-half, 0, 0.5],
    [-half, back - 0.012, 0.86],
    [-half + 0.0017, back - 0.0065, 0.94],
    [-half, back - 0.001, 1],
  ]
  for (let i = 1; i < 8; i++) {
    const k = i / 4 - 1
    outline.push([half * k, back + round * (1 - k * k), 1 + i / 8])
  }
  for (const [x, z, v] of outline.slice(0, 5).reverse()) outline.push([-x, z, 3 - v])
  const last = outline.length - 1
  const inner = ([x, z, v]) => [x * (1 - board / half), v >= 1 && v <= 2 ? z - board : z, v]
  const loop = [...outline, ...outline.map(inner).reverse(), outline[0]]
  const place = region(name)
  const ink = (y, v) =>
    place(
      1 - y / h,
      v < 1 ? v * zone[0] : v > 2 ? 1 - (3 - v) * (1 - zone[1]) : T.MathUtils.lerp(...zone, v - 1),
    )
  const pick = (list, u) => list[Math.round(u * (list.length - 1))]
  const parts = [
    surfaceGrid(
      loop.length - 1,
      3,
      (u, v) => {
        const [x, z] = pick(loop, u)
        return [x, v * h, z]
      },
      (u, v) => ink(v * h, pick(loop, u)[2]),
    ),
  ]
  for (const y of [0, h])
    parts.push(
      surfaceGrid(
        last,
        1,
        (u, v) => {
          const edge = pick(outline, u)
          const [x, z] = v === (y ? 1 : 0) ? inner(edge) : edge
          return [x, y, z]
        },
        (u) => ink(y, pick(outline, u)[2]),
      ),
    )
  const leaf = half - board
  const fore = (k) => -d / 2 + 0.0035 + round * 0.75 * (1 - k * k)
  const rim = region('pages')
  parts.push(
    surfaceGrid(
      6,
      3,
      (u, v) => [leaf * (1 - 2 * u), square + v * (h - 2 * square), fore(1 - 2 * u)],
      (u, v) => rim(v, u),
    ),
  )
  for (const s of [0, 1])
    parts.push(
      surfaceGrid(
        6,
        1,
        (u, v) => {
          const k = (2 * u - 1) * (s ? 1 : -1)
          return [leaf * k, s ? h - square : square, T.MathUtils.lerp(back - 0.002, fore(k), v)]
        },
        (u, v) => rim(v, u),
      ),
    )
  const book = group(p, 0, 0, 0)
  build(book, mergeGeometries(parts), 'matte')
  for (const y of [square, h - square])
    rod(book, 'matte', 'linen', [-leaf, y, back - 0.0015], [leaf, y, back - 0.0015], 0.0021, 6)
  return book
}

function textbook(p, name) {
  const spec = titles[name]
  const half = (spec.thickness * 681) / spec.height / 158 / 2
  return hardback(p, name, spec, [0.5 - half, 0.5 + half])
}

function shelve(p, names, edge, direction, tilt) {
  const random = sequence(names.length * 71 + 5)
  let x = edge,
    neighbor = 0
  for (const [i, name] of names.entries()) {
    const { thickness: t, height: h, depth: d } = titles[name]
    const book = textbook(p, name)
    const z = -0.047 - d / 2 + (random() - 0.5) * 0.011
    if (i === names.length - 1 && tilt) {
      x += direction * (h * cos(tilt) < neighbor ? h * sin(tilt) : neighbor * Math.tan(tilt))
      book.rotation.z = direction * tilt
      book.position.set(x + (direction * t * cos(tilt)) / 2, (t / 2) * sin(tilt), z)
      footprint(p, x, 0, z, 0.008, d, 0.002)
      x += direction * t
    } else {
      book.rotation.y = (random() - 0.5) * 0.014
      book.position.set(x + (direction * t) / 2, 0, z)
      footprint(p, x + (direction * t) / 2, 0, z, t, d, 0.002)
      x += direction * (t + 0.0007)
    }
    neighbor = h
  }
  return x
}

function pinned(p, name, x, y, w, h, angle, curl = 0.003) {
  const page = group(p, x, y, panel)
  page.rotation.z = angle
  build(
    page,
    surfaceGrid(
      6,
      5,
      (u, v) => [
        (u - 0.5) * w,
        (v - 0.5) * h,
        0.0006 + curl * (1 - v) ** 2.4 * (0.45 + 0.55 * (2 * u - 1) ** 2) + curl * 0.1 * sin(u * 5),
      ],
      region(name),
    ),
    'matte',
  )
  return page
}

function tape(page, x, y, angle) {
  const strip = surfaceGrid(4, 1, (u, v) => [
    (u - 0.5) * 0.034,
    (v - 0.5) * 0.015 + 0.0005 * sin(u * 31 * (v + 1)),
    0.00135 + 0.0003 * sin(u * PI),
  ])
  build(page, strip, 'matte', 'tape', x, y).rotation.z = angle
}

function leftWall(p) {
  const page = pinned(p, 'month', -0.022, 0.263, 0.432, 0.279, -0.009, 0.007)
  for (const x of [-1, 1]) for (const y of [-1, 1]) tape(page, x * 0.207, y * 0.133, x * y * 0.7 + 0.05 * x)
  pinned(p, 'lab', 0.273, 0.348, 0.074, 0.074, 0.035, 0.009)
  pinned(p, 'office', 0.371, 0.329, 0.074, 0.074, -0.052, 0.006)
  pinned(p, 'laundry', 0.286, 0.241, 0.074, 0.074, -0.02, 0.012)
}

function windowWall(p) {
  const page = group(p, -0.214, 0.242, panel)
  page.rotation.z = 0.007
  const width = 0.216,
    height = 0.335,
    fold = 0.55
  const place = region('wall')
  for (const [from, to, curl] of [
    [0, fold - 0.012, 0.008],
    [fold + 0.012, 1, 0.0015],
  ])
    build(
      page,
      surfaceGrid(
        6,
        4,
        (u, v) => [
          (u - 0.5) * width,
          (T.MathUtils.lerp(from, to, v) - 0.5) * height,
          0.0014 + curl * (1 - v) ** 2 * (0.6 + 0.4 * (2 * u - 1) ** 2),
        ],
        (u, v) => place(u, T.MathUtils.lerp(from, to, v)),
      ),
      'matte',
    )
  for (let i = 0; i < 17; i++) {
    const x = (i - 8) * 0.0121
    const ring = new T.TorusGeometry(0.0053, 0.0006, 4, 12, PI * 1.25)
    const part = build(page, ring, 'steel', null, x, (fold - 0.5) * height, 0.0022)
    part.rotation.set(0, PI / 2, 0)
    part.rotation.z = -PI * 0.625 + PI
  }
  build(page, easedBox(0.017, 0.031, 0.004, 0.0018), 'satin', 'white', 0, height / 2 + 0.004, 0.0026)
  cord(
    page,
    'steel',
    null,
    [
      [0, height / 2 + 0.004, 0.004],
      [0, height / 2 - 0.001, 0.011],
      [0, height / 2 + 0.003, 0.013],
    ],
    0.0012,
    8,
  )
  const schedule = pinned(p, 'timetable', 0.032, 0.333, 0.166, 0.116, 0.014, 0.003)
  tape(schedule, -0.08, 0.055, 0.75)
  tape(schedule, 0.081, 0.054, -0.68)
  const leaf = pinned(p, 'leaf', 0.196, 0.309, 0.093, 0.13, -0.038, 0.004)
  tape(leaf, 0.002, 0.065, 0.06)
  pinned(p, 'library', 0.012, 0.208, 0.074, 0.074, 0.043, 0.01)
}

function readingLamp(p) {
  const lamp = group(p, -0.471, 0, -0.1)
  footprint(lamp, 0, 0, 0, 0.15)
  build(
    lamp,
    turned([0, 0, 73, 0, 75, 2, 75, 13, 73, 17, 66, 19, 22, 22, 13, 26, 11, 32, 0, 33], 40),
    'enamel',
  )
  const arm = group(lamp, 0, 0, 0, -0.72)
  const joints = [
    [0, 0.044],
    [-0.066, 0.262],
    [0.122, 0.372],
  ]
  for (const z of [-0.0085, 0.0085])
    build(arm, easedBox(0.024, 0.036, 0.0032, 0.0012), 'enamel', null, 0, 0.043, z)
  for (const [i, [x, y]] of joints.entries()) {
    const r = i === 1 ? 0.0155 : 0.012
    rod(arm, 'enamel', null, [x, y, -0.0075], [x, y, 0.0075], r, 24)
    rod(arm, 'steel', null, [x, y, -0.0135], [x, y, 0.0135], 0.0038, 12)
    rod(arm, 'enamel', null, [x, y, 0.0125], [x, y, 0.0215], 0.0085, 12, 0.0072)
  }
  for (let i = 0; i < 2; i++) {
    const [ax, ay] = joints[i],
      [bx, by] = joints[i + 1]
    const length = Math.hypot(bx - ax, by - ay),
      nx = (ay - by) / length,
      ny = (bx - ax) / length
    for (const s of [-0.0085, 0.0085])
      rod(arm, 'enamel', null, [ax + nx * s, ay + ny * s, 0], [bx + nx * s, by + ny * s, 0], 0.0031, 10)
    const coil = Array.from({ length: 105 }, (_, n) => {
      const turn = (n / 104) * 13 * 2 * PI,
        t = 0.12 + (0.36 * n) / 104
      const r = 0.0042 * cos(turn)
      return V(
        T.MathUtils.lerp(ax, bx, t) + nx * r,
        T.MathUtils.lerp(ay, by, t) + ny * r,
        0.0072 + 0.0042 * sin(turn),
      )
    })
    build(arm, new T.TubeGeometry(new T.CatmullRomCurve3(coil), 156, 0.0008, 4), 'steel')
    const end = 0.8
    rod(
      arm,
      'steel',
      null,
      coil.at(-1).toArray(),
      [T.MathUtils.lerp(ax, bx, end), T.MathUtils.lerp(ay, by, end), 0.0045],
      0.0008,
      5,
    )
  }
  const head = group(arm, joints[2][0], joints[2][1], 0)
  head.rotation.z = 0.41
  build(head, easedBox(0.013, 0.03, 0.011, 0.002), 'enamel', null, 0.002, -0.012, 0)
  const shade = group(head, 0.004, -0.024, 0)
  build(
    shade,
    turned(
      [
        68, -103, 70.5, -105, 71.5, -103, 70, -98, 57, -68, 40, -39, 29, -25, 23, -19, 21.5, -13, 21.5, 1,
        19, 5, 12, 7, 0, 7,
      ],
      44,
    ),
    'enamel',
  )
  build(shade, turned([0, -26, 26, -27, 38, -41, 55, -69, 68, -98, 68, -103], 40), 'satin', 'white')
  rod(shade, 'satin', 'charcoal', [0, -0.025, 0], [0, -0.043, 0], 0.0135, 18)
  const bulb = mat(0xffefcc, 0.4, 0, { emissive: 0xffdb9e, emissiveIntensity: 3.2 })
  mesh(shade, new T.SphereGeometry(0.0225, 20, 12), bulb, 0, -0.063, 0).userData.lampArea = 0.023
  rod(shade, 'steel', null, [0, 0.006, 0], [0, 0.0145, 0], 0.0027, 10)
  cord(
    arm,
    'enamel',
    null,
    [
      0.108, 0.379, -0.007, 0.05, 0.326, -0.012, -0.047, 0.276, -0.012, -0.079, 0.251, -0.012, -0.051, 0.18,
      -0.01, -0.016, 0.085, -0.01, -0.017, 0.031, -0.008, -0.013, 0.021, -0.004,
    ],
    0.0018,
    34,
    5,
  )
  cord(
    lamp,
    'enamel',
    null,
    [
      -0.02, 0.0075, -0.069, -0.024, 0.0045, -0.086, -0.004, 0.0026, -0.112, -0.012, 0.0026, -0.138, -0.037,
      0.0052, -0.147, -0.041, 0.0025, -0.151,
    ],
    0.0024,
    28,
  )
  build(lamp, turned([0, 0.4, 22, 0.4, 22, 1.7, 20, 2.6, 0, 2.6], 24), 'enamel', null, -0.044, 0, -0.153)
}

function pencil(p, color, sharpened, length = 0.165) {
  const wooden = length - 0.017
  const body = new T.CylinderGeometry(0.0037, 0.0037, wooden, 6).toNonIndexed()
  body.computeVertexNormals()
  build(p, body, 'satin', color, 0, wooden / 2, 0)
  if (sharpened) {
    rod(p, 'matte', 'wood', [0, wooden, 0], [0, length - 0.004, 0], 0.0036, 10, 0.0011)
    rod(p, 'satin', 'lead', [0, length - 0.004, 0], [0, length, 0], 0.0011, 8, 0.0003)
  } else {
    rod(p, 'steel', null, [0, wooden, 0], [0, wooden + 0.01, 0], 0.0038, 12)
    rod(p, 'matte', 'rubber', [0, wooden + 0.01, 0], [0, length, 0], 0.0035, 12, 0.0031)
  }
}

function pen(p, color, length = 0.146) {
  build(
    p,
    turned(
      [
        [0, 0],
        [1, 0],
        [1.4, 5],
        [4, 16],
        [4.6, 40],
        [4.6, length * 1000 - 13],
        [3.9, length * 1000 - 10],
        [2.2, length * 1000 - 9],
        [2.2, length * 1000 - 1],
        [0, length * 1000],
      ],
      14,
    ),
    'satin',
    color,
  )
  build(p, easedBox(0.0026, 0.036, 0.0012, 0.0005), 'steel', null, 0, length - 0.03, 0.0062)
  rod(p, 'steel', null, [0, length - 0.0155, 0], [0, length - 0.0125, 0], 0.0048, 14)
}

function holder(p, left) {
  const cup = group(p, 0.435, 0, -0.138)
  footprint(cup, 0, 0, 0, 0.078)
  const profile = left
    ? [0, 0, 35, 0, 37, 2, 39, 9, 42, 50, 43, 108, 42, 111, 40, 111, 39, 108, 38, 50, 35, 9, 0, 7]
    : [
        0, 0, 36, 0, 40, 3, 44, 14, 45, 38, 42, 73, 39.5, 95, 40.5, 101, 39, 103, 37, 101, 36.5, 94, 39, 72,
        41, 38, 38, 9, 0, 7,
      ]
  build(cup, turned(profile, 36), 'satin', left ? 'brick' : 'teal')
  if (left)
    build(
      cup,
      turned(
        [
          [37.3, 1],
          [39.4, 9],
          [40.2, 18],
          [39.8, 18.5],
        ],
        36,
      ),
      'matte',
      'linen',
    )
  const stand = (angle, reach, fill) => {
    const tool = group(cup, 0, 0, 0)
    const from = V(-0.02 * cos(angle), 0.0085, -0.02 * sin(angle))
    const to = V(reach * cos(angle), left ? 0.111 : 0.1, reach * sin(angle))
    tool.position.copy(from)
    tool.quaternion.setFromUnitVectors(V(0, 1, 0), to.sub(from).normalize())
    fill(tool)
  }
  const tools = left
    ? [
        [0.4, 0.033, (g) => pencil(g, 'yellow', true, 0.176)],
        [1.9, 0.033, (g) => pencil(g, 'yellow', false, 0.151)],
        [3.2, 0.033, (g) => pen(g, 'navy', 0.15)],
        [4.5, 0.031, (g) => pen(g, 'black', 0.143)],
        [5.6, 0.028, (g) => build(g, easedBox(0.027, 0.186, 0.0017, 0.0006), 'steel', null, 0, 0.0945, 0)],
      ]
    : [
        [0.2, 0.031, (g) => pencil(g, 'sage', false, 0.169)],
        [1.4, 0.031, (g) => pen(g, 'brick', 0.147)],
        [2.6, 0.031, (g) => pencil(g, 'navy', true, 0.158)],
        [3.7, 0.031, (g) => pencil(g, 'linen', true, 0.142)],
        [
          5,
          0.021,
          (g) => {
            build(g, easedBox(0.012, 0.11, 0.002, 0.0006), 'steel', null, 0, 0.055, 0)
            for (const s of [-1, 1]) {
              const loop = new T.TorusGeometry(0.0125, 0.0031, 7, 22)
              loop.scale(0.86, 1.32, 1)
              build(g, loop, 'satin', 'black', s * 0.0128, 0.133, s * 0.0011).rotation.z = -s * 0.24
              rod(g, 'satin', 'black', [s * 0.003, 0.101, 0], [s * 0.0065, 0.121, 0], 0.0044, 8, 0.0034)
            }
          },
        ],
      ]
  for (const tool of tools) stand(...tool)
}

function openNotebook(p) {
  const book = group(p, -0.038, 0, 0.116, -0.08)
  const w = 0.372,
    d = 0.248
  footprint(book, 0, 0, 0, w, d, 0.004)
  build(book, easedBox(w + 0.007, 0.0024, d + 0.007, 0.0011), 'matte', 'charcoal', 0, 0.0013, 0)
  const top = (s, v) => {
    const a = abs(s),
      stack = s < 0 ? 0.0062 : 0.0105
    const curl = s < 0 ? 0.0065 * max(0, (a - 0.72) / 0.28) ** 2 * max(0, 1 - v * 2.6) : 0
    return 0.0024 + stack * (1 - 0.72 * exp(-19 * a)) + 0.0085 * sqrt(a) * (1 - a) ** 1.5 + curl
  }
  const spread = (u) => {
    const s = 2 * u - 1
    return Math.sign(s) * abs(s) ** 1.45
  }
  const across = (s) => (s * w) / 2
  const page = region('homework'),
    edge = region('pages')
  const parts = [
    surfaceGrid(
      28,
      6,
      (u, v) => [across(spread(u)), top(spread(u), v), (0.5 - v) * d],
      (u, v) => page(0.5 + spread(u) / 2, v),
    ),
  ]
  for (const s of [-1, 1])
    parts.push(
      surfaceGrid(
        6,
        1,
        (u, v) => {
          const near = s > 0 ? u : 1 - u
          return [
            across(s) - s * 0.0014 * (1 - v),
            T.MathUtils.lerp(0.0025, top(s, near), v),
            (0.5 - near) * d,
          ]
        },
        (u, v) => edge(u, v * 0.4),
      ),
    )
  for (const end of [0, 1])
    parts.push(
      surfaceGrid(
        20,
        1,
        (u, v) => {
          const s = spread(end ? 1 - u : u)
          return [across(s), T.MathUtils.lerp(0.0025, top(s, end), v), (0.5 - end) * d]
        },
        (u, v) => edge(u, v * 0.4),
      ),
    )
  build(book, mergeGeometries(parts), 'matte')
  const marker = surfaceGrid(3, 10, (u, v) => {
    const z = 0.108 + v * 0.045
    return [
      0.003 + (u - 0.5) * 0.005 + 0.008 * v * v,
      z < 0.124 ? top(0.02, 0) + 0.0012 : max(0.0009, 0.0062 - (z - 0.124) * 0.4),
      z,
    ]
  })
  build(book, marker, 'matte', 'brick')
  const tool = group(book, 0.173, 0.0174, -0.047)
  pencil(tool, 'yellow', true, 0.158)
  tool.rotation.set(0, PI / 2 - 0.09, PI / 2, 'YXZ')
}

function calculator(p) {
  const w = 0.0805,
    d = 0.169,
    h = 0.0125
  const p0 = group(p, 0.257, 0, 0.146, -0.13)
  footprint(p0, 0, 0, 0, w, d, 0.006)
  build(p0, easedBox(w, h, d, 0.0042), 'satin', 'charcoal', 0, h / 2, 0)
  const face = region('calculator')
  const flat = (x, y, lift) => [(x - 0.5) * (w - 0.0088), h + lift, (y - 0.5) * (d - 0.0088)]
  const plate = surfaceGrid(
    2,
    3,
    (u, v) => flat(u, 1 - v, 0.0002),
    (u, v) => face(u, v),
  )
  const parts = [plate]
  for (const [x, y, a, b] of keys) {
    const tall = b > 0.05 ? 0.0021 : 0.0015
    const ring = (lift, inset, u) => {
      const corner = [
        [x + inset, y + b - inset * 0.48],
        [x + a - inset, y + b - inset * 0.48],
        [x + a - inset, y + inset * 0.48],
        [x + inset, y + inset * 0.48],
      ][Math.round(u * 4) % 4]
      return [corner, flat(...corner, lift)]
    }
    parts.push(
      surfaceGrid(
        4,
        1,
        (u, v) => ring(0.0001 + v * tall, v * 0.009, u)[1],
        (u, v) => {
          const [[s, t]] = ring(0, v * 0.009, u)
          return face(s, 1 - t)
        },
      ),
      surfaceGrid(
        1,
        1,
        (u, v) => flat(x + 0.009 + u * (a - 0.018), y + b - 0.0043 - v * (b - 0.0086), 0.0001 + tall),
        (u, v) => face(x + 0.009 + u * (a - 0.018), 1 - (y + b - 0.0043 - v * (b - 0.0086))),
      ),
    )
  }
  build(p0, mergeGeometries(parts), 'satin')
}

function closedNotebook(p) {
  const book = group(p, -0.188, 0, 0.116, 0.14)
  const size = { thickness: 0.018, height: 0.21, depth: 0.148 }
  footprint(book, 0, 0, 0, size.depth, size.height, 0.004)
  const turn = group(book, 0, size.thickness / 2, 0, -PI / 2)
  const cover = hardback(turn, 'journal', size, [19 / 454, 69 / 454])
  cover.rotation.z = PI / 2
  cover.position.x = size.height / 2
  webbing(
    book,
    'matte',
    'black',
    [
      0.055, 0.0004, -0.106, 0.055, 0.009, -0.1068, 0.055, 0.0184, -0.1045, 0.055, 0.0187, 0, 0.055, 0.0184,
      0.1045, 0.055, 0.009, 0.1068, 0.055, 0.0004, 0.106,
    ],
    0.006,
    0.0009,
    [1, 0, 0],
    24,
  )
  const tool = group(book, -0.052, 0.0232, 0.064)
  pen(tool, 'black')
  tool.rotation.set(0, 0.86, -PI / 2, 'YXZ')

  const deck = group(p, 0.076, 0, 0.142, -0.2)
  footprint(deck, 0, 0, 0, 0.127, 0.08, 0.002)
  const face = region('card')
  for (let i = 0; i < 4; i++) {
    const card = group(
      deck,
      0.0013 * sin(i * 5),
      0.0012 + i * 0.0024,
      0.0016 * cos(i * 3),
      0.02 * sin(i * 4),
    )
    if (i === 3) card.rotation.y = 0.13
    build(card, easedBox(0.127, 0.0022, 0.0765, 0.0004), 'matte', 'paper')
    if (i === 3)
      build(
        card,
        surfaceGrid(2, 1, (u, v) => [(u - 0.5) * 0.126, 0.0013, (0.5 - v) * 0.0755], face),
        'matte',
      )
  }
}

function wastebasket(desk, left) {
  const bin = group(desk, -0.415, 0, -0.102)
  bin.name = 'Wastebasket'
  footprint(bin, 0, 0, 0, 0.184)
  build(
    bin,
    turned(
      [
        0, 4, 84, 4, 87, 0, 91, 1, 93, 6, 113, 299, 118, 303, 120, 309, 118, 315, 113, 316, 110, 312, 90,
        14, 0, 11,
      ],
      32,
    ),
    'satin',
    'charcoal',
  )
  const random = sequence(left ? 19 : 83)
  const waste = left
    ? [
        [-0.03, 0.055, 0.02, 0.044],
        [0.038, 0.051, -0.017, 0.039],
        [0.004, 0.115, 0.01, 0.042],
      ]
    : [[0.018, 0.049, 0.016, 0.038]]
  for (const [x, y, z, r] of waste) {
    const phase = random() * 9
    const ball = surfaceGrid(14, 9, (u, v) => {
      const a = u * 2 * PI,
        b = (v - 0.5) * PI
      const n = [cos(b) * sin(a), sin(b), cos(b) * cos(a)]
      const crease =
        0.83 +
        0.16 * abs(sin(5 * n[0] + 7 * n[1] + phase)) +
        0.14 * abs(sin(8 * n[2] - 5 * n[0] + 2 * phase)) -
        0.1 * abs(sin(9 * n[1] + 6 * n[2]))
      return n.map((k) => k * r * crease)
    })
    build(bin, ball, 'matte', 'white', x, y, z)
  }
}

function flowers(p, x, z) {
  const vase = group(p, x, 0, z)
  vase.name = 'Flowers'
  footprint(vase, 0, 0, 0, 0.054)
  build(
    vase,
    turned(
      [
        0, 0, 24, 0, 28, 3, 31, 14, 32, 30, 27, 54, 15, 76, 12, 91, 13.5, 106, 16, 111, 14.8, 112, 12, 106,
        10.5, 91, 13.5, 76, 25, 54, 29.5, 30, 28, 15, 22, 7, 0, 6,
      ],
      36,
    ),
    'glass',
  )
  build(vase, turned([0, 7, 22, 7.5, 27.5, 15, 29, 30, 24.5, 54, 20, 62, 0, 61.5], 28), 'glass')
  const random = sequence(727)
  const petals = []
  for (let i = 0; i < 5; i++) {
    const petal = surfaceGrid(4, 4, (u, v) => {
      const width = 0.0068 * sin(PI * (0.1 + 0.8 * v)) ** 0.7
      const out = 0.0016 + 0.0118 * v
      return [
        (u - 0.5) * 2 * width,
        0.0045 * v * v + 0.0018 * (2 * u - 1) ** 2 * v - 0.0016 * max(0, v - 0.75) * 4,
        out,
      ]
    })
    petals.push(petal.rotateY((i * 2 * PI) / 5))
  }
  const blossom = mergeGeometries(petals)
  const heart = new T.SphereGeometry(0.0027, 9, 6)
  const blade = surfaceGrid(4, 8, (u, v) => [
    (u - 0.5) * 0.013 * sin(PI * min(1, 0.06 + v)) ** 0.8,
    0.046 * v - 0.012 * v * v,
    0.021 * v * v + 0.0022 * abs(2 * u - 1),
  ])
  function bloom(at, direction, scale) {
    const flower = group(vase, ...at)
    flower.quaternion.setFromUnitVectors(V(0, 1, 0), direction.normalize())
    flower.scale.setScalar(scale)
    build(flower, blossom, 'matte', 'petal')
    build(flower, heart, 'matte', 'pollen', 0, 0.0017, 0)
  }
  for (let i = 0; i < 8; i++) {
    const a = i * 2.4 + random() * 0.5
    const spread = 0.018 + 0.058 * sqrt((i + 0.3) / 8)
    const height = 0.232 - 0.055 * (i / 8) + random() * 0.022
    const cx = cos(a),
      cz = sin(a)
    const path = [
      [-cx * 0.015, 0.013, -cz * 0.015],
      [-cx * 0.002, 0.07, -cz * 0.002],
      [cx * 0.006, 0.108, cz * 0.006],
      [cx * spread * 0.45, 0.165, cz * spread * 0.45],
      [cx * spread, height, cz * spread],
    ]
    cord(vase, 'matte', 'stem', path, 0.00115, 14, 5)
    bloom(path[4], V(cx * 0.7, 1, cz * 0.7), 0.95 + random() * 0.35)
    const turn = a + (i % 2 ? 0.9 : -0.9)
    const from = V(...path[3])
    const tip = from.clone().add(V(cos(turn) * 0.027, 0.034 + random() * 0.014, sin(turn) * 0.027))
    const middle = from
      .clone()
      .lerp(tip, 0.5)
      .add(V(0, 0.005, 0))
    cord(vase, 'matte', 'stem', [path[3], middle.toArray(), tip.toArray()], 0.0008, 6, 4)
    if (i % 3 === 2)
      build(vase, new T.SphereGeometry(0.0037, 8, 6), 'matte', 'petal', ...tip).scale.y = 1.35
    else bloom(tip.toArray(), V(cos(turn) * 0.8, 1, sin(turn) * 0.8), 0.7 + random() * 0.2)
    if (i < 6) {
      const leaf = build(
        vase,
        blade,
        'matte',
        'stem',
        cx * spread * 0.23,
        0.133 + 0.004 * i,
        cz * spread * 0.23,
      )
      leaf.rotation.y = PI / 2 - turn + PI * 0.7
      leaf.scale.setScalar(0.85 + random() * 0.35)
    }
  }
}

function backpack(p, x, z) {
  const pack = group(p, x, 0, z, 0.07)
  pack.name = 'Backpack'
  const H = 0.425,
    power = 2.9
  const wide = (y) => {
    const crown = max(0, (y - 0.24) / (H - 0.24))
    const foot = max(0, 1 - y / 0.045)
    return (
      0.129 * max(0, 1 - crown ** 2.7) ** 0.45 * (1 - 0.11 * foot * foot) * (1 + 0.035 * sin(y * 13 + 0.4))
    )
  }
  const deep = (y) => {
    const crown = max(0, (y - 0.1) / (H - 0.1))
    const foot = max(0, 1 - y / 0.045)
    return 0.071 * max(0, 1 - crown ** 2.5) ** 0.52 * (1 - 0.13 * foot * foot)
  }
  const lean = (y) => 0.032 - 0.165 * y
  const crumple = (x, y) =>
    0.0021 * sin(47 * y + 31 * x + 2 * sin(17 * x)) +
    0.0017 * sin(71 * x - 39 * y) +
    0.0028 * sin(24 * y - 13 * x + 1.1) * (1 - y / H)
  const soft = (v) => Math.sign(v) * abs(v) ** (2 / power)
  const front = (x, y) =>
    lean(y) +
    deep(y) * max(0, 1 - min(1, abs(x) / max(0.001, wide(y))) ** power) ** (1 / power) +
    crumple(x, y)
  build(
    pack,
    surfaceGrid(
      60,
      36,
      (u, v) => {
        const a = u * 2 * PI - PI
        const y = H * sin(v * PI * 0.5) ** 1.12
        const s = soft(sin(a)),
          c = soft(cos(a))
        const x = wide(y) * s
        const fold = crumple(x + 0.1 * c, y) * min(1, wide(y) / 0.05)
        return [x + fold * s * 0.8, y, lean(y) + deep(y) * c + fold * (c > 0 ? c : c * 0.2)]
      },
      (u, v) => [u * 1.7, v * 0.92],
    ),
    'canvas',
  )
  footprint(pack, 0, 0, lean(0), 0.226, 0.118, 0.045)

  const pocket = (u, v, raise = 0) => {
    const a = 2 * u - 1,
      b = 2 * v - 1
    const x = a * 0.101 * (1 - 0.05 * b),
      y = 0.129 + b * 0.101
    const swell = sqrt(max(0, 1 - a ** 6)) * sqrt(max(0, 1 - b ** 6))
    return [
      x,
      y,
      front(x, y) - 0.003 + swell * (0.034 - 0.011 * b + 0.8 * crumple(x * 1.3, y + 0.2)) + raise,
    ]
  }
  const dense = (t) => {
    const k = 2 * t - 1
    return 0.5 + 0.5 * Math.sign(k) * (1 - (1 - abs(k)) ** 1.7)
  }
  build(
    pack,
    surfaceGrid(
      26,
      20,
      (u, v) => pocket(dense(u), dense(v)),
      (u, v) => [u * 0.55 + 0.2, v * 0.45 + 0.1],
    ),
    'canvas',
  )
  const seam = (depth, from, raise = 0) => {
    const half = Array.from({ length: 16 }, (_, i) => {
      const y = from + (H - 0.0015 - from) * sin((i / 15) * PI * 0.5)
      return [wide(y) * (1 - depth ** power) ** (1 / power) + raise, y, lean(y) + deep(y) * depth]
    })
    return [...half, ...half.map(([x, y, z]) => [-x, y, z]).reverse()].map(([x, y, z]) => [
      x,
      y + (y > H - 0.03 ? raise : 0),
      z + crumple(x, y) * depth,
    ])
  }
  cord(pack, 'matte', 'black', seam(0.2, 0.15), 0.0056, 76, 7)
  cord(pack, 'steel', null, seam(0.2, 0.152, 0.005), 0.0013, 76, 4)
  cord(pack, 'matte', 'charcoal', seam(0.86, 0.02, 0.001), 0.0026, 76, 6)
  const zip = (raise) =>
    Array.from({ length: 21 }, (_, i) =>
      pocket(0.045 + i * 0.0455, 0.83 - 0.05 * abs(i / 10 - 1) ** 4, raise),
    )
  cord(pack, 'matte', 'black', zip(-0.0004), 0.0047, 44, 6)
  cord(pack, 'steel', null, zip(0.0041), 0.0012, 44, 4)
  const pull = ([a, b, c], tilt) => {
    const tab = group(pack, a, b, c)
    tab.rotation.set(0.1, 0, tilt)
    build(tab, easedBox(0.013, 0.008, 0.0062, 0.0018), 'steel')
    cord(
      tab,
      'matte',
      'tan',
      [
        -0.002, 0, 0.003, -0.0035, -0.017, 0.0052, 0, -0.036, 0.0035, 0.0035, -0.017, 0.0052, 0.002, 0,
        0.003,
      ],
      0.0014,
      16,
      5,
    )
  }
  pull(pocket(0.83, 0.83, 0.006), 0.12)
  const top = seam(0.2, 0.15, 0.006)
  pull(top[7], -0.5)
  build(
    pack,
    easedBox(0.034, 0.02, 0.0022, 0.0009),
    'matte',
    'tan',
    0,
    0.283,
    front(0, 0.283) + 0.001,
  ).rotation.x = -0.33
  webbing(
    pack,
    'matte',
    'black',
    [
      [-0.034, H - 0.022, lean(H) - 0.011],
      [-0.033, H + 0.012, lean(H) - 0.009],
      [-0.012, H + 0.033, lean(H) - 0.004],
      [0.016, H + 0.032, lean(H) - 0.004],
      [0.035, H + 0.009, lean(H) - 0.009],
      [0.035, H - 0.022, lean(H) - 0.011],
    ],
    0.02,
    0.0034,
    [0, 0, 1],
  )
  for (const s of [-1, 1]) {
    webbing(
      pack,
      'canvas',
      null,
      [
        [s * 0.062, 0.386, lean(0.386) - 0.026],
        [s * 0.1, 0.34, lean(0.34) - 0.036],
        [s * 0.131, 0.255, lean(0.255) - 0.043],
        [s * 0.139, 0.168, lean(0.168) - 0.043],
      ],
      0.046,
      0.013,
      [0.25 * s, 0, 1],
    )
    webbing(
      pack,
      'matte',
      'black',
      [
        [s * 0.138, 0.176, lean(0.176) - 0.043],
        [s * 0.146, 0.112, lean(0.112) - 0.036],
        [s * (s > 0 ? 0.143 : 0.149), 0.052, lean(0.052) - 0.022],
        [s * 0.117, 0.031, lean(0.031) - 0.018],
      ],
      0.02,
      0.0026,
      [0, 0, 1],
      12,
    )
    build(
      pack,
      easedBox(0.008, 0.022, 0.028, 0.0025),
      'satin',
      'black',
      s * 0.141,
      0.166,
      lean(0.166) - 0.043,
    )
  }
}

export function study(desk, chest, left) {
  const p = group(desk, 0, worktop, 0)
  p.name = 'Study supplies'
  holder(p, left)
  if (left) {
    leftWall(p)
    readingLamp(p)
    openNotebook(p)
    calculator(p)
  } else {
    windowWall(p)
    closedNotebook(p)
  }
  wastebasket(desk, left)

  const books = group(chest, 0, worktop, 0)
  books.name = 'Textbooks'
  if (left) {
    shelve(books, ['physics', 'chemistry', 'calculus', 'algebra', 'discrete'], 0.378, -1, 0.17)
    return
  }
  const end = shelve(books, ['biology', 'genetics', 'statistics', 'literature'], -0.378, 1, 0)
  let y = 0
  for (const [i, name] of ['history', 'prairie'].entries()) {
    const { thickness: t, height: h, depth: d } = titles[name]
    const stack = group(books, end + 0.017 + h / 2 + i * 0.012, y + t / 2, -0.128, i ? -0.09 : 0.025)
    const book = textbook(stack, name)
    book.rotation.z = PI / 2
    book.position.x = h / 2
    if (!i) footprint(stack, 0, -t / 2, 0, h, d, 0.003)
    y += t + 0.0004
  }
  flowers(books, 0.262, -0.105)
  backpack(chest, 0.226, 0.3585)
}
