import { mailBay } from './floor.js'
import { courtTrees, parkTrees, frontTrees, gardenShrubs, picnicSites } from './planting.js'
import * as T from 'three'
import { mat, plane, tex, cylinder, group, box } from './kit.js'
import { aged, iron, trim, verdigris } from './facadeStone.js'
import { footprint } from './contact.js'

const half = Math.PI / 2

function paving(name, tint, strength, finish, albedo) {
  const map = tex('outside/' + name + '_diff.webp')
  const normalMap = tex('outside/' + name + '_nor_gl.webp', 1, 1, false)
  const m = mat(tint, 0.92, 0, { map, normalMap, normalScale: new T.Vector2(strength, strength) })
  m.userData = { finish, albedo, ground: true }
  return m
}
const lawn = paving('grass_ground', 0xd7ffbd, 0.73, 'turf', [0.121, 0.153, 0.056])
const walk = paving('rough_concrete', 0xe9e7e6, 0.34, 'paving', [0.38, 0.365, 0.34])
const road = paving('asphalt_02', 0xaca9ab, 0.4, 'road', [0.098, 0.099, 0.101])
const soil = mat(0xc8a17e, 0.98, 0, {
  map: lawn.map,
  normalMap: lawn.normalMap,
  normalScale: new T.Vector2(1.2, 1.2),
})
soil.userData = { ground: true, albedo: [0.077, 0.046, 0.034], finish: 'mulch' }
const paint = mat(0xe8e3cd, 0.83, 0, { bumpMap: tex('paint.jpg', 1, 1, false), bumpScale: 0.001 })
const red = mat(0x9f4233, 0.82)
const rim = mat(0x55504a, 0.86)
const blue = mat(0x30588c, 0.77)

function surface(p, material, l, r, b, f, h = 0, spacing = 0.37) {
  const x = (l + r) / 2,
    z = (b + f) / 2
  const g = plane(p, material, x, h, z, r - l, f - b, 0, -half, spacing)
  const { position, uv } = g.geometry.attributes
  const scale = material === lawn ? 5.3 : material === road ? 6.25 : material === soil ? 1.84 : 2.45
  for (let i = 0; i < uv.count; i++)
    uv.setXY(i, (x + position.getX(i)) / scale, (z - position.getY(i)) / scale)
}

function path(p, l, r, b, f) {
  surface(p, walk, l, r, b, f, 0, 0.19)
}
function parking(p, b, f, first, last) {
  for (let x = first; x <= last; x += 2.86) {
    surface(p, paint, x - 0.046, x + 0.046, b, f, 0.002, 0.5)
    trim(p, aged, x + 1.43, 0.064, b + 0.74, 1.73, 0.128, 0.156)
    for (const offset of [-0.54, 0.54]) cylinder(p, rim, x + 1.43 + offset, 0.128, b + 0.74, 0.022, 0.014, 8)
  }
}

function campusLamp(p, block, x, z) {
  const base = group(p, x, 0, z)
  const shaft = new T.LatheGeometry(
    [
      [0.165, 0],
      [0.16, 0.16],
      [0.119, 0.22],
      [0.102, 0.52],
      [0.08, 0.56],
      [0.077, 0.64],
      [0.055, 0.68],
      [0.04, 4.17],
      [0.031, 4.19],
      [0, 4.2],
    ].map((a) => new T.Vector2(...a)),
    20,
  )
  base.add(new T.Mesh(shaft, iron))
  for (const y of [0.1, 0.6, 3.71, 3.92])
    cylinder(base, iron, 0, y, 0, y < 0.5 ? 0.169 : y < 1 ? 0.084 : 0.054, 0.032, 18)
  const cap = new T.LatheGeometry(
    [
      [0, 3.695],
      [0.267, 3.695],
      [0.267, 3.719],
      [0.241, 3.745],
      [0.149, 3.828],
      [0.112, 3.898],
      [0.101, 3.98],
      [0.061, 4.023],
      [0, 4.023],
    ].map((a) => new T.Vector2(...a)),
    22,
  )
  const lantern = group(base, 0.52, 0, 0)
  lantern.add(new T.Mesh(cap, iron))
  cylinder(lantern, aged, 0, 3.689, 0, 0.219, 0.018, 24)
  cylinder(lantern, iron, 0, 4.06, 0, 0.041, 0.128, 16)
  box(base, iron, 0.27, 4.12, 0, 0.562, 0.036, 0.046)
  footprint(base, 0, 0, 0, 0.31)
  block(x, z, 0.272, 0.272, true)
}

function treeBases(block, trees) {
  for (const [x, z, h] of trees) block(x, z, 0.39 * h, 0.39 * h, true)
}

export function courtyard(p, block) {
  details(p, false)
  surface(p, lawn, -70, 76, -79, -55, 0, 0.55)
  surface(p, lawn, -70, -40, -55, -52.34, 0, 0.55)
  surface(p, lawn, 42, 76, -55, -52.34, 0, 0.55)
  surface(p, lawn, -70, 76, -52.34, -21.32, 0, 0.55)
  surface(p, road, -70, 76, -21.32, -15.02)
  path(p, -46, 55, -15.02, -11.24)
  path(p, 10.98, 55, -11.24, -9.8)
  surface(p, lawn, 26.54, 55, -9.8, 7.61)
  surface(p, lawn, -70, -46, -15.02, 20)
  surface(p, lawn, 55, 76, -15.02, 20)
  for (const z of [-21.32, -15.02]) {
    trim(p, aged, 2.8, 0.007, z, 143, 0.014, 0.223, 0.62)
    for (const [l, r] of [
      [-29, -12],
      [-8, 9],
      [19, 37],
    ])
      surface(p, red, l, r, z - 0.07, z + 0.07, 0.016, 0.75)
  }
  surface(p, lawn, -33, -11.28, -11.24, 17.94, 0, 0.31)
  path(p, -11.28, -8.75, -11.24, 17.94)
  path(p, -8.75, -6.35, -11.24, -7.62)
  surface(p, soil, -8.75, -6.35, -7.62, 7.82, 0, 0.2)
  path(p, -8.75, -6.35, 7.82, 10.48)
  surface(p, soil, -8.75, -6.35, 10.48, 11.24, 0, 0.19)
  const threshold = mailBay.left - 0.25
  const edge = mailBay.door - 0.88
  surface(p, soil, -8.75, -3.91, 11.24, 14.96, 0, 0.19)
  surface(p, soil, -3.91, threshold, 11.24, edge, 0, 0.19)
  path(p, -8.75, -3.91, 14.96, 16.84)
  path(p, -3.91, threshold, edge, 16.84)
  surface(p, soil, -8.75, threshold, 16.84, 17.94, 0, 0.19)
  for (const [start, end] of [
    [-7.62, 7.82],
    [10.48, 14.96],
    [16.84, 17.94],
  ]) {
    trim(p, aged, -8.742, 0.016, (start + end) / 2, 0.052, 0.032, end - start)
  }
  for (const z of [-7.62, 7.82, 10.48]) trim(p, aged, -7.55, 0.016, z, 2.39, 0.032, 0.055)
  trim(p, aged, -6.33, 0.016, 14.96, 4.84, 0.032, 0.055)
  trim(p, aged, (threshold - 3.91) / 2, 0.016, edge, threshold + 3.91, 0.032, 0.055)
  trim(p, aged, (threshold - 8.75) / 2, 0.016, 16.84, threshold + 8.75, 0.032, 0.055)
  for (const [x, z, r] of gardenShrubs) block(x, z, 1.67 * r, 1.64 * r, true)
  for (const z of [-9.15, -3.95, 10.4]) campusLamp(p, block, -11.63, z)
  for (const [x, z] of [
    [-14.5, -14.3],
    [8.7, -14.3],
    [26, -14.3],
    [-25, -50],
    [22, -50],
  ])
    campusLamp(p, block, x, z)
  block(-7.27, 0.1, 2.01, 15.44, true)
  treeBases(block, courtTrees)
  treeBases(block, parkTrees)
  for (const [l, r] of [
    [-42, -1.3],
    [1.3, 48],
  ]) {
    trim(p, aged, (l + r) / 2, 0.29, -52.09, r - l, 0.58, 0.49, 0.57)
    trim(p, aged, (l + r) / 2, 0.616, -52.09, r - l + 0.055, 0.078, 0.554, 0.57)
    for (let i = l + 0.4; i < r; i += 0.8) {
      for (let j = 0; j < 2; j++) {
        const w = Math.min(0.79, r - i + 0.39)
        trim(p, aged, i, 0.136 + 0.278 * j, -51.834 + Math.sin(i) * 0.012, w, 0.263, 0.08, 0.48)
      }
    }
  }
  path(p, -40, 42, -55, -52.34)
  for (const x of [-27, -23.5, -20, -16.5, -13, -9.5, -6, 5, 8.5, 12, 15.5, 19, 22.5, 26]) {
    const y = 0.004
    surface(p, paint, x - 0.43, x + 0.43, -18.84, -18.763, y)
  }
}
export function street(p, block) {
  details(p, true)
  treeBases(block, frontTrees)
  for (const [l, r] of [
    [-34.4, 5.75],
    [12.45, 43],
  ]) {
    surface(p, soil, l, r, 34.5, 36.72, 0, 0.31)
    surface(p, lawn, l, r, 36.72, 39, 0, 0.21)
    trim(p, aged, (l + r) / 2, 0.011, 36.72, r - l, 0.022, 0.048)
  }
  for (const [l, r] of [
    [-79, -34.4],
    [43, 85],
  ])
    surface(p, lawn, l, r, 20, 39, 0, 0.57)
  for (const x of [-38.9, 45.67]) {
    surface(p, walk, x - 1.3, x + 1.3, 20, 39, 0.006, 0.33)
  }
  path(p, 5.75, 12.45, 34.5, 39)
  path(p, -79, 85, 39, 41.04)
  surface(p, road, -79, 85, 41.04, 54.07)
  path(p, -79, 85, 54.07, 56.83)
  for (const x of [-12, 26]) {
    surface(p, soil, x - 0.85, x + 0.85, 55.41, 56.81, 0.006, 0.14)
    for (const s of [-1, 1]) {
      trim(p, aged, x + 0.85 * s, 0.032, 56.11, 0.075, 0.064, 1.5)
      trim(p, aged, x, 0.032, 56.11 + 0.71 * s, 1.67, 0.064, 0.08)
    }
  }
  surface(p, lawn, -79, 85, 56.83, 72)
  for (const z of [41.04, 54.07]) {
    trim(p, aged, 3, 0.012, z, 164, 0.024, 0.256, 0.63)
    for (const [l, r] of [
      [-24, -13],
      [16, 31],
    ])
      surface(p, red, l, r, z - 0.081, z + 0.081, 0.026)
  }
  parking(p, 41.21, 45.66, -38.07, 2.2)
  parking(p, 41.21, 45.66, 14.3, 40.4)
  for (const x of [3.8, 14.3]) {
    for (const sign of [-1, 1])
      surface(p, blue, x + sign * 1.31 - 0.054, x + sign * 1.31 + 0.054, 41.2, 45.66, 0.003)
  }
  for (let i = 0; i < 13; i++) surface(p, paint, 7.32, 10.94, 41.24 + i * 0.977, 41.68 + i * 0.977, 0.002)
  for (const x of [-43.7, -26.6, -9.65, 27.9, 36.8, 50.8]) campusLamp(p, block, x, 38.78)
  for (const x of [-71, 73]) {
    const end = group(p, x, 0, 46.6, -Math.sign(x) * half)
    trim(end, aged, 0, 4.28, -3, 39.4, 8.56, 6, 1.45)
    trim(end, iron, 0, 8.67, -3, 39.94, 0.252, 6.33, 0.93)
    for (const y of [1.876, 5.73]) {
      trim(end, iron, 0, y, 0.068, 38.4, 2.37, 0.189, 1.133)
      trim(end, verdigris, 0, y, 0.172, 38, 2.115, 0.041, 1.132)
      for (let i = -9; i <= 9; i++) {
        trim(end, aged, i * 2, y, 0.22, 0.33, 2.69, 0.48, 0.825)
      }
      trim(end, aged, 0, y + 1.36, 0.21, 38.92, 0.282, 0.682, 0.67)
    }
  }
  construction(p)
}

function construction(p) {
  const steel = mat(0xaca99f, 0.64, 0.15)
  const sheathing = mat(0xe3bb37, 0.72)
  const panes = mat(0x385064, 0.2, 0.43)
  const meshBlue = mat(0x365881, 0.84, 0, { map: tex('weave.jpg', 32, 1) })
  trim(p, meshBlue, 7, 1.08, 57, 88, 2.16, 0.049, 0.8)
  for (let x = -37; x < 51; x += 2.55) {
    cylinder(p, steel, x, 1.12, 56.92, 0.031, 2.24, 8)
    for (const y of [0.13, 1.99]) trim(p, steel, x + 1.27, y, 56.937, 2.55, 0.025, 0.025, 0.8)
    trim(p, iron, x, 0.05, 56.93, 0.69, 0.1, 0.28)
  }
  for (const x of [6.7, 9.24]) {
    trim(p, steel, x, 1.09, 56.92, 0.047, 3.19, 0.038).rotation.z = (x < 8 ? 1 : -1) * 0.91
  }
  trim(p, aged, 7.7, 7.64, 66, 47.4, 15.28, 6, 1)
  trim(p, aged, 16.8, 15.97, 66, 29.39, 1.44, 6, 1)
  for (let i = 0; i <= 17; i++) {
    const x = -15.84 + i * 2.77
    const white = i >= 6
    const h = white ? 15.6 : 15.22
    trim(p, steel, x, h / 2, 62.67, white ? 0.32 : 0.15, h, 0.72, 0.82)
    if (i === 17) break
    for (let j = 0; j < 4; j++) {
      const y = 1.95 + j * 3.84
      const w = white ? 1.61 : 1.3
      trim(p, white ? aged : sheathing, x + 1.388, y, 62.96, 2.754, 3.803, 0.29, 0.95)
      trim(p, iron, x + 1.35, y + 0.1, 62.758, w + 0.15, 2.952, 0.149, 0.7)
      trim(p, panes, x + 1.35, y + 0.1, 62.669, w, 2.82, 0.048, 0.72)
      trim(p, steel, x + 1.35, y + 0.51, 62.61, w, 0.055, 0.113, 0.74)
      trim(p, steel, x + 1.35, y - 1.36, 62.571, w + 0.231, 0.093, 0.29)
      if (white) trim(p, aged, x + 0.245, y + 0.04, 62.419, 0.19, 3.76, 0.886, 0.65)
    }
  }
  for (let j = 1; j <= 4; j++) trim(p, steel, 7.7, j * 3.85, 62.53, 47.52, 0.167, 0.86, 0.71)
  trim(p, steel, 16.8, 16.72, 65.99, 29.69, 0.128, 6.35, 0.96)
  for (const x of [8.1, 22.9]) {
    trim(p, verdigris, x, 16.21, 63.16, 3.89, 1.05, 0.75)
    for (let i = -5; i <= 5; i++) trim(p, iron, x + i * 0.323, 16.19, 62.738, 0.04, 0.955, 0.122)
  }
  for (const x of [-20.5, -18.4])
    for (const z of [63.1, 68.99]) {
      trim(p, steel, x, 7.662, z, 0.184, 15.324, 0.185, 0.82)
    }
  for (let j = 1; j <= 4; j++) {
    trim(p, aged, -18.416, j * 3.84, 66, 5.1, 0.264, 6.46, 0.64)
    for (let i = 0; i < 3; i++)
      trim(p, steel, -18.42, j * 3.84 + i * 0.398 + 0.27, 62.745, 5.1, 0.04, 0.041, 0.92)
  }
  for (const [x, w] of [
    [-30.5, 14],
    [40, 13.3],
  ]) {
    trim(p, verdigris, x, 3.16, 65, w, 6.32, 5, 0.91)
    trim(p, steel, x, 6.37, 65, w + 0.27, 0.15, 5.33, 0.86)
    for (let i = -2; i <= 2; i++)
      for (const h of [1.41, 4.42]) {
        trim(p, iron, x + i * 2.52, h, 62.45, 1.83, 1.97, 0.146, 0.55)
        trim(p, panes, x + i * 2.52, h, 62.37, 1.72, 1.86, 0.054, 0.55)
        trim(p, steel, x + i * 2.52, h + 0.3, 62.331, 1.82, 0.052, 0.08, 0.55)
      }
  }
}

function details(p, front) {
  let seed = 231017
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const positions = [],
    normals = [],
    uv = []
  function sprig(x, z, scale) {
    const h = (0.017 + random() * 0.048) * scale
    for (let j = 0; j < 3; j++) {
      const angle = 2.4 * j + random() * 2
      const c = Math.cos(angle),
        s = Math.sin(angle)
      const w = (0.0019 + 0.0036 * random()) * scale
      const x0 = x + c * random() * 0.021,
        z0 = z + s * random() * 0.022
      const d = h * (0.2 + random() * 0.65)
      positions.push(
        x0 - s * w,
        0,
        z0 + c * w,
        x0 + c * d,
        h * (0.6 + random() * 0.4),
        z0 + s * d,
        x0 + s * w,
        0,
        z0 - c * w,
      )
      for (const v of [0, 1, 0]) {
        normals.push(0.4 * c, 0.916, 0.4 * s)
        uv.push(random(), v)
      }
    }
  }
  if (front) {
    for (let i = 0; i < 1640; i++) {
      const x = -33 + 71 * random()
      if (x < 5.74 || x > 12.46) sprig(x, 38.98 - random() ** 2 * 0.161, 0.85)
    }
  } else {
    for (let i = 0; i < 920; i++) sprig(-11.3 - 0.23 * random() ** 1.7, -11.14 + 28.72 * random(), 0.72)
    for (let i = 0; i < 1340; i++) sprig(-29 + 64 * random(), -21.44 - 0.48 * random() ** 2, 0.87)
    for (const [x, z] of picnicSites) {
      for (let i = 0; i < 478; i++) {
        const t = i * 2.4,
          r = 1.58 + random() ** 1.4 * 1.31
        sprig(x + r * Math.sin(t), z + r * Math.cos(t), 0.76)
      }
    }
    for (let i = 0; i < 890; i++) {
      const x = -28 + 62 * random(),
        z = -22 - 29 * random()
      for (let j = 0; j < 4; j++) sprig(x + random() * 0.31, z + random() * 0.26, 0.75)
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  g.setAttribute('normal', new T.Float32BufferAttribute(normals, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  const blades = mat(0x75833b, 0.91, 0, {
    side: T.DoubleSide,
    userData: { finish: 'blades', albedo: [-1, 0, 0], noSupport: true },
  })
  p.add(new T.Mesh(g, blades))
}
