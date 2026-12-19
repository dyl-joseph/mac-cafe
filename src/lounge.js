import * as T from 'three'
import { wood } from './kit.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

const { PI, sin, cos, abs, min, max } = Math
const sides = [-1, 1]
const standard = (color, roughness = 0.75, metalness = 0) =>
  new T.MeshStandardMaterial({ color, roughness, metalness })
function add(parent, object, x, y, z, angle = 0) {
  object.position.set(x, y, z)
  object.rotation.y = angle
  parent.add(object)
  return object
}
function mesh(parent, geometry, material, ...at) {
  return add(parent, new T.Mesh(geometry, material), ...at)
}
function box(parent, material, w, h, d, ...at) {
  return mesh(parent, new T.BoxGeometry(w, h, d), material, ...at)
}
function geometry(xyz, uv, indices) {
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(indices)
  g.computeVertexNormals()
  return g
}
function randomStream(seed) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
}
function art(w, h, paint) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  paint(canvas.getContext('2d'))
  const tex = new T.CanvasTexture(canvas)
  tex.anisotropy = 4
  tex.colorSpace = T.SRGBColorSpace
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  return tex
}

// The upholstery has a broken cream stripe on sage. The two contrasting
// yarns in the warp and weft double as a close-range relief map.
function weave() {
  const rand = randomStream(149)
  const map = art(1024, 1024, (ctx) => {
    const image = ctx.createImageData(1024, 1024)
    const cols = Array.from({ length: 512 }, () => (rand() - 0.5) * 17)
    for (let row = 0; row < 64; row++) {
      const bars = new Uint8Array(1024)
      let start = rand() * 180 - 180
      while (start < 1024) {
        const end = start + 26 + rand() * 130
        bars.fill(1, max(0, start), max(0, end))
        start = end + 16 + rand() * 64
      }
      const lift = (rand() - 0.5) * 10
      for (let y = row * 16; y < row * 16 + 16; y++) {
        const shade = (rand() - 0.5) * 18 + lift
        for (let x = 0; x < 1024; x++) {
          const band = (y % 16) + 0.8 * sin((x * PI) / 128 + row) + 0.48 * sin((x * PI) / 16)
          const value = band > 5 && band < 8.7 ? 25 + 54 * bars[x] : band > 12 ? -7 : 0
          const thread = x % 4 < 2 === y % 4 < 2 ? cols[x >> 1] : shade
          const nap =
            5 * sin(x * 0.021 + y * 0.009) * cos(y * 0.059 - x * 0.034) + 4 * cos(y * 0.136 + x * 0.002)
          const l = thread + nap + value + (rand() - 0.5) * 61 + (x % 2 ? -6 : 6)
          const i = (y * 1024 + x) * 4
          image.data[i] = 120 + l
          image.data[i + 1] = 140 + 0.84 * l
          image.data[i + 2] = 101 + 0.86 * l
          image.data[i + 3] = 255
        }
      }
    }
    ctx.putImageData(image, 0, 0)
    // Reserve a narrow repeat for welt tape. The two stitches straddle
    // the binding cord. Adjacent broadcloth never samples this strip.
    ctx.fillStyle = '#515b43'
    ctx.fillRect(0, 0, 24, 1024)
    ctx.fillStyle = '#778360'
    ctx.fillRect(5, 0, 14, 1024)
    for (let y = 0; y < 1024; y += 6) {
      ctx.fillStyle = rand() > 0.5 ? '#ccd0ad' : '#a7b68c'
      ctx.fillRect(4, y, 1.8, 4)
      ctx.fillRect(18, y, 1.8, 4)
      ctx.fillStyle = '#929d76'
      ctx.fillRect(10, y, 3, 5)
    }
  })
  return new T.MeshPhysicalMaterial({
    map,
    roughness: 0.87,
    bumpMap: map,
    bumpScale: 0.0008,
    sheen: 0.47,
    sheenColor: 0xadae8b,
    sheenRoughness: 0.89,
    specularIntensity: 0.46,
  })
}

// Cross section of a bolster, sweeping up its front, across the top,
// down the back, and underneath. The piping is part of the section.
function bolster(w, h, d, r, type, offset) {
  const p = [],
    uv = [],
    idx = []
  const back = type === 'back'
  const seat = type === 'seat'
  const soft = back || seat
  const hx = w / 2,
    hy = h / 2,
    hz = d / 2
  const countX = soft ? 8 : 4
  const edgeDiv = soft ? 7 : 4
  const cornerDiv = soft ? 5 : 4
  const phase = offset * 6.283185
  const cuts = []
  for (const sign of sides) {
    const half = []
    for (let i = 0; i <= countX; i++) half.push([i / countX, 0, 'main'])
    // Rounded cord and a recessed crease where each side panel is sewn in.
    const welt = [
      [15, 0],
      [29, 0],
      [36, -0.0016],
      [39, 0.0015],
      [42, 0.003],
      [45, 0.002],
      [48, -0.0025],
      [57, 0],
      [73, 0],
      [90, 0],
    ]
    const smallWelt = [
      [19, 0],
      [34, -0.001],
      [42, 0.0022],
      [51, -0.0018],
      [68, 0],
      [90, 0],
    ]
    for (const [angle, dent] of soft ? welt : smallWelt) {
      const a = (angle * PI) / 180
      const row = [1 + ((r + dent) * sin(a)) / (hx - r), r - (r + dent) * cos(a)]
      const inner = soft ? 36 : 34,
        outer = soft ? 48 : 51
      if (angle <= inner) half.push([...row, 'main'])
      if (angle >= inner && angle <= outer) half.push([...row, 'welt', (angle - inner) / (outer - inner)])
      if (angle >= outer) half.push([...row, 'side'])
    }
    for (const [x, inset, chart, u] of half) {
      if (sign > 0 && x === 0) continue
      const row = [sign * x * (hx - r), inset, chart, u]
      if (sign < 0) cuts.unshift(row)
      else cuts.push(row)
    }
  }
  function profile(inset) {
    const arr = []
    const R = max(0.002, r - inset)
    const cy = hy - r,
      cz = hz - r
    for (let i = 0; i < 4; i++) {
      const sy = i === 1 || i === 2 ? 1 : -1
      const sz = i < 2 ? 1 : -1
      for (let j = 0; j <= cornerDiv; j++) {
        const a = ((i - 1 + j / cornerDiv) * PI) / 2
        arr.push([sy * cy + R * sin(a), sz * cz + R * cos(a)])
      }
      for (let j = 1; j < edgeDiv; j++) {
        const f = (j * 2) / edgeDiv - 1
        arr.push(i % 2 ? [sy * (cy + R), -sz * f * cz] : [-sy * f * cy, sz * (cz + R)])
      }
    }
    return arr
  }

  const count = profile(0).length
  function point(x, y, z) {
    const a = x / hx,
      b = y / hy,
      c = z / hz
    const ax = 1 - a * a,
      by = 1 - b * b,
      cz = 1 - c * c
    const rise = max(0, b),
      front = max(0, c)
    const bulge = ax * cz,
      flat = by * ax
    // The upholstery is tensioned at the welt. Give the inset panels a
    // little slack out toward the middle and a few puckers at the edges.
    const wave =
      0.0019 * sin(52 * x + 7 * c + phase) * sin(19 * z + phase) +
      0.0013 * cos(24 * x + 31 * y + phase) * sin(21 * z + phase)
    const wrinkle = (0.0014 * cos(55 * x + 57 * y + phase) + 0.002 * sin(39 * x + 8 * c + phase)) * a * a
    let xx = x,
      yy = y,
      zz = z
    if (back) {
      // Wraparound backrest with lumbar support and a gently raked head.
      const lumbar = Math.exp(-((b + 0.34) ** 2) / 0.21)
      const hollow = Math.exp(-((b - 0.29) ** 2) / 0.34)
      zz +=
        0.017 * c * flat +
        (0.029 * lumbar - 0.022 * hollow) * front * ax +
        0.047 * (a * a - 0.4) * by -
        0.047 * b +
        (0.011 - 0.015 * b) * c +
        wave +
        wrinkle
      yy += 0.027 * bulge * rise + 0.004 * ax * sin(9 * x + phase) + wave * 0.7
      xx += a * (0.009 * by * cz - 0.018 * rise ** 2 + 0.005 * b + wave)
    } else if (seat) {
      // Recovering foam. The dip is off centre, leaving a soft crown
      // around the outer edge and a shallow fall toward the back.
      const dip = Math.exp(-(((a - 0.095 * cos(phase)) / 0.52) ** 2 + ((c + 0.11) / 0.6) ** 2))
      xx += a * (0.013 * by * cz - 0.008 * c * c + 0.002 * cos(19 * z + phase))
      yy +=
        rise * (0.031 * bulge - (0.041 + 0.008 * sin(phase)) * dip + 0.023 * c) +
        0.006 * cz * b +
        wave +
        wrinkle
      zz += c * (0.019 * flat + 0.006 * ax) + wave
    } else {
      const frame = type === 'frame'
      yy += 0.003 * b * bulge + wave * 0.38
      xx += a * (0.004 * cz * by + (frame ? 0.015 : 0.005) * b + wave * 0.4)
      zz += c * (0.006 * flat + (frame ? 0.016 : 0.006) * b + wave * 0.4)
    }
    p.push(xx, yy, zz)
  }
  const baseline = profile(0)
  for (const [x, inset, chart, u] of cuts) {
    const ring = profile(inset)
    let distance = offset
    for (let i = 0; i <= count; i++) {
      const [y, z] = ring[i % count]
      if (i) {
        const [y0, z0] = baseline[i - 1],
          [y1, z1] = baseline[i % count]
        distance += Math.hypot(y1 - y0, z1 - z0)
      }
      point(x, y, z)
      if (chart === 'side') uv.push(0.52 + z / 0.94, y / 0.91 + offset)
      else if (chart === 'welt') uv.push((2 + 20 * u) / 1024, distance / 0.91)
      else
        uv.push(
          0.52 + (x + Math.sign(x) * inset * 0.51) / max(0.91, w * 1.1),
          (distance +
            0.002 * cos(16 * x + phase) * sin(11 * distance + phase) +
            0.0015 * sin(27 * x + 7 * y)) /
            0.91,
        )
    }
  }
  for (let row = 1; row < cuts.length; row++) {
    if (cuts[row - 1][2] !== cuts[row][2]) continue
    for (let k = 0; k < count; k++) {
      const a = (row - 1) * (count + 1) + k,
        b = a + count + 1
      idx.push(a, b, a + 1, a + 1, b, b + 1)
    }
  }
  for (const sign of sides) {
    const ring = profile(r)
    const start = p.length / 3
    const scales = soft ? [1, 0.63, 0.28] : [1, 0.52]
    for (const scale of scales) {
      for (const [y, z] of ring) {
        point(hx * sign, y * scale, z * scale)
        uv.push(0.52 + (z * scale) / 0.94, (y * scale) / 0.91 + offset)
      }
    }
    const center = p.length / 3
    point(sign * hx, 0, 0)
    uv.push(0.52, offset)
    const face = (a, b, c) => (sign > 0 ? idx.push(a, c, b) : idx.push(a, b, c))
    for (let i = 0; i < count; i++) {
      let a = start + i,
        b = start + ((i + 1) % count)
      for (let j = 0; j < scales.length - 1; j++, a += count, b += count) {
        face(a, b, a + count)
        face(a + count, b, b + count)
      }
      face(a, b, center)
    }
  }
  return geometry(p, uv, idx)
}

// A hardwood edge band and a slightly eased edge on the laminated top.
function top(w, d, offset) {
  const pos = [],
    uv = [],
    indices = []
  const radii = [
    [-0.011, 0.003],
    [-0.01, 0.001],
    [-0.008, 0],
    [0.008, 0],
    [0.01, 0.001],
    [0.011, 0.003],
  ]
  let n
  for (const [y, inset] of radii) {
    const front = pos.length / 3
    for (let i = 0; i < 4; i++)
      for (let k = 0; k <= 7; k++) {
        const a = ((i + k / 7) * PI) / 2
        const x = (i === 0 || i === 3 ? 1 : -1) * (w / 2 - 0.058) + (0.058 - inset) * cos(a)
        const z = (i < 2 ? 1 : -1) * (d / 2 - 0.058) + (0.058 - inset) * sin(a)
        pos.push(x, y, z)
        uv.push(x + offset, z + offset + y)
      }
    n = pos.length / 3 - front
    if (front)
      for (let i = 0; i < n; i++) {
        const a = front + i,
          b = front + ((i + 1) % n)
        indices.push(a - n, a, b - n, a, b, b - n)
      }
  }
  const j = pos.length / 3 - n
  for (let i = 1; i < n - 1; i++) indices.push(0, i, i + 1, j, j + i + 1, j + i)
  return geometry(pos, uv, indices)
}

export function lounge(scene, block) {
  const cloth = weave()
  const oak = wood(0xf7bd72)
  oak.roughness = 0.41
  const foot = standard(0x262429, 0.62)
  const nickel = standard(0x8d8984, 0.36, 0.57)
  const rand = randomStream(724)
  const ring = new T.CylinderGeometry(0.033, 0.033, 0.038, 10)
  const pad = new T.CylinderGeometry(0.036, 0.032, 0.024, 10)
  const tabletop = 0.431
  const loungeChair = (x, z, a, tableWidth = 0, d = 0.78) => {
    const w = tableWidth || 0.745
    const base = add(scene, new T.Group(), x, 0, z, a)
    const h = tableWidth ? 0.338 : 0.196
    mesh(
      base,
      bolster(
        w - 0.023,
        h,
        d - 0.033,
        tableWidth ? 0.047 : 0.049,
        tableWidth ? 'support' : 'frame',
        rand(),
      ),
      cloth,
      0,
      0.06 + h / 2,
      0,
    )
    if (tableWidth) {
      mesh(base, top(w + 0.003, d + 0.003, rand()), oak, 0, tabletop - 0.011, 0)
      mesh(base, top(w - 0.058, d - 0.058, rand()), foot, 0, 0.399, 0)
      mesh(base, top(w - 0.047, d - 0.047, rand()), nickel, 0, 0.393, 0)
    } else {
      mesh(
        base,
        bolster(w - 0.02, 0.186, 0.729, 0.068, 'seat', rand()),
        cloth,
        0,
        0.338,
        0.017,
        (rand() - 0.5) * 0.015,
      )
      mesh(
        base,
        bolster(w - 0.018, 0.478, 0.221, 0.081, 'back', rand()),
        cloth,
        0,
        0.635 + (rand() - 0.5) * 0.014,
        -0.24,
        (rand() - 0.5) * 0.023,
      )
    }
    for (const side of sides)
      for (const end of sides) {
        const u = side * (w / 2 - 0.08),
          v = end * (d / 2 - 0.08)
        mesh(base, pad, foot, u, 0.012, v)
        mesh(base, ring, nickel, u, 0.043, v)
      }
    const c = abs(cos(a)),
      s = abs(sin(a))
    block(x, z, w * c + d * s, d * c + w * s)
    return base
  }

  // Two banks with a north-south aisle and two full-width cross aisles.
  // Individual modules abut but don't form a perfectly regular grid.
  function sofa(x, z, a, count = 2) {
    for (let i = 0; i < count; i++) {
      const u = (i - (count - 1) / 2) * 0.758
      const v = (rand() - 0.5) * 0.031
      loungeChair(x + u * cos(a) + v * sin(a), z - u * sin(a) + v * cos(a), a + (rand() - 0.5) * 0.027)
    }
  }
  const sideTable = (x, z, a = 0) => loungeChair(x, z, a, 0.352, 0.755)
  const coffeeTable = (x, z, a = 0, w = 1.19) => loungeChair(x, z, a, w, 0.742)

  sofa(-1.98, -7.42, 0)
  const phoneStand = sideTable(-0.999, -7.42)
  sofa(-1.98, -5.01, PI + 0.036)
  sideTable(-0.999, -5.01)
  sofa(-3.32, -6.23, PI / 2 + 0.042)
  const games = coffeeTable(-1.89, -6.19, -0.037)

  sofa(3.26, -7.06, 0, 3)
  sideTable(1.91, -7.06)
  coffeeTable(3.28, -5.89, 0.008, 1.41)
  loungeChair(4.62, -5.4, -2.58)

  sofa(-3.09, -1.53, PI / 2)
  sideTable(-3.09, -0.565, PI / 2)
  sofa(-0.659, -1.47, -PI / 2 - 0.052)
  const study = coffeeTable(-1.91, -1.52, PI / 2 - 0.035)
  loungeChair(-1.84, -2.88, 0.12)

  sofa(3.32, -2.77, 0)
  sideTable(4.29, -2.77)
  loungeChair(2.17, -0.64, 2.5)
  coffeeTable(3.3, -1.59, -0.08, 0.854)
  loungeChair(4.49, -1.48, -1.63)
  loungeChair(3.47, -0.34, PI - 0.04)

  sofa(-1.952, 2.21, 0, 3)
  const bottleStand = sideTable(-0.593, 2.21)
  const books = coffeeTable(-1.93, 3.38, 0.017, 1.423)
  loungeChair(-3.39, 3.98, 0.65 * PI)
  sofa(-1.59, 4.66, PI - 0.088)
  sideTable(-2.604, 4.66)

  sofa(2.42, 3.56, PI / 2, 3)
  sideTable(2.42, 2.2, PI / 2)
  coffeeTable(3.62, 3.48, PI / 2)
  sofa(4.79, 3.42, -PI / 2 - 0.104)

  // A dark phone, like the one on the narrow arm in the game-night photo.
  const phone = add(phoneStand, new T.Group(), -0.021, tabletop, 0.135, 0.32)
  const glass = standard(0x0c1019, 0.105, 0.3)
  mesh(phone, new RoundedBoxGeometry(0.081, 0.011, 0.156, 2, 0.005), foot, 0, 0.0056, 0)
  mesh(phone, new RoundedBoxGeometry(0.076, 0.004, 0.15, 1, 0.0019), glass, 0, 0.0097, 0)
  box(phone, foot, 0.019, 0.0004, 0.004, 0, 0.0118, -0.069)
  box(phone, nickel, 0.0015, 0.002, 0.016, 0.0404, 0.005, -0.027)
  for (const z of [-0.038, -0.021]) box(phone, nickel, 0.0015, 0.002, 0.013, -0.0404, 0.005, z)

  // Turned stainless bottle, enamel body, exposed collar and ribbed screw cap.
  const flask = add(bottleStand, new T.Group(), 0.028, tabletop, -0.056, -0.22)
  const enamel = standard(0x295154, 0.39, 0.22)
  function turned(material, profile) {
    mesh(
      flask,
      new T.LatheGeometry(
        profile.map(([x, y]) => new T.Vector2(x, y)),
        28,
      ),
      material,
      0,
      0,
      0,
    )
  }
  turned(enamel, [
    [0, 0],
    [0.035, 0],
    [0.039, 0.002],
    [0.041, 0.007],
    [0.041, 0.186],
    [0.04, 0.191],
    [0.038, 0.195],
    [0.031, 0.202],
    [0.03, 0.206],
    [0, 0.206],
  ])
  turned(nickel, [
    [0.029, 0.204],
    [0.031, 0.204],
    [0.031, 0.214],
    [0.029, 0.215],
    [0.029, 0.217],
  ])
  turned(foot, [
    [0.029, 0.214],
    [0.032, 0.215],
    [0.032, 0.217],
    [0.031, 0.218],
    [0.032, 0.219],
    [0.032, 0.237],
    [0.03, 0.239],
    [0.028, 0.24],
    [0, 0.24],
  ])
  for (let i = 0; i < 42; i++) {
    const a = (2 * PI * i) / 42
    box(flask, foot, 0.0015, 0.013, 0.0014, 0.032 * sin(a), 0.228, 0.032 * cos(a), a)
  }
  const handle = new T.CatmullRomCurve3(
    [
      [0.023, 0.237],
      [0.021, 0.252],
      [0.014, 0.258],
      [-0.014, 0.258],
      [-0.021, 0.252],
      [-0.023, 0.237],
    ].map(([x, y]) => new T.Vector3(x, y, 0)),
  )
  mesh(flask, new T.TubeGeometry(handle, 16, 0.003, 6, false), foot, 0, 0, 0)

  const paper = standard(0xe3dcc9)
  puzzle(games, tabletop, paper)
  studyProps(study, books, tabletop, paper, foot, nickel)
}

// A jigsaw in progress for the game-night cluster. All pieces cut from
// a single continuous illustration, including the ones left in the tray.
function puzzle(table, h, paper) {
  const poster = art(960, 640, (c) => {
    const grad = c.createLinearGradient(0, 0, 0, 640)
    grad.addColorStop(0, '#164266')
    grad.addColorStop(0.36, '#75c6ba')
    grad.addColorStop(0.56, '#ffeeb4')
    grad.addColorStop(1, '#ec935d')
    c.fillStyle = grad
    c.fillRect(0, 0, 960, 640)
    c.fillStyle = '#fff3bb'
    c.beginPath()
    c.arc(623, 250, 103, 0, 2 * PI)
    c.fill()
    function hills(color, pairs) {
      c.fillStyle = color
      c.beginPath()
      c.moveTo(0, 640)
      for (const [x, y] of pairs) c.lineTo(x, y)
      c.lineTo(960, 640)
      c.fill()
    }
    hills('#905c68', [
      [0, 234],
      [269, 315],
      [395, 254],
      [537, 334],
      [726, 268],
      [960, 324],
    ])
    hills('#ce6240', [
      [0, 249],
      [192, 298],
      [321, 407],
      [406, 370],
      [481, 292],
      [506, 288],
      [519, 207],
      [539, 194],
      [550, 141],
      [676, 135],
      [690, 155],
      [697, 203],
      [767, 218],
      [790, 342],
      [960, 363],
    ])
    hills('#773444', [
      [0, 330],
      [157, 370],
      [395, 420],
      [562, 368],
      [640, 187],
      [662, 137],
      [678, 135],
      [689, 171],
      [697, 203],
      [766, 218],
      [788, 331],
      [960, 367],
    ])
    hills('#fbac53', [
      [0, 236],
      [109, 251],
      [141, 370],
      [493, 421],
      [701, 352],
      [960, 273],
    ])
    hills('#ed7645', [
      [0, 314],
      [132, 356],
      [149, 409],
      [381, 432],
      [869, 341],
      [960, 424],
    ])
    hills('#532c42', [
      [0, 385],
      [356, 469],
      [616, 458],
      [870, 374],
      [899, 277],
      [960, 235],
    ])
    hills('#133049', [
      [0, 431],
      [223, 478],
      [580, 531],
      [899, 423],
      [960, 453],
    ])
    c.strokeStyle = '#153046'
    c.lineCap = 'round'
    c.lineWidth = 21
    c.beginPath()
    c.moveTo(160, 456)
    c.lineTo(160, 220)
    c.moveTo(209, 263)
    c.quadraticCurveTo(218, 350, 160, 341)
    c.moveTo(104, 302)
    c.quadraticCurveTo(99, 397, 160, 386)
    c.stroke()
    c.font = 'bold 66px Georgia'
    c.textAlign = 'center'
    c.fillStyle = '#ffe59c'
    c.fillText('BIG BEND', 480, 582)
    c.font = 'bold 19px sans-serif'
    c.fillText('T E X A S    •    N A T I O N A L    P A R K', 480, 617)
  })
  const color = new T.MeshStandardMaterial({ map: poster, roughness: 0.53 })
  const board = add(table, new T.Group(), -0.085, h, -0.01, 0.053)
  const green = standard(0x214654)
  box(board, paper, 0.224, 0.006, 0.294, 0.413, 0.003, -0.046)
  for (const s of sides) {
    box(board, green, 0.224, 0.054, 0.005, 0.413, 0.027, -0.046 + s * 0.146)
    box(board, green, 0.005, 0.054, 0.287, 0.413 + s * 0.11, 0.027, -0.046)
  }
  const rand = randomStream(502)
  const joint = (i, j, k) => (sin(i * 437 + j * 217 + k) > 0 ? 1 : -1)
  const loose = []
  for (let i = 0; i < 7; i++) {
    loose.push([-0.422 + rand() * 0.053, 0.0003, -0.255 + i * 0.084, rand() * PI])
    loose.push([-0.27 + i * 0.083, 0.0003, 0.268 + (rand() - 0.5) * 0.066, rand() * PI])
  }
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < 2; i++) loose.push([0.372 + i * 0.083, 0.0063, -0.14 + j * 0.091, rand() * PI])
  const step = 0.044
  for (let i = 0; i < 12; i++)
    for (let j = 0; j < 8; j++) {
      const border = [
        j === 0 ? 0 : joint(i, j, 0),
        i === 11 ? 0 : joint(i + 1, j, 1),
        j === 7 ? 0 : -joint(i, j + 1, 0),
        i === 0 ? 0 : -joint(i, j, 1),
      ]
      const shape = new T.Shape()
      for (let k = 0; k < 4; k++) {
        const a = (k * PI) / 2
        const xy = (x, z) => [
          (x * cos(a) - z * sin(a)) * step * 0.984,
          (x * sin(a) + z * cos(a)) * step * 0.984,
        ]
        if (k === 0) shape.moveTo(...xy(-0.5, -0.5))
        if (border[k]) {
          const z = (t) => -0.5 - border[k] * t
          shape.lineTo(...xy(-0.09, -0.5))
          shape.bezierCurveTo(...xy(-0.24, z(0.24)), ...xy(0.24, z(0.24)), ...xy(0.09, -0.5))
        }
        shape.lineTo(...xy(0.5, -0.5))
      }
      const g = new T.ExtrudeGeometry(shape, { depth: 0.0024, bevelEnabled: false, curveSegments: 6 })
      g.clearGroups()
      const pos = g.attributes.position
      const x = (i - 5.5) * step,
        z = (j - 3.5) * step
      for (let k = 0; k < pos.count; k++)
        g.attributes.uv.setXY(
          k,
          (x + pos.getX(k)) / (12 * step) + 0.5,
          (z + pos.getY(k)) / (8 * step) + 0.5,
        )
      g.rotateX(-PI / 2)
      const scattered = loose.length && i > 0 && i < 11 && j > 0 && j < 7 && (rand() < 0.36 || i >= 8)
      mesh(board, g, color, ...(scattered ? loose.pop() : [x, 0.0003, -z]))
    }
}

function studyProps(study, books, h, paper, black, nickel) {
  const print = art(1536, 640, (c) => {
    const titles = ['Calculus', 'Physics']
    const inks = ['#174757', '#b95434']
    for (let i = 0; i < 2; i++) {
      c.save()
      c.translate(i * 512, 0)
      c.fillStyle = inks[i]
      c.fillRect(0, 0, 512, 640)
      c.fillStyle = '#fff'
      c.font = 'bold 81px Georgia'
      c.fillText(titles[i], 53, 140)
      c.font = 'bold 18px sans-serif'
      c.fillText(i ? 'OPTICS AND WAVES' : 'VOLUME ONE', 56, 181)
      c.strokeStyle = i ? '#fed58a' : '#90d7b2'
      c.lineWidth = 2
      for (let k = 0; k < 32; k++) {
        c.beginPath()
        for (let x = 0; x < 512; x += 2) c.lineTo(x, 406 + 69 * sin(x * 0.016 + k * 0.18) + 3.1 * k)
        c.stroke()
      }
      c.fillStyle = '#14213266'
      c.fillRect(0, 0, 31, 640)
      c.fillRect(36, 0, 6, 640)
      c.restore()
    }
    c.translate(1024, 0)
    c.fillStyle = '#fdfbf1'
    c.fillRect(0, 0, 512, 640)
    c.fillStyle = '#cc8383'
    c.fillRect(49, 0, 2, 640)
    c.fillStyle = '#a9c8dc'
    for (let y = 72; y < 640; y += 22) c.fillRect(0, y, 512, 1)
    c.fillStyle = '#25476d'
    c.font = 'italic 24px Georgia'
    c.fillText('3.2    Wave equation', 66, 62)
    c.font = 'italic 18px Georgia'
    for (const [i, line] of [
      'v = f λ       f = 1/T',
      'y(x,t) = A sin(k x − ω t + φ)',
      'k = 2π / λ     ω = 2π f',
    ].entries())
      c.fillText(line, 69, 115 + 44 * i)
    c.strokeStyle = '#25476d'
    c.lineWidth = 2
    c.beginPath()
    c.moveTo(78, 270)
    c.lineTo(78, 453)
    c.moveTo(71, 357)
    c.lineTo(465, 357)
    for (let x = 78; x < 465; x++) c.lineTo(x, 357 + 71 * sin((x - 78) / 31))
    c.stroke()
  })
  const ink = new T.MeshStandardMaterial({ map: print, roughness: 0.51 })
  const navy = standard(0x163847)
  function volume(parent, i, x, y, z, angle) {
    const group = add(parent, new T.Group(), x, y, z, angle)
    const thick = i === 2 ? 0.007 : 0.046
    box(group, paper, 0.21, thick - 0.002, 0.268, 0, thick / 2, 0)
    box(group, navy, 0.215, 0.002, 0.274, 0, 0.001, 0)
    box(group, navy, 0.005, thick, 0.274, -0.105, thick / 2, 0)
    const g = new T.PlaneGeometry(0.215, 0.274)
    g.rotateX(-PI / 2)
    for (let k = 0; k < 4; k++) g.attributes.uv.setX(k, (i + 0.005 + 0.99 * g.attributes.uv.getX(k)) / 3)
    mesh(group, g, ink, 0, thick, 0)
  }
  function pencil(parent, x, z, angle) {
    const holder = add(parent, new T.Group(), x, h + 0.004, z, angle)
    const segment = (color, r1, r2, y, l) => {
      const bar = mesh(holder, new T.CylinderGeometry(r1, r2, l, 8), color, 0, 0, y)
      bar.rotation.x = PI / 2
    }
    segment(black, 0.004, 0.004, 0, 0.145)
    segment(nickel, 0.0041, 0.0041, -0.067, 0.01)
    segment(nickel, 0.0004, 0.004, 0.079, 0.014)
  }
  volume(study, 2, 0.114, h, -0.051, 0.23)
  volume(study, 1, -0.237, h, -0.043, -0.142)
  pencil(study, 0.281, -0.076, 0.34)
  volume(books, 0, -0.235, h, 0.091, 0.131)
  volume(books, 1, -0.215, h + 0.046, 0.088, -0.11)
  pencil(books, 0.031, 0.08, 1.312)
}
