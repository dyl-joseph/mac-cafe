import { mailBay, gardenHinge } from './floor.js'
import * as T from 'three'
import { box, cylinder, easedBox, group, mat, mesh, plane, tex, wood } from './kit.js'
import { black, bronze, ivory, matte, porcelain, rubber, steel, stud, tube, white } from './fixtures.js'
import { footprint } from './contact.js'
import { font } from './font.js'
import { profile } from './millwork.js'
import {
  quarter,
  hingedLeaf,
  halfTurn,
  brass,
  stripe,
  glass,
  doorGlass,
  ochre,
  slate,
  timber,
  graphic,
  flyer,
  bin,
  paper,
  convex,
  pullStation,
  notices,
  cork,
  plinth,
} from './lobbyFixtures.js'

const steelTrim = mat(0xd5d3c9, 0.245, 0.834, {
  bumpMap: tex('varnish.jpg', 0.26, 1.32, false),
  bumpScale: 0.000052,
  userData: { probe: 'mail', finish: 'basin' },
})
const walnut = wood(0xb4804f)
walnut.userData.probe = 'mail'
walnut.roughness = 0.325
const liner = wood(0x96663d, 0.82, 0.54)
const shelfEdge = wood(0x43322a, 0.82, 0.54)
const mailPaper = mat(0xeee9da, 0.81, 0, { side: T.DoubleSide })
const doorPaint = mat(0xefe6cf, 0.54, 0, { bumpMap: tex('paint.jpg', 1, 1, false), bumpScale: 0.0004 })

function gardenDoor(p, block) {
  const a = group(p, mailBay.left, 0, mailBay.door, quarter)
  for (const s of [-1, 1]) {
    box(a, bronze, s * 0.56, 1.325, -0.12, 0.044, 2.657, 0.26)
    box(a, doorPaint, s * 0.574, 1.325, -0.024, 0.05, 2.65, 0.074)
    box(a, matte, s * 0.538, 1.327, -0.207, 0.028, 2.65, 0.049)
    box(a, white, s * 0.566, 1.34, -0.25, 0.072, 2.68, 0.025)
  }
  for (const y of [2.2, 2.634]) {
    box(a, bronze, 0, y, -0.114, 1.11, 0.062, 0.263)
    box(a, white, 0, y, -0.249, 1.142, 0.069, 0.021)
  }
  plane(a, glass, 0, 2.414, -0.164, 1.079, 0.397)
  box(a, ochre, 0, 2.827, -0.122, 1.15, 0.329, 0.241)
  box(a, steel, 0, 0.006, -0.113, 1.102, 0.012, 0.267)
  for (let i = 0; i < 6; i++) box(a, matte, 0, 0.014, -0.209 + i * 0.032, 1.054, 0.003, 0.009)
  const leaf = group(p, gardenHinge.x, 0, gardenHinge.z + 0.529, quarter)
  box(leaf, doorPaint, 0, 0.532, 0, 1.057, 1.019, 0.057)
  box(leaf, doorPaint, 0, 2.058, 0, 1.057, 0.175, 0.057)
  for (const s of [-1, 1]) {
    box(leaf, doorPaint, 0.453 * s, 1.506, 0, 0.151, 0.931, 0.057)
    for (const f of [-1, 1]) {
      box(leaf, white, 0.38 * s, 1.506, f * 0.029, 0.033, 0.949, 0.019)
      box(leaf, white, 0, 1.506 + s * 0.463, f * 0.03, 0.745, 0.032, 0.021)
    }
  }
  plane(leaf, doorGlass('mail'), 0, 1.506, 0, 0.746, 0.907)
  box(leaf, steel, 0, 1.002, 0.053, 0.901, 0.096, 0.042)
  mesh(leaf, easedBox(0.774, 0.077, 0.048, 0.01), matte, 0.019, 1.003, 0.093)
  box(leaf, steel, -0.426, 1.003, 0.071, 0.122, 0.127, 0.087, 0.007)
  for (const y of [0.234, 1.002, 1.862]) cylinder(leaf, steel, 0.529, y, -0.014, 0.011, 0.113)
  box(leaf, steel, 0.316, 2.058, 0.068, 0.286, 0.077, 0.075)
  box(leaf, matte, 0.416, 2.118, 0.114, 0.235, 0.014, 0.023).rotation.y = 0.09
  stud(leaf, steel, -0.436, 1.035, -0.044, 0.039, 0.031, 18)
  tube(
    leaf,
    steel,
    [
      [-0.43, 0.844, -0.029],
      [-0.43, 0.844, -0.091],
      [-0.43, 0.924, -0.102],
      [-0.43, 1.16, -0.102],
      [-0.43, 1.194, -0.029],
    ],
    0.013,
    12,
  )
  hingedLeaf(leaf, 'garden')
  block(gardenHinge.x - 0.51, gardenHinge.z + 0.023, 1.125, 0.155, true)
  const matting = mat(0x333431, 0.94, 0, {
    map: tex('weave.jpg', 4.2, 2.81),
    bumpMap: tex('carpet.jpg', 0.8, 0.52, false),
    bumpScale: 0.0013,
  })
  box(a, rubber, 0, 0.002, 0.502, 1.322, 0.004, 0.908)
  plane(a, matting, 0, 0.005, 0.502, 1.283, 0.866, 0, -quarter)
  const noticesPanel = group(a, -1.368, 1.78, 0.001)
  notices(noticesPanel, 1.352, 1.014, [], cork)
  box(noticesPanel, paper, -0.317, -0.014, 0.0435, 0.65, 0.969, 0.002)
  graphic(noticesPanel, 'research', -0.317, -0.014, 0.0456, 0.645, 0.963, 430, (c, w, h) => {
    c.scale(w / 300, 1)
    c.fillStyle = '#dfe2e3'
    c.fillRect(-4, -4, w + 8, h + 8)
    c.lineWidth = 17
    for (let i = 0; i < 5; i++) {
      c.strokeStyle = i % 2 ? '#f5f5f1' : '#c5ccd1'
      c.beginPath()
      c.moveTo(-9, 250 + i * 72)
      c.lineTo(w * 0.42, 165 + i * 72)
      c.lineTo(w + 9, 285 + i * 72)
      c.stroke()
    }
    c.fillStyle = '#294260'
    c.beginPath()
    c.moveTo(124, -4)
    c.lineTo(270, -4)
    c.lineTo(270, 230)
    c.lineTo(197, 205)
    c.lineTo(124, 230)
    c.fill()
    c.textAlign = 'center'
    c.fillStyle = '#f4f1e7'
    c.font = font(29, 'bold')
    c.fillText('SCIENCE', 197, 82, 125)
    c.font = font(17, 'bold')
    c.fillText('RESEARCH', 197, 111, 125)
    c.textAlign = 'left'
    c.fillStyle = '#294260'
    c.font = font(33, 'bold')
    for (const [i, line] of ['STUDENT', 'RESEARCH', 'SHOWCASE'].entries())
      c.fillText(line, 24, 521 + i * 35, 250)
  })
  for (const x of [-0.607, -0.028]) stud(noticesPanel, brass, x, 0.444, 0.048, 0.005, 0.007, 8)
  flyer(noticesPanel, 0.496, 0.018, 0.045, 0, 0.21)
  pullStation(group(a, 0.803, 1.187, 0.005))
  cylinder(a, porcelain, 0.803, 2.092, 0.022, 0.009, 1.773)
  box(a, ivory, -0.694, 1.281, 0.023, 0.064, 0.133, 0.058)
  cylinder(a, porcelain, -0.694, 2.162, 0.026, 0.009, 1.622, 14)
  box(a, ivory, 0.699, 2.224, 0.029, 0.102, 0.114, 0.063, 0.004)
  stud(a, brass, 0.699, 2.22, 0.064, 0.019, 0.014, 18)
  cylinder(a, ivory, 0.699, 2.63, 0.026, 0.009, 0.7, 14)
  tube(
    a,
    porcelain,
    [
      [-0.69, 1.22, 0.042],
      [-0.69, 0.969, 0.042],
      [-0.635, 0.954, 0.042],
      [-0.574, 0.954, 0.042],
    ],
    0.008,
  )
  convector(a, block, -1.308)
  convex(group(p, mailBay.left + 1.803, 2.636, mailBay.back), 0.58, 0.227, 'mail')
  const notice = group(p, mailBay.shelfEnd + 0.672, 2.24, mailBay.front, halfTurn)
  notices(notice, 1.13, 0.767, [], cork)
  flyer(notice, -0.207, 0.05, 0.047, 3, 0.265)
  box(notice, paper, 0.198, -0.046, 0.047, 0.254, 0.326, 0.002)
  for (const x of [0.089, 0.301]) stud(notice, brass, x, 0.102, 0.051, 0.006, 0.005)
  cylinder(p, porcelain, mailBay.left + 1.803, 2.369, mailBay.back + 0.018, 0.008, 1.202)
}

function convector(a, block, x) {
  const w = 1.362,
    depth = 0.17
  const section = [
    [0.105, 0.002],
    [0.105, depth],
    [0.79, depth],
    [1.014, 0.05],
    [1.014, 0.002],
  ]
  profile(a, x, 0, 0, w, section, slate)
  for (const s of [-1, 1]) {
    const cheek = new T.Shape(section.map(([y, z]) => new T.Vector2(-s * z, y)))
    mesh(a, new T.ShapeGeometry(cheek), slate, x + (s * w) / 2, 0, 0).rotation.y = s * quarter
  }
  box(a, plinth, x, 0.053, 0.072, w - 0.04, 0.106, 0.14)
  const grille = group(a, x, 0.902, 0.11)
  grille.rotation.x = -Math.atan2(0.12, 0.224)
  box(grille, plinth, 0, 0, 0.0015, w - 0.06, 0.202, 0.003)
  for (const s of [-1, 1]) {
    box(grille, slate, 0, s * 0.102, 0.005, w - 0.04, 0.01, 0.012)
    box(grille, slate, s * (w / 2 - 0.025), 0, 0.005, 0.01, 0.211, 0.012)
  }
  for (let i = 1; i < 13; i++) box(grille, slate, (i / 13 - 0.5) * (w - 0.05), 0, 0.005, 0.014, 0.205, 0.01)
  for (let i = -4; i <= 4; i++) box(grille, matte, 0, i * 0.022, 0.0045, w - 0.06, 0.004, 0.004)
  footprint(a, x, 0, depth / 2, w, depth, 0.012)
  block(mailBay.left + depth / 2, mailBay.door - x, depth, w, true)
}

function envelope(p, x, y, z, k) {
  const g = new T.PlaneGeometry(1, 1, 18, 4)
  const { position, uv } = g.attributes
  const radius = 0.0458 + 0.0044 * Math.sin(k)
  for (let i = 0; i < position.count; i++) {
    const u = uv.getX(i) - 0.5,
      v = uv.getY(i)
    const angle = u * (3.35 + 0.72 * Math.sin(9 * k)) + 0.19 * Math.cos(3 * k) + 0.19 * v
    position.setXYZ(
      i,
      radius * Math.sin(angle) + 0.002 * Math.cos(7 * k) * v,
      radius * (1 - Math.cos(angle)) + 0.004 * u * Math.sin(k),
      v * 0.186 + 0.007 * Math.sin(k + 2 * angle),
    )
  }
  g.computeVertexNormals()
  mesh(p, g, mailPaper, x, y, z)
}

function pigeonholes(p, block, cx, cz, rotation, bank) {
  const a = group(p, cx, 0, cz, rotation)
  const columns = 10,
    rows = 10
  const pitch = 0.116,
    rise = 0.121
  const width = columns * pitch
  const bottom = 0.481
  const top = bottom + rise * rows
  for (const s of [-1, 1]) {
    timber(a, walnut, (s * (width + 0.024)) / 2, top / 2, 0.215, 0.024, top, 0.34)
    footprint(a, (s * (width + 0.024)) / 2, 0, 0.215, 0.024, 0.336, 0.002)
    box(a, brass, (s * (width + 0.024)) / 2, 0.016, 0.329, 0.029, 0.031, 0.107)
  }
  timber(a, walnut, 0, top + 0.017, 0.217, width + 0.053, 0.027, 0.351, 0.003)
  box(a, liner, 0, (bottom + top) / 2, 0.062, width, top - bottom, 0.018)
  timber(a, walnut, 0, (bottom + 0.1) / 2, 0.062, width, bottom - 0.1, 0.018)
  for (let i = 1; i < columns; i++)
    box(a, walnut, i * pitch - width / 2, (bottom + top) / 2, 0.223, 0.005, top - bottom, 0.298)
  for (let j = 0; j <= rows; j++) {
    const y = bottom + rise * j
    timber(a, walnut, 0, y, 0.226, width, 0.013, 0.315, 0.0015)
    timber(a, shelfEdge, 0, y - 0.012, 0.386, width, 0.028, 0.016, 0.002)
    if (j === rows) continue
    for (let i = 0; i < columns; i++) {
      const x = pitch * (i + 0.5) - width / 2
      const k = bank * 101 + j * columns + i
      const patina = k % 7 === 5 ? matte : brass
      box(a, patina, x, y - 0.011, 0.396, 0.074, 0.02, 0.006)
      graphic(a, 'slot' + k, x, y - 0.011, 0.4, 0.051, 0.012, 85, (c, w, h) => {
        c.fillStyle = k % 13 === 2 ? '#cab58f' : '#f3eadb'
        c.fillRect(-4, -4, w + 8, h + 8)
        c.textAlign = 'center'
        c.fillStyle = '#494238'
        c.font = font(14, 'bold')
        c.fillText(String(100 * bank + (rows - j - 1) * columns + i + 1).padStart(3, '0'), w / 2, h * 0.77)
      }).rotation.z = 0.027 * Math.sin(k * 3.02)
      for (const s of [-1, 1]) stud(a, patina, x + s * 0.042, y - 0.011, 0.395, 0.0026, 0.002, 8)
      if (k % 17 === 8 || k % 23 === 14 || k % 37 === 2)
        envelope(a, x, y + 0.0075, 0.188 + 0.0026 * (k % 14), k)
      else if (k % 16 === 4) box(a, paper, x, y + 0.011, 0.265, 0.089, 0.009, 0.221).rotation.y = 0.06
    }
  }
  block(cx, cz + (rotation === 0 ? 0.21 : -0.21), width + 0.047, 0.358, true)
}

function basin(a, y) {
  const profiles = [
    [0, 0, -0.101],
    [0.201, 0.18, -0.101],
    [0.228, 0.202, -0.095],
    [0.236, 0.208, -0.078],
    [0.245, 0.213, -0.071],
    [0.245, 0.213, -0.009],
    [0.242, 0.21, 0.002],
    [0.227, 0.193, 0.005],
    [0.208, 0.172, 0.003],
    [0.198, 0.164, -0.004],
    [0.191, 0.153, -0.018],
    [0.157, 0.123, -0.043],
    [0.073, 0.061, -0.05],
    [0.023, 0.023, -0.052],
  ]
  const pos = [],
    uv = [],
    idx = []
  const n = 64
  for (const [j, [w, d, dy]] of profiles.entries()) {
    for (let i = 0; i < n; i++) {
      const t = (2 * Math.PI * i) / n
      const ring = Math.max(j - 3, 0)
      const curve = (v) => Math.sign(v) * Math.pow(Math.abs(v), 0.46 + ring * 0.036)
      const x = Math.cos(t),
        z = Math.sin(t)
      pos.push(w * curve(x), y + dy, 0.264 + d * curve(z) - 0.006 * ring)
      uv.push(x * 0.49 + 0.5, z * 0.49 + 0.5)
      if (j > 0) {
        const k = j * n + i,
          l = j * n + ((i + 1) % n)
        idx.push(k - n, k, l, l, l - n, k - n)
      }
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(idx)
  g.computeVertexNormals()
  mesh(a, g, steelTrim, 0, 0, 0)
  cylinder(a, black, 0, y - 0.057, 0.201, 0.023, 0.009)
  mesh(a, new T.TorusGeometry(0.027, 0.003, 8, 36), steelTrim, 0, y - 0.052, 0.201).rotation.x = quarter
  for (let i = -2; i <= 2; i++) box(a, steelTrim, 0, y - 0.051, 0.201 + i * 0.006, 0.034, 0.002, 0.002)
  const spout = group(a, 0.163, y, 0.367, -0.43)
  cylinder(spout, steelTrim, 0, 0.018, 0, 0.028, 0.039)
  tube(
    spout,
    steelTrim,
    [
      [0, 0.013, 0],
      [0, 0.066, 0],
      [-0.013, 0.081, 0],
      [-0.033, 0.072, 0],
    ],
    0.013,
    10,
  )
  tube(
    spout,
    porcelain,
    [
      [0.015, 0.038, 0],
      [0.012, 0.078, 0],
      [0, 0.088, 0],
      [-0.018, 0.089, 0],
    ],
    0.008,
    12,
  )
  cylinder(spout, plinth, -0.032, 0.071, 0, 0.007, 0.014).rotation.z = -0.46
  cylinder(spout, steelTrim, 0, 0.006, 0, 0.035, 0.005, 34)
  for (const s of [-1, 1]) cylinder(a, steelTrim, s * 0.127, y - 0.005, 0.076, 0.004, 0.004, 12)
}

function bottleFiller(a, y) {
  const height = 1.445 - y
  mesh(a, easedBox(0.371, height, 0.029, 0.005), steelTrim, 0, y + height / 2, 0.0145)
  for (const s of [-1, 1]) {
    mesh(a, easedBox(0.044, height, 0.083, 0.006), steelTrim, s * 0.203, y + height / 2, 0.042)
    box(a, ivory, s * 0.203, y + 0.022, 0.044, 0.045, 0.031, 0.084, 0.003)
  }
  mesh(a, easedBox(0.409, 0.134, 0.089, 0.01), steelTrim, 0, 1.379, 0.049)
  box(a, matte, 0, 1.396, 0.094, 0.346, 0.068, 0.008, 0.003)
  box(a, black, 0, 1.398, 0.099, 0.119, 0.033, 0.005, 0.002)
  for (let i = 0; i < 3; i++) stud(a, i === 0 ? brass : plinth, -0.139 + i * 0.019, 1.397, 0.1, 0.005, 0.003)
  box(a, rubber, 0, 1.311, 0.057, 0.355, 0.007, 0.072)
  cylinder(a, steel, 0, 1.304, 0.068, 0.016, 0.013)
  cylinder(a, matte, 0, 1.296, 0.068, 0.009, 0.005)
  stud(a, black, 0, 1.18, 0.029, 0.013, 0.004, 18)
}

function cooler(a, y, shell) {
  const g = easedBox(0.452, 0.354, 0.307, 0.012, 0.054)
  const positions = g.getAttribute('position')
  for (let i = 0; i < positions.count; i++) {
    const r = positions.getY(i) / 0.354 + 0.5
    const depth = positions.getZ(i) + 0.1535
    positions.setZ(i, depth * (0.62 + 0.38 * r))
  }
  g.computeVertexNormals()
  mesh(a, g, shell, 0, y - 0.341, 0)
  mesh(a, easedBox(0.461, 0.078, 0.086, 0.006), steelTrim, 0, y - 0.038, 0.043)
  mesh(a, easedBox(0.466, 0.1, 0.313, 0.008), shell, 0, y - 0.115, 0.1565)
  mesh(a, easedBox(0.468, 0.064, 0.422, 0.019), shell, 0, y - 0.097, 0.223)
  basin(a, y)
  box(a, matte, 0, y - 0.057, 0.476, 0.246, 0.049, 0.009, 0.004)
  box(a, shell, 0, y - 0.058, 0.481, 0.224, 0.039, 0.008, 0.003)
  for (const k of [-1, 1]) {
    const strip = group(a, k * 0.242, y - 0.094, 0.302, k * quarter)
    mesh(strip, easedBox(0.142, 0.05, 0.016, 0.006), matte, 0, 0, -0.008)
    mesh(strip, easedBox(0.133, 0.041, 0.012, 0.006), shell, 0, 0, -0.001)
    for (let j = 0; j < 5; j++) box(strip, steelTrim, 0, (j - 2) * 0.005, 0.005, 0.097, 0.0015, 0.0012)
    for (let j = 0; j < 11; j++) {
      if (j < 9) box(a, matte, k * 0.234, y - 0.084 - 0.0087 * j, 0.118, 0.004, 0.004, 0.169)
      const drop = 0.018 + 0.0095 * j
      for (const z of [0.073, 0.158]) box(a, matte, k * 0.226, y - 0.164 - drop, z, 0.003, 0.004, 0.077)
      box(a, plinth, k * 0.097, y - 0.164 - drop, 0.307 - drop * 0.33, 0.174, 0.004, 0.0025).rotation.x =
        0.318
    }
    stud(a, steel, k * 0.181, y - 0.305, 0.26, 0.006, 0.012, 8)
  }
  box(a, steel, 0, y - 0.52, 0.086, 0.316, 0.023, 0.112)
  tube(
    a,
    steel,
    [
      [0, y - 0.525, 0.107],
      [0, y - 0.614, 0.107],
      [0, y - 0.632, 0.087],
      [0, y - 0.632, 0.001],
    ],
    0.024,
    12,
  )
}

function fountains(p, block) {
  const shell = mat(0xd3cdb7, 0.34, 0.38, {
    userData: { probe: 'mail' },
    bumpMap: tex('paint.jpg', 1, 1, false),
    bumpScale: 0.00019,
  })
  const src = group(p, mailBay.right - 0.993, 0, mailBay.front, halfTurn)
  src.scale.z = 1.138
  const upper = group(src, -0.253, 0, 0)
  bottleFiller(upper, 0.881)
  cooler(upper, 0.881, shell)
  cooler(group(src, 0.253, 0, 0), 0.784, shell)
  block(src.position.x, mailBay.front - 0.242 * src.scale.z, 1.013, 0.487 * src.scale.z)
}

function arch(p, block) {
  const x = mailBay.right - 0.2
  const depth = 0.441
  const a = group(p, x, 0, mailBay.back + depth / 2)
  box(a, ochre, 0, 2.055, 0, 0.398, 1.85, depth)
  box(a, slate, 0, 0.565, 0, 0.398, 1.13, depth)
  box(a, stripe, 0, 1.13, 0, 0.436, 0.05, depth + 0.04)
  box(a, plinth, 0, 0.049, 0, 0.419, 0.098, depth + 0.014)
  block(x, a.position.z, 0.425, depth + 0.014, true)
  const edge = mailBay.back + depth
  const plate = group(a, -0.024, 1.372, depth / 2)
  box(plate, steel, 0, 0, 0.004, 0.067, 0.115, 0.008, 0.003)
  box(plate, matte, 0, 0.004, 0.012, 0.026, 0.054, 0.01)
  for (const s of [-1, 1]) stud(plate, bronze, 0, 0.043 * s, 0.009, 0.0035, 0.0025)
  const sensor = group(plate, -0.012, 0.299, 0)
  box(sensor, ivory, 0, 0, 0.009, 0.062, 0.099, 0.019, 0.007)
  box(sensor, porcelain, 0, 0, 0.026, 0.055, 0.076, 0.026, 0.011)
  stud(sensor, bronze, 0, 0.004, 0.039, 0.016, 0.008, 24)
  stud(sensor, black, 0, 0.004, 0.043, 0.013, 0.004, 24)
  stud(sensor, brass, 0, 0.026, 0.039, 0.003, 0.002, 12)
  for (let i = 0; i < 3; i++) box(sensor, matte, 0, -0.017 - 0.004 * i, 0.039, 0.018, 0.0016, 0.001)
  box(p, ochre, x, 2.851, (edge + mailBay.front) / 2, 0.4, 0.258, mailBay.front - edge)
}

export function mail(p, block) {
  gardenDoor(p, block)
  const { left, right, back } = mailBay
  pigeonholes(p, block, left + 1.178, back, 0, 0)
  pigeonholes(p, block, left + 2.462, back, 0, 1)
  pigeonholes(p, block, left + 1.614, mailBay.shelfWall, halfTurn, 2)
  bin(p, block, right - 0.624, back + 0.25, 0.31)
  fountains(p, block)
  arch(p, block)
}
