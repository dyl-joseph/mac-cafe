import * as T from 'three'
import { mat, mesh, tex } from '../kit.js'
import { region, printed, art, sheet } from './stationery.js'
import { once } from './once.js'
import { at as V } from './forms.js'
const { PI, abs, cos, sin } = Math

const surfaces = once(() => {
  const map = printed(sheet, sheet, (ctx) => {
    for (const [x, y, w, h, draw] of Object.values(art)) {
      const c = document.createElement('canvas')
      c.width = w
      c.height = h
      draw(c.getContext('2d'), w, h)
      ctx.drawImage(c, x, y)
    }
  })
  map.anisotropy = 8
  return {
    matte: mat(0xffffff, 0.84, 0, { map, side: T.DoubleSide }),
    satin: mat(0xffffff, 0.36, 0, { map }),
    enamel: mat(0x2c2e31, 0.4, 0.1),
    steel: mat(0xc3beb3, 0.31, 0.48),
    glass: mat(0xdfeae4, 0.07, 0, { transparent: true, opacity: 0.24, depthWrite: false }),
    canvas: mat(0x596168, 0.93, 0, { map: tex('weave.jpg', 2.4, 2.4), userData: { finish: 'fabric' } }),
  }
})

export function build(p, geometry, finish, color, x = 0, y = 0, z = 0) {
  if (color) {
    const [u, v] = region(color)(0.5, 0.5)
    const { uv } = geometry.attributes
    for (let i = 0; i < uv.count; i++) uv.setXY(i, u, v)
  }
  return mesh(p, geometry, surfaces()[finish], x, y, z)
}

export function surfaceGrid(cols, rows, at, map = (u, v) => [u, v]) {
  const position = [],
    uv = [],
    index = []
  for (let j = 0; j <= rows; j++)
    for (let i = 0; i <= cols; i++) {
      position.push(...at(i / cols, j / rows))
      uv.push(...map(i / cols, j / rows))
      if (!i || !j) continue
      const d = j * (cols + 1) + i,
        b = d - cols - 1
      index.push(b - 1, b, d, b - 1, d, d - 1)
    }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(index)
  g.computeVertexNormals()
  fillCollapsedNormals(g.attributes.normal.array)
  return g
}

function fillCollapsedNormals(array) {
  for (let i = 3; i < array.length; i += 3)
    if (!array[i] && !array[i + 1] && !array[i + 2]) array.copyWithin(i, i - 3, i)
}

export const tuples = (n, list) =>
  Array.isArray(list[0])
    ? list
    : Array.from({ length: list.length / n }, (_, i) => list.slice(i * n, i * n + n))

export function turned(points, segments = 32) {
  const g = new T.LatheGeometry(
    tuples(2, points).map(([r, y]) => new T.Vector2(r / 1000, y / 1000)),
    segments,
  )
  g.normalizeNormals()
  return g
}

export function rod(p, finish, color, a, b, radius, sides = 10, tip = radius) {
  const along = V(...b).sub(V(...a))
  const g = new T.CylinderGeometry(tip, radius, along.length(), sides)
  const part = build(p, g, finish, color)
  part.position.set(...a).addScaledVector(along, 0.5)
  part.quaternion.setFromUnitVectors(V(0, 1, 0), along.normalize())
  return part
}

export function cord(p, finish, color, points, radius, segments = 24, sides = 6) {
  const path = new T.CatmullRomCurve3(tuples(3, points).map((v) => V(...v)))
  return build(p, new T.TubeGeometry(path, segments, radius, sides), finish, color)
}

export function webbing(p, finish, color, points, width, thickness, axis, segments = 18) {
  const path = new T.CatmullRomCurve3(tuples(3, points).map((v) => V(...v)))
  const side = V(...axis)
  const soft = (x) => Math.sign(x) * abs(x) ** 0.5
  const g = surfaceGrid(12, segments, (u, v) => {
    const tangent = path.getTangentAt(v)
    const normal = V(0, 0, 0).crossVectors(side, tangent).normalize()
    const lateral = V(0, 0, 0).crossVectors(tangent, normal)
    return path
      .getPointAt(v)
      .addScaledVector(lateral, (-width / 2) * soft(cos(u * 2 * PI)))
      .addScaledVector(normal, (thickness / 2) * soft(sin(u * 2 * PI)))
      .toArray()
  })
  return build(p, g, finish, color)
}
