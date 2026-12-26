import * as T from 'three'
import { canvas, cylinder, group, mat, mesh, tex } from './kit.js'
import { font } from './font.js'

const flavors = [
  ['Cola', 'ORIGINAL TASTE', '#b40818', '#fcf6e5', '#e52632'],
  ['Spring', 'NATURAL SPRING WATER', '#0c5c97', '#f1fcff', '#34b7cf'],
  ['Orange', 'ORANGE SODA', '#ec6016', '#fff5d9', '#ffa71d'],
  ['Lime', 'LEMON • LIME', '#007b52', '#edfbde', '#50bd46'],
  ['Cola', 'ZERO SUGAR', '#241f25', '#fff5eb', '#c31422'],
  ['Cherry', 'BLACK CHERRY', '#631127', '#fff2e6', '#ae1532'],
]
const aluminum = mat(0xdedbd4, 0.235, 0.88, {
  bumpMap: tex('varnish.jpg', 1, 0.5, false),
  bumpScale: 0.000018,
  userData: { finish: 'beverage', keepDetail: true },
})
const score = mat(0x514b49, 0.31, 0.72, { userData: { keepDetail: true } })
const ring = mat(0xc9cbd1, 0.184, 0.82, { userData: { keepDetail: true, finish: 'beverage' } })
const cap = mat(0xe9e7df, 0.39)
const liquids = [0x291818, 0x7699ac, 0xb64a16, 0x145539].map((color) =>
  mat(color, 0.18, 0.21, { userData: { finish: 'beverage' } }),
)
const lid = [0x9b1519, 0x2a6d93, 0xef9138, 0xb3b653].map((color) => mat(color, 0.36))

function reverse(c, light) {
  c.fillStyle = '#f4f1e8'
  c.fillRect(842, 89, 146, 295)
  c.fillStyle = '#1c1918'
  c.fillRect(847, 94, 136, 285)
  c.fillStyle = '#faf9ee'
  c.fillRect(849, 96, 132, 281)
  c.fillStyle = '#252321'
  c.font = font(17, 'bold')
  c.fillText('Nutrition Facts', 916, 113, 123)
  for (let i = 0; i < 19; i++) {
    const y = 118 + 13.4 * i
    c.fillRect(853, y, 124, i === 2 || i === 12 ? 5 : 1.5)
    c.fillRect(855 + (i % 3) * 4, y + 6, 31 + (i % 5) * 7, 3.6)
    c.fillRect(961 - (i % 4) * 3, y + 6, 12 + (i % 4) * 3, 3.6)
  }
  c.save()
  c.translate(73, 371)
  c.rotate(-Math.PI / 2)
  c.fillStyle = '#fcfbf2'
  c.fillRect(0, 0, 172, 89)
  c.fillStyle = '#151616'
  for (let i = 8; i < 164; i += 4) c.fillRect(i, 8, 1 + ((i * 17) % 3), 63)
  c.font = font(11)
  c.fillText('0   62019   00813   6', 86, 83)
  c.restore()
  c.fillStyle = light
  for (let i = 0; i < 11; i++) c.fillRect(174, 154 + i * 12, 50 + ((i * 13) % 52), 4)
  c.font = font(19, 'bold')
  c.fillText('♻   ALU', 218, 326)
}

function print(c, [name, flavor, base, ink, accent], bottle) {
  c.fillStyle = base
  c.fillRect(0, 0, 1024, 544)
  c.textAlign = 'center'
  for (const [drop, color] of [
    [17, accent],
    [0, ink],
  ]) {
    c.fillStyle = color
    c.beginPath()
    c.moveTo(282, 364 + drop)
    c.bezierCurveTo(453, 230 + drop, 555, 421 + drop, 838, 218 + drop)
    c.bezierCurveTo(600, 451 + drop, 425, 308 + drop, 282, 364 + drop)
    c.fill()
  }
  if (name === 'Orange' || name === 'Lime') {
    c.save()
    c.translate(561, 342)
    c.rotate(-0.57)
    for (const [r, color] of [
      [63, base],
      [59, '#f9efca'],
      [53, accent],
    ]) {
      c.fillStyle = color
      c.beginPath()
      c.arc(0, 0, r, 0, Math.PI)
      c.fill()
    }
    c.strokeStyle = '#fffcce'
    c.lineWidth = 3
    for (let i = 0; i < 7; i++) {
      c.beginPath()
      c.moveTo(0, 0)
      c.lineTo(58 * Math.cos((Math.PI * i) / 6), 58 * Math.sin((Math.PI * i) / 6))
      c.stroke()
    }
    c.restore()
  }
  c.fillStyle = ink
  c.font = font(17, 'bold')
  c.fillText(flavor, 512, 93, 238)
  c.fillText(bottle ? '20 FL OZ   (591 mL)' : '12 FL OZ   (355 mL)', 512, 461, 228)
  c.font = font(12)
  c.fillText(name === 'Spring' ? 'BOTTLED AT THE SOURCE' : 'SERVE CHILLED', 512, 422)
  c.save()
  c.translate(512, 226)
  c.rotate(-0.183)
  c.font = 'italic 900 156px Georgia, serif'
  c.shadowColor = '#34161f7a'
  c.shadowOffsetY = 3
  c.fillText(name, 0, 39, 356)
  c.restore()
  for (let i = 0; i < 290; i++) {
    const u = 15 + ((i * 277) % 996)
    const v = 8 + ((i * 307) % 526)
    const r = 1 + 4 * Math.sin(i * 823) ** 10
    c.beginPath()
    c.arc(u, v, r, -0.18, 2.13)
    c.strokeStyle = '#fff8e666'
    c.lineWidth = 1.4
    c.stroke()
    c.beginPath()
    c.arc(u, v, r, 2.17, 5.43)
    c.strokeStyle = '#25152155'
    c.stroke()
  }
  reverse(c, ink)
}

let ink
function labels() {
  if (ink) return ink
  const map = canvas(2048, 2720, (c) => {
    for (let i = 0; i < 10; i++) {
      c.save()
      c.translate((i % 2) * 1024, Math.floor(i / 2) * 544)
      print(c, flavors[i % 6], i >= 6)
      c.restore()
    }
  })
  map.userData.keepResolution = true
  ink = mat(0xffffff, 0.265, 0.19, {
    map,
    emissive: 0xffffff,
    emissiveMap: map,
    emissiveIntensity: 0.086,
    userData: { finish: 'beverage', keepDetail: true, albedo: [0.25, 0.12, 0.093] },
  })
  return ink
}

function lathe(points, n) {
  return new T.LatheGeometry(
    points.map(([r, h]) => new T.Vector2(r, h)),
    n,
    -Math.PI,
  )
}

function sleeve(p, shape, n, index) {
  const surface = lathe(shape, n)
  const { uv, position } = surface.attributes
  const lo = shape[0][1],
    hi = shape.at(-1)[1]
  for (let i = 0; i < uv.count; i++) {
    const v = (position.getY(i) - lo) / (hi - lo)
    uv.setXY(
      i,
      (0.004 + 0.992 * uv.getX(i) + (index % 2)) / 2,
      (4 - Math.floor(index / 2) + 0.009 + 0.982 * v) / 5,
    )
  }
  mesh(p, surface, labels(), 0, 0, 0)
}

function pullTab() {
  const outline = new T.Shape()
  outline.moveTo(-0.006, -0.003)
  outline.quadraticCurveTo(0, -0.011, 0.006, -0.003)
  outline.lineTo(0.0075, 0.011)
  outline.bezierCurveTo(0.008, 0.021, -0.008, 0.021, -0.0075, 0.011)
  outline.closePath()
  const hole = new T.Path()
  hole.absellipse(0, 0.0115, 0.0046, 0.0041, 0, Math.PI * 2)
  outline.holes.push(hole)
  const tab = new T.ExtrudeGeometry(outline, {
    depth: 0.0007,
    bevelSize: 0.00044,
    bevelThickness: 0.00035,
    bevelSegments: 2,
    curveSegments: 10,
  })
  return tab.rotateX(-Math.PI / 2)
}
const tab = pullTab()

export function sodaCan(p, x, y, z, flavor, yaw, scale = 1) {
  const a = group(p, x, y, z, yaw)
  a.scale.setScalar(scale)
  const n = 56
  mesh(
    a,
    lathe(
      [
        [0, 0.009],
        [0.012, 0.008],
        [0.021, 0.004],
        [0.024, 0.0004],
        [0.0258, 0],
        [0.0269, 0.0003],
        [0.028, 0.0028],
        [0.031, 0.0057],
        [0.0324, 0.007],
      ],
      n,
    ),
    aluminum,
    0,
    0,
    0,
  )
  sleeve(
    a,
    [
      [0.0324, 0.007],
      [0.03293, 0.0086],
      [0.0331, 0.0106],
      [0.0331, 0.105],
      [0.033, 0.107],
      [0.0324, 0.109],
      [0.031, 0.111],
      [0.0271, 0.1155],
      [0.0265, 0.1175],
      [0.0265, 0.119],
    ],
    n,
    flavor,
  )
  mesh(
    a,
    lathe(
      [
        [0.0265, 0.119],
        [0.0277, 0.1194],
        [0.0279, 0.121],
        [0.0276, 0.1219],
        [0.0269, 0.1223],
        [0.0261, 0.1222],
        [0.0255, 0.1215],
        [0.025, 0.1174],
        [0.0244, 0.1169],
        [0.0236, 0.117],
        [0.0228, 0.1186],
        [0.0213, 0.1191],
        [0.0205, 0.11914],
        [0.0198, 0.1188],
        [0.0192, 0.1188],
        [0.0185, 0.1191],
        [0.017, 0.1191],
        [0, 0.1191],
      ],
      n,
    ),
    aluminum,
    0,
    0,
    0,
  )
  const end = group(a, 0, 0.11924, 0, flavor * 1.19 + yaw * 5.64)
  const opening = new T.Shape()
  opening.moveTo(-0.004, 0.004)
  opening.bezierCurveTo(-0.009, 0.006, -0.011, 0.015, -0.004, 0.018)
  opening.bezierCurveTo(0.005, 0.022, 0.012, 0.014, 0.007, 0.007)
  opening.quadraticCurveTo(0.003, 0.001, -0.004, 0.004)
  const seal = new T.CatmullRomCurve3(
    opening
      .getPoints(12)
      .slice(0, -1)
      .map((v) => new T.Vector3(v.x, 0, v.y)),
    true,
  )
  mesh(end, new T.TubeGeometry(seal, 44, 0.00032, 6, true), score, 0, 0, 0)
  const edge = mesh(end, tab, score, 0, 0.000056, 0.0004)
  edge.scale.set(1.075, 0.091, 1.057)
  mesh(end, tab, ring, 0, 0.00055, 0.0004).rotation.x = 0.045
  cylinder(end, score, 0, 0.00153, 0, 0.00225, 0.00048, 20)
  cylinder(end, aluminum, 0, 0.00178, 0, 0.00186, 0.00033, 24)
}

const bottle = lathe(
  [
    [0, 0.008],
    [0.021, 0.003],
    [0.028, 0.0004],
    [0.032, 0.003],
    [0.0342, 0.009],
    [0.0346, 0.021],
    [0.0337, 0.024],
    [0.033, 0.025],
    [0.0342, 0.027],
    [0.034, 0.032],
    [0.0326, 0.034],
    [0.034, 0.036],
    [0.034, 0.041],
    [0.033, 0.043],
    [0.0342, 0.045],
    [0.034, 0.0505],
    [0.032, 0.052],
    [0.031, 0.057],
    [0.031, 0.145],
    [0.034, 0.148],
    [0.0348, 0.155],
    [0.0339, 0.159],
    [0.031, 0.164],
    [0.021, 0.175],
    [0.016, 0.182],
    [0.0143, 0.187],
    [0.0143, 0.196],
    [0.0148, 0.2],
  ],
  26,
)

export function bottledDrink(p, x, y, z, flavor, yaw) {
  const a = group(p, x, y, z, yaw)
  mesh(a, bottle, liquids[flavor], 0, 0, 0)
  sleeve(
    a,
    [
      [0.031, 0.055],
      [0.0318, 0.058],
      [0.0318, 0.145],
      [0.031, 0.147],
    ],
    26,
    6 + flavor,
  )
  cylinder(a, cap, 0, 0.1905, 0, 0.017, 0.002, 24)
  cylinder(a, lid[flavor], 0, 0.1954, 0, 0.0158, 0.0037, 24)
  cylinder(a, flavor === 1 ? cap : lid[flavor], 0, 0.2048, 0, 0.0162, 0.0139, 28)
}
