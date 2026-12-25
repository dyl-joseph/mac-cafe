import * as T from 'three'
import { canvas, mat, tex } from '../kit.js'
import { plan } from './plan.js'
import { once } from './once.js'
export const plaster = once(() =>
  mat(0xece6d7, 0.92, 0, {
    bumpMap: tex('paint.jpg', 0.8, 0.8, false),
    bumpScale: 0.00058,
    shadowSide: T.DoubleSide,
    userData: { finish: 'wall' },
  }),
)
export const porcelain = mat(0xf6f4ed, 0.12)
export const glaze = mat(0xd5c3b0, 0.24)
export const paper = mat(0xf4f0e6, 0.95)
export const teal = mat(0x457374, 0.31)
export const diffuser = new T.MeshBasicMaterial({ color: new T.Color(2.1, 2.05, 1.91) })

export function hash(n) {
  n = Math.imul(n ^ (n >>> 15), 0x2c1b3c6d)
  n = Math.imul(n ^ (n >>> 12), 0x297a2d39)
  return ((n ^ (n >>> 15)) >>> 0) / 4294967296
}

export function pattern(size, shade, colorSpace = T.SRGBColorSpace, rows = size) {
  const map = canvas(size, rows, (c) => {
    const image = c.createImageData(size, rows)
    for (let i = 0; i < size * rows; i++) {
      const [r, g, b] = shade(i % size, Math.floor(i / size))
      image.data.set([r, g, b, 255], 4 * i)
    }
    c.putImageData(image, 0, 0)
  })
  map.colorSpace = colorSpace
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.anisotropy = 8
  return map
}

export function relief(size, height, rows = size) {
  const read = (x, y) => height[((y + rows) % rows) * size + ((x + size) % size)]
  const n = new T.Vector3()
  return pattern(
    size,
    (x, y) => {
      n.set(read(x - 1, y) - read(x + 1, y), read(x, y + 1) - read(x, y - 1), 2).normalize()
      return [127.5 + 127.5 * n.x, 127.5 + 127.5 * n.y, 127.5 + 127.5 * n.z]
    },
    T.NoColorSpace,
    rows,
  )
}

export const pitch = plan.bath / 32
const tileMaps = once(() => {
  const cell = 128,
    size = 4 * cell
  const height = new Float32Array(size * size)
  const cover = (x, y) => {
    const edge = Math.min(x % cell, cell - 1 - (x % cell), y % cell, cell - 1 - (y % cell))
    return T.MathUtils.smoothstep(edge, 2.4, 7.5)
  }
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const id = 4 * Math.floor(y / cell) + Math.floor(x / cell)
      const tilt = (hash(id + 31) - 0.5) * ((x % cell) - 64) + (hash(id + 71) - 0.5) * ((y % cell) - 64)
      height[y * size + x] = 2.3 * cover(x, y) + 0.018 * tilt + 0.09 * hash(y * size + x) * (1 - cover(x, y))
    }
  const normalMap = relief(size, height)
  const roughnessMap = pattern(
    size,
    (x, y) => {
      const rough = 255 * T.MathUtils.lerp(0.88, 0.23, cover(x, y))
      return [255, rough, 0]
    },
    T.NoColorSpace,
  )
  for (const map of [normalMap, roughnessMap]) map.repeat.set(2, 2)
  return { cover, cell, normalMap, roughnessMap }
})

function tile(face, grout, extra) {
  const { cover, cell, normalMap } = tileMaps()
  const a = new T.Color(face).convertLinearToSRGB(),
    b = new T.Color(grout).convertLinearToSRGB()
  const color = new T.Color()
  const map = pattern(8 * cell, (x, y) => {
    const id = 8 * Math.floor(y / cell) + Math.floor(x / cell)
    const tone = 1 + 0.046 * (hash(id + 211) - 0.5) + 0.014 * (hash(y * 1024 + x) - 0.5)
    color.copy(b).lerp(a, cover(x, y))
    return [255 * color.r * tone, 255 * color.g * tone, 255 * color.b * (tone - 0.012 * hash(id + 5))]
  })
  return mat(0xffffff, 1, 0, { map, normalMap, normalScale: new T.Vector2(0.55, 0.55), ...extra })
}
export const wallTile = once(() =>
  tile(0xd4c3b4, 0xe8dfd1, {
    roughnessMap: tileMaps().roughnessMap,
    userData: { albedo: [0.68, 0.54, 0.43] },
  }),
)
export const floorTile = once(() =>
  tile(0xcfbfae, 0xa3968a, { roughness: 0.46, userData: { albedo: [0.6, 0.5, 0.41] } }),
)

const loops = once(() => {
  const size = 512,
    rows = 84,
    step = size / rows
  const height = new Float32Array(size * size)
  for (let i = 0; i < rows * rows; i++) {
    const cx = ((i % rows) + hash(3 * i)) * step,
      cy = (Math.floor(i / rows) + hash(3 * i + 1)) * step
    const angle = Math.PI * hash(3 * i + 2),
      top = 0.55 + 0.45 * hash(i + 90000)
    const cos = Math.cos(angle),
      sin = Math.sin(angle)
    for (let dy = -6; dy <= 6; dy++)
      for (let dx = -6; dx <= 6; dx++) {
        const a = (dx * cos + dy * sin) / 6,
          b = (dy * cos - dx * sin) / 3.3
        const h = top * (1 - a * a - b * b)
        const x = (Math.floor(cx) + dx + size) % size,
          y = (Math.floor(cy) + dy + size) % size
        if (h > height[y * size + x]) height[y * size + x] = h
      }
  }
  const map = pattern(size, (x, y) => {
    const tone = 208 + 47 * height[y * size + x]
    return [tone, tone, tone]
  })
  const normalMap = relief(
    size,
    height.map((h) => 1.5 * h),
  )
  for (const m of [map, normalMap]) m.repeat.set(8.5, 8.5)
  return { map, normalMap }
})
const terry = (color) => mat(color, 0.96, 0, { ...loops(), userData: { finish: 'fabric' } })
export const towelTeal = once(() => terry(0x4f8283))
export const towelIvory = once(() => terry(0xfaf3e4))
export const towelRose = once(() => terry(0xcdb4ab))

export const laminate = once(() => {
  const counter = mat(0xffffff, 0.3, 0, {
    map: pattern(256, (x, y) => {
      const fleck = hash(1024 * (y >> 1) + (x >> 1) + 77)
      const tone = 0.985 + 0.012 * hash(256 * y + x) - (fleck > 0.93 ? 0.055 : 0)
      return [236 * tone, 230 * tone, 217 * tone]
    }),
  })
  counter.map.repeat.set(5, 5)
  return counter
})
