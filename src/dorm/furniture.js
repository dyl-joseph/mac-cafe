import * as T from 'three'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { box, cylinder, easedBox, group, mat, mesh, tex, wood } from '../kit.js'
import { footprint } from '../contact.js'
import { inch } from './plan.js'

export const worktop = 30.38 * inch
const depth = 24 * inch
const sides = [-1, 1]
const iron = mat(0x323033, 0.39, 0.15)
const trim = mat(0x251f1e, 0.42)
const hardware = mat(0x58514b, 0.31, 0.48)
const rubber = mat(0x1a1919, 0.78)
const pull = new T.SphereGeometry(1, 20, 8, 0, Math.PI, 0, 1.88)
const bronze = mat(0x393332, 0.32, 0.41, { side: T.DoubleSide })
let laminate
function maple() {
  if (!laminate) {
    const map = tex('oak.jpg', 0.88, 1.37)
    map.rotation = Math.PI / 2
    laminate = mat(0xf4b86f, 0.5, 0, { map })
  }
  return laminate
}
let weave
function cotton(color) {
  weave ??= tex('weave.jpg')
  return mat(color, 0.92, 0, { map: weave })
}

function pin(p, x, y, z, radius, length) {
  cylinder(p, hardware, x, y, z, radius, length, 12).rotation.x = Math.PI / 2
}

function top(p, width, d) {
  box(p, trim, 0, worktop - 0.015, 0, width, 0.026, d, 0.003)
  box(p, wood(0xe6ac69, 1.25, 1), 0, worktop - 0.0015, 0, width - 0.003, 0.003, d - 0.003)
}

function pedestal(p, x, width, drawers) {
  const front = depth / 2 - 0.036
  const w = width - 0.04
  const face = maple()
  const h = worktop - 0.028
  box(p, face, x, h / 2, -0.286, w, h, 0.018)
  for (const side of sides) {
    const edge = x + side * (w / 2 + 0.009)
    box(p, face, edge, h / 2, -0.015, 0.018, h, 0.558)
    box(p, trim, edge, h / 2, front - 0.002, 0.018, h, 0.01, 0.002)
  }
  box(p, face, x, 0.031, -0.026, w, 0.062, 0.533)
  box(p, face, x, 0.071, -0.012, w, 0.018, 0.557)
  box(p, trim, x, 0.071, front, w, 0.019, 0.005)
  footprint(p, x, 0, -0.019, width, 0.547, 0.009)
  const pitch = (h - 0.083) / 3
  const bottom = h - drawers * pitch
  box(p, trim, x, (h + bottom) / 2, front - 0.012, w, h - bottom, 0.019)
  if (drawers === 1) box(p, face, x, bottom - 0.008, -0.014, w, 0.016, 0.554)
  for (let i = 0; i < drawers; i++) {
    const y = h - pitch * (i + 0.5)
    box(p, face, x, y, front - 0.009, w - 0.007, pitch - 0.006, 0.018, 0.002)
    mesh(p, pull, bronze, x, y + 0.007, front).scale.set(0.072, 0.022, 0.032)
  }
}

export function dresser() {
  const p = new T.Group()
  const width = 29.5 * inch
  top(p, width, depth)
  pedestal(p, 0, width - 0.014, 3)
  return p
}

export function desk() {
  const p = new T.Group()
  const w = 48 * inch
  const inner = w - 0.052
  const right = w / 2 - 0.016
  const hutch = 0.255
  const shelf = worktop + 0.465
  const face = maple()
  top(p, w, depth)
  pedestal(p, w / 2 - 0.207, 0.4, 1)
  box(p, face, -right, (worktop - 0.028) / 2, -0.011, 0.019, worktop - 0.028, 0.566)
  box(p, trim, -right, (worktop - 0.028) / 2, 0.274, 0.019, worktop - 0.028, 0.006)
  footprint(p, -right, 0, -0.011, 0.02, 0.566, 0.003)
  box(p, face, -0.19, worktop - 0.174, -0.281, 0.789, 0.29, 0.018)
  for (const side of sides) {
    const x = side * right
    box(p, face, x, worktop + 0.305, (hutch - depth - 0.005) / 2, 0.02, 0.61, hutch - 0.005)
    box(p, trim, x, worktop + 0.305, hutch - depth / 2 - 0.0025, 0.021, 0.61, 0.005)
  }
  box(p, face, 0, worktop + 0.315, -depth / 2 + 0.009, inner, 0.59, 0.018)
  box(p, trim, 0, worktop + 0.02, -depth / 2 + 0.012, inner, 0.014, 0.024)
  box(p, face, 0, shelf, (hutch - depth - 0.018) / 2, inner, 0.024, hutch - 0.018)
  box(p, face, 0, shelf + 0.018, hutch - depth / 2 - 0.009, inner, 0.06, 0.018)
  box(p, trim, 0, shelf + 0.055, hutch - depth / 2 - 0.009, inner, 0.014, 0.02, 0.002)
  return p
}

export function table() {
  const p = new T.Group()
  const w = 30 * inch,
    d = 19 * inch
  top(p, w, d)
  for (const side of sides) {
    const x = side * (w / 2 - 0.045)
    box(p, maple(), x, worktop - 0.06, 0, 0.018, 0.064, d - 0.09)
    box(p, maple(), 0, worktop - 0.06, side * (d / 2 - 0.045), w - 0.09, 0.064, 0.018)
    for (const end of sides) {
      const z = end * (d / 2 - 0.045)
      box(p, iron, x, (worktop - 0.02) / 2, z, 0.035, worktop - 0.036, 0.035, 0.003)
      box(p, rubber, x, 0.004, z, 0.033, 0.008, 0.033)
      footprint(p, x, 0, z, 0.034, 0.034, 0.003)
    }
  }
  return p
}

function cushion(p, fabric, w, h, d, y, z, bend) {
  const g = easedBox(w, h, d, Math.min(d, h) * 0.425)
  const v = g.attributes.position
  for (let i = 0; i < v.count; i++) {
    const x = v.getX(i)
    const [a, b] = bend(((x * 2) / w) ** 2, v.getY(i), v.getZ(i))
    v.setXYZ(i, x, a, b)
  }
  g.computeVertexNormals()
  mesh(p, g, fabric, 0, y, z)
}

export function chair() {
  const p = new T.Group()
  const cherry = wood(0xa7633f)
  const forest = cotton(0x607344)
  for (const side of sides) {
    for (const end of sides) {
      const x = side * 0.217,
        z = end * 0.247
      const leg = mesh(p, easedBox(0.035, 0.353, 0.041, 0.004), cherry, 0, 0.2155, 0)
      const points = leg.geometry.attributes.position
      for (let i = 0; i < points.count; i++) {
        const t = 0.5 + points.getY(i) / 0.353
        points.setX(i, points.getX(i) + x - side * 0.017 * t)
        points.setZ(i, points.getZ(i) + z - end * 0.071 * t)
      }
      leg.geometry.computeVertexNormals()
      cylinder(p, rubber, x, 0.004, z, 0.014, 0.008)
    }
    box(p, cherry, side * 0.217, 0.025, 0, 0.036, 0.034, 0.542, 0.005)
    footprint(p, side * 0.217, 0, 0, 0.036, 0.542, 0.006)
    box(p, cherry, side * 0.2, 0.379, 0, 0.032, 0.058, 0.37, 0.005)
    box(p, cherry, 0, 0.371, side * 0.184, 0.393, 0.07, 0.025, 0.004)
    box(p, cherry, side * 0.187, 0.583, -0.211, 0.032, 0.444, 0.037, 0.009).rotation.x = -0.149
    for (const h of [0.553, 0.746]) pin(p, side * 0.187, h, -0.23 - (h - 0.583) * 0.15, 0.0065, 0.003)
  }
  cushion(p, forest, 0.448, 0.064, 0.42, 0.425, 0.032, (u, y, z) => [
    y + 0.008 * u + 0.025 * z,
    z * (1 - 0.095 * u),
  ])
  cushion(p, forest, 0.432, 0.344, 0.055, 0.683, -0.205, (u, y, z) => [
    y * (1 - 0.16 * u) - 0.03 * u,
    z + 0.041 * u - 0.15 * y,
  ])
  return p
}

function bedding(p, bottom, color) {
  if (color === null) {
    const vinyl = mat(0x364355, 0.6)
    box(p, vinyl, 0, bottom + 0.085, 0, 80 * inch, 0.17, 0.872, 0.035)
    for (const y of [0.019, 0.15])
      box(p, mat(0x4c5e76), 0, bottom + y, 0, 80 * inch + 0.002, 0.009, 0.875, 0.004)
    return
  }
  const linen = cotton(0xfffbef)
  box(p, linen, 0, bottom + 0.085, 0, 80 * inch, 0.17, 0.872, 0.043)
  const y = bottom + 0.17
  const pillow = new T.SphereGeometry(1, 40, 20)
  const v = pillow.attributes.position
  const square = (x) => Math.sign(x) * Math.abs(x) ** 0.43
  for (let i = 0; i < v.count; i++) {
    const x = square(v.getX(i)),
      z = square(v.getZ(i))
    const puff = v.getY(i)
    const seam = 0.009 * (Math.cos(7 * z + 2 * x) + Math.cos(6 * x - z)) * x * x * z * z
    const h = puff < 0 ? -0.045 * (-puff) ** 0.3 : 0.086 * puff ** 0.71
    v.setXYZ(i, 0.229 * x, h + seam, 0.343 * z)
    pillow.attributes.uv.setXY(i, 0.5 + x * 0.45, 0.5 + z * 0.5)
  }
  const shell = mergeVertices(pillow.deleteAttribute('normal'), 0.00001)
  shell.computeVertexNormals()
  mesh(p, shell, linen, -0.761, y + 0.033, 0).rotation.y = -0.045

  const hem = [
    [0.39, 0],
    [0.419, -0.006],
    [0.437, -0.023],
    [0.444, -0.042],
    [0.449, -0.092],
    [0.449, -0.148],
    [0.447, -0.166],
    [0.441, -0.185],
  ]
  const cross = [
    ...hem.map(([z, h]) => [-z, h]).reverse(),
    ...Array.from({ length: 15 }, (_, i) => [(i - 7) * 0.05, 0]),
    ...hem,
  ]
  const quilt = cotton(color)
  const span = (start, end, steps, h) =>
    Array.from({ length: steps + 1 }, (_, i) => [T.MathUtils.lerp(start, end, i / steps), h])
  function cover(section, fabric) {
    const g = new T.PlaneGeometry(1, 1, section.length - 1, cross.length - 1)
    const pos = g.attributes.position
    for (const [row, [z, h]] of cross.entries()) {
      for (const [i, [x, lift]] of section.entries()) {
        const ripple = Math.sin(32 * x + 6 * z + 11 * h) + 0.5 * Math.cos(66 * x - 3 * z + 10 * h)
        const fold = Math.sin(11 * x + 8 * z) + Math.cos(23 * x - 4 * z)
        const loose = -h / 0.18
        const turn = lift * (1 - loose) + h
        pos.setXYZ(
          row * section.length + i,
          x + (x < 0 ? 0.008 : 0.003) * Math.sin(12 * z + 4 * x),
          turn + 0.004 * fold + 0.0015 * ripple,
          z + Math.sign(z) * loose * (0.0045 * ripple + Math.max(0, lift) * 0.58),
        )
      }
    }
    g.computeVertexNormals()
    mesh(p, g, fabric, 0, y + 0.014, 0)
  }
  cover(
    [
      ...span(-0.55, 0.965, 64, 0),
      [0.992, -0.007],
      [1.012, -0.023],
      [1.022, -0.041],
      [1.022, -0.145],
      [0.99, -0.18],
    ],
    quilt,
  )
  cover(
    [[-0.568, -0.028], [-0.571, 0.002], ...span(-0.562, -0.393, 8, 0.009), [-0.383, 0.006], [-0.38, -0.003]],
    linen,
  )
  cover(span(-0.41, -0.403, 1, 0.0115), quilt)
}

function guard(p, y, z) {
  const arc = new T.CurvePath()
  const point = (x, h) => new T.Vector3(x, h, 0)
  const line = (a, b) => arc.add(new T.LineCurve3(a, b))
  line(point(-0.63, 0), point(-0.63, 0.33))
  arc.add(new T.QuadraticBezierCurve3(point(-0.63, 0.33), point(-0.63, 0.425), point(-0.535, 0.425)))
  line(point(-0.535, 0.425), point(0.535, 0.425))
  arc.add(new T.QuadraticBezierCurve3(point(0.535, 0.425), point(0.63, 0.425), point(0.63, 0.33)))
  line(point(0.63, 0.33), point(0.63, 0))
  mesh(p, new T.TubeGeometry(arc, 68, 0.014, 10), iron, 0, y, z)
  box(p, iron, 0, y + 0.291, z, 1.26, 0.031, 0.022, 0.005)
  for (const sign of sides) box(p, iron, sign * 0.63, y + 0.025, z, 0.038, 0.076, 0.033, 0.003)
}

export function bed(clearance = 18.5 * inch, color = null) {
  const unit = new T.Group()
  const p = group(unit, 0, 0, 0)
  p.name = 'Steel frame'
  const length = 80 * inch
  const width = 37.5 * inch
  const post = 2 * inch
  const height = 1.588
  for (const end of sides) {
    const x = (end * (length + post)) / 2
    for (const side of sides) {
      const z = (side * (width - post)) / 2
      box(p, iron, x, height / 2, z, post, height - 0.012, post, 0.0035)
      box(p, rubber, x, 0.003, z, post, 0.006, post)
      box(p, rubber, x, height - 0.003, z, post, 0.006, post, 0.002)
      footprint(p, x, 0, z, post, post, 0.003)
    }
    for (let n = 0; n < 5; n++) box(p, iron, x, (8 + 12 * n) * inch, 0, 0.03, 0.079, width - 2 * post, 0.003)
    const rail = end * (width / 2 - 0.02)
    box(p, iron, 0, clearance + 0.032, rail, length, 0.064, 0.036, 0.002)
    for (const sign of sides)
      for (const offset of [0.024, 0.078])
        pin(p, sign * (length / 2 - offset), clearance + 0.034, end * (width / 2 - 0.001), 0.008, 0.002)
  }
  const bracket = new T.Shape()
  bracket.moveTo(0, 0)
  bracket.lineTo(0.135, 0)
  bracket.lineTo(0, -0.071)
  const plate = new T.ExtrudeGeometry(bracket, { depth: 0.009, bevelEnabled: false })
  for (const end of sides) {
    for (const side of sides)
      mesh(p, plate, iron, (-end * length) / 2, clearance + 0.008, side * (width / 2 - 0.018)).rotation.y =
        end < 0 ? Math.PI : 0
  }
  for (let i = -7; i <= 7; i++) box(p, iron, 0.132 * i, clearance + 0.041, 0, 0.047, 0.022, width - 0.069)
  const mattress = group(unit, 0, 0, 0)
  mattress.name = color === null ? 'Twin XL mattress' : 'Twin XL mattress and bedding'
  bedding(mattress, clearance + 0.052, color)
  if (clearance > 1.1) {
    const rail = group(unit, 0, 0, 0)
    rail.name = 'Guardrail'
    guard(rail, clearance + 0.054, width / 2 - 0.017)
  }
  return unit
}
