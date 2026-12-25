import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { canvas, cylinder, easedBox, mat, mesh, tex, wood } from '../kit.js'
import { footprint } from '../contact.js'
import { inch } from './plan.js'
import { once } from './once.js'

export const worktop = 30.38 * inch
const depth = 24 * inch
const lip = 0.028
const sides = [-1, 1]
const iron = mat(0x2b292b, 0.42, 0.15, { userData: { finish: 'enamel' } })
const edging = mat(0x1d1918, 0.37)
const cavity = mat(0x0f0c0b, 0.9)
const bronze = mat(0x39312d, 0.27, 0.35)
const steel = mat(0x4b4541, 0.34, 0.55)
const rubber = mat(0x171616, 0.8)

const laminateTile = { along: 0.8, across: 0.64 }
const laminate = once(() => {
  const map = canvas(1024, 1024, (ctx, size) => {
    let seed = 190
    const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    function noise(nx, ny) {
      const grid = Float32Array.from({ length: nx * ny }, () => rand() * 2 - 1)
      const line = new Float32Array(size)
      const ease = (t) => t * t * (3 - 2 * t)
      return (y) => {
        const row = Math.floor((y * ny) / size)
        const next = (row + 1) % ny,
          v = ease((y * ny) / size - row)
        const mix = (i) => grid[row * nx + i] * (1 - v) + grid[next * nx + i] * v
        for (let i = 0, x = 0; i < nx; i++) {
          const a = mix(i),
            b = mix((i + 1) % nx)
          for (; x * nx < (i + 1) * size && x < size; x++) line[x] = a + (b - a) * ease((x * nx) / size - i)
        }
        return line
      }
    }
    const layers = [
      [3, 9],
      [7, 13],
      [19, 37],
      [9, 11],
      [6, 256],
      [24, 512],
      [97, 23],
      [128, 512],
    ].map((cells) => noise(...cells))
    const image = ctx.createImageData(size, size)
    for (let y = 0, i = 0; y < size; y++) {
      const [tone, drift, curl, patch, fibre, thread, flame, pore] = layers.map((line) => line(y))
      for (let x = 0; x < size; x++, i += 4) {
        const phase = (x * 2 * Math.PI * 66) / size + 6.4 * drift[x] + 2.6 * curl[x]
        const ripple = 0.42 * Math.sin(phase) + flame[(x + Math.round(8 * curl[x]) + size) % size]
        const figure = ripple * Math.max(0.12, 0.6 + 0.7 * patch[x])
        const speck = Math.max(0, pore[x] - 0.57)
        const l = 0.035 * tone[x] + 0.038 * figure + 0.042 * fibre[x] + 0.036 * thread[x] - 0.24 * speck
        image.data[i] = 239 * (1 + 0.8 * l)
        image.data[i + 1] = 235 * (1 + 1.1 * l)
        image.data[i + 2] = 226 * (1 + 1.55 * l)
        image.data[i + 3] = 255
      }
    }
    ctx.putImageData(image, 0, 0)
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.anisotropy = 8
  return mat(0xd3a267, 0.43, 0, { map, userData: { finish: 'lacquer' } })
})
const cherry = once(() => {
  const m = wood(0x8f5a3c)
  m.userData.finish = 'lacquer'
  return m
})
const forest = once(() =>
  mat(0x687e57, 0.91, 0, {
    map: tex('weave.jpg', 5.3, 5.3),
    bumpMap: tex('weave.jpg', 5.3, 5.3, false),
    bumpScale: 0.0006,
    userData: { finish: 'fabric' },
  }),
)

function grained(g, at, grain, { along, across } = laminateTile) {
  const { position, uv } = g.attributes
  for (const { start, count, materialIndex } of g.groups) {
    const n = materialIndex >> 1
    const a = grain === n ? (n + 1) % 3 : grain
    const b = 3 - n - a
    for (let k = start; k < start + count; k++) {
      const i = g.index.getX(k)
      uv.setXY(
        i,
        (at[a] + position.getComponent(i, a) + 1.7 * at[n]) / along,
        (at[b] + position.getComponent(i, b) + 2.3 * at[n]) / across,
      )
    }
  }
  return g
}

function board(p, x, y, z, w, h, d, grain = 0, r = 0.0012) {
  return mesh(p, grained(easedBox(w, h, d, r), [x, y, z], grain), laminate(), x, y, z)
}

function block(p, m, x, y, z, w, h, d, r = 0.0025) {
  return mesh(p, easedBox(w, h, d, r), m, x, y, z)
}

function rounded(w, h, r, step, corner) {
  const line = []
  for (let i = 0; i < 4; i++) {
    const sx = i === 1 || i === 2 ? -1 : 1,
      sy = i < 2 ? 1 : -1
    for (let j = 0; j <= corner; j++) {
      const a = ((i + j / corner) * Math.PI) / 2
      const nx = Math.cos(a),
        ny = Math.sin(a)
      line.push([sx * (w / 2 - r) + r * nx, sy * (h / 2 - r) + r * ny, nx, ny])
    }
    const span = (i % 2 ? h : w) - 2 * r
    const count = Math.ceil(span / step)
    const [x, y, nx, ny] = line.at(-1)
    for (let j = 1; j < count; j++)
      line.push([x - (ny * j * span) / count, y + (nx * j * span) / count, nx, ny])
  }
  return line
}

function shell(line, pieces, place = (x, y, z) => [x, y, z]) {
  const position = [],
    uv = [],
    index = []
  const n = line.length
  for (const rows of pieces) {
    let travel = 0,
      previous
    for (const [scale, offset, height] of rows) {
      if (previous) travel += Math.abs(height - previous.height)
      const start = position.length / 3
      for (let i = 0; i < (scale ? n : 1); i++) {
        const [x, y, nx, ny] = line[i]
        const px = x * scale + nx * offset,
          py = y * scale + ny * offset
        position.push(...place(px, py, height))
        uv.push(px + nx * travel * scale, py + ny * travel * scale)
      }
      if (previous) {
        for (let i = 0; i < n; i++) {
          const j = (i + 1) % n
          const a = scale ? start + i : start
          const b = previous.scale ? previous.start + j : previous.start
          if (previous.scale) index.push(previous.start + i, a, b)
          if (scale) index.push(b, a, start + j)
        }
      }
      previous = { start, height, scale }
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(index)
  g.computeVertexNormals()
  return g
}

function top(p, w, d) {
  board(p, 0, worktop - 0.0138, 0, w - 0.007, 0.0276, d - 0.007, 0, 0.0007)
  const band = [
    [1, -0.0048, -0.0009],
    [1, -0.0034, -0.0002],
    [1, -0.0016, -0.0007],
    [1, -0.0004, -0.0024],
    [1, 0, -0.005],
    [1, 0, 0.004 - lip],
    [1, -0.0012, 0.0012 - lip],
    [1, -0.004, -lip],
    [1, -0.0055, -lip],
  ]
  mesh(
    p,
    shell(rounded(w, d, 0.006, 0.096, 3), [band], (x, y, h) => [x, h, -y]),
    edging,
    0,
    worktop,
    0,
  )
}

const lens = (grow = 0) =>
  Array.from({ length: 32 }, (_, i) => {
    const a = (i * Math.PI) / 16
    const c = Math.cos(a),
      s = Math.sin(a)
    const x = 0.065 * c,
      y = 0.0145 * Math.sign(s) * Math.abs(s) ** 1.45
    const n = new T.Vector2(c * 0.22, s).normalize()
    return [x + grow * n.x, y + grow * n.y, n.x, n.y]
  })

const pull = once(() => {
  const dish = shell(lens(), [
    [
      [1, 0.0028, -0.0002],
      [1, 0.0024, 0.0013],
      [1, 0.0016, 0.0018],
      [1, 0.0004, 0.001],
      [1, -0.0004, -0.002],
      [0.92, 0, -0.0075],
      [0.62, 0, -0.0105],
      [0, 0, -0.0115],
    ],
  ])
  const section = [
    [1.12, 0.0008],
    [1.02, 0.42],
    [0.8, 0.76],
    [0.48, 0.96],
    [0.2, 1],
    [0.04, 0.95],
    [0.02, 0.85],
    [0.16, 0.82],
    [0.5, 0.74],
    [0.86, 0.3],
    [0.96, 0],
  ]
  const position = [],
    index = [],
    uv = []
  const n = section.length
  for (let i = 0; i <= 18; i++) {
    const a = (i * Math.PI) / 18
    const s = Math.max(0.06, Math.sin(a))
    for (const [y, z] of section) {
      position.push(0.0655 * Math.cos(a), 0.0145 * y * s ** 1.4, 0.0008 + 0.0155 * z * s ** 0.85)
      uv.push(0, 0)
    }
    if (i)
      for (let j = 1; j < n; j++) {
        const k = i * n + j
        index.push(k, k - 1, k - n - 1, k, k - n - 1, k - n)
      }
  }
  const hood = new T.BufferGeometry()
  hood.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  hood.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  hood.setIndex(index)
  hood.computeVertexNormals()
  return mergeGeometries([dish, hood])
})

function drawer(p, x, y, front, w, h) {
  const nx = 2 * Math.ceil(w / 0.19),
    ny = 3
  const g = new T.PlaneGeometry(w - 0.0022, h - 0.0022, nx, ny)
  const points = Array.from({ length: g.attributes.position.count }, (_, i) =>
    new T.Vector2().fromBufferAttribute(g.attributes.position, i),
  )
  const at = (column, row) => row * (nx + 1) + nx / 2 + column
  const index = []
  for (let row = 0; row < ny; row++)
    for (let column = -nx / 2; column < nx / 2; column++) {
      if (row === 1 && (column === -1 || column === 0)) continue
      const a = at(column, row),
        b = at(column, row + 1)
      index.push(a, b, a + 1, b, b + 1, a + 1)
    }
  const rim = [at(-1, 2), at(0, 2), at(1, 2), at(1, 1), at(0, 1), at(-1, 1)]
  const hole = lens(0.0012)
    .reverse()
    .map(([a, b]) => new T.Vector2(a, b))
  const ids = [...rim, ...hole.map((_, i) => points.length + i)]
  for (const triangle of T.ShapeUtils.triangulateShape(
    rim.map((i) => points[i]),
    [hole],
  ))
    index.push(...triangle.map((i) => ids[i]))
  points.push(...hole)
  const flat = (list, size) => new T.Float32BufferAttribute(list, size)
  g.setAttribute(
    'position',
    flat(
      points.flatMap((v) => [v.x, v.y, 0]),
      3,
    ),
  )
  g.setAttribute(
    'normal',
    flat(
      points.flatMap(() => [0, 0, 1]),
      3,
    ),
  )
  g.setAttribute(
    'uv',
    flat(
      points.flatMap((v) => [(x + v.x) / laminateTile.along, (y + v.y) / laminateTile.across]),
      2,
    ),
  )
  g.setIndex(index)
  mesh(p, g, laminate(), x, y, front)
  const edge = [
    [1, -0.0012, -0.0004],
    [1, -0.0004, -0.0004],
    [1, 0, -0.0012],
    [1, 0, -0.018],
  ]
  mesh(p, shell(rounded(w, h, 0.0024, 0.12, 2), [edge]), edging, x, y, front)
  mesh(p, pull(), bronze, x, y, front)
}

function pinHoles(p, x, ys, zs, facing) {
  const list = ys.flatMap((y) =>
    zs.map((z) => new T.CircleGeometry(0.0026, 8).rotateY((facing * Math.PI) / 2).translate(0, y, z)),
  )
  mesh(p, mergeGeometries(list), cavity, x + facing * 0.0003, 0, 0)
}

function pedestal(p, x, width, drawers) {
  const front = depth / 2 - 0.036
  const w = width - 0.04
  const h = worktop - lip
  const kick = 0.062
  board(p, x, h / 2, -0.286, w, h, 0.018, 1)
  for (const side of sides) {
    const edge = x + side * (w / 2 + 0.009)
    board(p, edge, h / 2, -0.015, 0.018, h, 0.558, 1)
    block(p, edging, edge, h / 2, front - 0.007, 0.0184, h, 0.02, 0.003)
  }
  board(p, x, kick / 2, front - 0.012, w, kick, 0.018)
  board(p, x, 0.071, -0.012, w, 0.018, 0.548)
  block(p, edging, x, 0.071, front - 0.001, w, 0.0184, 0.008)
  footprint(p, x, 0, -0.012, width, 0.56, 0.009)
  const pitch = (h - 0.083) / 3
  const bottom = h - drawers * pitch
  mesh(p, new T.BoxGeometry(w, h - bottom, 0.006), cavity, x, (h + bottom) / 2, front - 0.0225)
  if (drawers === 1) {
    board(p, x, bottom - 0.007, -0.018, w, 0.012, 0.536)
    block(p, edging, x, bottom - 0.007, front - 0.008, w, 0.0124, 0.016)
    for (const side of sides)
      pinHoles(p, x + (side * w) / 2, [0.2, 0.232, 0.264, 0.296, 0.328], [-0.2, 0.18], -side)
  }
  for (let i = 0; i < drawers; i++) drawer(p, x, h - pitch * (i + 0.5), front, w - 0.003, pitch - 0.0042)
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
  const under = worktop - lip
  top(p, w, depth)
  pedestal(p, w / 2 - 0.207, 0.4, 1)
  board(p, -right, under / 2, -0.013, 0.019, under, 0.562, 1)
  block(p, edging, -right, under / 2, 0.2715, 0.0194, under, 0.011, 0.003)
  footprint(p, -right, 0, -0.011, 0.02, 0.566, 0.003)
  board(p, -0.19, worktop - 0.174, -0.281, 0.789, 0.29, 0.018)
  block(p, edging, -0.19, worktop - 0.32, -0.281, 0.789, 0.005, 0.0184, 0.002)
  block(p, edging, -0.19, under - 0.011, 0.236, 0.789, 0.022, 0.018)
  for (const side of sides) {
    const x = side * right
    board(p, x, worktop + 0.3035, (hutch - depth - 0.006) / 2, 0.02, 0.607, hutch - 0.006, 1)
    block(p, edging, x, worktop + 0.305, hutch - depth / 2 - 0.0035, 0.0204, 0.61, 0.007, 0.003)
    block(p, edging, x, worktop + 0.6085, (hutch - depth - 0.007) / 2, 0.0204, 0.003, hutch - 0.007, 0.001)
    const heights = [0.052, 0.36, 0.392, 0.424, 0.55].map((y) => worktop + y)
    pinHoles(p, x - side * 0.01, heights, [-0.252, -0.088], -side)
  }
  board(p, 0, worktop + 0.3165, -depth / 2 + 0.009, inner, 0.581, 0.018)
  block(p, edging, 0, worktop + 0.6085, -depth / 2 + 0.009, inner, 0.003, 0.018, 0.001)
  block(p, edging, 0, worktop + 0.0135, -depth / 2 + 0.012, inner, 0.027, 0.024)
  board(p, 0, shelf, (hutch - depth - 0.018) / 2, inner, 0.024, hutch - 0.018)
  board(p, 0, shelf + 0.018, hutch - depth / 2 - 0.01, inner, 0.06, 0.018)
  block(p, edging, 0, shelf + 0.0545, hutch - depth / 2 - 0.01, inner, 0.015, 0.0205, 0.004)
  return p
}

function bolt(p, x, y, z, axis, r = 0.0062) {
  const head = cylinder(p, steel, x, y, z, r, 0.003, 12)
  if (axis === 0) head.rotation.z = Math.PI / 2
  else head.rotation.x = Math.PI / 2
}

export function table() {
  const p = new T.Group()
  const w = 30 * inch,
    d = 19 * inch
  const legX = w / 2 - 0.045,
    legZ = d / 2 - 0.045
  const under = worktop - lip
  const rail = under - 0.034
  top(p, w, d)
  for (const side of sides) {
    board(p, side * (legX + 0.003), rail, 0, 0.018, 0.068, 2 * legZ - 0.036, 2)
    block(p, edging, side * (legX + 0.003), rail - 0.0355, 0, 0.0184, 0.003, 2 * legZ - 0.036, 0.001)
    board(p, 0, rail, side * (legZ + 0.003), 2 * legX - 0.036, 0.068, 0.018)
    block(p, edging, 0, rail - 0.0355, side * (legZ + 0.003), 2 * legX - 0.036, 0.003, 0.0184, 0.001)
    for (const end of sides) {
      const x = side * legX,
        z = end * legZ
      block(p, iron, x, (under + 0.012) / 2, z, 0.035, under - 0.012, 0.035, 0.0045)
      cylinder(p, rubber, x, 0.0065, z, 0.0145, 0.013, 16)
      block(p, iron, x - side * 0.03, under - 0.0025, z - end * 0.03, 0.082, 0.005, 0.082, 0.002)
      for (const y of [rail - 0.017, rail + 0.017]) {
        bolt(p, side * (legX + 0.0185), y, z, 0)
        bolt(p, x, y, end * (legZ + 0.0185), 2)
      }
      footprint(p, x, 0, z, 0.034, 0.034, 0.003)
    }
  }
  return p
}

function timber(p, stations, r, capped) {
  const section = []
  for (let i = 0; i < 4; i++) {
    const sa = i === 0 || i === 3 ? 1 : -1,
      sb = i < 2 ? 1 : -1
    for (let j = 0; j < 4; j++) {
      const angle = ((i + j / 3) * Math.PI) / 2
      section.push([sa, sb, Math.cos(angle), Math.sin(angle)])
    }
  }
  const position = [],
    uv = [],
    index = []
  const point = new T.Vector3(),
    old = new T.Vector3()
  const forward = stations[1].at.clone().sub(stations[0].at)
  const outward =
    new T.Vector3().crossVectors(stations[0].halfWidth, stations[0].halfThickness).dot(forward) > 0
  const first = stations[0].at
  const shift = 3.1 * first.x + 1.9 * first.y + 0.7 * first.z
  const face = (a, b, c) => index.push(a, ...(outward ? [b, c] : [c, b]))
  const n = section.length
  let along = shift
  for (const [k, { at, halfWidth, halfThickness, inset = 0 }] of stations.entries()) {
    if (k) along += at.distanceTo(stations[k - 1].at)
    const wa = halfWidth.length(),
      wb = halfThickness.length()
    let around = shift * 1.3
    for (let i = 0; i <= n; i++) {
      const [sa, sb, ca, cb] = section[i % n]
      point
        .copy(at)
        .addScaledVector(halfWidth, (sa * (wa - r) + ca * (r - inset)) / wa)
        .addScaledVector(halfThickness, (sb * (wb - r) + cb * (r - inset)) / wb)
      if (i) around += point.distanceTo(old)
      old.copy(point)
      position.push(...point.toArray())
      uv.push(along, around)
      if (!k || i === n) continue
      const j = k * (n + 1) + i,
        q = j - n - 1
      face(q, q + 1, j)
      face(q + 1, j + 1, j)
    }
  }
  if (capped)
    for (const [k, sign] of [
      [0, 1],
      [stations.length - 1, -1],
    ]) {
      const { at, halfWidth, halfThickness } = stations[k]
      const u = halfWidth.clone().normalize()
      const v = halfThickness.clone().normalize()
      const centre = position.length / 3
      position.push(...at.toArray())
      uv.push(shift, shift)
      const start = centre + 1
      for (let i = 0; i < n; i++) {
        point.fromArray(position, 3 * (k * (n + 1) + i))
        position.push(...point.toArray())
        point.sub(at)
        uv.push(shift + point.dot(u), shift + point.dot(v))
        const next = start + ((i + 1) % n)
        if (sign > 0) face(centre, next, start + i)
        else face(centre, start + i, next)
      }
    }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(index)
  g.computeVertexNormals()
  return mesh(p, g, cherry(), 0, 0, 0)
}

function sled(p, side) {
  const outer = [
    [-0.271, 0.008],
    [-0.203, 0.4],
    [0.183, 0.408],
    [0.271, 0.008],
  ]
  const inner = [
    [-0.229, 0.041],
    [-0.171, 0.356],
    [0.147, 0.363],
    [0.229, 0.041],
  ]
  const bows = [0.004, 0.0015, 0.004, 0.0035]
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4
    const length = Math.hypot(outer[j][0] - outer[i][0], outer[j][1] - outer[i][1])
    const steps = Math.ceil(length / 0.09)
    const seam = 0.0011 / length
    const cuts = [0, seam, ...Array.from({ length: steps - 1 }, (_, k) => (k + 1) / steps), 1 - seam, 1]
    const stations = cuts.map((t) => {
      const mix = (line, k) => T.MathUtils.lerp(line[i][k], line[j][k], t)
      const bow = bows[i] * Math.sin(Math.PI * t)
      const dz = (i === 0 ? 1 : i === 2 ? -1 : 0) * bow,
        dy = (i === 1 ? -1 : i === 3 ? 1 : 0) * bow
      const z = (mix(outer, 0) + mix(inner, 0)) / 2 + dz,
        y = (mix(outer, 1) + mix(inner, 1)) / 2 + dy
      return {
        at: new T.Vector3(side * (0.218 - 0.043 * y), y, z),
        halfWidth: new T.Vector3(0, mix(outer, 1) - y + dy, mix(outer, 0) - z + dz),
        halfThickness: new T.Vector3(0.0165, 0, 0),
        inset: t === 0 || t === 1 ? 0.0011 : 0,
      }
    })
    timber(p, stations, 0.0055)
  }
}

const rake = (y) => -0.16 - 0.13 * (y - 0.37) - 0.08 * (y - 0.37) ** 2

function upright(p, side) {
  const stations = []
  for (const [y, inset] of [
    [0.348, 0.004],
    [0.35, 0],
    [0.44, 0],
    [0.53, 0],
    [0.62, 0],
    [0.71, 0],
    [0.789, 0],
    [0.7925, 0.0018],
    [0.7945, 0.0052],
  ]) {
    const slope = (rake(y + 0.001) - rake(y - 0.001)) / 0.002
    const t = (y - 0.348) / 0.446
    stations.push({
      at: new T.Vector3(side * 0.167, y, rake(y)),
      halfWidth: new T.Vector3(0, -slope, 1).normalize().multiplyScalar(0.0185 - 0.0035 * t),
      halfThickness: new T.Vector3(0.0155 - 0.0012 * t, 0, 0),
      inset,
    })
  }
  timber(p, stations, 0.006, true)
  for (const y of [0.566, 0.722]) {
    const slope = (rake(y + 0.001) - rake(y - 0.001)) / 0.002
    const cap = cylinder(
      p,
      steel,
      side * 0.167,
      y,
      rake(y) - 0.0178 + 0.0035 * ((y - 0.348) / 0.446),
      0.0052,
      0.003,
      12,
    )
    cap.rotation.x = Math.PI / 2 + Math.atan(slope)
  }
}

function crossRail(p, y, z, h, thick) {
  const at = [0, y, z]
  mesh(p, grained(easedBox(0.375, h, thick, 0.004), at, 0, { along: 1, across: 1 }), cherry(), ...at)
}

const cord = (offset, h, r) =>
  Array.from({ length: 7 }, (_, i) => {
    const a = ((110 - i * 36.7) * Math.PI) / 180
    return [1, offset + r * Math.cos(a), h + r * Math.sin(a)]
  })

function cushion(thick, r, crown) {
  const face = [0, 0.24, 0.45, 0.63, 0.78, 0.9, 1].map((k) => [k, -r * k, thick / 2 + crown * (1 - k * k)])
  for (let i = 1; i <= 4; i++) {
    const a = (i * Math.PI) / 8
    face.push([1, -r + r * Math.sin(a), thick / 2 - r + r * Math.cos(a)])
  }
  const low = -thick / 2 + 0.006
  face.push([1, 0.0014, (thick / 2 - r + low) / 2], [1, -0.0008, low + 0.003], [1, -0.003, low + 0.001])
  return [face, cord(-0.0012, low, 0.0033)]
}

function backrest(p) {
  const line = rounded(0.43, 0.338, 0.058, 0.055, 6)
  const rows = [
    ...cushion(0.043, 0.017, 0.006),
    [
      [1, -0.002, -0.0175],
      [1, -0.006, -0.0195],
      [0.82, -0.006, -0.0205],
      [0.55, -0.004, -0.021],
      [0.28, -0.002, -0.021],
      [0, 0, -0.021],
    ],
  ]
  const g = shell(line, rows, (x, y, z) => {
    const u = (x / 0.215) ** 2,
      v = y / 0.169
    const front = Math.max(0, z / 0.0215)
    const rise = Math.max(0, v)
    const wide = 1 - 0.055 * Math.max(0, -v) ** 1.5 - 0.022 * rise ** 2
    const h = 0.683 + y - 0.036 * u * rise ** 1.4 + 0.012 * (1 - u) * Math.min(0, v)
    const lumbar = 0.008 * Math.exp(-(((v + 0.42) / 0.42) ** 2)) * (1 - u)
    const hollow = 0.006 * Math.exp(-(((v - 0.3) / 0.5) ** 2)) * (1 - u)
    const pucker =
      0.0011 * Math.sin(41 * x + 23 * y) * Math.sin(37 * y - 9 * x) + 0.0012 * u * Math.sin(58 * y)
    return [x * wide, h, rake(h) - 0.0095 + 0.044 * u + z + front * (lumbar - hollow + pucker)]
  })
  mesh(p, g, forest(), 0, 0, 0)
}

function seat(p) {
  const line = rounded(0.436, 0.39, 0.056, 0.055, 6)
  const thick = 0.048
  const place = (x, y, h) => {
    const a = x / 0.218,
      c = -y / 0.195
    const crown = Math.max(0, h / (thick / 2))
    const press = Math.exp(-(((Math.abs(a) - 0.37) / 0.33) ** 2) - ((c + 0.2) / 0.55) ** 2)
    const wave =
      0.0011 * Math.sin(39 * x + 13 * y) * Math.sin(31 * y) + 0.0013 * a * a * Math.sin(47 * y + 3 * x)
    const roll = -0.013 * Math.max(0, c - 0.35) ** 2 + 0.004 * a * a
    return [
      x * (0.972 + 0.045 * c - 0.012 * c * c),
      0.438 + 0.006 * c + h + roll + crown * (wave - 0.0105 * press),
      0.05 - y * (1 - 0.018 * a * a) + 0.004 * (1 - a * a) * c,
    ]
  }
  mesh(p, shell(line, cushion(thick, 0.02, 0.007), place), forest(), 0, 0, 0)
  const pan = [
    [1, -0.002, -0.0195],
    [1, -0.007, -0.026],
    [0.6, -0.007, -0.026],
    [0, 0, -0.026],
  ]
  mesh(p, shell(line, [pan], place), rubber, 0, 0, 0)
}

export function chair() {
  const p = new T.Group()
  for (const side of sides) {
    sled(p, side)
    upright(p, side)
    footprint(p, side * 0.217, 0, 0, 0.036, 0.542, 0.006)
    for (const end of sides) {
      block(p, rubber, side * 0.2175, 0.005, end * 0.238, 0.024, 0.01, 0.034, 0.002)
      block(p, rubber, side * 0.158, 0.4035, end * 0.121 + 0.014, 0.026, 0.021, 0.03, 0.002)
    }
    crossRail(p, side < 0 ? 0.365 : 0.372, side < 0 ? -0.192 : 0.135, side < 0 ? 0.066 : 0.052, 0.024)
  }
  backrest(p)
  seat(p)
  return p
}
