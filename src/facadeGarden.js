import * as T from 'three'
import { box, canvas, cylinder, group, mat, mesh, plane, tex } from './kit.js'
import { steel, stud, tawny, tube } from './fixtures.js'
import { footprint } from './contact.js'
import { font } from './font.js'
import { axis, enamel, front, iron, trim } from './facadeStone.js'

const green = mat(0x29473e, 0.44, 0.28, { bumpMap: tex('paint.jpg', 1, 1, false), bumpScale: 0.00011 })
const bronze = mat(0xceae78, 0.38, 0.56)
const lining = mat(0x111418, 0.79)

function slat() {
  const profile = [
    [0.323, 0.36],
    [0.325, 0.4],
    [0.314, 0.424],
    [0.284, 0.439],
    [0.22, 0.436],
    [0.042, 0.417],
    [-0.081, 0.412],
    [-0.139, 0.42],
    [-0.178, 0.442],
    [-0.206, 0.477],
    [-0.229, 0.54],
    [-0.274, 0.858],
    [-0.281, 0.883],
    [-0.296, 0.902],
    [-0.316, 0.909],
    [-0.359, 0.909],
  ]
  const vertices = [],
    indices = [],
    uv = []
  for (let i = 0; i < profile.length; i++) {
    const [z, y] = profile[i]
    const [u, v] = profile[Math.max(i - 1, 0)]
    const [a, b] = profile[Math.min(i + 1, profile.length - 1)]
    const r = 0.006 / Math.hypot(b - v, a - u)
    const n = vertices.length / 3
    for (const [side, t] of [
      [-1, 1],
      [1, 1],
      [1, -1],
      [-1, -1],
    ]) {
      vertices.push(side * 0.016, y + (u - a) * r * t, z + (b - v) * r * t)
      uv.push(side * 0.037, i / profile.length)
    }
    if (i)
      for (let j = 0; j < 4; j++) {
        const k = (j + 1) % 4
        indices.push(n - 4 + j, n - 4 + k, n + j, n + j, n - 4 + k, n + k)
      }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(indices)
  g.computeVertexNormals()
  return g
}

const strip = slat()

export function gardenBench(p, block, cx, cz, facingX) {
  const b = group(p, cx, 0, cz, (Math.sign(facingX) * Math.PI) / 2)
  block(cx, cz, 0.681, 1.927)
  for (let i = -22; i <= 22; i++) mesh(b, strip, green, i * 0.0419, 0, 0)
  for (const [y, z] of [
    [0.386, 0.212],
    [0.376, -0.102],
    [0.865, -0.308],
  ])
    trim(b, green, 0, y, z, 1.899, 0.053, 0.046, 0.121)
  for (const i of [-1, 1]) {
    const x = i * 0.948
    tube(
      b,
      green,
      [
        [x, 0.884, -0.346],
        [x, 0.892, -0.297],
        [x, 0.835, -0.278],
        [x, 0.52, -0.238],
        [x, 0.425, -0.172],
        [x, 0.381, -0.08],
        [x, 0.39, 0.23],
        [x, 0.403, 0.296],
        [x, 0.443, 0.321],
        [x, 0.613, 0.343],
        [x, 0.646, 0.288],
        [x, 0.625, 0.146],
        [x, 0.62, -0.16],
        [x, 0.644, -0.247],
      ],
      0.023,
      9,
    )
    for (const j of [-1, 1]) {
      const foot = j * 0.249
      tube(
        b,
        green,
        [
          [x, 0.021, foot],
          [x, 0.099, j * 0.222],
          [x, 0.285, j * 0.202],
          [x, 0.42, j * 0.169],
        ],
        0.024,
        10,
      )
      cylinder(b, green, x, 0.012, foot, 0.063, 0.019, 18)
      for (const sign of [-1, 1]) cylinder(b, steel, x + sign * 0.041, 0.024, foot, 0.008, 0.008, 6)
      footprint(b, x, 0, foot, 0.136)
    }
  }
}

function basket(parent, block) {
  const x = 6.04,
    z = 38.369,
    b = group(parent, x, 0, z)
  const diamonds = canvas(128, 128, (c, w, h) => {
    c.lineWidth = 16
    c.strokeStyle = '#fffbef'
    for (const s of [-1, 1])
      for (const i of [0, 1, 2]) {
        c.beginPath()
        c.moveTo(-w + i * w, s === 1 ? 0 : h)
        c.lineTo(i * w, s === 1 ? h : 0)
        c.stroke()
      }
  })
  diamonds.wrapT = diamonds.wrapS = T.RepeatWrapping
  diamonds.repeat.set(45, 19)
  const net = mat(0x405848, 0.43, 0.33, { map: diamonds, alphaTest: 0.4 })
  mesh(b, new T.CylinderGeometry(0.302, 0.302, 0.652, 52, 5, true), net, 0, 0.441, 0)
  cylinder(b, lining, 0, 0.406, 0, 0.286, 0.728, 44)
  const points = [
    [0, 0.011],
    [0.275, 0.011],
    [0.292, 0.022],
    [0.312, 0.068],
    [0.312, 0.126],
    [0.287, 0.139],
    [0.287, 0.725],
    [0.315, 0.727],
    [0.318, 0.777],
    [0.312, 0.807],
    [0.279, 0.816],
    [0.215, 0.801],
    [0.132, 0.797],
    [0.121, 0.813],
    [0.111, 0.807],
    [0.111, 0.75],
  ]
  mesh(
    b,
    new T.LatheGeometry(
      points.map((q) => new T.Vector2(...q)),
      54,
    ),
    green,
    0,
    0,
    0,
  )
  for (let i = 0; i < 6; i++) {
    const a = group(b, 0, 0, 0, (i * Math.PI) / 3)
    box(a, green, 0, 0.434, 0.304, 0.024, 0.622, 0.009)
    for (const y of [0.165, 0.709]) stud(a, steel, 0, y, 0.31, 0.006, 0.004)
  }
  footprint(b, 0, 0, 0, 0.63)
  block(x, z, 0.539, 0.54)
}

const sheet = [1536, 576]
const cells = {
  reserved: [0, 0, 384, 576],
  right: [384, 0, 384, 576],
  left: [768, 0, 384, 576],
  recycling: [1152, 0, 384, 448],
  irrigation: [1152, 480, 384, 96],
}

function reserved(c) {
  c.fillStyle = '#f6f7f3'
  c.fillRect(0, 0, 384, 576)
  c.strokeStyle = c.fillStyle = '#0a7a55'
  c.lineWidth = 8
  c.beginPath()
  c.roundRect(14, 14, 356, 548, 34)
  c.stroke()
  c.font = font(69, 'bold')
  c.fillText('RESERVED', 192, 134, 312)
  c.fillText('PARKING', 192, 220, 286)
  c.fillStyle = '#1463b8'
  c.beginPath()
  c.roundRect(92, 282, 200, 212, 10)
  c.fill()
  c.fillStyle = c.strokeStyle = '#fafaf6'
  c.beginPath()
  c.arc(176, 316, 15, 0, 2 * Math.PI)
  c.fill()
  c.lineWidth = 15
  c.lineJoin = 'round'
  c.lineCap = 'round'
  c.stroke(new Path2D('M178 343 L183 405 L226 405 L245 452 L260 446 M181 371 L217 371'))
  c.lineWidth = 12
  c.beginPath()
  c.arc(186, 423, 47, -0.02 * Math.PI, 1.36 * Math.PI)
  c.stroke()
}

function zone(c, way) {
  c.fillStyle = '#9bd281'
  c.fillRect(0, 0, 384, 576)
  c.fillStyle = '#54b435'
  c.fillRect(16, 66, 248, 190)
  c.fillStyle = '#173a1a'
  c.font = font(28, 'bold')
  c.fillText('PAY TO PARK', 192, 61)
  c.font = font(62, 'bold')
  c.fillText('Pay by', 140, 146, 224)
  c.fillText('phone', 140, 212, 224)
  c.fillStyle = '#101310'
  c.fillRect(276, 66, 92, 190)
  c.fillStyle = '#f5f8ee'
  c.fillRect(276, 88, 92, 146)
  c.fillStyle = '#20241f'
  for (let i = 0; i < 81; i++) {
    const u = i % 9,
      v = Math.floor(i / 9)
    const corner = (u < 3 || u > 5) && (v < 3 || v > 5) && !(u > 5 && v > 5)
    if (corner ? u % 3 !== 1 || v % 3 !== 1 : (u * 7 + v * 5 + u * v) % 3 === 0)
      c.fillRect(286 + u * 8, 125 + v * 8, 8, 8)
  }
  c.fillStyle = '#101310'
  c.fillRect(16, 272, 352, 118)
  c.fillStyle = '#f8faf3'
  c.font = font(116, 'bold')
  c.fillText('15102', 192, 372, 326)
  c.save()
  c.translate(192, 466)
  c.scale(way, 1)
  c.fillStyle = '#101310'
  c.fill(new Path2D('M160 0 L82 -41 L94 -19 L-160 -19 L-160 19 L94 19 L82 41 Z'))
  c.restore()
}

function recyclingLabel(c) {
  c.fillStyle = '#f0f3ef'
  c.fillRect(0, 0, 384, 448)
  c.fillStyle = c.strokeStyle = '#3683bd'
  c.lineWidth = 27
  c.lineJoin = 'round'
  const corner = (k) => {
    const a = (k * 2 * Math.PI) / 3 - Math.PI / 2
    return [192 + 138 * Math.cos(a), 168 + 138 * Math.sin(a)]
  }
  for (let k = 0; k < 3; k++) {
    const [a, b, d] = [corner(k + 2), corner(k), corner(k + 1)]
    const on = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]
    c.beginPath()
    c.moveTo(...on(a, b, 0.8))
    c.lineTo(...on(a, b, 0.91))
    c.lineTo(...on(b, d, 0.09))
    c.lineTo(...on(b, d, 0.5))
    c.stroke()
    c.save()
    c.translate(...on(b, d, 0.5))
    c.rotate(Math.atan2(d[1] - b[1], d[0] - b[0]))
    c.fill(new Path2D('M-2 -32 L48 0 L-2 32 Z'))
    c.restore()
  }
  c.fillStyle = '#239a62'
  c.font = font(66, 'bold')
  c.fillText('RECYCLING', 192, 340, 348)
  c.fillStyle = '#7fae98'
  c.font = font(48, 'bold')
  c.fillText('ONLY PLEASE', 192, 402, 348)
}

function decals() {
  return canvas(...sheet, (c) => {
    c.textAlign = 'center'
    for (const [cell, draw] of [
      [cells.reserved, reserved],
      [cells.right, (c) => zone(c, 1)],
      [cells.left, (c) => zone(c, -1)],
      [cells.recycling, recyclingLabel],
      [
        cells.irrigation,
        (c) => {
          c.fillStyle = '#2a6a45'
          c.fillRect(0, 0, 384, 96)
          c.fillStyle = '#f3f4ec'
          c.font = font(55, 'bold')
          c.fillText('IRRIGATION', 192, 68, 350)
        },
      ],
    ]) {
      c.save()
      c.translate(cell[0], cell[1])
      draw(c)
      c.restore()
    }
  })
}

function useCell({ uv }, [x, y, w, h]) {
  for (let i = 0; i < uv.count; i++)
    uv.setXY(i, (x + uv.getX(i) * w) / sheet[0], 1 - (y + (1 - uv.getY(i)) * h) / sheet[1])
}

function parkingSign(parent, block, ink, cell, x) {
  const z = 38.78,
    w = 0.305,
    h = 0.457,
    r = 0.034
  const p = group(parent, x, 0, z)
  trim(p, iron, 0, 1.06, 0, 0.07, 2.12, 0.07, 0.12)
  footprint(p, 0, 0, 0, 0.074, 0.074, 0.006)
  const plate = new T.Shape()
  for (const [i, [u, v]] of [
    [1, -1],
    [1, 1],
    [-1, 1],
    [-1, -1],
  ].entries())
    plate.absarc(u * (w / 2 - r), v * (h / 2 - r), r, ((i - 1) * Math.PI) / 2, (i * Math.PI) / 2)
  mesh(
    p,
    new T.ExtrudeGeometry(plate, { depth: 0.003, bevelEnabled: false, curveSegments: 5 }),
    steel,
    0,
    1.98,
    0.036,
  )
  const face = new T.ShapeGeometry(plate, 5)
  const { position, uv } = face.attributes
  for (let i = 0; i < uv.count; i++) uv.setXY(i, position.getX(i) / w + 0.5, position.getY(i) / h + 0.5)
  useCell(face.attributes, cell)
  mesh(p, face, ink, 0, 1.98, 0.0405)
  for (const s of [-1, 1]) stud(p, steel, 0, 1.98 + s * 0.203, 0.042, 0.007, 0.005, 8)
  block(x, z, 0.09, 0.09, true)
}

function recycling(parent, block, ink) {
  const x = 6.02,
    z = 37.6,
    b = group(parent, x, 0, z)
  cylinder(b, iron, 0, 0.025, 0, 0.27, 0.05, 40)
  cylinder(b, lining, 0, 0.4, 0, 0.27, 0.7, 40)
  for (let i = 0; i < 20; i++)
    box(group(b, 0, 0, 0, (i * Math.PI) / 10), tawny, 0, 0.4, 0.284, 0.075, 0.66, 0.016)
  for (const y of [0.13, 0.67]) cylinder(b, iron, 0, y, 0, 0.297, 0.034, 40)
  const lathe = (points, ...arc) =>
    new T.LatheGeometry(
      points.map((q) => new T.Vector2(...q)),
      ...arc,
    )
  const lid = [
    [0.2, 0.75],
    [0.321, 0.75],
    [0.327, 0.755],
    [0.327, 0.781],
    [0.321, 0.787],
    [0.2, 0.79],
    [0, 0.79],
  ]
  mesh(b, lathe(lid, 48), iron, 0, 0, 0)
  const r = 0.245,
    end = 0.2
  const shell = [
    [r - 0.014, -end + 0.003],
    [r - 0.011, -end],
    [r - 0.003, -end],
    [r, -end + 0.003],
    [r, -0.07],
    [r, 0.07],
    [r, end - 0.003],
    [r - 0.003, end],
    [r - 0.011, end],
    [r - 0.014, end - 0.003],
    [r - 0.014, 0],
    [r - 0.014, -end + 0.003],
  ]
  mesh(b, lathe(shell, 24, -Math.PI / 2, Math.PI).rotateX(-Math.PI / 2), iron, 0, 0.787, 0)
  const sticker = new T.PlaneGeometry(1, 1, 3, 12)
  const { position, normal } = sticker.attributes
  for (let i = 0; i < position.count; i++) {
    const a = 0.11 + (0.5 - position.getY(i)) * 1.32
    position.setXYZ(i, Math.sin(a) * (r + 0.002), Math.cos(a) * (r + 0.002), -position.getX(i) * 0.28)
    normal.setXYZ(i, Math.sin(a), Math.cos(a), 0)
  }
  useCell(sticker.attributes, cells.recycling)
  mesh(b, sticker, ink, 0, 0.787, 0)
  footprint(b, 0, 0, 0, 0.54)
  block(x, z, 0.54, 0.54)
}

function irrigation(parent, ink) {
  const p = group(parent, 3.02, 0, front)
  trim(p, enamel, 0, 1.43, 0.058, 0.29, 0.34, 0.116, 0.12)
  trim(p, enamel, 0, 1.43, 0.122, 0.302, 0.352, 0.012, 0.12)
  for (const s of [-1, 1]) stud(p, steel, 0.127, 1.43 + s * 0.1, 0.13, 0.008, 0.005, 10)
  const label = plane(p, ink, -0.03, 1.306, 0.1295, 0.136, 0.034)
  useCell(label.geometry.attributes, cells.irrigation)
  cylinder(p, enamel, 0.07, 0.64, 0.066, 0.0135, 1.24, 10)
  cylinder(p, enamel, 0.07, 1.252, 0.066, 0.021, 0.026, 12)
  for (const y of [0.42, 0.98]) trim(p, steel, 0.07, y, 0.041, 0.062, 0.019, 0.082)
  tube(
    p,
    iron,
    [
      [-0.07, 1.27, 0.066],
      [-0.073, 1.12, 0.069],
      [-0.128, 0.92, 0.074],
      [-0.151, 0.66, 0.076],
      [-0.117, 0.32, 0.078],
      [-0.104, 0.01, 0.08],
    ],
    0.0115,
    8,
  )
  trim(p, enamel, -0.235, 1.63, 0.026, 0.05, 0.1, 0.052)
  trim(p, enamel, -0.235, 1.497, 0.013, 0.014, 0.17, 0.014)
  trim(p, enamel, -0.19, 1.419, 0.013, 0.104, 0.014, 0.014)
}

function post(p, x, h) {
  trim(p, iron, x, h / 2, 0, 0.078, h, 0.078, 0.12)
  for (const d of [0.005, 0.028, 0.051]) trim(p, iron, x, h - d, 0, 0.085, 0.015, 0.085)
  const top = mesh(p, new T.ConeGeometry(0.063, 0.033, 4), iron, x, h + 0.017, 0)
  top.rotation.y = Math.PI / 4
  trim(p, iron, x, 0.014, 0, 0.135, 0.028, 0.135)
  footprint(p, x, 0, 0, 0.144, 0.144, 0.008)
}

const eagle = [
  'M365 170 L548 372 C610 440 633 496 630 575 C600 530 560 494 520 460 L342 296 Q344 272 358 254 L540 441 L550 432 L349 212 Q351 188 365 170 Z',
  'M641 610 Q706 646 713 690 L690 678 Q694 698 716 704 Q732 716 728 727 L711 746 Q712 730 698 726 L647 712 Q653 660 641 610 Z',
  'M172 165 L480 446 C574 524 643 580 634 712 Q604 724 605 744 L625 783 Q646 770 656 783 Q656 792 646 793 L627 792 L606 807 L601 788 C546 764 536 704 480 700 Q420 738 372 734 L350 713 L439 688 L434 681 L334 699 L314 681 L382 665 L376 659 L290 660 L265 638 L462 625 L135 432 Q134 404 152 378 L463 579 L470 569 L132 338 Q130 308 152 282 L464 517 L469 505 L145 250 Q142 200 172 165 Z',
]

function smallCaps(c, x, y, size, parts) {
  const runs = parts.map((text) => {
    const large = text === text.toUpperCase()
    const face = `${size * (large ? 1 : 0.76)}px Georgia, serif`
    c.font = face
    return [text.toUpperCase(), face, c.measureText(text.toUpperCase()).width]
  })
  c.save()
  c.textAlign = 'left'
  let at = x - runs.reduce((sum, run) => sum + run[2], 0) / 2
  for (const [text, face, width] of runs) {
    c.font = face
    c.fillText(text, at, y)
    at += width
  }
  c.restore()
}

function wayfinding(parent, block) {
  const x = 5.091,
    z = 38.073,
    p = group(parent, x, 0, z, 1.243)
  for (const s of [-1, 1]) post(p, 0.468 * s, 1.856)
  trim(p, iron, 0, 1.012, 0, 0.86, 1.405, 0.058)
  const map = canvas(800, 1310, (c, w, h) => {
    c.fillStyle = '#f7f7f2'
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#00853e'
    c.fillRect(0, 0, 122, h)
    c.fillRect(170, 734, 582, 8)
    c.textAlign = 'center'
    c.font = 'bold 142px Georgia, serif'
    c.fillText('UNT', 461, 226)
    c.save()
    c.translate(324, 789)
    c.scale(0.325, 0.325)
    for (const part of eagle) c.fill(new Path2D(part))
    c.restore()
    c.fillStyle = '#26282a'
    smallCaps(c, 461, 456, 100, ['M', 'c', 'C', 'onnell'])
    smallCaps(c, 461, 566, 100, ['H', 'all'])
    c.font = '29px Georgia, serif'
    c.fillText('Smoke-Free Campus', 480, 1115)
    c.strokeStyle = '#26282a'
    c.lineWidth = 3
    c.beginPath()
    c.arc(322, 1105, 16, 0, 2 * Math.PI)
    c.moveTo(311, 1094)
    c.lineTo(333, 1116)
    c.stroke()
    c.fillRect(312, 1103, 20, 5)
    c.fillStyle = '#17191b'
    c.fillRect(122, 1172, w, h)
    c.fillStyle = '#fbfbf7'
    c.font = font(61, 'bold')
    c.fillText('1705 W. Sycamore St.', 461, 1262, 610)
  })
  const sign = mat(0xffffff, 0.53, 0, { map })
  for (const s of [-1, 1]) plane(p, sign, 0, 1.012, 0.031 * s, 0.854, 1.398, s < 0 ? Math.PI : 0)
  for (const t of [-0.41, -0.21, 0, 0.21, 0.41])
    block(x + Math.cos(p.rotation.y) * t, z - Math.sin(p.rotation.y) * t, 0.143, 0.222, true)
}

function drawing(c) {
  c.save()
  c.translate(57, 297)
  c.fillStyle = '#ecd7b5'
  c.fillRect(0, 0, 215, 253)
  c.fillStyle = '#625343'
  c.beginPath()
  c.moveTo(0, 253)
  c.lineTo(0, 143)
  c.lineTo(215, 12)
  c.lineTo(215, 253)
  c.fill()
  c.fillStyle = '#d2ba98'
  c.beginPath()
  c.moveTo(0, 251)
  c.lineTo(0, 148)
  c.lineTo(215, 23)
  c.lineTo(215, 251)
  c.fill()
  for (let i = 0; i < 7; i++) {
    const x = 14 + i * 16 + i * i * 2.5
    for (let j = 0; j < 3; j++) {
      const y = 159 - 0.535 * x + j * (27 + x * 0.211)
      c.fillStyle = '#564839'
      c.fillRect(x, y, 6 + i * 1.36, 14 + 1.6 * i)
      c.fillStyle = '#ece0ca'
      c.fillRect(x, y + 7 + i, 6 + i * 1.36, 1.6)
    }
  }
  c.fillStyle = '#f3e4c9'
  c.fillRect(105, 170, 57, 73)
  c.fillStyle = '#544636'
  c.fillRect(119, 183, 30, 60)
  c.fillRect(100, 166, 68, 6)
  c.fillStyle = '#473b32'
  for (let k = 0; k < 17; k++) {
    c.beginPath()
    c.arc(k * 13, 240 + Math.sin(k * 8) * 3, 7 + Math.cos(k) * 3, 0, 2 * Math.PI)
    c.fill()
  }
  c.strokeStyle = '#b19974'
  c.lineWidth = 4
  c.strokeRect(0, 0, 215, 253)
  c.restore()
}

function historyMap() {
  return canvas(768, 984, (c, w, h) => {
    c.fillStyle = '#131419'
    c.fillRect(0, 0, w, h)
    c.strokeStyle = '#e4cda3'
    for (const i of [8, 18]) {
      c.lineWidth = i === 8 ? 6 : 2
      c.beginPath()
      c.moveTo(i + 1, 110 + i)
      c.lineTo(w / 2, 1 + i)
      c.lineTo(w - i - 1, 110 + i)
      c.lineTo(w - i - 1, h - i)
      c.lineTo(i + 1, h - i)
      c.closePath()
      c.stroke()
    }
    c.fillStyle = '#ecd5b1'
    c.textAlign = 'center'
    c.font = '60px Georgia,serif'
    c.fillText('McCONNELL HALL', w / 2, 234, 648)
    drawing(c)
    c.font = '23px Georgia,serif'
    c.textAlign = 'left'
    const lines = [
      'In 1961, McConnell Hall opened on',
      'the corner of Sycamore Street and',
      'Avenue C. Its first residents were',
      'women studying at North Texas.',
      'The three-story building housed',
      '300 students and had a cafeteria',
      'of its own. Residents called their',
      'new home “Mac Hall.”',
    ]
    const body = [
      'In 1973 the hall began housing men as well as women. The',
      'Texas Legislature established the Texas Academy of',
      'Mathematics and Science in 1987. The first class arrived',
      'in 1988. Since an expansion in 1990, McConnell Hall has',
      'been home to the academy. Students earn college credit',
      'at UNT while completing high school. The former dining',
      'room is now a shared lounge known as Mac Café.',
    ]
    lines.forEach((line, i) => c.fillText(line, 297, 314 + 33 * i, 409))
    body.forEach((line, i) => c.fillText(line, 57, 601 + 36 * i, 650))
    c.fillRect(57, 874, 654, 2)
    c.textAlign = 'center'
    c.font = '23px Georgia,serif'
    c.fillText('UNIVERSITY OF NORTH TEXAS', w / 2, 928)
  })
}

function crest() {
  return canvas(320, 320, (c, w, h) => {
    c.translate(w / 2, h / 2)
    c.fillStyle = '#18181a'
    c.fillRect(-160, -160, w, h)
    c.strokeStyle = '#e1c79d'
    for (const r of [155, 146, 116, 83, 76]) {
      c.beginPath()
      c.arc(0, 0, r, 0, 2 * Math.PI)
      c.lineWidth = r === 155 ? 8 : 2
      c.stroke()
    }
    c.fillStyle = '#e1c79d'
    c.font = 'bold 20px Georgia,serif'
    c.textAlign = 'center'
    const text = 'UNIVERSITY OF NORTH TEXAS'
    for (let i = 0; i < text.length; i++) {
      c.save()
      c.rotate((i - 12) * 0.195)
      c.fillText(text[i], 0, -93)
      c.restore()
    }
    c.fillText('1890', 0, 107)
    for (let i = 0; i < 5; i++) {
      c.save()
      c.rotate(i * Math.PI * 0.4)
      c.beginPath()
      c.moveTo(0, 0)
      c.lineTo(0, -68)
      c.lineTo(17, -24)
      c.lineTo(0, 0)
      c.fill()
      c.lineTo(-17, -24)
      c.lineTo(0, -68)
      c.stroke()
      c.restore()
    }
    for (const s of [-1, 1]) {
      c.save()
      c.scale(s, 1)
      for (let i = 0; i < 13; i++) {
        c.rotate(0.178)
        c.beginPath()
        c.ellipse(0, -131, 9, 3, -0.4, 0, 2 * Math.PI)
        c.fill()
      }
      c.restore()
    }
  })
}

function history(parent, block) {
  const x = 16.75,
    z = 37.95,
    a = group(parent, x, 0, z)
  for (const s of [-1, 1]) post(a, s * 0.551, 1.876)
  const width = 1.026,
    height = 1.315
  const top = 1.865,
    bottom = top - height
  const plaque = new T.Shape()
    .moveTo(-width / 2, bottom)
    .lineTo(width / 2, bottom)
    .lineTo(width / 2, top - 0.147)
    .lineTo(0, top)
    .lineTo(-width / 2, top - 0.147)
    .closePath()
  const g = new T.ExtrudeGeometry(plaque, {
    depth: 0.044,
    bevelSegments: 1,
    bevelSize: 0.002,
    bevelThickness: 0.002,
  })
  mesh(a, g, iron, 0, 0, -0.022)
  const lightSamples = [22, 30]
  const face = new T.PlaneGeometry(width - 0.006, height - 0.006, ...lightSamples)
  const { position, uv } = face.attributes
  for (let i = 0; i < uv.count; i++) {
    const x = position.getX(i)
    const y = position.getY(i) + bottom + height / 2
    const v = y - ((Math.max(0, y - top + 0.176) / 0.176) * 0.147 * Math.abs(x) * 2) / width
    position.setY(i, v)
    uv.setXY(i, 0.5 + x / width, (v - bottom) / height)
  }
  const plaqueInk = mat(0xffffff, 0.52, 0, { map: historyMap(), userData: { albedo: [0.06, 0.052, 0.044] } })
  mesh(a, face, plaqueInk, 0, 0, 0.031)
  stud(a, bronze, 0, top - 0.031, 0.026, 0.197, 0.033, 48)
  mesh(a, new T.CircleGeometry(0.194, 48), mat(0xffffff, 0.45, 0.11, { map: crest() }), 0, top - 0.031, 0.045)
  block(x, z, 1.165, 0.081, true)
}

function hedges(p, block) {
  const interior = mat(0xc7cc9c, 0.88, 0, {
    map: tex('outside/facade-boxwood.webp'),
    bumpMap: tex('outside/facade-boxwood.webp', 1, 1, false),
    bumpScale: 0.0023,
  })
  interior.userData.albedo = [0.038, 0.067, 0.013]
  const leaves = [0xbacd99, 0x88b281].map((color) =>
    mat(color, 0.86, 0, {
      map: tex('outside/branch.webp'),
      alphaTest: 0.48,
      side: T.DoubleSide,
      userData: { albedo: [-1, 0, 0] },
    }),
  )
  const sprays = leaves.map(() => ({ positions: [], normals: [], uvs: [], indices: [] }))
  let seed = 73664
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  function shrub(x, z, w, d, h, tint) {
    const root = 0.048
    const cy = root + h / 2
    const round = (value) => Math.sign(value) * Math.pow(Math.abs(value), 0.73)
    const scale = new T.Vector3(w / 2, h / 2, d / 2)
    const shape = new T.BoxGeometry(2, 2, 2, 8, 7, 8)
    const { position, uv } = shape.attributes
    const shift = rand()
    for (let i = 0; i < position.count; i++) {
      const v = new T.Vector3().fromBufferAttribute(position, i).normalize()
      const scaleNoise = 0.92 + 0.035 * Math.sin(x + v.x * 8 + v.z * 8) * Math.sin(v.y * 7 + z)
      const point = new T.Vector3(round(v.x), round(v.y), round(v.z))
        .multiply(scale)
        .multiplyScalar(scaleNoise)
      position.setXYZ(i, point.x, point.y, point.z)
      uv.setXY(i, shift + uv.getX(i) * 1.11, uv.getY(i) * 0.94)
    }
    shape.computeVertexNormals()
    mesh(p, shape, interior, x, cy, z)
    cylinder(p, iron, x, 0.132, z, 0.051, 0.262, 9)
    footprint(p, x, 0, z, w * 0.63, d * 0.63, d * 0.26)
    block(x, z, w * 0.88, d * 0.84)
    const count = Math.ceil(195 * (w * d + w * h + d * h))
    const dst = sprays[tint]
    for (let k = 0; k < count; k++) {
      const along = rand() * 2 * Math.PI
      const rise = rand() * 1.78 - 0.78
      const across = Math.sqrt(1 - rise * rise)
      const normal = new T.Vector3(across * Math.cos(along), rise, across * Math.sin(along))
      const point = new T.Vector3(round(normal.x), round(normal.y), round(normal.z)).multiply(scale)
      normal.divide(scale).normalize()
      const stem = normal
        .clone()
        .add(new T.Vector3(rand() - 0.5, 0.76 + rand() * 0.34, rand() - 0.5))
        .normalize()
      const side = new T.Vector3(rand() - 0.5, rand() * 0.42, rand() - 0.5).cross(stem).normalize()
      if (side.clone().cross(stem).dot(normal) < 0) side.negate()
      const size = 0.208 + rand() * 0.132
      const index = dst.positions.length / 3
      const tile = Math.floor(rand() * 4)
      const light = normal.clone().addScaledVector(stem, 0.74).normalize()
      for (const [u, v] of [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 1],
      ]) {
        const pos = point
          .clone()
          .addScaledVector(stem, (v - 0.57) * size)
          .addScaledVector(side, (u - 0.5) * size)
        dst.positions.push(x + pos.x, Math.max(0.008, cy + pos.y), z + pos.z)
        dst.uvs.push(((tile % 2) + u) / 2, ((tile >> 1) + v) / 2)
        dst.normals.push(light.x, light.y, light.z)
      }
      dst.indices.push(index, index + 1, index + 2, index, index + 2, index + 3)
    }
  }
  for (const [x, z, w, d, h, tint] of [
    [-8.19, 35.58, 2.25, 1.41, 1.26, 1],
    [-5.24, 35.76, 2.92, 1.21, 0.86, 0],
    [-3.4, 35.65, 1.26, 1.25, 0.76, 0],
    [-1.625, 35.68, 1.59, 1.22, 0.67, 1],
    [-0.32, 35.84, 1.53, 1.33, 0.95, 0],
    [1.31, 35.77, 2.09, 1.05, 0.73, 1],
    [3.4, 35.79, 1.72, 1.23, 0.84, 0],
    [4.93, 35.67, 1.58, 1.14, 0.724, 1],
    [4.68, 36.94, 1.48, 1.43, 0.962, 1],
    [13.34, 35.675, 1.58, 1.166, 0.864, 1],
    [14.77, 35.78, 1.52, 1.41, 0.902, 0],
    [16.41, 35.77, 1.893, 1.285, 0.64, 1],
    [17.885, 35.83, 1.67, 1.409, 1.25, 1],
    [19.96, 35.883, 2.15, 1.425, 1.02, 0],
    [22.15, 35.78, 2.15, 1.39, 1.27, 1],
    [24.23, 35.78, 1.89, 1.411, 0.79, 0],
    [13.27, 37.1, 1.465, 1.409, 0.974, 1],
    [15.03, 37.07, 2.114, 1.11, 0.708, 0],
    [18.23, 37.328, 1.88, 1.036, 0.793, 1],
    [19.914, 37.219, 1.481, 1.272, 0.815, 1],
  ])
    shrub(x, z, w, d, h, tint)
  for (const x of [-31.24, -28.81, -22.96, -20.59, -16.22, -13.97, 26.39, 30.82, 33.02, 38.26, 40.86]) {
    shrub(x, 35.63 + rand() * 0.39, 1.67 + rand() * 0.53, 1.13, 0.71 + rand() * 0.63, x > 0 ? 1 : 0)
  }
  for (const [i, { positions, normals, uvs, indices }] of sprays.entries()) {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
    g.setAttribute('normal', new T.Float32BufferAttribute(normals, 3))
    g.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2))
    g.setIndex(indices)
    mesh(p, g, leaves[i], 0, 0, 0)
  }
}

export function forecourt(p, block) {
  hedges(p, block)
  for (const s of [-1, 1]) gardenBench(p, block, axis + s * 2.37, 37.455, -s)
  const ink = mat(0xffffff, 0.5, 0, { map: decals(), userData: { albedo: [0.52, 0.6, 0.47] } })
  basket(p, block)
  recycling(p, block, ink)
  irrigation(p, ink)
  parkingSign(p, block, ink, cells.reserved, 3.8)
  for (const [x, cell] of [
    [0.9, cells.left],
    [12.9, cells.right],
    [19.6, cells.left],
  ])
    parkingSign(p, block, ink, cell, x)
  wayfinding(p, block)
  history(p, block)
}
