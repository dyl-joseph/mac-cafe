import * as T from 'three'
import { easedBox, mesh } from '../kit.js'
export const right = Math.PI / 2
export const X = new T.Vector3(1, 0, 0)
export const Y = new T.Vector3(0, 1, 0)
export const Z = new T.Vector3(0, 0, 1)
export const at = (x, y, z = 0) => new T.Vector3(x, y, z)
export const points = (list) => list.map((p) => at(...p))
const chunks = (list, n) =>
  Array.from({ length: list.length / n }, (_, i) => at(...list.slice(n * i, n * i + n)))
export const pairs = (list) => chunks(list, 2)
export const triples = (list) => chunks(list, 3)

export function fillet(line, radius, closed = false, steps = 3) {
  const out = []
  line.forEach((p, i) => {
    const a = line[i - 1] || (closed && line.at(-1)),
      b = line[i + 1] || (closed && line[0])
    if (!a || !b) return out.push(p)
    const before = p.distanceTo(a),
      after = p.distanceTo(b)
    const reach = Math.min(radius, 0.48 * before, 0.48 * after)
    const curve = new T.QuadraticBezierCurve3(
      p.clone().lerp(a, reach / before),
      p,
      p.clone().lerp(b, reach / after),
    )
    out.push(...curve.getPoints(steps))
  })
  return out
}

export function divide(line, step) {
  const out = [line[0]]
  for (let i = 1; i < line.length; i++) {
    const n = Math.max(1, Math.ceil(line[i].distanceTo(line[i - 1]) / step))
    for (let k = 1; k <= n; k++) out.push(line[i - 1].clone().lerp(line[i], k / n))
  }
  return out
}

export function skin(rows, loop = false, caps = [], creases = []) {
  for (const i of creases.toReversed()) rows.splice(i, 0, rows[i])
  if (loop) rows = rows.map((row) => [...row, row[0]])
  const n = rows[0].length
  const position = [],
    uv = [],
    index = []
  const middle = rows[rows.length >> 1]
  const across = [0]
  for (let j = 1; j < n; j++) across.push(across[j - 1] + middle[j].distanceTo(middle[j - 1]))
  let along = 0
  rows.forEach((row, i) => {
    if (i) along += row[0].distanceTo(rows[i - 1][0])
    row.forEach((p, j) => {
      position.push(p.x, p.y, p.z)
      uv.push(across[j], along)
    })
  })
  const ab = new T.Vector3(),
    ac = new T.Vector3()
  function face(a, b, c) {
    const [p, q, r] = [a, b, c].map((i) => rows[Math.floor(i / n)][i % n])
    if (ab.subVectors(q, p).cross(ac.subVectors(r, p)).lengthSq() > 1e-20) index.push(a, b, c)
  }
  for (let i = 0; i < rows.length - 1; i++)
    for (let j = 0; j < n - 1; j++) {
      const a = i * n + j
      face(a, a + n, a + 1)
      face(a + 1, a + n, a + n + 1)
    }
  const end = (rows.length - 1) * n
  for (const [a, b, c] of caps) index.push(a, b, c, end + a, end + c, end + b)
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(index)
  g.computeVertexNormals()
  const normal = g.attributes.normal
  function weld(ids) {
    const sum = new T.Vector3()
    for (const i of ids) sum.add(ab.fromBufferAttribute(normal, i))
    sum.normalize()
    for (const i of ids) normal.setXYZ(i, sum.x, sum.y, sum.z)
  }
  rows.forEach((row, i) => {
    if (row.every((p) => p.distanceToSquared(row[0]) < 1e-14)) weld(row.map((_, j) => i * n + j))
    else if (loop) weld([i * n, i * n + n - 1])
  })
  return g
}

export function ring(sides, place) {
  return Array.from({ length: sides }, (_, i) => place((2 * Math.PI * i) / sides))
}

export function turn(p, material, x, y, z, bottomToTop, sides = 24, radius = 0.0015, ratio = 1) {
  const line = radius ? fillet(bottomToTop, radius, false, 2) : bottomToTop
  const rows = line.map(({ x: r, y: h }) =>
    ring(sides, (a) => at(r * Math.cos(a), h, ratio * r * Math.sin(a))),
  )
  return mesh(p, skin(rows, true), material, x, y, z)
}

export function aim(object, x, y, z) {
  object.quaternion.setFromUnitVectors(Y, at(x, y, z).normalize())
  return object
}

export function counterclockwise(section) {
  const area = section.reduce((sum, p, i) => {
    const q = section[(i + 1) % section.length]
    return sum + p.x * q.y - q.x * p.y
  }, 0)
  return area < 0 ? section.toReversed() : section
}

export function sweep(
  p,
  material,
  path,
  section,
  planeNormal,
  { sides = 10, taper = null, step = 0.095 } = {},
) {
  const profile = Array.isArray(section)
    ? counterclockwise(section)
    : ring(sides, (a) => at(section * Math.cos(a), section * Math.sin(a)))
  const line = divide(path, step)
  let length = 0
  const lengths = line.map((q, i) => (length += i ? q.distanceTo(line[i - 1]) : 0))
  const rows = []
  const creases = [0]
  line.forEach((q, i) => {
    const next = line[i + 1] && line[i + 1].clone().sub(q).normalize()
    const last = i
      ? q
          .clone()
          .sub(line[i - 1])
          .normalize()
      : next
    const tangent = last
      .clone()
      .add(next || last)
      .normalize()
    const side = tangent.clone().cross(planeNormal).normalize()
    const miter = 1 / Math.max(0.4, tangent.dot(last))
    const scale = taper ? taper(lengths[i], length) : 1
    const row = profile.map((s) =>
      q
        .clone()
        .addScaledVector(side, s.x * miter * scale)
        .addScaledVector(planeNormal, s.y * scale),
    )
    rows.push(row)
    if (next && last.dot(next) < 0.8) creases.push(i)
  })
  creases.push(rows.length - 1)
  const caps = T.ShapeUtils.triangulateShape(profile, [])
  return mesh(p, skin(rows, true, caps, creases), material, 0, 0, 0)
}

export const rail = (p, material, path, radius, bend, up, options) =>
  sweep(p, material, fillet(points(path), bend, false, 5), radius, up, options)

export function eased(p, material, x, y, z, w, h, d, r = 0.0015, step) {
  return mesh(p, easedBox(w, h, d, r, step), material, x, y, z)
}

export function metric(geometry, w, h, d, scale = 1, upright = false) {
  const { uv, normal } = geometry.attributes
  for (let i = 0; i < uv.count; i++) {
    const nx = Math.abs(normal.getX(i)) > 0.9,
      ny = Math.abs(normal.getY(i)) > 0.9
    const u = uv.getX(i) * (nx ? d : w) * scale,
      v = uv.getY(i) * (ny ? d : h) * scale
    uv.setXY(i, upright ? v : u, upright ? u : v)
  }
  return geometry
}

export function slab(p, material, x, y, z, w, h, d, scale, step = 0.095) {
  const n = (side) => Math.max(1, Math.ceil(side / step))
  return mesh(p, metric(new T.BoxGeometry(w, h, d, n(w), n(h), n(d)), w, h, d, scale), material, x, y, z)
}

export function outline(line, thickness) {
  const sides = [[], []]
  line.forEach((q, i) => {
    const tangent = (line[i + 1] || q)
      .clone()
      .sub(line[i - 1] || q)
      .normalize()
    const offset = at(-tangent.y, tangent.x).multiplyScalar(thickness / 2)
    sides[0].push(q.clone().add(offset))
    sides[1].unshift(q.clone().sub(offset))
  })
  return sides.flat()
}

function selvageScale(distance) {
  if (distance < 0.0001) return 0.002
  if (distance < 0.003) return 0.72
  return 1
}

export function cloth(p, material, profileZY, width, thickness, warp) {
  const n = Math.ceil(width / 0.0125)
  const stations = [0, 0.0018, 0.005]
  for (let i = 1; i < n; i++) stations.push(0.005 + (i * (width - 0.01)) / n)
  stations.push(width - 0.005, width - 0.0018, width)
  const full = counterclockwise(outline(profileZY, thickness))
  const rows = stations.map((s) => {
    const scale = selvageScale(Math.min(s, width - s))
    const section = scale === 1 ? full : counterclockwise(outline(profileZY, thickness * scale))
    return section.map((q) => warp(at(s - width / 2, q.y, q.x), (2 * s) / width - 1))
  })
  return mesh(p, skin(rows, true), material, 0, 0, 0)
}
