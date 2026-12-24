import * as T from 'three'
import { box, canvas, cylinder, group, mat, mesh, plane, wood } from '../kit.js'
import { footprint } from '../contact.js'

const right = Math.PI / 2
const wall = mat(0xece6d7, 0.9, 0, { shadowSide: T.DoubleSide })
const trim = mat(0xf3efe5, 0.46)
const doorPaint = mat(0xb59b89, 0.6)
const dark = mat(0x40392e)
const nickel = mat(0xc3c5c3, 0.28, 0.53)
const porcelain = mat(0xf7f6f0, 0.22)
const diffuser = new T.MeshBasicMaterial({ color: new T.Color(2.1, 2.05, 1.91) })

function door(p, x, z, width, hall) {
  const face = group(p, x, 0, z, hall ? Math.PI : 0)
  face.name = hall ? 'Hall door' : 'Bath door'
  box(face, doorPaint, 0, 1.02, 0, 2.02, width, 0.04, 0.004).rotation.z = right
  const latch = 0.068 - width / 2
  for (const sign of [-1, 1]) {
    const side = group(face, latch, 0, 0, sign < 0 ? Math.PI : 0)
    cylinder(side, nickel, 0, 0.966, 0.029, 0.037, 0.018).rotation.x = right
    cylinder(side, nickel, 0, 0.966, 0.058, 0.017, 0.055).rotation.x = right
    box(side, nickel, sign * 0.052, 0.966, 0.088, 0.132, 0.024, 0.025, 0.009)
    if (hall) cylinder(side, nickel, 0, 1.118, 0.028, 0.034, 0.017).rotation.x = right
  }
  if (hall) {
    box(face, nickel, latch, 1.118, 0.043, 0.049, 0.016, 0.02, 0.003)
    cylinder(face, nickel, 0, 1.51, 0.024, 0.013, 0.01).rotation.x = right
    cylinder(face, dark, 0, 1.51, 0.03, 0.007, 0.004).rotation.x = right
  }
}

function lathe(p, material, x, y, z, section, ratio = 1) {
  const profile = section.map(([r, h]) => new T.Vector2(r, h))
  const turned = mesh(p, new T.LatheGeometry(profile, 36), material, x, y, z)
  turned.scale.z = ratio
}

function vanity(p, w, depth) {
  p.name = 'Vanity'
  const oak = wood(0xdca56d)
  const front = depth / 2 - 0.035
  box(p, dark, 0, -0.009, 0, w, 0.018, depth)
  box(p, dark, 0, 0.34, -0.039, w - 0.03, 0.68, depth - 0.082)
  box(p, dark, 0, 0.745, front - 0.015, w - 0.014, 0.152, 0.024)
  footprint(p, 0, 0, -0.039, w - 0.03, depth - 0.082, 0.004)
  for (let i = 0; i < 4; i++) {
    const x = ((i - 1.5) * w) / 4
    box(p, oak, x, 0.453, front, w / 4 - 0.007, 0.738, 0.024, 0.003)
    const pull = x + (i % 2 ? -0.155 : 0.155)
    box(p, nickel, pull, 0.662, front + 0.045, 0.011, 0.124, 0.011, 0.003)
    for (const y of [0.608, 0.716]) box(p, nickel, pull, y, front + 0.029, 0.012, 0.011, 0.034)
  }
  const top = 0.854
  const outline = new T.Shape()
  outline.moveTo(-w / 2, -depth / 2)
  outline.lineTo(w / 2, -depth / 2)
  outline.lineTo(w / 2, depth / 2)
  outline.lineTo(-w / 2, depth / 2)
  const hole = new T.Path()
  hole.absellipse(0, -0.047, 0.231, 0.167, 0, 2 * Math.PI)
  outline.holes.push(hole)
  const stone = mat(0xe3ddcc, 0.36)
  const counter = mesh(
    p,
    new T.ExtrudeGeometry(outline, { depth: 0.032, bevelEnabled: false, curveSegments: 18 }),
    stone,
    0,
    top - 0.032,
    0,
  )
  counter.rotation.x = -right
  counter.name = 'Sink counter'
  box(p, stone, 0, top + 0.055, -depth / 2 + 0.012, w, 0.11, 0.024)
  lathe(
    p,
    porcelain,
    0,
    top,
    0.047,
    [
      [0.251, -0.001],
      [0.25, 0.008],
      [0.237, 0.015],
      [0.222, 0.01],
      [0.204, -0.021],
      [0.165, -0.105],
      [0.105, -0.137],
      [0, -0.149],
    ],
    0.725,
  )
  cylinder(p, nickel, 0, top - 0.144, 0.047, 0.032, 0.018)
  cylinder(p, dark, 0, top - 0.134, 0.047, 0.022, 0.003)
  box(p, nickel, 0, top + 0.014, -0.177, 0.246, 0.028, 0.067, 0.012)
  const arc = new T.CubicBezierCurve3(
    new T.Vector3(0, 0, 0),
    new T.Vector3(0, 0.22, 0),
    new T.Vector3(0, 0.17, 0.139),
    new T.Vector3(0, 0.094, 0.139),
  )
  mesh(p, new T.TubeGeometry(arc, 16, 0.014, 10), nickel, 0, top, -0.177)
  for (const sign of [-1, 1]) {
    cylinder(p, nickel, 0.086 * sign, top + 0.051, -0.177, 0.021, 0.052)
    box(p, nickel, 0.117 * sign, top + 0.077, -0.177, 0.095, 0.015, 0.027, 0.005)
  }

  const back = -depth / 2
  for (const side of [-1, 1]) box(p, stone, side * (w / 2 - 0.011), top + 0.055, 0, 0.022, 0.11, depth)
  const shelf = group(p, -w / 2, 0, -0.044, right)
  box(shelf, nickel, 0, 1.53, 0.056, 0.416, 0.013, 0.112, 0.004)
  for (const x of [-0.184, 0.184]) box(shelf, nickel, x, 1.514, 0.015, 0.018, 0.054, 0.03)
  box(shelf, nickel, -0.137, 1.358, 0.009, 0.074, 0.118, 0.018, 0.004)
  box(shelf, trim, -0.137, 1.357, 0.023, 0.018, 0.041, 0.013, 0.003)
  const glass = canvas(256, 256, (c) => {
    const grad = c.createLinearGradient(0, 0, 95, 256)
    for (const [at, color] of [
      [0, '#e6e8e4'],
      [0.4, '#aabebd'],
      [0.58, '#c7d5d3'],
      [1, '#98a8a7'],
    ])
      grad.addColorStop(at, color)
    c.fillStyle = grad
    c.fillRect(0, 0, 256, 256)
  })
  const mirror = mat(0xffffff, 0.13, 0.17, { map: glass })
  const surface = plane(p, mirror, 0, 1.48, back + 0.014, w - 0.005, 1.032)
  surface.name = 'Vanity mirror'
  box(p, nickel, 0, 2.055, back + 0.041, 0.94, 0.11, 0.082)
  box(p, diffuser, 0, 2.046, back + 0.085, 0.91, 0.082, 0.06, 0.017)
  const outlet = group(p, w / 2, 1.14, 0.058, -right)
  box(outlet, nickel, 0, 0, 0.009, 0.081, 0.122, 0.018, 0.004)
  for (const y of [-0.029, 0.029]) {
    cylinder(outlet, trim, 0, y, 0.019, 0.022, 0.004).rotation.x = right
    for (const x of [-0.008, 0.008]) box(outlet, dark, x, y, 0.022, 0.004, 0.013, 0.002)
    box(outlet, dark, 0, y - 0.013, 0.022, 0.006, 0.006, 0.002)
  }
  const green = mat(0x457374, 0.74)
  cylinder(p, green, -0.38, top + 0.066, -0.094, 0.042, 0.132)
  cylinder(p, nickel, -0.38, top + 0.146, -0.094, 0.015, 0.032)
  box(p, nickel, -0.361, top + 0.164, -0.094, 0.065, 0.013, 0.022, 0.004)
  for (const i of [0, 1])
    box(p, i ? green : trim, 0.535, top + 0.021 + i * 0.041, 0.064, 0.34, 0.042, 0.26, 0.02)
  return surface
}

function tile(color, rows, cols) {
  const map = canvas(64, 64, (c) => {
    c.fillStyle = '#aaa799'
    c.fillRect(0, 0, 64, 64)
    c.fillStyle = color
    c.fillRect(1, 1, 62, 62)
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.repeat.set(cols, rows)
  return mat(0xffffff, 0.43, 0, { map })
}

function shower(p) {
  p.name = 'Shower'
  const glaze = tile('#dfd4bf', 20, 4)
  box(p, porcelain, 0, 0.033, 0, 0.84, 0.066, 0.84)
  box(p, trim, 0, 0.088, -0.393, 0.83, 0.076, 0.05, 0.006)
  cylinder(p, nickel, 0, 0.067, 0, 0.055, 0.004)
  box(p, wall, -0.403, 1.065, 0, 0.034, 2.13, 0.84)
  plane(p, glaze, 0, 1.06, 0.417, 0.84, 2.12, Math.PI)
  for (const x of [-0.383, 0.416]) plane(p, glaze, x, 1.06, 0, 0.84, 2.12, x < 0 ? right : -right)
  cylinder(p, nickel, 0, 1.055, 0.404, 0.077, 0.025, 24).rotation.x = right
  box(p, nickel, 0, 1.029, 0.363, 0.022, 0.108, 0.068, 0.009)
  cylinder(p, nickel, 0, 1.97, 0.324, 0.014, 0.2).rotation.x = right
  mesh(p, new T.CylinderGeometry(0.023, 0.055, 0.074, 20), nickel, 0, 1.936, 0.21).rotation.x = 0.68
  cylinder(p, nickel, 0.015, 2.004, -0.364, 0.013, 0.81).rotation.z = right
  const curtain = new T.PlaneGeometry(0.321, 1.784, 60, 8)
  const pos = curtain.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const a = pos.getX(i),
      b = pos.getY(i)
    pos.setX(i, a * (1 - 0.12 * b))
    pos.setZ(i, 0.019 * Math.cos((10 * Math.PI * a) / 0.321 + 0.2 * b))
  }
  curtain.computeVertexNormals()
  mesh(p, curtain, mat(0xf4f1e8, 0.84, 0, { side: T.DoubleSide }), -0.221, 1.065, -0.364)
  const ring = new T.TorusGeometry(0.032, 0.003, 5, 16)
  for (let i = -2; i <= 2; i++) mesh(p, ring, nickel, -0.221 + 0.057 * i, 1.983, -0.364).rotation.y = right
}

function toilet(p) {
  p.name = 'Toilet'
  box(p, porcelain, 0, 0.258, 0.197, 0.238, 0.26, 0.19, 0.029)
  cylinder(p, nickel, 0, 0.6, 0.228, 0.027, 0.456)
  cylinder(p, nickel, 0, 0.828, 0.228, 0.047, 0.106)
  cylinder(p, nickel, 0, 0.866, 0.228, 0.055, 0.015)
  cylinder(p, nickel, 0.072, 0.822, 0.228, 0.014, 0.143).rotation.z = right
  cylinder(p, nickel, 0, 0.794, 0.292, 0.019, 0.121).rotation.x = right
  for (const x of [-0.242, 0.242]) cylinder(p, nickel, x, 0.934, 0.297, 0.014, 0.102).rotation.x = right
  cylinder(p, nickel, 0, 0.934, 0.247, 0.016, 0.51).rotation.z = right
  lathe(
    p,
    porcelain,
    0,
    0,
    -0.095,
    [
      [0.121, 0],
      [0.12, 0.052],
      [0.084, 0.1],
      [0.091, 0.204],
      [0.156, 0.288],
      [0.18, 0.348],
      [0.18, 0.39],
      [0.14, 0.39],
      [0.128, 0.34],
      [0.078, 0.245],
      [0, 0.245],
    ],
    1.335,
  )
  lathe(
    p,
    trim,
    0,
    0,
    -0.095,
    [
      [0.177, 0.392],
      [0.18, 0.422],
      [0.168, 0.429],
      [0.126, 0.429],
      [0.117, 0.417],
      [0.12, 0.392],
      [0.177, 0.392],
    ],
    1.335,
  )
  cylinder(p, mat(0xadc0bb, 0.16), 0, 0.268, -0.095, 0.1, 0.006, 32).scale.z = 1.335
  footprint(p, 0, 0, -0.095, 0.242, 0.324, 0.12)
}

export function entry(parent, block, collider, plan) {
  const { height, bath, partition: t, passage, counter, counterLength, entryDepth, sinkX, width } = plan
  const d = t + bath
  const hallX = sinkX - passage,
    east = hallX - t,
    west = east - bath,
    outer = sinkX + counter
  const p = group(parent, 0, 0, 0)
  p.name = 'Entry and private bath'
  function partition(x0, z0, x1, z1) {
    const x = (x0 + x1) / 2,
      z = (z0 + z1) / 2
    box(p, wall, x, height / 2, z, x1 - x0, height, z1 - z0)
    block(x, z, x1 - x0, z1 - z0)
  }
  partition(west - t, t, west, d)
  partition(west - t, d, hallX, d + t)
  partition(sinkX, entryDepth, outer + t, entryDepth + t)
  partition(outer, 0, outer + t, entryDepth)
  partition(width, 0, outer, t)

  const start = t + 0.078,
    end = start + 0.812,
    lintel = 2.05
  partition(east, t, hallX, start)
  partition(east, end, hallX, d)
  box(p, wall, east + t / 2, (height + lintel) / 2, (start + end) / 2, t, height - lintel, end - start)
  for (const z of [start, end]) box(p, trim, east + t / 2, lintel / 2, z, t + 0.03, lintel, 0.038)
  box(p, trim, east + t / 2, lintel, (start + end) / 2, t + 0.03, 0.046, end - start + 0.038)
  box(p, dark, hallX + 0.005, 0.045, (end + entryDepth) / 2, 0.01, 0.09, entryDepth - end)
  const size = end - start - 0.041
  const hinge = group(p, east - 0.026, 0, end - 0.032, T.MathUtils.degToRad(80))
  hinge.name = 'Bath door hinge'
  door(hinge, -size / 2, 0, size, false)
  collider(hinge, true)

  const center = sinkX - passage / 2
  box(p, wall, center, (height + lintel) / 2, entryDepth + t / 2, passage, height - lintel, t)
  const plaque = group(p, center, 1.71, entryDepth + 0.042)
  const number = canvas(256, 128, (ctx) => {
    ctx.fillStyle = '#273d34'
    ctx.fillRect(0, 0, 256, 128)
    ctx.fillStyle = '#fffbee'
    ctx.font = '600 86px sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText('190', 128, 95)
  })
  box(plaque, nickel, 0, 0, 0, 0.164, 0.084, 0.008)
  plane(plaque, mat(0xffffff, 0.48, 0, { map: number }), 0, 0, 0.005, 0.154, 0.074)
  for (const sign of [-1, 1])
    box(p, dark, center + sign * (passage / 2 - 0.016), lintel / 2, entryDepth + 0.047, 0.04, lintel, 0.015)
  box(p, dark, center, lintel - 0.009, entryDepth + 0.046, passage, 0.036, 0.015)
  for (const x of [hallX + 0.018, sinkX - 0.018])
    box(p, trim, x, lintel / 2, entryDepth + 0.037, 0.036, lintel, t)
  box(p, trim, center, lintel, entryDepth + 0.037, passage, 0.042, t)
  door(p, center, entryDepth + 0.02, passage - 0.08, true)
  block(center, entryDepth + t / 2, passage, t)

  box(p, dark, center, 0, entryDepth + 0.046, passage, 0.012, 0.1)
  const ceiling = group(p, 0, height, 0)
  ceiling.name = 'Entry ceiling'
  box(
    ceiling,
    trim,
    (west + outer) / 2,
    0.025,
    (entryDepth + t) / 2,
    outer - west + t,
    0.05,
    counterLength + t,
  )
  box(ceiling, trim, center, 0.025, t / 2, passage, 0.05, t)
  cylinder(ceiling, nickel, 1.12, -0.017, 0.74, 0.166, 0.034, 32)
  cylinder(ceiling, diffuser, 1.12, -0.038, 0.74, 0.14, 0.008, 32)
  plane(p, tile('#d9d4c8', 16, 16), (west + east) / 2, 0, (d + t) / 2, bath, bath, 0, -right).name =
    'Bath floor'
  plane(p, tile('#d9d4c8', 8, 1), east + t / 2, 0, (start + end) / 2, t, end - start, 0, -right).name =
    'Bath threshold'
  box(p, trim, west + 0.006, 0.05, (d + t) / 2, 0.012, 0.1, d - t)
  box(p, trim, (west + east) / 2, 0.05, d - 0.006, bath, 0.1, 0.012)
  box(p, trim, east - 0.006, 0.05, (d + end) / 2, 0.012, 0.1, d - end)
  box(p, trim, (west + east) / 2, 0.05, t + 0.006, bath, 0.1, 0.012)
  const side = 0.84
  shower(group(p, west + side / 2, 0, d - side / 2, -right))
  block(west + side / 2, d - side / 2, side, side)
  const wcZ = t + (bath - side) / 2
  const dado = tile('#e7dccc', 12, 4)
  plane(p, dado, west + 0.003, 0.667, wcZ, bath - side, 1.134, right)
  plane(p, dado, west + side / 2, 0.667, t + 0.003, side, 1.134)
  const roll = group(p, west + 0.61, 0.67, d - side, -right)
  for (const z of [-0.068, 0.068]) box(roll, nickel, -0.047, 0, z, 0.094, 0.02, 0.015, 0.004)
  cylinder(roll, nickel, -0.083, 0, 0, 0.016, 0.143).rotation.x = right
  cylinder(roll, trim, -0.083, 0, 0, 0.056, 0.113, 24).rotation.x = right
  box(roll, trim, -0.138, -0.045, 0, 0.003, 0.087, 0.113)
  toilet(group(p, west + 0.35, 0, wcZ, -right))
  block(west + 0.35, wcZ, 0.7, 0.39)

  const vanityZ = t + counterLength / 2
  block(sinkX + counter / 2, vanityZ, counter, counterLength)
  return vanity(group(p, sinkX + counter / 2, 0, vanityZ, -right), counterLength, counter)
}
