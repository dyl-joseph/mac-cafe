import { gardenBench } from './facadeGarden.js'
import { mailBay } from './floor.js'
import * as T from 'three'
import { box, canvas, cylinder, group, mat, mesh, plane, tex } from './kit.js'
import { masonry, sash } from './facade.js'
import { aged, enamel, iron, limestone, trim } from './facadeStone.js'
import { bronze, matte, steel, tube, stud } from './fixtures.js'

const half = Math.PI / 2
const zinc = mat(0x889593, 0.55, 0.38)
const canvasStripes = canvas(512, 256, (ctx, w, h) => {
  ctx.fillStyle = '#eee9de'
  ctx.fillRect(0, 0, w, h)
  for (const i of [0, 0.5, 1]) {
    const x = i * w
    const stops = [
      [-34, 3, '#9b9290'],
      [-26, 6, '#756a6c'],
      [-16, 32, '#51494e'],
      [20, 5, '#8e8381'],
      [31, 2, '#766f6d'],
    ]
    for (const [left, width, color] of stops) {
      ctx.fillStyle = color
      ctx.fillRect(x + left, 0, width, h)
    }
  }
  for (let i = 0; i < h; i += 2) {
    ctx.fillStyle = i % 6 ? '#47343b0c' : '#47343b14'
    ctx.fillRect(0, i, w, 1)
  }
  for (let i = 0; i < w; i += 2) {
    ctx.fillStyle = '#ffffec1a'
    ctx.fillRect(i, 0, 1, h)
  }
})
canvasStripes.wrapS = canvasStripes.wrapT = T.RepeatWrapping
const fabric = mat(0xede8e3, 0.88, 0, {
  map: canvasStripes,
  bumpMap: tex('weave.jpg', 2, 4, false),
  bumpScale: 0.0012,
  side: T.DoubleSide,
  userData: { keepDetail: true, albedo: [0.58, 0.54, 0.49] },
})
const piping = mat(0xafa594, 0.72)

function awning(p, x, y, w, panels = 6) {
  const a = group(p, x, y, 0)
  const g = new T.PlaneGeometry(w, 1, panels * 12, 20)
  const { position, uv } = g.attributes
  for (let i = 0; i < position.count; i++) {
    const u = uv.getX(i) * panels,
      v = 1 - uv.getY(i)
    const t = Math.min(v / 0.75, 1)
    const drape = Math.max(0, v - 0.75) * 4
    const scallop = Math.abs(Math.sin(Math.PI * u))
    const bow = Math.sin(t * Math.PI) * scallop
    const z = 0.028 + 0.815 * t + drape * (0.011 * Math.cos(u * 5.8) + 0.006 * Math.sin(u * 12))
    const h = -0.644 * t - 0.013 * bow - 0.147 * drape - 0.062 * scallop * drape * drape
    position.setXYZ(i, position.getX(i), h, z)
    uv.setXY(i, u / 2, 1 - v)
  }
  g.computeVertexNormals()
  mesh(a, g, fabric, 0, 0, 0)
  trim(a, bronze, 0, -0.001, 0.015, w + 0.045, 0.042, 0.058)
  trim(a, zinc, 0, -0.661, 0.829, w, 0.019, 0.021)
  const edging = []
  for (let i = 0; i <= 12 * panels; i++) {
    const pt = new T.Vector3().fromBufferAttribute(position, position.count - 1 - i)
    edging.push(pt.toArray())
  }
  tube(a, piping, edging, 0.0045, 5)
  for (const s of [-1, 1]) {
    const x = s * (w / 2 - 0.006)
    const side = new T.BufferGeometry()
    side.setAttribute(
      'position',
      new T.Float32BufferAttribute([x, 0, 0.028, x, -0.644, 0.843, x, -0.792, 0.843, x, -0.792, 0.028], 3),
    )
    side.setAttribute('uv', new T.Float32BufferAttribute([0, 1, 1.18, 0.25, 1.18, 0, 0, 0], 2))
    side.setIndex([0, 1, 2, 2, 3, 0])
    side.computeVertexNormals()
    mesh(a, side, fabric, 0, 0, 0)
    tube(
      a,
      piping,
      [
        [x, -0.792, 0.028],
        [x, -0.795, 0.439],
        [x, -0.792, 0.843],
      ],
      0.005,
      6,
    )
    trim(a, zinc, x - s * 0.014, -0.671, 0.43, 0.018, 0.018, 0.801)
    box(a, zinc, x, -0.668, 0.014, 0.055, 0.138, 0.037)
  }
}

function drain(p, x, h) {
  cylinder(p, zinc, x, h * 0.5, 0.09, 0.053, h, 14)
  for (let y = 0.41; y < h; y += 2.6) {
    cylinder(p, matte, x, y, 0.09, 0.059, 0.038, 14)
    box(p, matte, x, y, 0.023, 0.177, 0.038, 0.042)
    for (const s of [-1, 1]) stud(p, steel, x + 0.07 * s, y, 0.047, 0.005, 0.008, 8)
  }
  tube(
    p,
    zinc,
    [
      [x, 0.32, 0.09],
      [x, 0.19, 0.099],
      [x, 0.127, 0.142],
      [x, 0.074, 0.244],
    ],
    0.055,
    14,
  )
  trim(p, aged, x, 0.027, 0.293, 0.282, 0.054, 0.538)
}
function cafeWall(p, block) {
  const a = group(p, -6.43, 0, 0, -half)
  let left = -11.24
  for (let i = 0; i < 6; i++) {
    const x = i * 3.66 - 9.15,
      w = i ? 1.88 : 1.96,
      y = i ? 0.68 : 0,
      h = i ? 2.94 : 2.76
    masonry(a, left, x - w / 2, 0, 4.02, 0)
    masonry(a, x - w / 2, x + w / 2, 0, y, 0)
    masonry(a, x - w / 2, x + w / 2, h, 4.02, 0)
    left = x + w / 2
    for (const s of [-1, 1]) {
      trim(a, enamel, x + s * (w / 2 - 0.024), y + (h - y) / 2, -0.059, 0.053, h - y, 0.177)
      trim(a, aged, x + s * (w / 2 + 0.033), y + (h - y) / 2, 0.013, 0.066, h - y, 0.066)
    }
    trim(a, enamel, x, h - 0.029, -0.067, w, 0.058, 0.201)
    if (i) {
      trim(a, limestone, x, y - 0.045, 0.007, w + 0.19, 0.102, 0.26)
      trim(a, aged, x, y - 0.065, 0.124, w + 0.172, 0.042, 0.047)
    } else {
      trim(a, aged, x, 0.022, 0.097, w + 0.15, 0.044, 0.49)
      trim(a, zinc, x, 2.83, 0.042, w + 0.12, 0.078, 0.14)
      trim(a, zinc, x, 2.91, 0.38, w + 0.17, 0.055, 0.801)
    }
  }
  const end = 11.24
  masonry(a, left, end, 0, 4.02, 0)
  trim(a, limestone, 0, 3.868, 0.028, 22.55, 0.138, 0.145)
  trim(a, zinc, 0, 4.02, 0.012, 22.56, 0.061, 0.224)
  drain(a, -10.676, 3.99)
  drain(a, 10.814, 3.99)
  block(-6.39, 0, 0.09, 22.48, true)
  const corner = group(p, -6.43, 0, end)
  const threshold = mailBay.left - 0.25
  const span = threshold + 6.43
  masonry(corner, 0, span, 0, 4.018, 0)
  trim(corner, zinc, span / 2, 4.02, 0.012, span, 0.061, 0.216)
  block(threshold - span / 2, end, span, 0.12, true)

  const entry = group(p, threshold, 0, 0, -half)
  const start = mailBay.door - mailBay.radius
  const stop = mailBay.door + mailBay.radius
  masonry(entry, end, 11.836, 0, 3.78, 0)
  masonry(entry, 11.836, 12.361, 0, 1.338, 0)
  masonry(entry, 11.836, 12.361, 2.396, 3.78, 0)
  const window = group(entry, 12.0985, 1.338, 0)
  sash(window, 0.525, 1.058, 5)
  for (const s of [-1, 1]) trim(window, aged, s * 0.27, 0.53, -0.041, 0.063, 1.064, 0.159)
  trim(window, limestone, 0, -0.044, 0.018, 0.68, 0.089, 0.187)
  trim(window, aged, 0, 1.072, 0.018, 0.601, 0.066, 0.187)
  masonry(entry, 12.361, start, 0, 3.78, 0)
  masonry(entry, stop, 17.95, 0, 3.78, 0)
  masonry(entry, start, stop, 2.65, 3.78, 0)
  trim(entry, aged, mailBay.door, 0.009, 0.15, 1.63, 0.018, 0.369)
  awning(entry, mailBay.door, 3.163, 1.584, 5)
  trim(entry, iron, 16.686, 2.133, 0.079, 0.142, 0.178, 0.153)
  trim(entry, enamel, 16.686, 2.111, 0.155, 0.117, 0.088, 0.047)
  trim(entry, zinc, 16.686, 2.228, 0.123, 0.169, 0.036, 0.261)
  cylinder(entry, enamel, 16.8, 1.487, 0.038, 0.014, 2.974, 10)
  for (const y of [0.17, 1.44, 2.931]) trim(entry, steel, 16.8, y, 0.039, 0.046, 0.036, 0.039)
  trim(entry, zinc, 17.423, 3.041, 0.153, 0.473, 0.337, 0.306)
  trim(entry, steel, 17.422, 3.21, 0.158, 0.537, 0.032, 0.365)
  for (let i = 0; i < 5; i++) trim(entry, iron, 17.41, 2.882, 0.071 + 0.045 * i, 0.417, 0.017, 0.02)
  block(threshold, (end + start) / 2, 0.08, start - end, true)
  block(threshold, (stop + 17.94) / 2, 0.08, 17.94 - stop, true)
  elevation(group(entry, 14.59, 0, 0), 6.7, 2, 10.7, 1)
  elevation(group(p, threshold - span / 2, 0, end, Math.PI), span, 3, 10.7, 1)
}

function elevation(p, length, count, height = 10.7, skip = 0) {
  const left = -length / 2,
    right = length / 2
  const gap = length / count
  for (const [level, bottom, top, y, h] of [
    [0, 0, 3.56, 0.86, 1.73],
    [1, skip ? 3.78 : 3.56, 7.28, 4.55, 1.69],
    [2, 7.28, height, 7.76, 1.56],
  ]) {
    if (level < skip) continue
    let start = left
    for (let i = 0; i < count; i++) {
      const x = left + (i + 0.5) * gap,
        w = 1.075
      masonry(p, start, x - w / 2, bottom, top, 0)
      masonry(p, x - w / 2, x + w / 2, bottom, y, 0)
      masonry(p, x - w / 2, x + w / 2, y + h, top, 0)
      const a = group(p, x, y, 0)
      sash(a, w, h, (i * 5 + 3 * level) % 8)
      for (const s of [-1, 1]) trim(a, aged, s * (w / 2 + 0.024), h / 2, -0.051, 0.058, h + 0.02, 0.158)
      trim(a, limestone, 0, -0.047, 0.006, w + 0.235, 0.097, 0.305)
      trim(a, limestone, 0, h + 0.041, -0.026, w + 0.19, 0.093, 0.217)
      start = x + w / 2
    }
    masonry(p, start, right, bottom, top, 0)
  }
  for (const [y, h, d, m] of [
    [7.64, 0.098, 0.112, aged],
    [height - 0.56, 0.118, 0.117, limestone],
    [height - 0.398, 0.214, 0.166, aged],
    [height - 0.238, 0.117, 0.212, limestone],
    [height, 0.059, 0.147, zinc],
  ])
    trim(p, m, 0, y, d * 0.5 - 0.018, length + 0.04, h, d)
  if (!skip) {
    trim(p, aged, 0, 0.084, 0.038, length, 0.168, 0.137)
    drain(p, left + 0.32, height)
    drain(p, right - 0.32, height)
  }
}

function service(p, block) {
  const a = group(p, 2.47, 0, -11.24, Math.PI)
  masonry(a, -8.92, 8.92, 0, 4.022, 0)
  trim(a, limestone, 0, 3.865, 0.04, 17.93, 0.154, 0.143)
  trim(a, zinc, 0, 4.016, 0.016, 17.96, 0.064, 0.238)
  trim(a, aged, 0, 0.122, 0.02, 17.87, 0.245, 0.082)
  for (const x of [-8.27, 7.99]) drain(a, x, 4.018)
  trim(a, zinc, 5.48, 3.382, 0.054, 0.286, 0.213, 0.123)
  trim(a, enamel, 5.48, 3.29, 0.092, 0.254, 0.049, 0.102)
  trim(a, iron, 5.48, 3.506, 0.069, 0.298, 0.039, 0.146)
  block(3.94, -11.24, 20.84, 0.192, true)
  block(14.28, -10.53, 0.16, 1.6, true)
  block(24.35, -9.82, 20.3, 0.15, true)
}

function serviceEntry(p) {
  const bay = group(p, 20.5, 0, -9.822, Math.PI)
  elevation(bay, 12.44, 1, 10.7, 1)
  masonry(bay, -6.22, 6.22, 0, 3.78, 0)
  for (const s of [-1, 1]) {
    for (let i = 0; i < 23; i++) {
      const y = 0.217 + i * 0.433
      trim(bay, limestone, s * 5.962, y, -0.029, 0.588, 0.424, 0.212)
      trim(bay, limestone, s * 6.182, y, -0.279, 0.146, 0.424, 0.404)
    }
    drain(bay, s * 5.47, 10.39)
    trim(bay, limestone, s * 0.79, 1.24, 0.04, 0.252, 2.48, 0.162)
    trim(bay, aged, s * 0.79, 0.19, 0.076, 0.32, 0.38, 0.196)
    trim(bay, aged, s * 0.79, 2.417, 0.067, 0.298, 0.126, 0.219)
    trim(bay, enamel, s * 0.321, 1.177, 0.038, 0.632, 2.342, 0.064)
    trim(bay, zinc, s * 0.321, 0.108, 0.076, 0.628, 0.212, 0.017)
    trim(bay, zinc, s * 0.128, 1.044, 0.078, 0.094, 0.348, 0.012)
    tube(
      bay,
      steel,
      [
        [s * 0.128, 0.931, 0.078],
        [s * 0.128, 0.952, 0.144],
        [s * 0.128, 1.15, 0.144],
        [s * 0.128, 1.168, 0.078],
      ],
      0.012,
    )
    for (const y of [0.231, 1.135, 2.083]) cylinder(bay, steel, s * 0.636, y, 0.086, 0.011, 0.124, 8)
  }
  trim(bay, iron, 0, 1.208, 0.01, 1.369, 2.416, 0.019)
  trim(bay, limestone, 0, 2.477, 0.09, 1.979, 0.164, 0.297)
  trim(bay, aged, 0, 2.611, 0.164, 2.158, 0.109, 0.452)
  const hood = group(bay, 0, 2.67, 0.247)
  trim(hood, iron, 0, 0, 0, 2.217, 0.084, 0.547)
  for (const s of [-1, 1]) {
    trim(hood, zinc, s * 0.55, 0.209, 0, 1.219, 0.076, 0.523).rotation.z = -s * 0.34
    for (let i = 0; i < 5; i++)
      trim(hood, iron, s * (0.115 + 0.207 * i), 0.391 - i * 0.074, 0, 0.023, 0.052, 0.518)
  }
  trim(hood, zinc, 0, 0.164, -0.074, 1.083, 0.337, 0.306)
  trim(bay, aged, 0, 0.09, 0.029, 12.44, 0.18, 0.048)
}

function rearTower(p) {
  const face = group(p, 12.67, 0, -11.35, Math.PI)
  masonry(face, -1.62, 1.62, 0, 12.45, 0)
  const left = group(p, 11.05, 0, 0, -half)
  masonry(left, -11.35, 11.35, 4.022, 12.45, 0)
  masonry(left, -11.35, -11.24, 0, 4.022, 0)
  masonry(group(p, 14.29, 0, 0, half), -11.35, 11.35, 0, 12.45, 0)
  for (const [y, h] of [
    [7.65, 0.154],
    [10.32, 0.331],
    [12.455, 0.092],
  ]) {
    trim(p, limestone, 12.67, y, -11.37, 3.34, h, 0.189)
    for (const s of [-1, 1]) trim(p, aged, 12.67 + s * 1.653, y, -0.07, 0.151, h, 22.75)
  }
  serviceEntry(p)
  elevation(group(p, 39.72, 0, 7.61, Math.PI), 26, 8)
  elevation(group(p, 26.72, 0, -1.106, half), 17.432, 5)
  elevation(group(p, 52.72, 0, -1.106, -half), 17.432, 5)
  elevation(group(p, 59.12, 0, -9.822, Math.PI), 12.8, 4)
  elevation(group(p, 4.457, 0, 6.1, Math.PI), 12.88, 4, 10.7, 1)
  elevation(group(p, -1.99, 0, 11.995, -half), 11.79, 4, 10.7, 1)
}

function edgeOfPark(p) {
  const block = group(p, -4.64, 0, -66.18)
  const buff = mat(0xc6a780, 0.86, 0, { map: tex('outside/facade-stone.webp', 1, 1) })
  const sandstone = mat(0xb69770, 0.9, 0, { map: buff.map })
  const reveal = mat(0x493c36, 0.79)
  const gray = mat(0xada39a, 0.62)
  const panes = canvas(256, 512, (c, w, h) => {
    const sky = c.createLinearGradient(0, 0, 0, h)
    sky.addColorStop(0, '#6b869f')
    sky.addColorStop(0.39, '#445366')
    sky.addColorStop(1, '#151e25')
    c.fillStyle = sky
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#beb6a0'
    for (const k of [0, 0.25, 0.5, 0.75, 1]) c.fillRect(w * k - 3, 0, 6, h)
    for (let y = 0; y <= 6; y++) c.fillRect(0, (h * y) / 6 - 3, w, y === 3 ? 11 : 6)
    c.fillStyle = '#333537'
    c.fillRect(0, h * 0.5 + 8, w, 6)
  })
  const glass = mat(0xb2bbcf, 0.23, 0.3, { map: panes })
  trim(block, sandstone, 0, 5.47, -3.05, 49.5, 10.94, 6.08, 1.24)
  for (const [y, h, m] of [
    [0.26, 0.52, buff],
    [3.59, 0.28, buff],
    [3.796, 0.121, sandstone],
    [7.17, 0.126, buff],
    [10.37, 0.4, buff],
    [10.651, 0.132, sandstone],
    [10.866, 0.315, buff],
    [11.08, 0.107, zinc],
  ]) {
    trim(block, m, 0, y, 0.086, 49.91, h, 0.313, 0.82)
  }
  for (let i = -10; i <= 10; i++) {
    const x = i * 2.29
    for (let j = 0; j < 3; j++) {
      if (j === 0 && (i === -6 || i === -5)) continue
      const y = 1.968 + 3.504 * j
      const bay = group(block, x, y, 0)
      const w = Math.abs(i) > 8 ? 1.19 : 1.086
      trim(bay, reveal, 0, 0, 0.034, w + 0.2, 2.024, 0.131, 0.68)
      plane(bay, glass, 0, 0, 0.105, w, 1.922, 0, 0, 0.43)
      for (const s of [-1, 1]) {
        trim(bay, buff, s * (w / 2 + 0.092), 0, 0.111, 0.127, 2.185, 0.218, 0.68)
        trim(bay, buff, 0, s * 1.056, 0.151, w + 0.356, 0.103, 0.257, 0.68)
      }
      if (j === 0) trim(bay, sandstone, 0, 1.246, 0.113, w + 0.41, 0.24, 0.203, 0.68)
    }
    if (i % 3 === 1 || i % 3 === -2) trim(block, buff, x + 1.126, 5.511, 0.086, 0.398, 10.988, 0.428, 0.77)
  }

  for (let i = 0; i < 2; i++) {
    const bay = group(block, -13.789 + i * 2.48, 0, 1.208)
    trim(bay, reveal, 0, 1.573, -0.492, 2.471, 3.134, 1.236, 0.61)
    trim(bay, iron, 0, 1.243, 0.156, 1.929, 2.378, 0.095, 0.54)
    trim(bay, buff, 0, 3.382, 0, 2.676, 0.384, 1.69)
    for (let j = 0; j < 17; j++) {
      const t = ((j + 0.5) * Math.PI) / 17
      trim(
        bay,
        buff,
        1.146 * Math.cos(t),
        1.998 + 1.146 * Math.sin(t),
        0.236,
        0.254,
        0.221,
        0.98,
      ).rotation.z = t
    }
    for (const s of [-1, 1]) {
      trim(bay, buff, s * 1.146, 1.002, 0.24, 0.34, 2.007, 0.982)
      trim(bay, sandstone, s * 1.146, 1.958, 0.24, 0.418, 0.198, 1.109)
      trim(bay, buff, s * 1.146, 0.236, 0.24, 0.421, 0.472, 1.06)
    }
  }
  for (let i = 0; i < 6; i++) {
    const x = 16 + i * 0.75
    tube(
      p,
      zinc,
      [
        [x, 0, -54.3],
        [x, 0.71, -54.3],
        [x, 0.834, -54.17],
        [x, 0.834, -53.73],
        [x, 0.71, -53.6],
        [x, 0, -53.6],
      ],
      0.027,
    )
  }
  const annex = group(p, 39.8, 0, -66.1)
  trim(annex, gray, 0, 2.733, -3.25, 23.47, 5.466, 6.53, 1.18)
  trim(annex, iron, 0, 5.647, -3.25, 24.12, 1.384, 6.82, 1.18)
  for (const x of [-6.22, -2.34, 7.27]) {
    trim(annex, iron, x, 1.154, 0.056, 1.417, 2.31, 0.182)
    trim(annex, buff, x, 2.385, 0.105, 1.547, 0.147, 0.264)
  }
  for (const x of [-45.8, 50]) {
    const s = Math.sign(x)
    elevation(group(p, x, 0, -35.7, -s * half), 26.4, 8)
    elevation(group(p, x + s * 6.4, 0, -22.5), 12.8, 4)
    elevation(group(p, x + s * 6.4, 0, -48.9, Math.PI), 12.8, 4)
  }
}
export function rear(p, block) {
  cafeWall(p, block)
  gardenBench(p, block, -6.978, 9.15, -1)
  service(p, block)
  elevation(group(p, -33, 0, 3.35, half), 29.24, 9)
  elevation(group(p, -39.4, 0, -11.24, Math.PI), 12.8, 4)
  const threshold = mailBay.left - 0.25
  const center = (threshold - 33) / 2
  elevation(group(p, center, 0, 17.94, Math.PI), threshold + 33, 11)
  elevation(group(p, (threshold + 4.65) / 2, 0, 17.94, Math.PI), 4.65 - threshold, 1, 10.7, 1)
  block(center, 17.96, threshold + 33, 0.1, true)
  rearTower(p)
  edgeOfPark(p)
}
