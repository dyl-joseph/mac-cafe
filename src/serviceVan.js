import * as T from 'three'
import { canvas, cylinder, easedBox, group, mat, mesh, tex } from './kit.js'
import { enamel, trim } from './facadeStone.js'
import { steel, stud, tube } from './fixtures.js'
import { footprint } from './contact.js'

const half = Math.PI / 2
const { lerp, smoothstep } = T.MathUtils
const V = (x, y, z) => new T.Vector3(x, y, z)

const film = canvas(1024, 384, (c, w, h) => {
  let seed = 4211
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  c.fillStyle = '#fff'
  c.fillRect(0, 0, w, h)
  const low = c.createLinearGradient(0, h, 0, h * 0.63)
  low.addColorStop(0, '#6f675a')
  low.addColorStop(0.36, '#a49b8c88')
  low.addColorStop(1, '#d8d2c600')
  c.fillStyle = low
  c.fillRect(0, h * 0.63, w, h)
  for (const x of [0.255, 0.83]) {
    const spray = c.createRadialGradient(x * w, h * 0.86, 4, x * w, h * 0.86, 74)
    spray.addColorStop(0, '#81786a77')
    spray.addColorStop(1, '#a89e8e00')
    c.fillStyle = spray
    c.fillRect(0, h * 0.5, w, h * 0.5)
  }
  for (let i = 0; i < 1500; i++) {
    const y = 1 - random() ** 2.6
    c.fillStyle = `rgba(92,84,72,${0.03 + 0.13 * random() * y})`
    c.fillRect(random() * w, y * h, 0.7 + random() * 1.7, 0.7 + random() * 1.4)
  }
  for (let i = 0; i < 70; i++) {
    c.fillStyle = `rgba(110,106,96,${0.02 + 0.035 * random()})`
    c.fillRect(random() * w, h * (0.4 + 0.12 * random()), 1 + random(), h * (0.05 + 0.2 * random()))
  }
})
const paint = mat(0xc6cbcc, 0.27, 0, { map: film, userData: { albedo: [0.53, 0.56, 0.57] } })
const plastic = mat(0x15191e, 0.63, 0.03, { bumpMap: tex('paint.jpg', 9, 5, false), bumpScale: 0.0003 })
const hollow = mat(0x090a0b, 0.93)
const alloy = mat(0xa6abae, 0.33, 0.6)
const cloth = mat(0x686a69, 0.88)
const clear = mat(0x27302e, 0.06, 0.08, { transparent: true, opacity: 0.2, depthWrite: false })
const tint = mat(0x15191b, 0.07, 0.1, { transparent: true, opacity: 0.72, depthWrite: false })
const red = mat(0x9b1318, 0.17, 0.04)
const amber = mat(0xdf6a1c, 0.3, 0.02)

const wheels = [-1.8, 1.42]
const axleY = 0.34
const archRadius = 0.398

function width(x, y) {
  const nose = Math.max(0, (-1.5 - x) / 1.1)
  const tail = Math.max(0, (x - 1.4) / 1.3)
  const lean = 0.05 * Math.log1p(Math.exp((y - 1.12) / 0.05))
  const tuck = Math.max(0, 0.62 - y)
  let w = 1 - 0.1 * nose * nose - 0.045 * tail * tail - lean * (0.13 + 0.13 * lean) - 0.35 * tuck * tuck
  w += 0.011 * Math.exp(-(((y - 1.045) / 0.055) ** 2)) - 0.012 * Math.exp(-(((y - 0.84) / 0.13) ** 2))
  for (const axle of wheels) {
    const r = Math.hypot(x - axle, y - axleY)
    w += 0.017 * Math.exp(-((Math.max(0, r - archRadius) / 0.085) ** 2))
  }
  return w
}

const shellProfiles = [
  [-2.28, 0.29, -2.22, 0.3, 0.22, 0.1],
  [-2.52, 0.29, -2.28, 0.33, 0.26, 0.11],
  [-2.6, 0.36, -2.3, 0.4, 0.3, 0.12],
  [-2.618, 0.5, -2.31, 0.5, 0.3, 0.122],
  [-2.605, 0.64, -2.31, 0.62, 0.3, 0.122],
  [-2.575, 0.74, -2.3, 0.72, 0.3, 0.12],
  [-2.53, 0.86, -2.27, 0.82, 0.3, 0.115],
  [-2.45, 0.975, -2.22, 0.91, 0.28, 0.1],
  [-2.3, 1.055, -2.13, 0.975, 0.24, 0.08],
  [-2.05, 1.125, -1.98, 1.035, 0.2, 0.06],
  [-1.75, 1.19, -1.72, 1.095, 0.17, 0.05],
  [-1.5, 1.235, -1.5, 1.14, 0.15, 0.045],
  [-1.36, 1.265, -1.34, 1.175, 0.13, 0.05],
  [-1.18, 1.4, -1.1, 1.34, 0.11, 0.07],
  [-0.92, 1.595, -0.84, 1.535, 0.11, 0.08],
  [-0.66, 1.785, -0.58, 1.72, 0.11, 0.08],
  [-0.47, 1.905, -0.41, 1.825, 0.12, 0.065],
  [-0.22, 1.965, -0.2, 1.865, 0.13, 0.05],
  [0.2, 2.0, 0.2, 1.895, 0.14, 0.042],
  [0.8, 2.012, 0.8, 1.907, 0.14, 0.04],
  [1.4, 2.005, 1.4, 1.9, 0.14, 0.04],
  [1.95, 1.975, 1.92, 1.87, 0.14, 0.04],
  [2.28, 1.945, 2.2, 1.84, 0.14, 0.04],
  [2.44, 1.922, 2.28, 1.8, 0.14, 0.04],
  [2.455, 1.85, 2.32, 1.75, 0.14, 0.045],
  [2.495, 1.7, 2.35, 1.66, 0.15, 0.05],
  [2.54, 1.5, 2.375, 1.47, 0.17, 0.05],
  [2.585, 1.28, 2.4, 1.26, 0.19, 0.05],
  [2.615, 1.08, 2.42, 1.07, 0.2, 0.05],
  [2.625, 0.88, 2.44, 0.88, 0.2, 0.05],
  [2.63, 0.74, 2.455, 0.74, 0.2, 0.05],
  [2.692, 0.705, 2.46, 0.68, 0.2, 0.05],
  [2.71, 0.6, 2.46, 0.58, 0.2, 0.05],
  [2.705, 0.42, 2.45, 0.43, 0.2, 0.05],
  [2.65, 0.31, 2.42, 0.33, 0.2, 0.05],
  [2.42, 0.29, 2.36, 0.3, 0.2, 0.05],
]
function spline(s) {
  const i = Math.max(0, Math.min(shellProfiles.length - 3, Math.floor(s))),
    f = s - i
  const a = 0.5 * (1 - f) ** 2,
    c = 0.5 * f * f,
    b = 1 - a - c
  const blend = (k) => a * shellProfiles[i][k] + b * shellProfiles[i + 1][k] + c * shellProfiles[i + 2][k]
  return {
    outerX: blend(0),
    outerY: blend(1),
    shoulderX: blend(2),
    shoulderY: blend(3),
    depth: blend(4),
    crown: blend(5),
  }
}
const arcSamples = [{ s: 0, metres: 0, profile: spline(0) }]
for (let i = 1; i <= 24 * (shellProfiles.length - 2); i++) {
  const s = i / 24,
    profile = spline(s),
    last = arcSamples.at(-1)
  const segment = Math.hypot(profile.outerX - last.profile.outerX, profile.outerY - last.profile.outerY)
  arcSamples.push({ s, metres: last.metres + segment, profile })
}
const end = arcSamples.at(-1).metres
function station(metres) {
  let low = 0,
    high = arcSamples.length - 1
  while (high - low > 1) {
    const mid = (low + high) >> 1
    if (arcSamples[mid].metres > metres) high = mid
    else low = mid
  }
  const a = arcSamples[low],
    b = arcSamples[high]
  return spline(lerp(a.s, b.s, (metres - a.metres) / (b.metres - a.metres)))
}
const along = (x, y) =>
  arcSamples.reduce(
    (best, { profile, metres }) => {
      const d = Math.hypot(profile.outerX - x, profile.outerY - y)
      return d < best.d ? { d, metres } : best
    },
    { d: Infinity },
  ).metres

const side = (s) => ({ sign: s, at: (x, y) => V(x, y, s * width(x, y)) })
const middle = 0.78
const shell = {
  sign: -1,
  at(t, v) {
    const { outerX: ox, outerY: oy, shoulderX: ix, shoulderY: iy, depth, crown } = station(t)
    const a = Math.abs(v),
      dir = Math.sign(v)
    const reach = Math.hypot(ix - ox, iy - oy)
    const turn = Math.max(0, Math.min(1, (a - middle) / (1 - middle))) * half
    const lap = Math.max(0, a - 1) * 0.6
    const k = 1 - Math.cos(turn) + lap / reach
    const x = lerp(ox, ix, k),
      y = lerp(oy, iy, k)
    const w = width(x, y)
    const flat = width(ox, oy) - depth
    const z = Math.min(a / middle, 1) * flat + (w - flat) * Math.sin(turn) - 6 * lap * lap
    const bow = (crown * (1 - Math.min(1, z / w) ** 2)) / reach
    const p = V(x + (ox - ix) * bow, y + (oy - iy) * bow, dir * z)
    p.q = dir * (Math.min(a / middle, 1) * flat + (turn * (reach + depth)) / 2)
    return p
  },
}

function normalAt({ at, sign }, u, v) {
  const h = 0.0012
  const du = at(u + h, v).sub(at(u - h, v)),
    dv = at(u, v + h).sub(at(u, v - h))
  return du.cross(dv).multiplyScalar(sign).normalize()
}
const relief = (surface, height) => ({
  sign: surface.sign,
  at(u, v) {
    const p = surface.at(u, v),
      { q } = p
    p.addScaledVector(normalAt(surface, u, v), height(u, v, p))
    p.q = q
    return p
  },
})

const span = (a, b, step) => {
  const n = Math.max(1, Math.ceil((b - a) / step))
  return Array.from({ length: n + 1 }, (_, i) => lerp(a, b, i / n))
}
function stations(from, to, step = 0.088) {
  const out = [from]
  let heading = null,
    turned = 0
  for (let i = 1; i < arcSamples.length; i++) {
    const { metres: t, profile } = arcSamples[i],
      last = arcSamples[i - 1].profile
    if (t <= from || t >= to) continue
    const angle = Math.atan2(profile.outerY - last.outerY, profile.outerX - last.outerX)
    if (heading !== null) turned += Math.abs(Math.atan2(Math.sin(angle - heading), Math.cos(angle - heading)))
    heading = angle
    if (t - out.at(-1) > step || turned > 0.1) {
      out.push(t)
      turned = 0
    }
  }
  if (to - out.at(-1) < 0.012) out.pop()
  return [...out, to]
}
const shoulder = [0.03, 0.065, 0.1, 0.13, 0.16, 0.19].map((a) => middle + a)
const sideOverlap = 0.02
const right = [...span(0, middle, 0.1).slice(1), ...shoulder, 1, 1 + sideOverlap]
const across = [...right.map((v) => -v).reverse(), 0, ...right]

function signedDistance(points, r = 0) {
  return (x, y) => {
    let d = Infinity,
      inside = false
    for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
      const [ax, ay] = points[i],
        [bx, by] = points[j]
      const ex = bx - ax,
        ey = by - ay,
        px = x - ax,
        py = y - ay
      const f = Math.max(0, Math.min(1, (px * ex + py * ey) / (ex * ex + ey * ey)))
      d = Math.min(d, Math.hypot(px - ex * f, py - ey * f))
      if (ay > y !== by > y && px < (ex * py) / ey) inside = !inside
    }
    return (inside ? -d : d) - r
  }
}
const rect = (x, y, w, h, r) => {
  const a = w / 2 - r,
    b = h / 2 - r
  return (u, v) => {
    const dx = Math.abs(u - x) - a,
      dy = Math.abs(v - y) - b
    return Math.hypot(Math.max(dx, 0), Math.max(dy, 0)) + Math.min(0, Math.max(dx, dy)) - r
  }
}
const spread = (f) => (t, v, p) => f(t, p.q)
const within =
  (f, inset = 0) =>
  (u, v, p) =>
    f(u, v, p) + inset
const beyond =
  (f, margin = 0) =>
  (u, v, p) =>
    margin - f(u, v, p)

function refine(points, tris, field, add) {
  for (let pass = 0; pass < 2; pass++) {
    const middles = new Map()
    const split = (i, j) => {
      const key = i < j ? i + ':' + j : j + ':' + i
      if (!middles.has(key)) {
        const a = points[i],
          b = points[j]
        const length = a.p.distanceTo(b.p)
        const fa = field(a.u, a.v, a.p),
          fb = field(b.u, b.v, b.p)
        let id = null
        if (length > 0.02 && Math.min(Math.abs(fa), Math.abs(fb)) < length) {
          const m = add((a.u + b.u) / 2, (a.v + b.v) / 2, a.cut && b.cut)
          const { u, v, p } = points[m]
          if (Math.abs(field(u, v, p) - (fa + fb) / 2) > 0.004) id = m
          else points.pop()
        }
        middles.set(key, id)
      }
      return middles.get(key)
    }
    const next = []
    for (const [a, b, c] of tris) {
      const ab = split(a, b),
        bc = split(b, c),
        ca = split(c, a)
      const ring = [a, ab, b, bc, c, ca].filter((i) => i !== null)
      if (ring.length === 6) next.push([ab, bc, ca], [a, ab, ca], [ab, b, bc], [ca, bc, c])
      else if (ring.length === 3) next.push([a, b, c])
      else {
        const k = ring.findIndex((i) => i === ab || i === bc || i === ca)
        const fan = [...ring.slice(k), ...ring.slice(0, k)]
        if (ring.length === 4) next.push([fan[0], fan[1], fan[2]], [fan[0], fan[2], fan[3]])
        else {
          const lone = [
            [a, ca, ab],
            [b, ab, bc],
            [c, bc, ca],
          ].find(([, p, q]) => p !== null && q !== null)
          const at = ring.indexOf(lone[0])
          const [corner, q, d, e, p] = [0, 1, 2, 3, 4].map((i) => ring[(at + i) % 5])
          next.push([corner, q, p], [q, d, p], [d, e, p])
        }
      }
    }
    if (next.length === tris.length) break
    tris.splice(0, tris.length, ...next)
  }
}

function skin(
  p,
  material,
  surface,
  us,
  vs,
  { cuts = [], lift = 0, lip = 0, bevel = 0.0011, inward, rim } = {},
) {
  const points = []
  const add = (u, v, cut) => points.push({ u, v, cut, p: surface.at(u, v) }) - 1
  let tris = []
  for (const v of vs)
    for (const u of us) add(u, v, rim && (v === vs[0] || v === vs.at(-1) || u === us[0] || u === us.at(-1)))
  for (let j = 1; j < vs.length; j++)
    for (let i = 1; i < us.length; i++) {
      const a = (j - 1) * us.length + i - 1,
        b = a + 1,
        c = a + us.length + 1,
        d = c - 1
      if ((i + j) % 2) tris.push([a, b, c], [a, c, d])
      else tris.push([a, b, d], [b, c, d])
    }
  for (const cut of cuts) {
    const field = cut.field ?? cut
    const turnEdge = cut.turnEdge !== false
    const value = (u, v) => field(u, v, surface.at(u, v))
    refine(points, tris, field, add)
    const values = points.map(({ u, v, p }) => field(u, v, p))
    const crossings = new Map()
    const cross = (i, j) => {
      const key = i < j ? i + ':' + j : j + ':' + i
      if (!crossings.has(key)) {
        let [a, b] = values[i] <= 0 ? [points[i], points[j]] : [points[j], points[i]]
        let low = 0,
          high = 1
        for (let k = 0; k < 18; k++) {
          const f = (low + high) / 2
          if (value(lerp(a.u, b.u, f), lerp(a.v, b.v, f)) <= 0) low = f
          else high = f
        }
        crossings.set(key, add(lerp(a.u, b.u, low), lerp(a.v, b.v, low), turnEdge))
      }
      return crossings.get(key)
    }
    const contour = (i, j, depth = 0) => {
      const a = points[i],
        b = points[j]
      if (depth === 4 || a.p.distanceTo(b.p) < 0.0025) return []
      let u = (a.u + b.u) / 2,
        v = (a.v + b.v) / 2
      const f = value(u, v)
      if (Math.abs(f) < 0.0003) return []
      const h = 0.0001
      const du = (value(u + h, v) - value(u - h, v)) / (2 * h),
        dv = (value(u, v + h) - value(u, v - h)) / (2 * h)
      const slope = du * du + dv * dv
      if (slope < 0.01) return []
      const m = add(u - (f * du) / slope, v - (f * dv) / slope, turnEdge)
      return [...contour(i, m, depth + 1), m, ...contour(m, j, depth + 1)]
    }
    const kept = []
    for (const tri of tris) {
      const count = tri.filter((i) => values[i] <= 0).length
      if (count === 3) kept.push(tri)
      if (count === 0 || count === 3) continue
      const k = tri.findIndex((i, n) => values[i] <= 0 && (count === 1 || values[tri[(n + 1) % 3]] <= 0))
      const [a, b, c] = [tri[k], tri[(k + 1) % 3], tri[(k + 2) % 3]]
      const start = cross(count === 1 ? a : b, count === 1 ? b : c),
        stop = cross(a, c)
      const curve = [start, ...contour(start, stop), stop]
      if (count === 2) kept.push([a, b, start])
      for (let i = 1; i < curve.length; i++) kept.push([a, curve[i - 1], curve[i]])
    }
    tris = kept
  }
  const facing = surface.sign * (inward ? -1 : 1)
  if (facing < 0) tris = tris.map(([a, b, c]) => [a, c, b])

  const position = [],
    normal = [],
    uv = [],
    index = [],
    slots = new Map()
  const push = (pt, n) => {
    position.push(pt.x, pt.y, pt.z)
    normal.push(n.x, n.y, n.z)
    uv.push((pt.x + 2.8) / 5.6, pt.y / 2.1)
    return position.length / 3 - 1
  }
  const vertex = (i) => {
    if (!slots.has(i)) {
      const { u, v, p } = points[i]
      const n = normalAt(surface, u, v)
      const at = p.clone().addScaledVector(n, lift)
      if (inward) n.negate()
      slots.set(i, { id: push(at, n), at, n, out: V(0, 0, 0) })
    }
    return slots.get(i)
  }
  const edges = new Map()
  for (const tri of tris) {
    index.push(...tri.map((i) => vertex(i).id))
    for (let k = 0; k < 3; k++) {
      const a = tri[k],
        b = tri[(k + 1) % 3]
      if (!edges.delete(b + ':' + a)) edges.set(a + ':' + b, [a, b])
    }
  }
  if (lip) {
    const border = [...edges.values()].filter(([a, b]) => points[a].cut && points[b].cut && a !== b)
    for (const [a, b] of border) {
      const from = vertex(a),
        to = vertex(b)
      const out = to.at.clone().sub(from.at).normalize().cross(from.n)
      from.out.add(out)
      to.out.add(out)
    }
    const turn = (i) => {
      const s = vertex(i)
      if (s.turned === undefined) {
        const out = s.out.normalize()
        const edge = s.at.clone().addScaledVector(out, bevel).addScaledVector(s.n, -bevel)
        s.turned = push(edge, out)
        push(edge.clone().addScaledVector(s.n, -lip), out)
      }
      return [s.id, s.turned, s.turned + 1]
    }
    for (const [a, b] of border) {
      const [a0, a1, a2] = turn(a),
        [b0, b1, b2] = turn(b)
      index.push(b0, a0, a1, b0, a1, b1, b1, a1, a2, b1, a2, b2)
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  g.setAttribute('normal', new T.Float32BufferAttribute(normal, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(index)
  return mesh(p, g, material, 0, 0, 0)
}

const gap = 0.0037
const border = arcSamples
  .filter((_, i) => i % 4 === 0)
  .map(({ profile }) => [profile.shoulderX, profile.shoulderY])
const flank = { field: signedDistance(border), turnEdge: false }
const arches = wheels.map((axle) => (x, y) => Math.hypot(x - axle, y - axleY) - archRadius)

const frontDoor = signedDistance(
  [
    [-1.23, 0.42],
    [-0.285, 0.42],
    [-0.285, 1.813],
    [-0.395, 1.783],
    [-0.56, 1.682],
    [-1.23, 1.195],
  ],
  0.02,
)
const slider = rect(0.2975, 1.1165, 1.125, 1.433, 0.022)
const daylight = signedDistance(
  [
    [-1.09, 1.245],
    [1.88, 1.245],
    [1.797, 1.735],
    [-0.365, 1.735],
    [-0.55, 1.62],
  ],
  0.04,
)
const panes = [
  signedDistance(
    [
      [-0.9, 1.255],
      [-0.365, 1.255],
      [-0.365, 1.72],
      [-0.38, 1.72],
      [-0.53, 1.612],
      [-0.9, 1.333],
    ],
    0.025,
  ),
  rect(0.299, 1.49, 1.012, 0.516, 0.045),
  signedDistance(
    [
      [0.96, 1.268],
      [1.844, 1.268],
      [1.767, 1.71],
      [0.96, 1.71],
    ],
    0.037,
  ),
]
const track = rect(1.55, 1.128, 1.3, 0.021, 0.01)
const fuel = rect(2.02, 0.965, 0.172, 0.172, 0.031)
const cups = [rect(-0.415, 1.043, 0.205, 0.078, 0.036), rect(-0.132, 1.043, 0.205, 0.078, 0.036)]
const waist = 0.716
const bumpers = [
  (u, v, p) => Math.max(p.y - waist, p.x - wheels[0]),
  (u, v, p) => Math.max(p.y - waist + 0.012, wheels[1] - p.x),
]

function flanks(a, s) {
  const surface = side(s)
  const grid = (x0, x1, y0, y1, step = 0.115, rise = Math.min(step, 0.078)) => [
    span(x0, x1, step),
    span(y0, y1, rise),
  ]
  const sheet = (area, cuts) => skin(a, paint, surface, ...grid(...area), { cuts, lip: 0.017 })
  const glazed = beyond(daylight)
  const wells = arches.map((f) => beyond(f))
  sheet([-1.26, -0.26, 0.39, 1.84], [within(frontDoor, gap), glazed, beyond(cups[0])])
  sheet([-0.27, 0.87, 0.39, 1.84], [within(slider, gap), glazed, beyond(cups[1])])
  const body = [
    flank,
    beyond(frontDoor, gap),
    beyond(slider, gap),
    glazed,
    ...wells,
    beyond(track),
    ...bumpers.map((f) => beyond(f, gap)),
  ]
  if (s > 0) body.push(beyond(fuel, gap))
  sheet([-2.36, 2.5, 0.28, 1.95], body)
  sheet([-2.36, -1.8, 0.28, 0.74], [flank, within(bumpers[0], gap), wells[0]])
  sheet([1.42, 2.5, 0.28, 0.74], [flank, within(bumpers[1], gap), wells[1]])
  if (s > 0) sheet([1.92, 2.12, 0.87, 1.06], [within(fuel, gap)])

  const seam = (area, f, reach = 0.013) =>
    skin(a, hollow, surface, ...grid(...area, 0.17, 0.17), {
      cuts: [flank, within(f, -reach), beyond(f, -reach)],
      lift: -0.016,
    })
  seam([-1.29, -0.22, 0.36, 1.87], frontDoor)
  seam([-0.31, 0.9, 0.36, 1.87], slider)
  for (const [f, x0, x1] of [
    [bumpers[0], -2.36, -1.8],
    [bumpers[1], 1.42, 2.5],
  ])
    skin(a, hollow, surface, ...grid(x0, x1, waist - 0.03, waist + 0.018, 0.1), {
      cuts: [flank],
      lift: -0.016,
    })
  if (s > 0) seam([1.9, 2.14, 0.85, 1.08], fuel)
  skin(a, plastic, surface, ...grid(0.88, 2.22, 1.112, 1.144, 0.12), {
    cuts: [within(track, -0.003)],
    lift: -0.015,
  })
  tube(
    a,
    steel,
    span(0.92, 2.18, 0.2).map((x) => [x, 1.123, s * (width(x, 1.123) - 0.012)]),
    0.0032,
    6,
  )

  const pillars = [within(daylight, 0.0015), ...panes.map((f) => beyond(f))]
  for (const cut of [within((x) => x + 0.265, gap), (x) => -x - 0.265 + gap])
    skin(a, plastic, surface, ...grid(-1.15, 1.95, 1.19, 1.79, 0.17, 0.15), {
      cuts: [...pillars, cut, beyond((x) => Math.abs(x - 0.86), gap)],
      lift: -0.0035,
      lip: 0.016,
    })
  for (const x of [-0.265, 0.86])
    skin(a, hollow, surface, [x - 0.02, x + 0.02], span(1.19, 1.79, 0.15), { lift: -0.012 })
  for (const [i, f] of panes.entries())
    skin(
      a,
      i ? tint : clear,
      surface,
      ...grid(
        ...[
          [-0.95, -0.33],
          [-0.22, 0.82],
          [0.91, 1.9],
        ][i],
        1.21,
        1.78,
        0.1,
      ),
      {
        cuts: [within(f, -0.004)],
        lift: -0.0075,
      },
    )
  for (const [x0, x1] of [
    [-1.09, -0.271],
    [-0.259, 0.854],
    [0.866, 1.9],
  ])
    tube(
      a,
      plastic,
      span(x0, x1, 0.25).map((x) => [x, 1.2065, s * (width(x, 1.2065) - 0.0005)]),
      0.0055,
      6,
    )

  skin(a, cloth, surface, ...grid(-1.7, 2.5, 0.4, 1.95, 0.23, 0.19), {
    cuts: [flank, ...panes.map((f) => beyond(f, 0.004)), ...arches.map((f) => beyond(f, 0.03))],
    lift: -0.045,
    inward: true,
    lip: 0.036,
  })

  for (const [x, w] of [
    [-0.7615, 0.94],
    [0.2975, 1.055],
  ]) {
    const strip = rect(x, 0.7, w, 0.052, 0.013)
    const raised = relief(surface, (u, v) => 0.012 * smoothstep(-strip(u, v), -0.001, 0.012))
    skin(a, plastic, raised, span(x - w / 2, x + w / 2, 0.11), span(0.674, 0.726, 0.0066), {
      cuts: [within(strip)],
      lip: 0.004,
    })
  }
  for (const [i, cup] of cups.entries()) {
    const x = i ? -0.132 : -0.415
    const pressed = relief(surface, (u, v) => -0.021 * smoothstep(-cup(u, v), 0, 0.027))
    skin(a, paint, pressed, span(x - 0.104, x + 0.104, 0.016), span(1.002, 1.084, 0.0091), {
      cuts: [within(cup)],
    })
    const z = s * (width(x, 1.047) + 0.008)
    mesh(a, easedBox(0.182, 0.027, 0.017, 0.007), plastic, x, 1.05, z)
    for (const e of [-1, 1])
      mesh(a, easedBox(0.022, 0.022, 0.026, 0.004), plastic, x + e * 0.076, 1.05, z - s * 0.014)
    if (!i) stud(a, steel, x + 0.123, 1.05, s * (width(x + 0.123, 1.05) + 0.0005), 0.0085, 0.004, 14)
  }
  for (const [x, y, m] of [
    [-2.215, 0.63, amber],
    [2.27, 0.61, red],
  ])
    skin(a, m, surface, ...grid(x - 0.05, x + 0.05, y - 0.017, y + 0.017, 0.025), {
      cuts: [rect(x, y, 0.09, 0.027, 0.008)],
      lift: 0.0035,
      lip: 0.004,
    })
}

const hoodFront = along(-2.415, 0.985),
  hoodRear = along(-1.49, 1.236)
const screenLow = along(-1.31, 1.3),
  screenHigh = along(-0.5, 1.885)
const gateTop = along(2.24, 1.948),
  gateLow = along(2.63, 0.745)
const mirrored = (points, r) =>
  spread(signedDistance([...points, ...points.map(([t, q]) => [t, -q]).reverse()], r))
const hoodEdge = new T.SplineCurve(
  [
    [0.012, 0],
    [0.016, 0.3],
    [0.045, 0.53],
    [0.115, 0.67],
    [0.25, 0.755],
    [0.55, 0.81],
    [hoodRear - hoodFront - 0.012, 0.838],
  ].map(([t, q]) => new T.Vector2(hoodFront + t, q)),
)
const hood = mirrored(
  hoodEdge
    .getPoints(30)
    .slice(1)
    .map(({ x, y }) => [x, y]),
  0.012,
)
const cowl = mirrored(
  [
    [hoodRear + 0.018, 0.8],
    [screenLow - 0.012, 0.83],
  ],
  0.012,
)
const screen = mirrored(
  [
    [screenLow + 0.05, 0.835],
    [screenHigh - 0.05, 0.685],
  ],
  0.05,
)
const gate = mirrored(
  [
    [gateTop + 0.03, 0.755],
    [along(2.5, 1.68), 0.785],
    [gateLow - 0.03, 0.785],
  ],
  0.03,
)
const rearGlass = mirrored(
  [
    [along(2.465, 1.8), 0.62],
    [along(2.57, 1.36), 0.66],
  ],
  0.055,
)
const recess = rect((along(2.62, 0.97) + along(2.63, 0.79)) / 2, 0, 0.2, 0.45, 0.022)
const plateWell = spread(recess)
const lampLow = along(-2.56, 0.765),
  lampHigh = along(-2.475, 0.93)
const eye = (s) =>
  spread((t, q) =>
    signedDistance(
      [
        [lampLow + 0.036, 0.6],
        [lampLow + 0.026, 0.985],
        [lampHigh + 0.045, 0.985],
        [lampHigh + 0.012, 0.87],
        [lampHigh - 0.018, 0.63],
      ],
      0.026,
    )(t, s * q),
  )
const headlamps = [eye(-1), eye(1)]
const tailTop = along(2.555, 1.43),
  tailLow = along(2.622, 0.985)
const tailField = (s) =>
  spread((t, q) =>
    signedDistance(
      [
        [tailTop + 0.04, 0.875],
        [tailLow - 0.03, 0.865],
        [tailLow - 0.03, 0.985],
        [tailTop + 0.04, 0.975],
      ],
      0.03,
    )(t, s * q),
  )
const taillamps = [tailField(-1), tailField(1)]
const grilleAt = (lampLow + lampHigh) / 2
const grille = spread(rect(grilleAt, 0, 0.122, 0.96, 0.035))
const intakeAt = along(-2.615, 0.455)
const intake = mirrored(
  [
    [intakeAt - 0.035, 0.44],
    [intakeAt + 0.03, 0.49],
  ],
  0.025,
)
const fogs = [-1, 1].map((s) => spread(rect(intakeAt + 0.01, 0.69 * s, 0.12, 0.17, 0.045)))
const bumperTop = along(-2.585, 0.716),
  bumperBack = along(2.668, 0.718)

function envelope(a) {
  const sheet = (t0, t1, cuts, lip = 0.017) => skin(a, paint, shell, stations(t0, t1), across, { cuts, lip })
  sheet(0, bumperTop + 0.05, [within(bumpers[0], gap), beyond(intake), ...fogs.map((f) => beyond(f))])
  sheet(bumperTop - 0.05, hoodRear + 0.13, [
    beyond(bumpers[0], gap),
    beyond(hood, gap),
    beyond(cowl),
    beyond(grille),
    beyond(screen),
    ...headlamps.map((f) => beyond(f)),
  ])
  sheet(hoodFront - 0.02, hoodRear + 0.02, [within(hood, gap)])
  sheet(hoodRear + 0.13, gateTop + 0.1, [beyond(cowl), beyond(screen), beyond(gate, gap)])
  sheet(gateTop + 0.1, bumperBack + 0.05, [
    beyond(gate, gap),
    ...taillamps.map((f) => beyond(f)),
    beyond(bumpers[1], gap),
  ])
  sheet(gateTop - 0.02, gateLow + 0.02, [within(gate, gap), beyond(rearGlass), beyond(plateWell)])
  sheet(bumperBack - 0.05, end, [within(bumpers[1], gap)])

  const seam = (t0, t1, f) =>
    skin(a, hollow, shell, stations(t0, t1, 0.16), across, {
      cuts: [within(f, -0.013), beyond(f, -0.013)],
      lift: -0.016,
    })
  seam(hoodFront - 0.05, hoodRear + 0.05, hood)
  seam(gateTop - 0.05, gateLow + 0.05, gate)
  for (const t of [bumperTop, bumperBack])
    skin(a, hollow, shell, stations(t - 0.03, t + 0.03), across, { lift: -0.0165 })
  skin(a, plastic, shell, stations(hoodRear - 0.02, screenLow + 0.02), across, {
    cuts: [within(cowl, -0.008)],
    lift: -0.008,
  })
  for (let i = -17; i <= 17; i++) {
    if (Math.abs(i) < 2) continue
    const t = (hoodRear + screenLow) / 2 + 0.008,
      v = (i * 0.041 * middle) / 0.83
    skin(a, hollow, shell, [t - 0.028, t + 0.028], [v - 0.0085, v + 0.0085], { lift: -0.0072 })
  }

  const glaze = (f, m, t0, t1, edge) => {
    skin(a, m, shell, stations(t0, t1, 0.11), across, { cuts: [within(f, 0.003)], lift: -0.0025 })
    skin(a, hollow, shell, stations(t0, t1, 0.155), across, {
      cuts: [within(f, -0.006), beyond(f, -edge)],
      lift: -0.0055,
      lip: 0.018,
    })
  }
  glaze(screen, clear, screenLow - 0.02, screenHigh + 0.02, 0.034)
  glaze(rearGlass, tint, along(2.45, 1.88), along(2.59, 1.26), 0.03)
  skin(a, cloth, shell, stations(hoodRear - 0.12, gateLow + 0.02, 0.17), across, {
    cuts: [beyond(screen, -0.026), beyond(rearGlass, -0.022)],
    lift: -0.045,
    inward: true,
    lip: 0.038,
  })
  for (const s of [-1, 1])
    skin(
      a,
      plastic,
      shell,
      stations(screenHigh + 0.02, gateTop - 0.01, 0.2),
      s < 0 ? [-0.846, -0.834] : [0.834, 0.846],
      { lift: 0.0016, lip: 0.003, rim: true },
    )
}

const wing = (s, from, to, step) =>
  (from < middle && to > middle
    ? [...span(from, middle, step), ...span(middle, to, step).slice(1)]
    : span(from, to, step)
  )
    .map((v) => v * s)
    .sort((a, b) => a - b)
function aside(t, q) {
  let low = 0,
    high = 1
  for (let i = 0; i < 24; i++) {
    const v = (low + high) / 2
    if (shell.at(t, v).q < q) low = v
    else high = v
  }
  return low
}
const spot = (t, v, lift = 0) => shell.at(t, v).addScaledVector(normalAt(shell, t, v), lift)
const across01 = (z, flat) => (z / flat) * middle

function frontFascia(a) {
  const sheet = (m, t0, t1, options) => skin(a, m, shell, stations(t0, t1, 0.05), across, options)
  sheet(hollow, lampLow - 0.02, lampHigh + 0.02, { cuts: [within(grille, -0.01)], lift: -0.045 })
  sheet(plastic, lampLow - 0.03, lampHigh + 0.03, {
    cuts: [within(grille, 0.0005), beyond(grille, -0.012)],
    lift: -0.002,
    lip: 0.03,
  })
  for (const i of [-1, 0, 1]) {
    const bar = spread(rect(grilleAt + i * 0.031, 0, 0.0135, 0.95, 0.005))
    const t = grilleAt + i * 0.031
    skin(a, i ? plastic : alloy, shell, [t - 0.008, t, t + 0.008], across, {
      cuts: [within(bar)],
      lift: -0.009,
      lip: 0.016,
    })
  }
  for (let i = -5; i <= 5; i++) {
    const v = across01(i * 0.082, 0.62)
    skin(a, plastic, shell, span(lampLow, lampHigh, 0.05), [v - 0.003, v + 0.003], {
      cuts: [within(grille)],
      lift: -0.02,
      lip: 0.012,
      rim: true,
    })
  }
  sheet(hollow, intakeAt - 0.09, intakeAt + 0.09, { cuts: [within(intake, -0.01)], lift: -0.05 })
  for (const i of [-1, 0, 1]) {
    const t = intakeAt + i * 0.032
    skin(a, plastic, shell, [t - 0.007, t, t + 0.007], across, {
      cuts: [within(intake)],
      lift: -0.018,
      lip: 0.02,
      rim: true,
    })
  }
  for (const [i, s] of [-1, 1].entries()) {
    const f = fogs[i]
    const pocket = relief(shell, (t, v, p) => -0.004 - 0.032 * smoothstep(-f(t, v, p), 0, 0.022))
    const vs = wing(s, 0.6, 0.93, 0.021)
    skin(a, plastic, pocket, span(intakeAt - 0.055, intakeAt + 0.075, 0.013), vs, {
      cuts: [within(f, -0.003)],
    })
    const beam = s * aside(intakeAt + 0.01, 0.685)
    const at = spot(intakeAt + 0.01, beam, -0.033)
    const lamp = group(a, ...at.toArray())
    lamp.quaternion.setFromUnitVectors(V(0, 0, 1), normalAt(shell, intakeAt + 0.01, beam))
    stud(lamp, steel, 0, 0, 0.002, 0.036, 0.018, 24)
    mesh(lamp, new T.SphereGeometry(0.034, 20, 6, 0, 2 * Math.PI, 0, 0.75).rotateX(half), clear, 0, 0, -0.011)

    const lens = headlamps[i]
    const wrap = wing(s, 0.7, 1, 0.03)
    const ts = stations(lampLow - 0.01, lampHigh + 0.08, 0.026)
    const bowl = relief(shell, (t, v, p) => -0.004 - 0.045 * smoothstep(-lens(t, v, p), 0, 0.03))
    skin(a, alloy, bowl, ts, wrap, { cuts: [within(lens)] })
    skin(a, clear, shell, ts, wrap, { cuts: [within(lens, 0.0016)], lift: 0.0015, lip: 0.004 })
    skin(a, plastic, shell, ts, wrap, { cuts: [within(lens, 0.001), beyond(lens, -0.007)], lift: -0.0025 })
    const mid = (lampLow + lampHigh) / 2 + 0.006
    for (const [q, r] of [
      [0.672, 0.047],
      [0.792, 0.047],
    ]) {
      const pt = spot(mid - 0.004, s * aside(mid, q), -0.047)
      const barrel = group(a, ...pt.toArray())
      barrel.quaternion.setFromUnitVectors(V(0, 0, 1), V(-1, 0.02, s * 0.16).normalize())
      const cone = new T.LatheGeometry(
        [
          [0.012, -0.004],
          [r * 0.6, 0.004],
          [r * 0.93, 0.02],
          [r, 0.031],
          [r * 1.06, 0.031],
          [r * 1.06, 0.002],
        ]
          .reverse()
          .map(([x, y]) => new T.Vector2(x, y)),
        28,
      )
      mesh(barrel, cone.rotateX(half), steel, 0, 0, 0)
      mesh(barrel, new T.SphereGeometry(0.013, 12, 8), enamel, 0, 0, 0.008)
    }
    const signal = spread((t, q) => rect(mid + 0.006, 0.93 * s, 0.1, 0.09, 0.02)(t, q))
    skin(
      a,
      amber,
      relief(shell, (t) => -0.02 + 0.0012 * Math.cos(t * 420)),
      span(mid - 0.05, mid + 0.062, 0.005),
      wing(s, 0.88, 0.99, 0.03),
      { cuts: [within(signal)], lip: 0.012 },
    )
  }
  const holder = spot(along(-2.612, 0.565), 0, 0.006)
  plate(a, holder.x - 0.004, holder.y, -half)

  const blade = (from, to, lift, t) =>
    span(from, to, 0.07).map((z) => spot(t(z), across01(z, 0.83), lift).toArray())
  for (const [z0, z1, rise] of [
    [-0.69, -0.06, 0.02],
    [0.0, 0.63, 0.02],
  ]) {
    const t = (z) => screenLow + 0.052 + rise * ((z1 - z) / (z1 - z0))
    tube(a, plastic, blade(z0, z1, 0.006, t), 0.0045, 6)
    tube(a, plastic, blade(z0 + 0.015, z1 - 0.015, 0.0145, t), 0.0062, 8)
    const pivot = spot(screenLow - 0.034, across01(z1 - 0.03, 0.83), 0.004)
    const bend = spot(screenLow + 0.012, across01(z1 - 0.12, 0.83), 0.026)
    const join = spot(t((z0 + z1) / 2), across01((z0 + z1) / 2, 0.83), 0.022)
    tube(
      a,
      plastic,
      [
        pivot.toArray(),
        pivot
          .clone()
          .lerp(bend, 0.6)
          .add(V(0, 0.012, 0))
          .toArray(),
        bend.toArray(),
        join.toArray(),
      ],
      0.0072,
      8,
    )
    cylinder(a, plastic, pivot.x, pivot.y + 0.007, pivot.z, 0.019, 0.026, 16)
  }
  for (const z of [-0.36, 0.36])
    mesh(
      a,
      easedBox(0.035, 0.013, 0.05, 0.005),
      plastic,
      ...spot(hoodRear - 0.14, across01(z, 0.8), 0.004).toArray(),
    )
  const mast = spot(along(-1.66, 1.205), -0.9, 0.012)
  cylinder(a, plastic, mast.x, mast.y, mast.z, 0.017, 0.045, 14)
  tube(
    a,
    plastic,
    [mast.toArray(), [mast.x + 0.1, 1.5, mast.z + 0.012], [mast.x + 0.215, 1.93, mast.z + 0.03]],
    0.0028,
    6,
  )
}

function plate(a, x, y, yaw) {
  const p = group(a, x, y, 0, yaw)
  mesh(p, easedBox(0.322, 0.168, 0.008, 0.003), plastic, 0, 0, -0.002)
  mesh(p, easedBox(0.302, 0.15, 0.006, 0.0025), enamel, 0, 0, 0.0025)
  for (const s of [-1, 1]) {
    mesh(p, easedBox(0.284, 0.0025, 0.002, 0.0008), alloy, 0, s * 0.067, 0.006)
    mesh(p, easedBox(0.0025, 0.134, 0.002, 0.0008), alloy, s * 0.142, 0, 0.006)
    for (const t of [-1, 1]) stud(p, steel, s * 0.089, t * 0.058, 0.0068, 0.0055, 0.003, 6)
  }
}

function tail(a) {
  for (const [i, s] of [-1, 1].entries()) {
    const f = taillamps[i]
    const vs = wing(s, 0.79, 1, 0.021)
    const split = [along(2.578, 1.31), along(2.604, 1.17)]
    skin(a, hollow, shell, span(tailTop - 0.01, tailLow + 0.01, 0.06), vs, {
      cuts: [within(f, -0.006)],
      lift: -0.012,
    })
    const band = (t0, t1) => [within(f, 0.002), (t) => t0 + 0.0014 - t, (t) => t - t1 + 0.0014]
    const ribs = relief(
      shell,
      (t, v, p) => 0.001 + 0.007 * smoothstep(-f(t, v, p), 0, 0.022) + 0.0005 * Math.cos(t * 419),
    )
    for (const [t0, t1, m] of [
      [tailTop, split[0], red],
      [split[0], split[1], alloy],
      [split[1], tailLow, red],
    ])
      skin(a, m, ribs, span(t0, t1, 0.0075), vs, { cuts: band(t0, t1), lip: 0.008 })
    skin(
      a,
      clear,
      relief(shell, (t, v, p) => 0.003 + 0.007 * smoothstep(-f(t, v, p), 0, 0.022)),
      span(...split, 0.05),
      vs,
      { cuts: band(...split) },
    )
    const reflector = spread(rect(along(2.71, 0.55), 0.71 * s, 0.042, 0.2, 0.012))
    skin(a, red, shell, stations(along(2.71, 0.6), along(2.71, 0.5), 0.02), wing(s, 0.62, 0.86, 0.04), {
      cuts: [within(reflector)],
      lift: 0.003,
      lip: 0.004,
    })
  }
  const at = (along(2.62, 0.97) + along(2.63, 0.79)) / 2
  skin(a, paint, shell, stations(at - 0.12, at + 0.12, 0.05), across, {
    cuts: [within(plateWell, -0.004)],
    lift: -0.018,
  })
  const well = spot(at, 0, -0.012)
  plate(a, well.x, well.y - 0.006, half)
  const pull = spot(along(2.62, 1.0), 0, 0.012)
  const pad = mesh(a, easedBox(0.034, 0.046, 0.56, 0.011), plastic, pull.x, pull.y + 0.018, 0)
  pad.rotation.z = 0.06
  for (const s of [-1, 1])
    mesh(a, easedBox(0.018, 0.008, 0.045, 0.002), enamel, pull.x + 0.001, pull.y - 0.009, s * 0.115)
  const high = along(2.45, 1.902)
  skin(a, red, shell, stations(high - 0.012, high + 0.012, 0.012), across, {
    cuts: [spread(rect(high, 0, 0.02, 0.3, 0.007))],
    lift: 0.003,
    lip: 0.005,
  })

  const pad0 = along(2.65, 0.728),
    pad1 = along(2.7, 0.668)
  const tread = relief(shell, (t) => 0.0035 + 0.0016 * Math.cos((t - pad0) * 420))
  skin(a, plastic, tread, span(pad0, pad1, 0.005), across, {
    cuts: [spread(rect((pad0 + pad1) / 2, 0, pad1 - pad0 - 0.002, 1.24, 0.012))],
    lip: 0.005,
  })

  const wiperAt = (z) => along(2.57, 1.36) - 0.02 - 0.03 * Math.abs(z)
  tube(
    a,
    plastic,
    span(-0.02, 0.36, 0.08).map((z) => spot(wiperAt(z), across01(z, 0.77), 0.007).toArray()),
    0.0055,
    6,
  )
  const pivot = spot(along(2.584, 1.285), 0, 0.012)
  tube(
    a,
    plastic,
    [
      pivot.toArray(),
      spot(wiperAt(0.08) + 0.03, across01(0.07, 0.77), 0.024).toArray(),
      spot(wiperAt(0.18), across01(0.18, 0.77), 0.016).toArray(),
    ],
    0.0075,
    8,
  )
  stud(group(a, pivot.x, pivot.y, pivot.z, half), plastic, 0, 0, 0, 0.022, 0.026, 18)

  tube(
    a,
    steel,
    [
      [1.75, 0.255, -0.52],
      [2.3, 0.25, -0.56],
      [2.61, 0.243, -0.57],
      [2.685, 0.236, -0.57],
    ],
    0.024,
    14,
  )
  stud(group(a, 2.6855, 0.236, -0.57, half), hollow, 0, 0, 0, 0.0195, 0.002, 14)
}

const tireRadius = 0.345
function wheel(a, x, s) {
  const w = group(a, x, axleY, s * 0.853, s > 0 ? 0 : Math.PI)
  // Profiles run from the inner bead, across the tread, to the outer bead so they face outward.
  const lathe = (material, points, n = 60) => {
    const g = new T.LatheGeometry(
      points.map(([r, z]) => new T.Vector2(r, z)),
      n,
    ).rotateX(half)
    if (material !== alloy && points[0][0] > 0.225) {
      const { position } = g.attributes
      for (let i = 0; i < position.count; i++) {
        const y = position.getY(i)
        if (y < -0.2) position.setZ(i, position.getZ(i) * (1 + 0.045 * smoothstep(-y, 0.2, 0.33)))
        position.setY(i, Math.max(-axleY, y))
      }
    }
    return mesh(w, g, material, 0, 0, 0)
  }
  const wall = [
    [0.226, 0.078],
    [0.236, 0.09],
    [0.245, 0.0945],
    [0.249, 0.0935],
    [0.262, 0.1],
    [0.284, 0.105],
    [0.303, 0.1035],
    [0.306, 0.1048],
    [0.311, 0.1035],
    [0.327, 0.0965],
    [0.339, 0.086],
  ]
  const tread = [
    [0.339, 0.086],
    [0.3435, 0.075],
    [tireRadius, 0.058],
  ]
  const grooves = [-0.04, 0, 0.04]
  lathe(
    plastic,
    [0, 5, 9, 10].map((i) => [wall[i][0], -wall[i][1]]),
    48,
  )
  lathe(plastic, [...wall].reverse())
  lathe(
    plastic,
    tread.map(([r, z]) => [r, -z]),
  )
  lathe(plastic, [...tread].reverse())
  let edge = -0.058
  for (const z of [...grooves, 0.0635]) {
    lathe(plastic, [
      [tireRadius, edge],
      [tireRadius, z - 0.0055],
    ])
    if (z < 0.05) {
      lathe(
        hollow,
        [
          [tireRadius, z - 0.0055],
          [tireRadius - 0.008, z - 0.003],
        ],
        40,
      )
      lathe(
        hollow,
        [
          [tireRadius - 0.008, z - 0.003],
          [tireRadius - 0.008, z + 0.003],
        ],
        40,
      )
      lathe(
        hollow,
        [
          [tireRadius - 0.008, z + 0.003],
          [tireRadius, z + 0.0055],
        ],
        40,
      )
    }
    edge = z + 0.0055
  }
  for (let i = 0; i < 44; i++) {
    const angle = (2 * Math.PI * (i + 0.5)) / 44
    if (Math.sin(angle) < -0.95) continue
    const sipe = mesh(
      w,
      new T.PlaneGeometry(0.0055, 0.022),
      hollow,
      Math.cos(angle) * 0.3435,
      Math.sin(angle) * 0.3435,
      0.073,
    )
    const out = V(Math.cos(angle), Math.sin(angle), 0.16).normalize()
    const run = V(-Math.sin(angle), Math.cos(angle), 0)
    sipe.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(run, out.clone().cross(run), out))
    sipe.position.addScaledVector(out, 0.0012)
  }
  lathe(
    alloy,
    [
      [0.206, 0.045],
      [0.215, 0.076],
      [0.222, 0.087],
      [0.2285, 0.0895],
      [0.2315, 0.084],
      [0.23, 0.076],
    ].reverse(),
    56,
  )
  lathe(
    hollow,
    [
      [0.02, 0.012],
      [0.21, 0.012],
    ].reverse(),
    36,
  )
  lathe(
    alloy,
    [
      [0.118, 0.018],
      [0.118, 0.027],
      [0.04, 0.031],
    ],
    36,
  )

  const dish = {
    sign: 1,
    at(px, py) {
      const r = Math.hypot(px, py)
      const fold = Math.cos(7 * Math.atan2(py, px) + Math.PI)
      const ridge = 0.004 * fold * smoothstep(r, 0.05, 0.11) * (1 - smoothstep(r, 0.17, 0.205))
      return V(
        px,
        py,
        0.083 + 0.021 * smoothstep(r, 0.215, 0.09) - 0.008 * smoothstep(r, 0.07, 0.045) + ridge,
      )
    },
  }
  const holes = Array.from({ length: 7 }, (_, i) => {
    const angle = (2 * Math.PI * i) / 7,
      c = Math.cos(angle),
      n = Math.sin(angle)
    const slot = signedDistance(
      [
        [0.112, -0.012],
        [0.177, -0.043],
        [0.186, 0],
        [0.177, 0.043],
        [0.112, 0.012],
      ],
      0.01,
    )
    return (px, py) => -slot(c * px + n * py, c * py - n * px)
  })
  const steps = span(-0.22, 0.22, 0.037)
  skin(w, alloy, dish, steps, steps, {
    cuts: [(px, py) => Math.hypot(px, py) - 0.2165, ...holes],
    lip: 0.013,
    bevel: 0.0018,
  })
  stud(w, alloy, 0, 0, 0.097, 0.031, 0.012, 24)
  stud(w, plastic, 0, 0, 0.1035, 0.024, 0.002, 24)
  for (let i = 0; i < 5; i++) {
    const angle = half + (2 * Math.PI * i) / 5
    stud(w, steel, Math.cos(angle) * 0.0525, Math.sin(angle) * 0.0525, 0.0995, 0.0095, 0.013, 6)
  }
  footprint(a, x, 0, s * 0.853, 0.17, 0.2, 0.03)

  const liner = {
    sign: s,
    at: (angle, z) => V(x + 0.418 * Math.cos(angle), axleY + 0.418 * Math.sin(angle), s * z),
  }
  skin(a, hollow, liner, span(-0.09, Math.PI + 0.09, 0.17), [0.56, 0.68, 0.8, 0.91, 0.975], { inward: true })
  const wallIn = mesh(a, new T.CircleGeometry(0.42, 22, -0.09, Math.PI + 0.18), hollow, x, axleY, s * 0.56)
  if (s < 0) wallIn.rotation.set(0, Math.PI, 0)
}

function mirrors(a) {
  for (const s of [-1, 1]) {
    const m = group(a, -1.0, 1.335, s * 1.108)
    const shape = new T.SphereGeometry(1, 24, 16)
    const { position } = shape.attributes
    const swell = (n, k) => Math.sign(n) * Math.abs(n) ** k
    for (let i = 0; i < position.count; i++) {
      const x = swell(position.getX(i), 0.72),
        y = swell(position.getY(i), 0.6),
        z = swell(position.getZ(i), 0.6)
      position.setXYZ(i, Math.min(0.026, x * 0.078), y * 0.098, z * 0.102 * (1 - 0.09 * s * z))
    }
    shape.computeVertexNormals()
    const { uv } = shape.attributes
    for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.35, 0.65)
    mesh(m, shape, paint, 0, 0, 0)
    mesh(m, easedBox(0.008, 0.158, 0.164, 0.0035), plastic, 0.0265, 0, 0)
    mesh(m, easedBox(0.004, 0.139, 0.145, 0.0015), steel, 0.0302, 0, 0)
    mesh(a, easedBox(0.072, 0.046, 0.17, 0.016), plastic, -1.005, 1.272, s * 1.005)
    mesh(a, easedBox(0.13, 0.055, 0.02, 0.008), plastic, -1.0, 1.262, s * (width(-1, 1.262) + 0.003))
  }
}

function cabin(a) {
  const part = (m, x, y, z, w, h, d, r) => mesh(a, easedBox(w, h, d, r), m, x, y, z)
  trim(a, cloth, 0.48, 0.43, 0, 3.75, 0.035, 1.28)
  trim(a, cloth, -0.19, 0.43, 0, 2.35, 0.034, 1.82)
  trim(a, hollow, -1.43, 0.79, 0, 0.16, 0.813, 1.91)
  trim(a, plastic, -1.294, 1.15, 0, 0.314, 0.135, 1.87)
  trim(a, hollow, 2.395, 0.721, 0, 0.085, 0.774, 1.717)
  const dash = part(plastic, -1.17, 1.115, 0, 0.44, 0.2, 1.66, 0.06)
  dash.rotation.z = -0.09
  part(plastic, -1.04, 0.86, 0, 0.27, 0.62, 0.42, 0.04)
  part(plastic, -0.96, 1.245, 0.4, 0.19, 0.055, 0.36, 0.025)
  part(hollow, -0.875, 1.03, 0, 0.012, 0.13, 0.2, 0.004)
  part(enamel, -1.09, 1.222, -0.34, 0.23, 0.004, 0.17, 0.0015).rotation.z = -0.09
  const column = group(a, -0.79, 1.1, 0.4, half)
  const ring = group(column, 0, 0, 0)
  ring.rotation.x = -0.42
  mesh(ring, new T.TorusGeometry(0.182, 0.0145, 10, 36), plastic, 0, 0, 0)
  mesh(ring, easedBox(0.14, 0.1, 0.045, 0.02), plastic, 0, -0.01, -0.012)
  mesh(ring, easedBox(0.35, 0.03, 0.016, 0.006), plastic, 0, 0.005, -0.01)
  mesh(ring, easedBox(0.036, 0.17, 0.016, 0.006), plastic, 0, -0.09, -0.01)
  tube(
    a,
    plastic,
    [
      [-0.8, 1.09, 0.4],
      [-1.08, 1.0, 0.4],
    ],
    0.035,
    10,
  )

  const seat = (x, z, d) => {
    part(cloth, x, 0.72, z, 0.52, 0.16, d, 0.05)
    trim(a, plastic, x, 0.54, z, 0.4, 0.2, d * 0.8)
    part(cloth, x + 0.29, 1.07, z, 0.135, 0.63, d * 0.97, 0.055).rotation.z = -0.2
    for (const e of d > 0.8 ? [-0.36, 0.36] : [0]) {
      part(cloth, x + 0.385, 1.49, z + e, 0.095, 0.17, 0.27, 0.04).rotation.z = -0.12
      for (const k of [-1, 1]) cylinder(a, steel, x + 0.365, 1.4, z + e + k * 0.06, 0.006, 0.1, 8)
    }
  }
  seat(-0.44, 0.42, 0.52)
  seat(-0.44, -0.42, 0.52)
  seat(0.52, 0, 1.36)
  part(plastic, -0.42, 0.72, 0, 0.42, 0.3, 0.2, 0.03)
  mesh(a, easedBox(0.022, 0.07, 0.235, 0.01), plastic, -0.66, 1.7, 0)
  cylinder(a, plastic, -0.67, 1.75, 0, 0.009, 0.09, 8)

  const cone = group(a, 1.95, 0.45, -0.4)
  mesh(cone, easedBox(0.31, 0.03, 0.31, 0.01), plastic, 0, 0.015, 0)
  mesh(cone, new T.CylinderGeometry(0.024, 0.118, 0.66, 24, 5), amber, 0, 0.36, 0)
  for (const [y, h] of [
    [0.52, 0.07],
    [0.4, 0.1],
  ]) {
    const r = (v) => lerp(0.118, 0.024, (v - 0.03) / 0.66) + 0.0015
    mesh(cone, new T.CylinderGeometry(r(y + h / 2), r(y - h / 2), h, 24, 1, true), enamel, 0, y, 0)
  }
  for (const [x, z, y] of [
    [1.95, 0.34, 0.45],
    [1.42, 0.3, 0.45],
  ]) {
    part(cloth, x, y + 0.17, z, 0.43, 0.33, 0.55, 0.03)
    part(plastic, x, y + 0.35, z, 0.46, 0.035, 0.58, 0.012)
  }
}

function chassis(a) {
  const part = (x, y, z, w, h, d) => trim(a, hollow, x, y, z, w, h, d)
  part(0.02, 0.335, 0, 4.6, 0.07, 1.14)
  part(-0.19, 0.335, 0, 2.36, 0.07, 1.84)
  part(2.12, 0.345, 0, 0.55, 0.06, 1.72)
  cylinder(a, hollow, wheels[1], 0.3, 0, 0.034, 1.62, 12).rotation.x = half
  cylinder(a, hollow, wheels[0], axleY, 0, 0.026, 1.62, 12).rotation.x = half
  mesh(a, easedBox(0.52, 0.14, 0.3, 0.05), steel, 1.86, 0.262, -0.3)
  tube(
    a,
    steel,
    [
      [-0.9, 0.27, -0.18],
      [0.3, 0.262, -0.22],
      [1.62, 0.268, -0.3],
    ],
    0.026,
    10,
  )
}

export function serviceVan(p, block) {
  const x = 29.88,
    z = -13.52
  const scale = 0.93
  const a = group(p, x, 0, z)
  a.scale.setScalar(scale)
  a.name = 'service van'
  for (const s of [-1, 1]) {
    flanks(a, s)
    for (const axle of wheels) wheel(a, axle, s)
    block(x - scale, z + s * 1.108 * scale, 0.17 * scale, 0.21 * scale, true)
  }
  envelope(a)
  frontFascia(a)
  tail(a)
  mirrors(a)
  cabin(a)
  chassis(a)
  block(x + 0.01 * scale, z, 5.51 * scale, 2.03 * scale, true)
}
