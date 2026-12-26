import { gameWall } from './floor.js'
import * as T from 'three'
import { box, canvas, cylinder, easedBox, group, mat, mesh, plane, tex, wood } from './kit.js'
import { black, edge, matte, oak, rubber, steel, stud, white } from './fixtures.js'
import { font } from './font.js'
import { footprint } from './contact.js'

const half = Math.PI / 2
const signs = [-1, 1]
const red = mat(0xb72620, 0.49)
const walnut = wood(0x774237, 1.05, 0.44)
const poolTop = 0.764

function tableCard(p) {
  const art = canvas(384, 528, (c, w, h) => {
    c.fillStyle = '#f3eada'
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#254e41'
    c.fillRect(12, 12, w - 24, h - 24)
    c.fillStyle = '#f7efdc'
    c.font = font(70, 'bold')
    c.textAlign = 'center'
    c.fillText('Smitty', w / 2, 111)
    c.font = font(22)
    c.fillText('M c C O N N E L L   H A L L', w / 2, 152)
    c.fillStyle = '#c69a56'
    c.fillRect(42, 178, w - 84, 4)
    c.fillRect(42, 413, w - 84, 4)
    for (let row = 0; row < 3; row++)
      for (let col = 0; col <= row; col++) {
        const x = w / 2 + (col - row * 0.5) * 63,
          y = 247 + row * 54
        c.fillStyle = ['#edbf4b', '#9db9d1', '#ad5439', '#b097ae', '#e79647', '#dadfbc'][
          (row * (row + 1)) / 2 + col
        ]
        c.beginPath()
        c.arc(x, y, 30, 0, 2 * Math.PI)
        c.fill()
        c.fillStyle = '#fff8ea'
        c.beginPath()
        c.arc(x - 5, y - 5, 14, 0, 2 * Math.PI)
        c.fill()
        c.fillStyle = '#231d18'
        c.font = font(18, 'bold')
        c.fillText(String(1 + (row * (row + 1)) / 2 + col), x - 5, y + 2)
      }
    c.fillStyle = '#fff8ed'
    c.font = font(24)
    c.fillText('Billiards   /   Table tennis', w / 2, 473)
  })
  const print = mat(0xffffff, 0.45, 0, { map: art })
  const a = group(p, 0.648, 0.814, -0.668, half + 0.16)
  box(a, steel, 0, 0.004, 0, 0.189, 0.008, 0.063, 0.002)
  box(a, white, 0, 0.129, 0, 0.18, 0.244, 0.006)
  for (const s of signs) {
    plane(a, print, 0, 0.131, 0.0033 * s, 0.176, 0.236, s < 0 ? Math.PI : 0)
    box(a, steel, s * 0.09, 0.128, 0, 0.002, 0.241, 0.009)
  }
  footprint(a, 0, 0, 0, 0.189, 0.063, 0.003)
}

function billiards(p) {
  const map = canvas(1024, 768, (c) => {
    const colors = [
      '#fff7e4',
      '#f3b717',
      '#1450a4',
      '#b8241c',
      '#572669',
      '#db5416',
      '#086e49',
      '#742335',
      '#12111b',
    ]
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    for (let i = 0; i < 16; i++) {
      c.save()
      c.translate((i % 4) * 256, Math.floor(i / 4) * 192)
      c.fillStyle = '#fff5dc'
      c.fillRect(0, 0, 256, 192)
      c.fillStyle = colors[i > 8 ? i - 8 : i]
      const margin = i > 8 ? 55 : 0
      c.fillRect(0, margin, 256, 192 - 2 * margin)
      if (i)
        for (const x of [64, 192]) {
          c.fillStyle = '#fff6de'
          c.beginPath()
          c.ellipse(x, 96, 18.5, 27, 0, 0, Math.PI * 2)
          c.fill()
          c.fillStyle = '#171517'
          c.font = font(32, 'bold')
          c.fillText(i, x, 96, 26)
          if (i === 6 || i === 9) c.fillRect(x - 6, 110, 12, 2)
        }
      c.restore()
    }
  })
  const enamel = mat(0xffffff, 0.13, 0.035, { map, userData: { albedo: [0.34, 0.26, 0.22] } })
  const balls = [
    [-0.218, 0.659],
    [0.327, -0.71],
    [-0.201, -0.508],
    [0.12, 0.36],
    [-0.487, -0.18],
    [0.361, 0.671],
    [0.222, -0.317],
    [0.412, 0.073],
    [-0.091, -0.231],
    [0.17, -0.63],
    [-0.267, -0.603],
    [0.003, 0.869],
    [-0.321, 0.22],
    [0.015, -0.267],
    [-0.183, 0.286],
    [0.372, -0.432],
  ]
  for (const [i, [x, z]] of balls.entries()) {
    const g = new T.SphereGeometry(0.02857, 24, 16)
    const uv = g.attributes.uv
    for (let j = 0; j < uv.count; j++)
      uv.setXY(
        j,
        (0.004 + uv.getX(j) * 0.992 + (i % 4)) / 4,
        (0.004 + uv.getY(j) * 0.992 + 3 - Math.floor(i / 4)) / 4,
      )
    const ball = mesh(p, g, enamel, x, poolTop + 0.02855, z)
    ball.rotation.set(0.62 * Math.cos(i * 3.1), 0.35 + i * 1.9, 0.7 * Math.sin(3.17 * i + 0.1))
    footprint(p, x, poolTop, z, 0.016)
  }
}

function pocket(p, x, z, lining) {
  const sx = Math.sign(x),
    sz = Math.sign(z) || 1
  const edge = new T.Shape()
  const start = z ? 1.055 : -0.054,
    end = z ? 1.256 : 0.054
  const left = z ? 0.522 : 0.544
  edge.moveTo(left, start)
  edge.lineTo(0.68, start)
  edge.quadraticCurveTo(0.704, start, 0.704, start + 0.024)
  edge.lineTo(0.704, end - 0.026)
  edge.quadraticCurveTo(0.704, end, 0.678, end)
  edge.lineTo(left, end)
  if (z) {
    edge.lineTo(left, 1.168)
    edge.bezierCurveTo(0.569, 1.206, 0.626, 1.171, 0.626, 1.125)
    edge.quadraticCurveTo(0.624, 1.065, 0.537, 1.077)
  } else {
    edge.lineTo(0.576, 0.054)
    edge.bezierCurveTo(0.653, 0.055, 0.653, -0.055, 0.576, -0.054)
  }
  edge.closePath()
  const outline = new T.Shape(edge.getPoints(12).map(({ x, y }) => new T.Vector2(x * sx, -y * sz)))
  const lip = new T.ExtrudeGeometry(outline, {
    depth: 0.044,
    bevelThickness: 0.002,
    bevelSize: 0.002,
    bevelSegments: 2,
  })
  mesh(p, lip, lining, 0, 0.768, 0).rotation.x = -half
  cylinder(p, lining, x, 0.705, z, 0.075, 0.033, 24)
  const cup = new T.LatheGeometry([new T.Vector2(0.063, 0.772), new T.Vector2(0.061, 0.708)], 24)
  mesh(p, cup, lining, x, 0, z)
  mesh(p, new T.TorusGeometry(0.064, 0.007, 8, 24), lining, x, 0.764, z).rotation.x = half
}

function pool(p) {
  const cloth = mat(0x188250, 0.84, 0, {
    map: tex('weave.jpg', 2.7, 4.9),
    bumpMap: tex('paint.jpg', 2.6, 4.7, false),
    bumpScale: 0.0003,
  })
  const rim = mat(0xd5d3ce, 0.32, 0.63)
  const hole = mat(0x100e11, 0.88)
  const cabinet = mat(0x312124, 0.39, 0, { map: tex('oak.jpg', 1.2, 0.34) })
  const bed = new T.PlaneGeometry(1.216, 2.336, 89, 172)
  const { position } = bed.attributes
  const triangles = []
  const pockets = []
  for (const side of signs) {
    pockets.push([0.575 * side, 0])
    for (const end of signs) pockets.push([0.563 * side, 1.125 * end])
  }
  for (let i = 0; i < bed.index.count; i += 3) {
    const a = bed.index.getX(i),
      b = bed.index.getX(i + 1),
      c = bed.index.getX(i + 2)
    const x = (position.getX(a) + position.getX(b) + position.getX(c)) / 3
    const z = (position.getY(a) + position.getY(b) + position.getY(c)) / 3
    if (!pockets.some(([u, v]) => (u - x) ** 2 + (v - z) ** 2 < 0.063 ** 2)) triangles.push(a, b, c)
  }
  bed.setIndex(triangles)
  mesh(p, bed, cloth, 0, poolTop, 0).rotation.x = -half
  box(p, hole, 0, 0.697, 0, 1.3, 0.06, 2.39)
  box(p, cabinet, 0, 0.568, 0, 1.319, 0.112, 2.445)
  box(p, cabinet, 0, 0.446, 0, 0.914, 0.218, 1.992)
  for (const [x, z] of pockets) pocket(p, x, z, hole)
  for (const side of signs) {
    const x = side * 0.637
    mesh(p, easedBox(0.134, 0.202, 2.465, 0.01), cabinet, x, 0.666, 0)
    for (const y of [0.575, 0.749]) box(p, rim, side * 0.706, y, 0, 0.007, 0.008, 2.454)
    for (const end of signs) {
      const z = end * 0.555
      mesh(p, easedBox(0.119, 0.052, 1.023, 0.005), walnut, x + side * 0.009, 0.788, z)
      const cushion = mesh(p, easedBox(0.064, 0.044, 0.968, 0.006), cloth, side * 0.576, 0.786, z)
      const a = cushion.geometry.attributes.position
      for (let j = 0; j < a.count; j++) {
        const u = a.getX(j),
          v = a.getZ(j)
        a.setZ(j, v + Math.sign(v) * 0.37 * side * u)
      }
      cushion.geometry.computeVertexNormals()
      for (const m of [0.275, 0.55, 0.825])
        cylinder(p, white, side * 0.641, 0.8145, m * end, 0.006, 0.002, 12)
      const cap = group(p, 0.632 * side, 0, 1.19 * end)
      const outer = new T.Shape()
      outer.moveTo(-0.052, 0.083)
      outer.lineTo(-0.052, 0.073)
      outer.lineTo(0.014, 0.073)
      outer.quadraticCurveTo(0.075, 0.073, 0.075, 0.009)
      outer.lineTo(0.075, -0.052)
      outer.lineTo(0.086, -0.052)
      outer.lineTo(0.086, 0.009)
      outer.quadraticCurveTo(0.086, 0.083, 0.014, 0.083)
      outer.closePath()
      const shape = new T.Shape(outer.getPoints(14).map(({ x, y }) => new T.Vector2(x * side, -y * end)))
      const trim = new T.ExtrudeGeometry(shape, {
        depth: 0.224,
        bevelThickness: 0.003,
        bevelSize: 0.002,
        bevelSegments: 3,
      })
      mesh(cap, trim, rim, 0, 0.568, 0).rotation.x = -half
      for (const y of [0.593, 0.758]) stud(cap, matte, -0.023 * side, y, 0.085 * end, 0.005, 0.003, 16)
      const base = group(p, side * 0.41, 0, end * 0.79)
      cylinder(base, black, 0, 0.027, 0, 0.113, 0.054, 18)
      cylinder(base, steel, 0, 0.068, 0, 0.078, 0.035, 16)
      mesh(base, easedBox(0.237, 0.367, 0.28, 0.016), cabinet, 0, 0.263, 0)
      box(base, rubber, 0, 0.112, 0, 0.247, 0.054, 0.292)
      footprint(base, 0, 0, 0, 0.227)
    }
    const panel = group(p, 0, 0, side * 1.2, side === 1 ? 0 : Math.PI)
    mesh(panel, easedBox(1.282, 0.194, 0.136, 0.008), cabinet, 0, 0.667, 0)
    for (const y of [0.575, 0.749]) box(panel, rim, 0, y, 0.068, 1.204, 0.009, 0.008)
    mesh(panel, easedBox(1.045, 0.052, 0.119, 0.006), walnut, 0, 0.788, 0.01)
    mesh(panel, easedBox(0.965, 0.044, 0.066, 0.008), cloth, 0, 0.786, -0.069)
    for (const f of [-1, 0, 1]) cylinder(panel, white, 0.273 * f, 0.8145, 0, 0.006, 0.002, 12)
    mesh(panel, easedBox(0.495, 0.072, 0.019, 0.007), black, 0, 0.64, 0.072)
    mesh(panel, easedBox(0.513, 0.029, 0.052, 0.006), rubber, 0, 0.62, 0.092)
    for (let k = -2; k <= 2; k++) stud(panel, matte, k * 0.078, 0.645, 0.081, 0.013, 0.014, 12)
    box(p, black, side * 0.68, 0.775, 0, 0.047, 0.063, 0.13, 0.008)
    box(p, rim, side * 0.706, 0.667, 0, 0.012, 0.17, 0.105, 0.005)
  }
  billiards(p)
  tableCard(p)
}

function cueRack(p) {
  const maple = wood(0xe3b474, 0.6, 0.94)
  for (const x of [-0.348, 0.348]) box(p, walnut, x, 1.01, 0, 0.051, 1.341, 0.065)
  for (const y of [0.357, 1.655]) {
    box(p, walnut, 0, y, 0.021, 0.8, 0.077, 0.124)
    box(p, edge, 0, y, 0.081, 0.813, 0.016, 0.013)
    for (const s of signs) stud(p, steel, 0.346 * s, y, 0.094, 0.006, 0.005, 12)
  }
  for (let j = -2; j <= 2; j++) {
    const x = j * 0.126
    const cue = group(p, x, 0.39, 0.066)
    mesh(cue, new T.CylinderGeometry(0.006, 0.016, 1.452, 12), maple, 0, 0.726, 0)
    cylinder(cue, j % 2 ? walnut : black, 0, 0.23, 0, 0.016, 0.443, 12)
    for (const y of [0.054, 0.349, 0.422]) cylinder(cue, white, 0, y, 0, 0.0165, 0.005, 12)
    cylinder(cue, rubber, 0, 0.012, 0, 0.0175, 0.022, 12)
    cylinder(cue, white, 0, 1.447, 0, 0.0065, 0.031, 12)
    cylinder(cue, black, 0, 1.466, 0, 0.0067, 0.009, 10)
    box(p, rubber, x, 1.643, 0.096, 0.04, 0.026, 0.023)
  }
  const rack = group(p, 0.74, 1.32, 0.029)
  for (let j = 0; j < 3; j++) {
    const part = group(rack, 0, 0, 0)
    part.rotation.z = (Math.PI * 2 * j) / 3
    box(part, walnut, 0, -0.096, 0, 0.337, 0.017, 0.038)
  }
  stud(rack, steel, 0, 0.169, -0.027, 0.009, 0.106, 16)
  stud(rack, steel, 0, 0.169, 0.024, 0.015, 0.006, 20)
}

function bat(p, x, z, angle, face) {
  const a = group(p, x, 0.768, z, angle)
  const blade = new T.Shape()
  blade.moveTo(-0.019, -0.097)
  blade.bezierCurveTo(-0.022, -0.061, -0.08, -0.065, -0.076, 0.011)
  blade.bezierCurveTo(-0.072, 0.117, 0.072, 0.117, 0.076, 0.011)
  blade.bezierCurveTo(0.08, -0.065, 0.022, -0.061, 0.019, -0.097)
  blade.lineTo(-0.019, -0.097)
  const shape = new T.ExtrudeGeometry(blade, {
    depth: 0.004,
    bevelThickness: 0.00048,
    bevelSize: 0.0004,
    bevelSegments: 2,
  })
  for (const [i, m] of [face === red ? rubber : red, oak, face].entries())
    mesh(a, shape, m, 0, -0.007 + 0.005 * i, 0).rotation.x = -half
  const grip = easedBox(0.033, 0.025, 0.117, 0.008, 0.013)
  const { position } = grip.attributes
  for (let i = 0; i < position.count; i++) {
    const t = position.getZ(i) / 0.0585
    position.setX(i, position.getX(i) * (0.841 + 0.215 * t * t))
  }
  grip.computeVertexNormals()
  mesh(a, grip, edge, 0, 0.005, 0.122)
  box(a, oak, 0, 0.017, 0.123, 0.009, 0.001, 0.1, 0.0004)
  for (const s of signs) box(a, walnut, 0.006 * s, 0.017, 0.123, 0.0012, 0.001, 0.1)
  stud(a, walnut, 0, 0.006, 0.181, 0.007, 0.0016, 20)
  stud(a, oak, 0, 0.006, 0.182, 0.005, 0.0016, 20)
  footprint(a, 0, -0.008, 0, 0.139, 0.143, 0.028)
}

function pingPong(p) {
  const blue = mat(0x45669a, 0.205, 0.083, {
    bumpMap: tex('paint.jpg', 2, 3, false),
    bumpScale: 0.00015,
    userData: { finish: 'tableTennis' },
  })
  const frame = mat(0x263348, 0.4, 0.32)
  for (const side of signs) {
    const part = group(p, 0, 0, 0, side > 0 ? 0 : Math.PI)
    mesh(part, easedBox(1.525, 0.027, 1.368, 0.002), blue, 0, 0.7465, 0.685)
    box(part, white, 0, 0.7606, 1.358, 1.522, 0.0015, 0.019)
    box(part, white, 0, 0.7606, 0.679, 0.003, 0.0015, 1.356)
    for (const end of signs) {
      box(part, white, end * 0.751, 0.7606, 0.68, 0.018, 0.0015, 1.36)
      box(part, frame, end * 0.729, 0.702, 0.693, 0.035, 0.06, 1.329)
      box(part, steel, end * 0.75, 0.719, 0.693, 0.008, 0.008, 1.324)
      const leg = group(part, end * 0.64, 0, 1.096)
      box(leg, frame, 0, 0.382, 0, 0.038, 0.677, 0.038)
      cylinder(leg, rubber, 0, 0.033, 0, 0.032, 0.066, 10)
      footprint(leg, 0, 0, 0, 0.064)
      box(leg, black, 0, 0.476, -0.216, 0.014, 0.598, 0.018).rotation.x = -0.81
      box(leg, steel, 0, 0.275, -0.033, 0.044, 0.052, 0.047)
      box(leg, frame, 0, 0.421, -0.847, 0.043, 0.587, 0.039)
      const caster = group(leg, 0, 0.057, -0.847)
      cylinder(caster, steel, 0, 0.061, 0, 0.017, 0.065, 12)
      cylinder(caster, rubber, 0, 0, 0, 0.054, 0.035, 16).rotation.z = half
      cylinder(caster, matte, 0, 0, 0, 0.029, 0.048, 12).rotation.z = half
      box(caster, matte, 0, 0.048, 0, 0.061, 0.023, 0.05)
      footprint(caster, 0, -0.057, 0, 0.053, 0.072, 0.022)
    }
    box(part, frame, 0, 0.702, 1.334, 1.481, 0.06, 0.038)
    box(part, frame, 0, 0.274, 1.097, 1.282, 0.029, 0.028)
    box(part, frame, 0, 0.196, 0.249, 1.28, 0.038, 0.039)
    box(part, frame, 0, 0.58, 0.25, 1.28, 0.027, 0.028)
    const post = group(part, 0.816, 0, 0)
    box(post, red, 0, 0.709, 0, 0.127, 0.078, 0.046, 0.005)
    cylinder(post, black, 0.019, 0.819, 0, 0.012, 0.212, 14)
    cylinder(post, steel, -0.062, 0.664, 0, 0.008, 0.109, 10)
    cylinder(post, black, -0.062, 0.61, 0, 0.022, 0.027, 12)
    box(post, black, -0.042, 0.645, 0, 0.088, 0.014, 0.034)
    box(post, white, 0.002, 0.709, 0.024, 0.055, 0.009, 0.002)
    stud(post, white, -0.04, 0.709, 0.024, 0.007, 0.003, 12)
  }
  const net = canvas(32, 32, (c) => {
    c.fillStyle = '#18212b'
    c.fillRect(0, 0, 32, 4)
    c.fillRect(0, 0, 4, 32)
  })
  net.wrapS = net.wrapT = T.RepeatWrapping
  net.repeat.set(164, 15)
  const thread = mat(0xffffff, 0.8, 0, { map: net, side: T.DoubleSide, alphaTest: 0.28 })
  plane(p, thread, 0, 0.836, 0, 1.66, 0.148)
  box(p, white, 0, 0.909, 0, 1.674, 0.012, 0.005)
  box(p, black, 0, 0.767, 0, 1.658, 0.004, 0.003)
  bat(p, -0.284, -1.006, 2.48, red)
  bat(p, 0.341, 1.071, -0.5, rubber)
  for (const [x, z] of [
    [-0.148, -0.945],
    [0.298, 0.897],
    [0.171, 0.962],
  ]) {
    mesh(p, new T.SphereGeometry(0.02, 16, 12), white, x, 0.78, z)
    footprint(p, x, 0.76, z, 0.015)
  }
}

function tote(p) {
  const plastic = mat(0xdfe5f1, 0.38, 0, {
    transparent: true,
    opacity: 0.35,
    depthWrite: false,
    side: T.DoubleSide,
  })
  const trim = mat(0xdde0ec, 0.29, 0, { transparent: true, opacity: 0.83 })
  const shell = easedBox(0.428, 0.254, 0.315, 0.016)
  const { position } = shell.attributes
  for (let i = 0; i < position.count; i++) {
    const taper = 0.946 + 0.4 * position.getY(i)
    position.setX(i, position.getX(i) * taper)
    position.setZ(i, position.getZ(i) * taper)
  }
  shell.computeVertexNormals()
  mesh(p, shell, plastic, 0, 0.129, 0)
  footprint(p, 0, 0, 0, 0.38, 0.285, 0.022)
  mesh(p, easedBox(0.431, 0.007, 0.32, 0.003), plastic, 0, 0.256, 0)
  for (const s of signs) {
    mesh(p, easedBox(0.449, 0.024, 0.014, 0.004), trim, 0, 0.252, 0.162 * s)
    mesh(p, easedBox(0.016, 0.024, 0.312, 0.004), trim, 0.217 * s, 0.252, 0)
    box(p, trim, 0.222 * s, 0.226, 0, 0.013, 0.043, 0.168, 0.006)
    box(p, white, 0.226 * s, 0.213, 0, 0.011, 0.012, 0.125, 0.004)
    box(p, plastic, 0.157 * s, 0.259, 0, 0.012, 0.009, 0.251, 0.004)
    mesh(p, easedBox(0.369, 0.009, 0.005, 0.002), trim, 0, 0.011, 0.14 * s)
  }
  const label = group(p, -0.092, 0.034, 0.144)
  label.rotation.x = 0.063
  box(label, white, 0, 0, 0, 0.072, 0.032, 0.001)
  for (let i = 0; i < 17; i++)
    box(label, matte, 0.0032 * (i - 8), 0, 0.0007, i % 3 ? 0.001 : 0.002, 0.017, 0.0003)
}

export function games(p, block) {
  pool(group(p, 1.08, 0, 31.32))
  block(1.08, 31.32, 1.427, 2.547)
  const bin = group(p, 2.312, 0, 28.965, half + 0.147)
  tote(bin)
  block(bin.position.x, bin.position.z, 0.381, 0.47)
  pingPong(group(p, -1.244, 0, 31.32))
  block(-1.244, 31.32, 1.525, 2.74)
  for (const s of signs) block(-1.244 + 0.826 * s, 31.32, 0.138, 0.055)
  cueRack(group(p, 0.98, 0, gameWall + 0.05))
  block(1.07, gameWall + 0.081, 1.54, 0.175, true)
}
