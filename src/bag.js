import { footprint } from './contact.js'
import * as T from 'three'
import { box, canvas, group, mat, mesh } from './kit.js'

const { cos, sin, PI, exp, max, abs } = Math
const V = (x, y, z) => new T.Vector3(x, y, z)
const signed = (x, p) => Math.sign(x) * abs(x) ** p
const build = (p, m, geometry) => mesh(p, geometry, m, 0, 0, 0)

function cloth() {
  let seed = 4341
  const tex = canvas(512, 512, (c) => {
    const data = c.createImageData(512, 512)
    for (let i = 0; i < 512 * 512; i++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
      const x = i % 512,
        y = i >> 9
      const weave = ((x >> 1) + (y >> 1)) % 2 ? x % 2 : y % 2
      const shade = 154 + (seed / 4294967296) * 77 + weave * 27
      data.data.fill(shade, i * 4, i * 4 + 3)
      data.data[i * 4 + 3] = 255
    }
    c.putImageData(data, 0, 0)
  })
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  return tex
}

// Sewn panels, curved webbing and tubes share the same point functions as their seams.
function panel(p, m, rows, cols, sample, w, h, flip = true) {
  const points = [],
    uv = [],
    indices = []
  for (let j = 0; j <= rows; j++) {
    for (let i = 0; i <= cols; i++) {
      const q = sample(i / cols, j / rows)
      points.push(q.x, q.y, q.z)
      uv.push((i / cols) * w, (j / rows) * h)
      if (i && j) {
        const a = (cols + 1) * j + i,
          b = a - cols - 1
        if (flip) indices.push(b - 1, a, b, b - 1, a - 1, a)
        else indices.push(b - 1, b, a, b - 1, a, a - 1)
      }
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(indices)
  g.computeVertexNormals()
  return build(p, m, g)
}

function tube(p, m, r, n, fn, end = 1, start = 0) {
  const points = Array.from({ length: n + 1 }, (_, i) => fn(start + ((end - start) * i) / n))
  return build(p, m, new T.TubeGeometry(new T.CatmullRomCurve3(points), n, r, 6))
}

function strap(p, m, width, thick, pts, axis) {
  const path = new T.CatmullRomCurve3(pts.map((v) => V(...v)))
  const sample = (a, t) => {
    const d = path.getTangentAt(t)
    const normal = new T.Vector3().crossVectors(axis, d).normalize()
    const lateral = new T.Vector3().crossVectors(d, normal)
    return path
      .getPointAt(t)
      .addScaledVector(lateral, (width / 2) * signed(cos(a * 2 * PI), 0.52))
      .addScaledVector(normal, (thick / 2) * signed(sin(a * 2 * PI), 0.55))
  }
  panel(p, m, 24, 12, sample, width * 9, 1.4)
}

function bottle(scene) {
  const flask = group(scene, -1.685, 0.431, -1.435, -0.55)
  footprint(flask, 0, 0, 0, 0.078)
  const steel = mat(0xbabec0, 0.25, 0.78),
    lid = mat(0x29282a, 0.37),
    seal = mat(0x15161a, 0.65)
  const enamel = mat(0xca6036, 0.4, 0.27)
  function turn(m, rings) {
    build(
      flask,
      m,
      new T.LatheGeometry(
        rings.map(([r, h]) => new T.Vector2(r / 1000, h / 1000)),
        48,
      ),
    )
  }
  turn(steel, [
    [0, 0],
    [37, 0],
    [40, 1],
    [42, 3],
    [42, 8],
    [41, 10],
    [0, 10],
  ])
  turn(enamel, [
    [41, 8],
    [42, 8.6],
    [42, 11],
    [42, 182],
    [41, 187],
    [38, 193],
    [33, 198],
    [31, 202],
    [31, 209],
    [29, 211],
  ])
  turn(steel, [
    [30, 207],
    [31.3, 208],
    [31.5, 217],
    [30, 218],
  ])
  turn(seal, [
    [31, 215],
    [32.5, 215],
    [32.5, 219],
    [31, 219],
  ])
  turn(lid, [
    [31, 218],
    [34, 218],
    [35, 219],
    [35, 226],
    [34, 227],
    [34, 236],
    [35, 237],
    [35, 240],
    [33, 243],
    [29, 244],
    [27, 243],
    [0, 243],
  ])
  turn(seal, [
    [0, 243],
    [21, 243],
    [20, 244],
    [18, 245],
    [0, 245],
  ])
  for (let i = 0; i < 40; i++) {
    const a = (2 * PI * i) / 40
    box(flask, lid, 0.034 * cos(a), 0.232, 0.034 * sin(a), 0.002, 0.009, 0.0027).rotation.y = -a
  }
  strap(
    flask,
    lid,
    0.015,
    0.006,
    [
      [-0.026, 0.236, 0],
      [-0.031, 0.256, 0],
      [-0.026, 0.272, 0],
      [0.001, 0.276, 0],
      [0.026, 0.271, 0],
      [0.029, 0.254, 0],
      [0.024, 0.238, 0],
    ],
    V(0, 0, 1),
  )
  for (const s of [-1, 1]) {
    box(flask, lid, s * 0.028, 0.242, 0, 0.012, 0.013, 0.019, 0.003)
    mesh(flask, new T.CylinderGeometry(0.003, 0.003, 0.002, 16), steel, s * 0.034, 0.242, 0).rotation.z =
      PI / 2
  }
}

// Local +Z is the face of the pack. Its body shears backward against the seat.
export function bag(scene, block) {
  const p = group(scene, -0.685, 0, -2.481, 2.92)
  footprint(p, 0, 0, 0.01, 0.253, 0.159, 0.064)
  block(-0.685, -2.481, 0.373, 0.337)
  bottle(scene)
  const map = cloth()
  const fabric = (color) => mat(color, 0.89, 0, { map, bumpMap: map, bumpScale: 0.00052, userData: { finish: 'fabric' } })
  const indigo = fabric(0x355171),
    blue = fabric(0x486480),
    binding = fabric(0x19283d)
  const black = mat(0x1b1d23, 0.55),
    steel = mat(0x828181, 0.33, 0.74),
    tab = mat(0xca884a, 0.74)
  const hide = fabric(0xb97b4d),
    thread = mat(0xd4c4a3, 0.8)

  // Extra slack in the nylon near the perimeter forms folds that taper toward the middle.
  function shape(a, t, front, raise = 0) {
    const c = cos(a),
      s = sin(a)
    const across = signed(s, 0.71) * (1 - 0.104 * c)
    const height = signed(c, 0.71)
    const radius = (1 - abs(t) ** 4) ** 0.25
    const x = across * radius * (front ? 0.142 : 0.165)
    const y = (front ? 0.153 : 0.221) + height * radius * (front ? 0.106 : 0.221)
    const folds =
      0.0029 * sin(9 * a + 10 * t) + 0.0024 * cos(13 * a - 7 * t) + 0.0013 * cos(24 * a + 14 * t)
    const dent = folds * (1 - 0.37 * abs(t)) + 0.0017 * sin(155 * y + 23 * x)
    const strain = 0.005 * sin(73 * y + 29 * x) + 0.0028 * sin(49 * x - 113 * y + 0.65 * sin(9 * a))
    const z = front ? 0.114 + 0.038 * t : 0.091 * t
    const push = (raise + dent) * radius
    const bottom = front ? 0.042 : 0.001
    return V(
      x + s * push + 0.009 * sin(y * 8) - 0.011 * y,
      max(bottom, y + c * push),
      z - 0.176 * y + (strain * abs(across) * radius ** 2 + 0.42 * dent * radius ** 3) * t,
    )
  }
  for (const front of [false, true]) {
    const f = (a, t, r = 0) => shape(a, t, front, r)
    // Subdivide the broad face more densely than a straight cylindrical side.
    const spread = (v) => {
      const t = abs(v - 0.5) * 2
      return Math.sign(v - 0.5) * (1 - (1 - t) ** 3)
    }
    panel(
      p,
      front ? blue : indigo,
      52,
      104,
      (u, v) => f((u * 2 - 1) * PI, spread(v)),
      front ? 2.3 : 3.8,
      front ? 1.2 : 2.5,
    )
    for (const t of [-0.68, 0.705]) {
      tube(p, binding, 0.0026, 152, (a) => f(a, t, 0.0015), PI, -PI)
    }
    const reach = front ? 1.52 : 1.92
    for (const [t, size, m] of [
      [0.04, 0.012, binding],
      [0.04, 0.004, black],
      [0.04, 0.0018, steel],
    ]) {
      tube(
        p,
        m,
        size,
        114,
        (a) => f(a, t, 0.001 + (m === binding ? -0.008 : m === black ? 0.001 : 0.004)),
        reach,
        -reach,
      )
    }
    for (const t of [-0.084, 0.179]) {
      tube(p, indigo, 0.002, 110, (a) => f(a, t, 0.001), reach, -reach)
    }
    // Zipper sliders and leather pull tabs hang out over the front.
    for (const a of front ? [-0.71] : [0.54, 0.723]) {
      const anchor = f(a, 0.04, 0.008)
      const pull = group(p, anchor.x, anchor.y, anchor.z)
      pull.rotation.z = -a * 0.64
      box(pull, steel, 0, 0, 0, 0.017, 0.006, 0.011, 0.002)
      const edge = front ? 0.042 : 0.085
      tube(pull, steel, 0.0018, 12, (u) =>
        V(0.004 * cos(PI * u), 0.004 + 0.005 * sin(PI * u), 0.003 + 0.026 * sin(PI * u)),
      )
      strap(
        pull,
        tab,
        0.011,
        0.003,
        [
          [0, 0.009, 0.023],
          [-0.006, 0.007, edge * 0.83],
          [-0.004, -0.006, edge],
          [0.003, -0.044, edge + 0.011],
        ],
        V(1, 0, 0),
      )
    }
  }
  // Reinforced suede boot and parallel line of waxed stitches.
  const boot = (u, v) => {
    const a = PI * 2 * u
    const c = cos(a),
      s = sin(a)
    const r = 0.81 + 0.19 * (1 - (1 - v) ** 7) - 0.04 * v ** 8
    const h = 0.085 * v * (1 + 0.038 * sin(7 * a))
    const wrinkle = 0.003 * sin(a * 19 + v * 4) * v * v
    return V(
      (0.172 * r + wrinkle) * signed(s, 0.54),
      h,
      (0.093 * r + wrinkle) * signed(c, 0.55) - 0.155 * h,
    )
  }
  panel(p, hide, 12, 100, boot, 3, 0.37, false)
  panel(
    p,
    hide,
    6,
    100,
    (u, v) => {
      const q = boot(u, 1)
      return V(q.x * (1 - v * 0.24), q.y - v * 0.011, q.z * (1 - v * 0.22))
    },
    3,
    0.14,
    false,
  )
  tube(p, hide, 0.0027, 138, (t) => boot(t, 1))
  for (let i = 0; i < 107; i++)
    tube(p, thread, 0.00071, 2, (t) => boot(t, 0.925), (i + 0.59) / 107, i / 107)

  // Shoulder pads, carry handle, ladder locks and loose webbing.
  strap(
    p,
    binding,
    0.024,
    0.004,
    [
      [-0.056, 0.406, -0.125],
      [-0.046, 0.47, -0.109],
      [0.001, 0.485, -0.096],
      [0.043, 0.472, -0.112],
      [0.062, 0.403, -0.117],
    ],
    V(0, 0, 1),
  )
  for (const sign of [-1, 1]) {
    const X = (v) => v * sign
    strap(
      p,
      binding,
      0.057,
      0.017,
      [
        [X(0.063), 0.403, -0.111],
        [X(0.09), 0.395, -0.171],
        [X(0.135), 0.295, -0.168],
        [X(0.157), 0.197, -0.152],
        [X(0.173), 0.138, -0.111],
      ],
      V(1, 0, 0),
    )
    strap(
      p,
      black,
      0.024,
      0.004,
      [
        [X(0.14), 0.046, -0.074],
        [X(0.187), 0.056, -0.109],
        [X(0.173), 0.134, -0.113],
        [X(0.177), 0.066, -0.135],
        [X(0.188), 0.004, -0.1],
        [X(0.198), 0.003, -0.013],
      ],
      V(1, 0, 0),
    )
    const lock = group(p, X(0.173), 0.132, -0.112)
    lock.rotation.x = -0.5
    for (const side of [-1, 1]) {
      box(lock, black, 0.016 * side, 0, 0, 0.006, 0.031, 0.009, 0.002)
      box(lock, black, 0, 0.013 * side, 0, 0.033, 0.006, 0.009, 0.002)
    }
    box(lock, black, 0, 0, 0, 0.033, 0.006, 0.01, 0.002)
  }

  // Leather diamond with two lash slots.
  const patch = group(p, 0, 0.332, 0.034)
  patch.rotation.x = -0.22
  box(patch, tab, 0, 0, -0.001, 0.057, 0.057, 0.01, 0.003).rotation.z = PI / 4
  for (const x of [-0.009, 0.009]) box(patch, black, x, 0, 0.004, 0.005, 0.028, 0.001)
  for (let i = 0; i < 4; i++) {
    const edge = group(patch, 0, 0, 0.0046)
    edge.rotation.z = ((i + 0.5) * PI) / 2
    for (let j = -4; j <= 4; j++) box(edge, hide, j * 0.0055, 0.024, 0, 0.0032, 0.0007, 0.00065)
  }
}
