import * as T from 'three'
import { canvas, cylinder, group, mat, mesh, plane } from './kit.js'
import { trim } from './facadeStone.js'
import { tube, steel } from './fixtures.js'
import { footprint } from './contact.js'
import { picnicSites } from './planting.js'

const coating = mat(0x1a211d, 0.48, 0.32)
const diamond = canvas(256, 256, (ctx, w, h) => {
  ctx.strokeStyle = '#ffffff'
  ctx.lineJoin = 'round'
  for (const sign of [-1, 1]) {
    for (let i = -4; i <= 8; i++) {
      ctx.beginPath()
      ctx.moveTo(0, 64 * i)
      ctx.lineTo(w, 64 * i + h * sign)
      ctx.lineWidth = 17.25
      ctx.stroke()
    }
  }
})
diamond.wrapS = diamond.wrapT = T.RepeatWrapping
diamond.anisotropy = 8
const perforated = mat(0x1c211d, 0.58, 0.24, {
  map: diamond,
  alphaTest: 0.375,
  alphaToCoverage: true,
  side: T.DoubleSide,
  userData: { keepDetail: true, albedo: [-1, 0, 0] },
})

function seat(p) {
  const profile = new T.SplineCurve(
    [
      [0.69, 0.388],
      [0.662, 0.412],
      [0.679, 0.448],
      [0.761, 0.458],
      [0.921, 0.447],
      [0.984, 0.457],
      [1.028, 0.5],
      [1.047, 0.635],
      [1.067, 0.795],
      [1.059, 0.842],
      [1.031, 0.852],
      [1.007, 0.83],
    ].map(([x, y]) => new T.Vector2(x, y)),
  )
  const pts = profile.getSpacedPoints(44)
  const length = profile.getLength()
  const surface = plane(p, perforated, 0, 0, 0, 0.847, 1, 0, 0, 1 / 44)
  const { position, uv } = surface.geometry.attributes
  for (let i = 0; i < position.count; i++) {
    const { x: z, y } = pts[Math.round((1 - uv.getY(i)) * 44)]
    const x = position.getX(i)
    position.setXYZ(i, x, y, z)
    uv.setXY(i, x / 0.112, (uv.getY(i) * length) / 0.069)
  }
  surface.geometry.computeVertexNormals()
  for (const s of [-1, 1]) {
    const border = new T.Shape()
    const path = pts.map(({ x: z, y }) => new T.Vector2(-z, y))
    border.setFromPoints(path)
    border.lineTo(-1.042, 0.775)
    border.lineTo(-1.022, 0.58)
    border.bezierCurveTo(-1.012, 0.473, -0.982, 0.425, -0.893, 0.417)
    border.lineTo(-0.69, 0.388)
    const rim = new T.ExtrudeGeometry(border, {
      depth: 0.01,
      bevelThickness: 0.002,
      bevelSize: 0.002,
      bevelSegments: 2,
    })
    mesh(p, rim, coating, s * 0.423 - 0.005, 0, 0).rotation.y = Math.PI / 2
    const x = s * 0.21
    tube(
      p,
      coating,
      [
        [x, 0.733, 0.216],
        [x, 0.181, 0.249],
        [x, 0.071, 0.268],
        [x, 0.026, 0.345],
        [x, 0.026, 0.746],
        [x, 0.05, 0.82],
        [x, 0.161, 0.847],
        [x, 0.429, 0.848],
      ],
      0.021,
      10,
    )
    tube(
      p,
      coating,
      [
        [x, 0.226, 0.247],
        [x, 0.29, 0.514],
        [x, 0.417, 0.775],
      ],
      0.015,
      8,
    )
    footprint(p, x, 0, 0.548, 0.044, 0.465, 0.018)
    trim(p, coating, x, 0.423, 0.82, 0.068, 0.025, 0.256)
    for (const z of [0.713, 0.923]) cylinder(p, steel, x, 0.452, z, 0.009, 0.012, 8)
  }
  for (const [y, z, r] of [
    [0.403, 0.683, 0.018],
    [0.835, 1.036, 0.018],
    [0.436, 0.934, 0.016],
  ]) {
    cylinder(p, coating, 0, y, z, r, 0.844, 12).rotation.z = Math.PI / 2
  }
}

function table(p, block, x, z, yaw) {
  const a = group(p, x, 0, z, yaw)
  const top = plane(a, perforated, 0, 0.767, 0, 1.124, 1.124, 0, -Math.PI / 2, 0.058)
  const { position, uv } = top.geometry.attributes
  for (let i = 0; i < position.count; i++) {
    const u = position.getX(i),
      v = position.getY(i)
    const edge = Math.min(0.562, 0.961 - Math.abs(v))
    const h = (u * edge) / 0.562
    position.setX(i, h)
    uv.setXY(i, h / 0.112, v / 0.069)
  }
  cylinder(a, coating, 0, 0.757, 0, 0.036, 0.03, 20)
  cylinder(a, steel, 0, 0.773, 0, 0.014, 0.004, 8)
  for (let i = 0; i < 4; i++) {
    const side = group(a, 0, 0, 0, (Math.PI * i) / 2)
    trim(side, coating, 0, 0.754, 0.562, 0.802, 0.038, 0.018)
    trim(side, coating, 0.481, 0.754, 0.481, 0.231, 0.038, 0.018).rotation.y = Math.PI / 4
    trim(side, coating, 0, 0.726, 0.232, 0.504, 0.056, 0.049)
    trim(side, coating, 0, 0.742, 0.39, 0.033, 0.037, 0.317)
    seat(side)
  }
  block(x, z, 1.107, 1.107)
  for (let i = 0; i < 4; i++) {
    const angle = yaw + (i * Math.PI) / 2
    block(
      x + 0.855 * Math.sin(angle),
      z + 0.855 * Math.cos(angle),
      i % 2 ? 0.485 : 0.868,
      i % 2 ? 0.868 : 0.485,
    )
  }
}

export function picnic(p, block) {
  for (const site of picnicSites) table(p, block, ...site)
}
