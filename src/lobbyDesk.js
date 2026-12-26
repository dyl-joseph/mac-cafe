import * as T from 'three'
import { box, canvas, cylinder, easedBox, group, mat, mesh, plane, tex, wood } from './kit.js'
import { black, bronze, matte, porcelain, rubber, steel, stud, tube, white } from './fixtures.js'
import { font } from './font.js'
import { footprint } from './contact.js'
import { desktop, gamesRack, parcels } from './lobbyPost.js'
import {
  halfTurn,
  quarter,
  timber,
  birch,
  glass,
  ochre,
  jamb,
  paper,
  graphic,
  plaque,
  navy,
  door,
  plinth,
} from './lobbyFixtures.js'

const casework = wood(0xf5b46c).clone()
const inset = wood(0xedac61).clone()
for (const m of [casework, inset]) {
  m.roughness = 0.315
  m.userData.finish = 'lacquer'
}
const kick = mat(0x24201d, 0.52)
const boxwood = wood(0xc5834a)
const height = 1.143

function granite() {
  const stone = canvas(1536, 768, (c, w, h) => {
    let seed = 11324
    const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
    c.fillStyle = '#aa9270'
    c.fillRect(0, 0, w, h)
    for (const r of [23, 9.2, 4.35, 2.16, 1.2]) {
      const count = 421000 / (r * r)
      c.globalAlpha = Math.min(0.95, 1.54 / r ** 0.6)
      const tint = [
        '#776149',
        '#855d38',
        '#332b25',
        '#39312c',
        '#574031',
        '#5f4834',
        '#998671',
        '#ebd8ba',
        '#f0e4d2',
        '#ccb492',
        '#ddc9a9',
        '#c3ac8b',
        '#b59975',
      ]
      for (let i = 0; i < count; i++) {
        const x = rand() * w,
          y = rand() * h,
          s = (0.32 + rand()) * r
        c.fillStyle = tint[Math.floor(rand() * tint.length)]
        if (r < 3) {
          c.fillRect(x, y, s * 1.18, s * (rand() + 0.3))
          continue
        }
        c.beginPath()
        c.moveTo(x - s * 0.1, y + s * 0.17)
        c.lineTo(x + s * 0.86, y - s * 0.42 * rand())
        c.lineTo(x + s * (0.94 + rand() * 0.42), y + s * 0.65)
        c.lineTo(x + s * 0.38, y + s * (0.67 + 0.55 * rand()))
        c.lineTo(x - s * 0.27, y + s * rand())
        c.fill()
      }
    }
  })
  stone.wrapS = stone.wrapT = T.RepeatWrapping
  stone.repeat.set(1.5, 3)
  const top = mat(0xe4e1dd, 0.115, 0.045, { map: stone, bumpMap: stone, bumpScale: 0.00006 })
  top.userData.albedo = [0.292, 0.198, 0.147]
  top.userData.probe = 'counter'
  return top
}

function counter(p, block) {
  const top = granite()
  const corner = [11.24, 22.26],
    radius = 0.44
  const side = 3.106,
    front = 4.2
  const path = []
  for (let i = 0; i < 45; i++)
    path.push([corner[0] - radius, corner[1] - side * (1 - i / 45), -1, 0, (i * side) / 45])
  const bend = radius * quarter
  for (let i = 0; i < 24; i++) {
    const t = (i / 24) * quarter,
      u = -Math.cos(t),
      v = Math.sin(t)
    path.push([corner[0] + u * radius, corner[1] + v * radius, u, v, side + (i / 24) * bend])
  }
  for (let i = 0; i <= 65; i++)
    path.push([corner[0] + (i * front) / 65, corner[1] + radius, 0, 1, side + bend + (i * front) / 65])

  function band(m, points, vertical = false) {
    const xyz = [],
      uv = [],
      idx = []
    const count = path.length
    let offset = 0
    for (const [i, [y, d]] of points.entries()) {
      if (i) offset += Math.hypot(y - points[i - 1][0], d - points[i - 1][1])
      let k = 0
      for (const [x, z, dx, dz, s] of path) {
        xyz.push(x + d * dx, y, z + d * dz)
        if (m === top) uv.push(x + dx * d + 0.3 * y, z + dz * d + 0.5 * y)
        else if (vertical) uv.push(0.43 * y, 0.67 * s)
        else uv.push(0.47 * s, 0.95 * offset)
        if (i > 0 && k > 0) {
          const a = i * count + k
          idx.push(a - count - 1, a - count, a, a, a - 1, a - count - 1)
        }
        k++
      }
    }
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    g.setIndex(idx)
    g.computeVertexNormals()
    mesh(p, g, m, 0, 0, 0)
  }

  band(kick, [
    [0.002, -0.052],
    [0.115, -0.052],
  ])
  band(casework, [
    [0.093, -0.064],
    [0.093, -0.004],
    [0.098, 0],
    [0.164, 0],
    [0.17, -0.007],
    [0.17, -0.026],
  ])
  band(
    inset,
    Array.from({ length: 13 }, (_, i) => [0.154 + i * 0.074, -0.017]),
    true,
  )
  band(casework, [
    [1.01, -0.026],
    [1.01, -0.007],
    [1.016, 0],
    [1.089, 0],
    [1.097, -0.008],
    [1.097, -0.115],
  ])
  band(top, [
    [1.099, -0.356],
    [1.099, 0.025],
    [1.1, 0.031],
    [1.106, 0.038],
    [1.113, 0.041],
    [1.129, 0.041],
    [1.137, 0.037],
    [1.142, 0.031],
    [height, 0.025],
    [height, -0.024],
    [height, -0.118],
    [height, -0.219],
    [height, -0.315],
    [height, -0.352],
    [1.141, -0.359],
    [1.135, -0.364],
    [1.105, -0.364],
    [1.1, -0.36],
    [1.099, -0.356],
  ])
  for (const [a, w, n] of [
    [group(p, 10.8, 0, 19.154, -quarter), side, 5],
    [group(p, 11.24, 0, 22.7), front, 7],
  ]) {
    for (let i = 0; i <= n; i++) timber(a, casework, (i * w) / n, 0.589, -0.035, 0.078, 0.855, 0.073, 0.004)
    timber(a, birch, w * 0.5, 0.59, -0.093, w, 1.018, 0.124)
    timber(a, boxwood, w * 0.5, 0.759, -0.489, w, 0.043, 0.683, 0.005)
    for (const t of [0.11, 0.76]) {
      timber(a, inset, w * t, 0.369, -0.478, 0.046, 0.739, 0.701)
      box(a, black, w * t, 0.036, -0.464, 0.069, 0.072, 0.582)
    }
    for (let i = 0; i < n; i++) {
      const col = group(a, ((i + 0.5) * w) / n, 0, 0)
      for (const s of [-1, 1]) {
        box(col, boxwood, s * ((w / n) * 0.5 - 0.042), 0.594, -0.01, 0.01, 0.849, 0.012).rotation.y = s * 0.45
        box(col, inset, 0, 0.59 + s * 0.422, -0.014, w / n - 0.079, 0.01, 0.017).rotation.x = -s * 0.37
      }
    }
  }
  band(boxwood, [
    [2.566, -0.294],
    [2.566, -0.008],
    [2.574, 0],
    [2.956, 0],
    [2.98, -0.007],
    [2.98, -0.292],
    [2.566, -0.294],
  ])
  band(casework, [
    [2.564, -0.284],
    [2.564, 0.008],
    [2.57, 0.021],
    [2.61, 0.021],
    [2.617, 0.014],
    [2.617, -0.012],
  ])
  band(casework, [
    [2.925, -0.004],
    [2.932, 0.021],
    [2.969, 0.021],
    [2.978, 0.011],
    [2.978, -0.023],
  ])
  box(p, top, 11.014, 1.12, 19.151, 0.408, 0.04, 0.008)
  box(p, casework, 11.022, 0.592, 19.155, 0.398, 1.012, 0.046)
  box(p, casework, 11.345, 0.757, 22.185, 0.559, 0.044, 0.679)
  footprint(p, 10.92, 0, 20.684, 0.114, 3.07, 0.016)
  footprint(p, 13.34, 0, 22.596, 4.179, 0.097, 0.016)
  block(13.35, 20.923, 5.1, 3.554, true)
  block(13.6, 18.773, 4.6, 0.746, true)
}

function valance(p) {
  timber(p, boxwood, 10.945, 2.77, 18.78, 0.292, 0.412, 0.763)
  timber(p, casework, 10.947, 2.59, 18.78, 0.329, 0.05, 0.75)
  timber(p, casework, 10.947, 2.947, 18.78, 0.329, 0.05, 0.75)
  for (const [a, w, n] of [
    [group(p, 10.8, 2.77, 20.708, -quarter), 3.106, 5],
    [group(p, 13.34, 2.77, 22.7), 4.2, 7],
  ]) {
    for (let i = 0; i < n; i++) {
      timber(a, inset, ((i + 0.5) * w) / n - w / 2, 0, 0.012, w / n - 0.079, 0.274, 0.009, 0.002)
      timber(a, casework, (i * w) / n - w / 2 + 0.016, 0, 0.011, 0.073, 0.31, 0.028)
    }
  }
}

function clock(p) {
  stud(p, black, 0, 0, 0.028, 0.196, 0.053, 48)
  stud(p, steel, 0, 0, 0.05, 0.188, 0.028, 48)
  const dial = canvas(384, 384, (c) => {
    c.fillStyle = '#f9f6e8'
    c.fillRect(0, 0, 384, 384)
    c.translate(192, 192)
    c.fillStyle = '#252325'
    c.font = font(32, 'bold')
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    for (let i = 1; i <= 60; i++) {
      const t = (i * Math.PI) / 30
      c.save()
      c.rotate(t)
      c.fillRect(-1, -186, i % 5 === 0 ? 3.8 : 1.9, i % 5 === 0 ? 13 : 8)
      c.restore()
      if (i % 5 === 0) c.fillText(i / 5, 144 * Math.sin(t), 144 * -Math.cos(t))
    }
    for (const [t, w, h] of [
      [3.49, 9, 97],
      [4.19, 6, 139],
      [0.81, 2, 163],
    ]) {
      c.save()
      c.rotate(t)
      if (w === 2) c.fillStyle = '#b31f19'
      c.fillRect(-w / 2, -h, w, h + 16)
      c.restore()
    }
  })
  mesh(p, new T.CircleGeometry(0.179, 40), mat(0xffffff, 0.42, 0, { map: dial }), 0, 0, 0.065)
  stud(p, steel, 0, 0, 0.068, 0.006, 0.006, 12)
}

function caseworkWall(p) {
  const a = group(p, 15.44, 0, 19.634, -quarter)
  a.scale.x = 0.868
  box(p, ochre, 15.672, 1.49, 19.621, 0.464, 2.98, 2.44)
  timber(a, casework, 0, 0.492, 0.284, 2.822, 0.864, 0.483)
  box(a, plinth, 0, 0.041, 0.278, 2.814, 0.083, 0.466)
  timber(a, birch, 0, 0.961, 0.306, 2.883, 0.067, 0.61, 0.01)
  parcels(a)
  for (let i = 0; i < 7; i++) {
    const x = (i - 3) * 0.4
    timber(a, birch, x, 0.407, 0.548, 0.385, 0.644, 0.048, 0.004)
    timber(a, birch, x, 0.828, 0.548, 0.385, 0.157, 0.048, 0.003)
    for (const y of [0.84, 0.653]) {
      const c = x + (y < 0.7 ? 0.109 : 0)
      box(a, matte, c, y, 0.595, 0.099, 0.01, 0.011)
      for (const s of [-1, 1]) box(a, steel, c + 0.044 * s, y, 0.586, 0.009, 0.011, 0.023)
    }
    box(a, navy, x, 0.783, 0.574, 0.172, 0.037, 0.003)
  }
  const window = group(a, -0.228, 1.825, 0.067)
  box(window, plinth, 0, 0, 0, 2.092, 1.442, 0.063)
  for (const x of [-0.698, 0, 0.698]) {
    for (let i = 0; i < 44; i++) {
      const blade = box(window, matte, x, 0.029 * i - 0.617, 0.045, 0.648, 0.027, 0.006)
      blade.rotation.x = -0.36
    }
    plane(window, glass, x, 0, 0.058, 0.644, 1.33)
    for (const s of [-1, 1]) {
      box(window, plinth, x + s * 0.235, 0, 0.053, 0.003, 1.334, 0.003)
      if (s === 1 || x === -0.698) timber(window, boxwood, x + 0.349 * s, 0, 0.061, 0.049, 1.417, 0.067)
    }
  }
  for (const s of [-1, 1]) timber(window, boxwood, 0, s * 0.691, 0.076, 2.168, 0.064, 0.093)
  const damask = canvas(192, 192, (c, w, h) => {
    c.fillStyle = '#b07e56'
    c.fillRect(0, 0, w, h)
    c.lineWidth = 4
    c.strokeStyle = '#784632'
    for (const x of [0, 96, 192])
      for (const y of [0, 96, 192]) {
        c.save()
        c.translate(x, y)
        for (let j = 0; j < 6; j++) {
          c.rotate(Math.PI / 3)
          c.beginPath()
          c.moveTo(0, 0)
          c.bezierCurveTo(0, -10, 29, -36, 0, -49)
          c.bezierCurveTo(-19, -46, -19, -17, 0, -26)
          c.stroke()
        }
        c.restore()
      }
  })
  damask.wrapT = damask.wrapS = T.RepeatWrapping
  damask.repeat.set(7.1, 0.92)
  const fabric = mat(0xf4dfc7, 0.82, 0, {
    map: damask,
    bumpMap: tex('weave.jpg', 4, 0.43, false),
    bumpScale: 0.0007,
  })
  box(window, fabric, 0, 0.686, 0.137, 2.252, 0.301, 0.236)
  timber(window, boxwood, 0, 0.532, 0.134, 2.271, 0.018, 0.268)
  const back = group(p, 13.01, 0, 18.4)
  clock(group(back, -0.208, 2.135, 0.012))
  graphic(back, 'schedule', 0.807, 1.586, 0.05, 0.587, 0.837, 357, (c, w, h) => {
    c.fillStyle = '#f1f3e6'
    c.fillRect(-4, -4, w + 8, h + 8)
    c.fillStyle = '#20664f'
    c.fillRect(9, 9, w - 18, 62)
    c.fillRect(9, h - 53, w - 18, 44)
    c.fillStyle = '#e9f1dc'
    c.font = font(30, 'bold')
    c.textAlign = 'center'
    c.fillText('HALL CALENDAR', w / 2, 53, w - 40)
    c.font = font(16, 'bold')
    c.fillText('M c C O N N E L L    H A L L', w / 2, h - 24, w - 30)
    for (let j = 0; j < 5; j++)
      for (let i = 0; i < 7; i++) {
        const x = 9 + i * 48,
          y = 88 + j * 71
        c.strokeStyle = '#404242'
        c.strokeRect(x, y, 48, 71)
        c.fillStyle = '#484742'
        c.font = font(11)
        const d = i + 7 * j - 1
        if (d > 0 && d <= 31) c.fillText(d, x + 8, y + 13)
        if (d === 14 || d === 22 || d === 6 || d === 11 || d === 18) {
          c.fillStyle = d % 2 ? '#669585' : '#d08972'
          c.fillRect(x + 4, y + 28, 39, 13)
        }
      }
  })
  box(back, white, 0.807, 1.586, 0.027, 0.602, 0.859, 0.041)
  mesh(back, easedBox(0.291, 0.344, 0.142, 0.018), black, 1.354, 1.725, 0.071)
  box(back, plinth, 1.354, 1.629, 0.146, 0.213, 0.048, 0.013)
  box(back, paper, 1.354, 1.549, 0.143, 0.14, 0.116, 0.002).rotation.x = -0.05
  cylinder(back, white, 0.411, 2.27, 0.03, 0.012, 1.404, 9)
  const staff = group(p, 15.9, 0, 21.386, -quarter)
  door(staff, 0.907, 2.136, jamb)
  plaque(staff, 'STAFF', 0, 1.559, 0.058, 0.248, 0.064)
  box(p, ochre, 15.672, 1.49, 22.313, 0.464, 2.98, 0.782)
  const unit = group(p, 15.44, 1.89, 22.35, -quarter)
  box(unit, steel, -0.218, 0, 0.005, 0.066, 0.109, 0.012, 0.003)
  stud(unit, black, -0.219, 0, 0.012, 0.015, 0.007, 14)
  box(unit, black, 0, 0, 0.032, 0.278, 0.105, 0.064, 0.012)
  for (let i = 0; i < 11; i++) box(unit, matte, 0.013 + i * 0.01, 0, 0.064, 0.004, 0.071, 0.003)
  stud(unit, steel, -0.084, 0, 0.067, 0.026, 0.007, 24)
  stud(unit, black, -0.084, 0, 0.072, 0.019, 0.005, 24)
  plaque(group(a, 1.111, 1.542, 0.006), 'RECEPTION', 0, 0, 0, 0.325, 0.129, '#203142')
}

export function frontDesk(p, block) {
  counter(p, block)
  valance(p)
  caseworkWall(p)
  stations(p)
}

const nylon = mat(0x3a3c3c, 0.61)
const chenille = mat(0x3e4652, 0.87, 0, {
  map: tex('weave.jpg', 1, 1),
  bumpMap: tex('weave.jpg', 1, 1, false),
  bumpScale: 0.00057,
})
chenille.userData.finish = 'fabric'

const meshBack = mat(0x303238, 0.72, 0, {
  map: canvas(64, 64, (c) => {
    c.fillStyle = '#fff'
    for (let i = 0; i < 64; i += 16) {
      c.fillRect(i, 0, 6, 64)
      c.fillRect(0, i, 64, 5)
    }
  }),
  side: T.DoubleSide,
  alphaTest: 0.42,
})
meshBack.map.wrapS = meshBack.map.wrapT = T.RepeatWrapping
meshBack.map.repeat.set(24, 26)

function taskChair(p, x, z, yaw) {
  const a = group(p, x, 0, z, yaw)
  for (let i = 0; i < 5; i++) {
    const leg = group(a, 0, 0, 0, i * Math.PI * 0.4)
    box(leg, nylon, 0, 0.112, 0.139, 0.041, 0.034, 0.279).rotation.x = 0.25
    cylinder(leg, steel, 0, 0.07, 0.266, 0.009, 0.041, 9)
    for (const side of [-1, 1]) {
      cylinder(leg, rubber, side * 0.011, 0.035, 0.272, 0.035, 0.018, 12).rotation.z = quarter
      cylinder(leg, nylon, side * 0.02, 0.035, 0.272, 0.023, 0.004, 10).rotation.z = quarter
    }
    footprint(leg, 0, 0, 0.272, 0.042, 0.034, 0.012)
  }
  cylinder(a, rubber, 0, 0.187, 0, 0.048, 0.145)
  cylinder(a, steel, 0, 0.304, 0, 0.03, 0.125)
  mesh(a, easedBox(0.369, 0.068, 0.447, 0.027), nylon, 0, 0.385, 0)
  mesh(a, easedBox(0.489, 0.097, 0.469, 0.044), chenille, 0, 0.449, 0)
  const back = group(a, 0, 0.764, -0.246)
  back.rotation.x = -0.146
  function rest(u, v) {
    const x = u * (0.227 + 0.012 * Math.sin(3.1 * v) - 0.044 * Math.pow(v, 10) - 0.033 * Math.pow(1 - v, 8))
    const y = 0.5 * v - 0.25 - 0.029 * u * u * (2 * v - 1)
    return [x, y, 1.23 * x * x - 0.31 * y * y + 0.022 * Math.cos(12 * y + 0.82)]
  }
  const fabric = new T.PlaneGeometry(1, 1, 18, 20)
  const { position, uv } = fabric.attributes
  for (let i = 0; i < position.count; i++) position.setXYZ(i, ...rest(2 * uv.getX(i) - 1, uv.getY(i)))
  fabric.computeVertexNormals()
  mesh(back, fabric, meshBack, 0, 0, 0)
  const edge = []
  for (const s of [1, -1]) {
    for (let i = 0; i < 14; i++) edge.push(rest(s, s === 1 ? i / 14 : 1 - i / 14))
    for (let i = 0; i < 10; i++) edge.push(rest(s * (1 - i / 5), s === 1 ? 1 : 0))
  }
  tube(back, nylon, [...edge, edge[0]], 0.014, 10)
  for (const s of [-1, 1])
    tube(
      back,
      nylon,
      [[0, -0.38, 0.034], [s * 0.022, -0.234, -0.056], [s * 0.137, -0.108, -0.047], rest(s, 0.55)],
      0.016,
      10,
    )
  box(back, nylon, 0, -0.164, -0.048, 0.095, 0.06, 0.062, 0.018)
  for (const side of [-1, 1]) {
    tube(
      a,
      nylon,
      [
        [side * 0.18, 0.38, 0],
        [side * 0.273, 0.399, 0],
        [side * 0.278, 0.486, 0],
        [side * 0.278, 0.611, 0],
      ],
      0.014,
    )
    box(a, nylon, side * 0.278, 0.63, 0, 0.065, 0.042, 0.267, 0.018)
  }
}

const display = desktop()
function terminal(a) {
  const base = 0.781
  cylinder(a, nylon, 0, base + 0.013, 0, 0.121, 0.022, 24)
  mesh(a, easedBox(0.052, 0.289, 0.047, 0.006), nylon, 0, base + 0.158, 0)
  box(a, matte, 0, base + 0.151, -0.025, 0.039, 0.229, 0.01)
  const head = group(a, 0, base + 0.371, 0.04)
  head.rotation.x = -0.084
  mesh(head, easedBox(0.513, 0.326, 0.037, 0.009), nylon, 0, 0, 0)
  mesh(head, easedBox(0.361, 0.212, 0.035, 0.016), black, 0, -0.01, -0.025)
  box(head, matte, 0, -0.055, -0.047, 0.094, 0.193, 0.015)
  for (const s of [-1, 1]) {
    for (let i = 0; i < 17; i++)
      box(head, nylon, (0.066 + 0.0058 * i) * s, 0.068, -0.043, 0.0028, 0.032, 0.003)
    for (const y of [-0.084, 0.072]) stud(head, matte, s * 0.152, y, -0.043, 0.003, 0.002)
  }
  box(head, nylon, 0, -0.101, -0.06, 0.079, 0.25, 0.031, 0.005)
  box(head, kick, 0, 0.008, 0.019, 0.483, 0.283, 0.004)
  plane(head, display, 0, 0.007, 0.023, 0.478, 0.275)
  stud(head, white, 0.224, -0.148, 0.023, 0.0018, 0.002, 8)
  for (let i = 0; i < 3; i++)
    tube(
      a,
      rubber,
      [
        [0.114 + 0.006 * i, base + 0.271, -0.007],
        [0.118 + 0.007 * i, base + 0.201, -0.066],
        [0.079 + 0.006 * i, base + 0.031, -0.075],
        [0.082, base + 0.021, -0.101],
        [0.078, base + 0.006, -0.14],
      ],
      0.003,
      6,
    )
  mesh(a, easedBox(0.385, 0.019, 0.143, 0.005), black, 0, base + 0.009, 0.226)
  const keys = graphic(a, 'keys', 0, base + 0.02, 0.226, 0.379, 0.137, 309, (c, w, h) => {
    c.fillStyle = '#121315'
    c.fillRect(-4, -4, w + 8, h + 8)
    for (let j = 0; j < 6; j++)
      for (let i = 0; i < 18; i++) {
        const x = 4 + i * 16.85,
          y = 6 + j * 16.65
        c.fillStyle = '#454544'
        c.fillRect(x, y, 14, 14)
        c.fillStyle = '#bfbcad'
        c.fillRect(x + 2, y + 3, 4, 2)
      }
    c.fillStyle = '#404240'
    c.fillRect(61, 89, 92, 14)
  })
  keys.rotation.x = -quarter
  mesh(a, new T.SphereGeometry(1, 12, 8), black, 0.251, base + 0.018, 0.213).scale.set(0.032, 0.022, 0.049)
  tube(
    a,
    black,
    [
      [0.251, base + 0.013, 0.171],
      [0.246, base + 0.004, 0.117],
      [0.164, base + 0.004, 0.082],
      [0.109, base + 0.004, -0.107],
    ],
    0.002,
    6,
  )
}

function phone(p) {
  const a = group(p, 11.446, 0.787, 20.641, quarter + 0.107)
  const phoneBody = mat(0xe1d2aa, 0.35)
  const base = group(a, 0, 0.028, 0)
  base.rotation.x = 0.132
  box(base, phoneBody, 0, 0, 0, 0.259, 0.048, 0.213, 0.012)
  box(base, phoneBody, 0.036, 0.027, -0.072, 0.146, 0.018, 0.046, 0.004)
  box(base, plinth, 0.036, 0.036, -0.073, 0.113, 0.008, 0.026)
  for (let i = 0; i < 5; i++) {
    for (let j = 0; j < 6; j++)
      box(base, i === 4 ? bronze : matte, -0.021 + i * 0.027, 0.032, -0.034 + j * 0.021, 0.023, 0.012, 0.015)
  }
  for (const side of [-1, 1]) {
    cylinder(base, phoneBody, -0.087, 0.048, 0.081 * side, 0.031, 0.044)
    cylinder(base, porcelain, -0.087, 0.072, 0.081 * side, 0.034, 0.041)
  }
  tube(
    base,
    phoneBody,
    [
      [-0.087, 0.084, -0.089],
      [-0.087, 0.088, -0.068],
      [-0.087, 0.078, 0],
      [-0.087, 0.088, 0.068],
      [-0.087, 0.084, 0.089],
    ],
    0.022,
    14,
  )
  const coil = []
  for (let i = 0; i <= 74; i++) {
    const t = i / 74
    coil.push(
      new T.Vector3(
        -0.087 - 0.081 * t + 0.005 * Math.sin(97 * t),
        0.087 * (1 - t) ** 5 + 0.012 + 0.005 * Math.cos(97 * t),
        0.104 + 0.084 * Math.sin(3.05 * t),
      ),
    )
  }
  mesh(a, new T.TubeGeometry(new T.CatmullRomCurve3(coil), 135, 0.0024, 5), porcelain, 0, 0, 0)
}

function welcome(p) {
  const a = group(p, 10.951, height, 22.136, -quarter)
  box(a, paper, 0, 0.005, 0, 0.305, 0.011, 0.225)
  const writing = graphic(a, 'forms', 0, 0.012, 0, 0.293, 0.218, 280, (c, w, h) => {
    c.fillStyle = '#f7f7ec'
    c.fillRect(-4, -4, w + 8, h + 8)
    c.fillStyle = '#253032'
    c.font = font(13, 'bold')
    c.fillText('McConnell Hall', 9, 22)
    c.font = font(9)
    c.fillText('VISITOR SIGN-IN', w - 90, 21)
    c.strokeStyle = '#7d8584'
    for (let j = 0; j < 10; j++) c.strokeRect(10, 30 + 16 * j, w - 20, 16)
    for (const x of [33, 112, 181, 249]) c.strokeRect(x, 30, 0.5, 160)
  })
  writing.rotation.x = -quarter
  const pen = group(a, -0.054, 0.021, 0.055, 1.184)
  cylinder(pen, black, 0, 0, 0, 0.005, 0.137, 10).rotation.x = quarter
  cylinder(pen, steel, 0, 0, -0.059, 0.006, 0.018, 10).rotation.x = quarter
  mesh(pen, new T.ConeGeometry(0.005, 0.016, 10), steel, 0, 0, 0.076).rotation.x = quarter
  const sign = group(p, 14.79, height, 22.53, -0.094)
  box(sign, matte, 0, 0.008, 0, 0.272, 0.016, 0.122)
  const face = group(sign, 0, 0.069, 0)
  face.rotation.x = -0.23
  plaque(face, 'Front Desk', 0, 0, 0, 0.273, 0.103, '#1d282c', '#fff9e4')
  box(sign, glass, 0, 0.074, 0.013, 0.279, 0.134, 0.002).rotation.x = -0.23
  const info = group(p, 15.224, height, 22.52, -0.15)
  for (const s of [-1, 1]) box(info, glass, 0.107 * s, 0.104, 0, 0.006, 0.206, 0.081)
  box(info, glass, 0, 0.008, 0, 0.218, 0.012, 0.092)
  box(info, glass, 0, 0.081, 0.046, 0.217, 0.157, 0.004)
  for (let i = 0; i < 4; i++) {
    const pack = group(info, 0, 0.022, -0.036 + 0.018 * i)
    pack.rotation.x = -0.089
    box(pack, paper, 0, 0.11, 0, 0.195, 0.222, 0.016)
    plaque(pack, 'DIRECTORY', 0, 0.188, 0.013, 0.19, 0.05, i % 2 ? '#31507a' : '#1e564d')
  }
  const lamp = group(p, 15.11, 0.995, 20.94)
  lamp.scale.set(0.86, 0.66, 0.86)
  cylinder(lamp, kick, 0, 0.029, 0, 0.147, 0.058, 28)
  cylinder(lamp, black, 0, 0.892, 0, 0.012, 1.724)
  mesh(lamp, new T.CylinderGeometry(0.052, 0.022, 0.084, 16), matte, 0, 1.725, 0)
  const glow = mat(0xf4ead8, 0.44, 0, { emissive: 0xffe6a1, emissiveIntensity: 1.33 })
  mesh(
    lamp,
    new T.LatheGeometry(
      [
        [0, 0],
        [0.052, 0.018],
        [0.115, 0.074],
        [0.16, 0.14],
        [0.171, 0.171],
        [0.168, 0.178],
        [0, 0.178],
      ].map(([r, h]) => new T.Vector2(r, h)),
      28,
    ),
    glow,
    0,
    1.751,
    0,
  )
}

function stations(p) {
  const carpet = mat(0x999792, 0.89, 0, {
    map: tex('carpet.jpg', 1.51, 1.2),
    bumpMap: tex('carpet.jpg', 1.51, 1.2, false),
    bumpScale: 0.00074,
  })
  plane(p, carpet, 13.36, 0.005, 20.373, 5.115, 3.928, 0, -quarter, 0.103)
  for (const z of [19.887, 21.442]) {
    terminal(group(p, 11.244, 0, z, quarter))
    taskChair(p, 12.047, z, z > 21 ? -1.272 : -1.823)
  }
  terminal(group(p, 13.735, 0, 22.258, halfTurn))
  taskChair(p, 13.62, 21.399, 3.38)
  phone(p)
  gamesRack(p)
  welcome(p)
  planter(p)
  const printer = group(p, 15.092, 0.995, 18.796, -quarter)
  mesh(printer, easedBox(0.48, 0.244, 0.334, 0.012), white, 0, 0.125, 0)
  box(printer, plinth, 0, 0.192, 0.142, 0.424, 0.072, 0.061)
  mesh(printer, easedBox(0.457, 0.041, 0.314, 0.01), porcelain, 0, 0.262, 0)
  box(printer, white, 0, 0.299, -0.051, 0.266, 0.047, 0.213, 0.01)
  box(printer, paper, 0, 0.32, -0.027, 0.232, 0.013, 0.208)
  box(printer, black, 0.15, 0.245, 0.153, 0.106, 0.057, 0.052, 0.004)
  box(printer, paper, 0, 0.16, 0.182, 0.206, 0.006, 0.078)
  supplies(group(p, 12.6, 0.781, 22.142, halfTurn))
}

function supplies(p) {
  const kettle = group(p, 0.253, 0, 0, 0.42)
  const spin = (parent, material, points) =>
    mesh(
      parent,
      new T.LatheGeometry(
        points.map(([r, y]) => new T.Vector2(r, y)),
        32,
      ),
      material,
      0,
      0,
      0,
    )
  spin(kettle, black, [
    [0, 0],
    [0.082, 0],
    [0.093, 0.006],
    [0.092, 0.025],
    [0.087, 0.029],
    [0, 0.029],
  ])
  spin(kettle, steel, [
    [0.077, 0.027],
    [0.089, 0.032],
    [0.092, 0.048],
    [0.085, 0.147],
    [0.063, 0.228],
    [0.059, 0.23],
    [0.055, 0.224],
  ])
  spin(kettle, matte, [
    [0.058, 0.223],
    [0.061, 0.232],
    [0.054, 0.238],
    [0.027, 0.24],
    [0.019, 0.251],
    [0, 0.252],
  ])
  const spout = mesh(kettle, new T.CylinderGeometry(0.024, 0.037, 0.059, 20), steel, -0.071, 0.206, 0)
  spout.rotation.z = 0.791
  cylinder(kettle, black, -0.092, 0.227, 0, 0.019, 0.0009, 20).rotation.z = 0.791
  tube(
    kettle,
    black,
    [
      [0.057, 0.207, 0],
      [0.106, 0.206, 0],
      [0.128, 0.181, 0],
      [0.122, 0.096, 0],
      [0.083, 0.061, 0],
    ],
    0.014,
    12,
  )
  tube(
    kettle,
    rubber,
    [
      [0.024, 0.016, -0.07],
      [0.043, 0.003, -0.104],
      [0.147, 0.003, -0.132],
      [0.187, 0.003, -0.198],
    ],
    0.003,
  )
  const mug = group(p, 0.447, 0, 0.099, -0.45)
  spin(mug, white, [
    [0.022, 0],
    [0.029, 0],
    [0.035, 0.006],
    [0.039, 0.083],
    [0.038, 0.087],
    [0.035, 0.087],
    [0.033, 0.081],
    [0.029, 0.011],
    [0, 0.009],
  ])
  tube(
    mug,
    white,
    [
      [0.036, 0.068, 0],
      [0.059, 0.07, 0],
      [0.064, 0.052, 0],
      [0.058, 0.035, 0],
      [0.034, 0.019, 0],
    ],
    0.0054,
    10,
  )
  cylinder(mug, kick, 0, 0.069, 0, 0.033, 0.002, 32)
  const stand = group(p, -0.202, 0.024, 0.066, 0.102)
  stand.rotation.x = -0.56
  for (const sign of [-1, 1]) {
    const page = group(stand, 0, 0, 0, sign * 0.071)
    const x = 0.115 * sign
    mesh(page, easedBox(0.229, 0.288, 0.008, 0.003), navy, x, 0.139, 0)
    box(page, paper, x, 0.138, 0.009, 0.216, 0.275, 0.012, 0.003)
    graphic(page, 'reference' + sign, x, 0.138, 0.0155, 0.213, 0.27, 264, (c, w, h) => {
      c.fillStyle = '#fbf8ed'
      c.fillRect(-4, -4, w + 8, h + 8)
      c.fillStyle = sign < 0 ? '#15644f' : '#255795'
      c.fillRect(10, 9, w - 20, 28)
      c.fillStyle = '#ffffff'
      c.font = font(15, 'bold')
      c.fillText(sign < 0 ? 'FRONT DESK' : 'EXTENSIONS', 17, 29)
      for (let row = 0; row < 21; row++) {
        c.fillStyle = row % 2 === 0 ? '#e9e4d7' : '#faf9ef'
        c.fillRect(10, 41 + 13 * row, w - 20, 13)
        c.fillStyle = '#606166'
        for (let i = 0; i < 3; i++) c.fillRect(15 + i * 80, 46 + 13 * row, 23 + ((21 * row + 13 * i) % 40), 2)
      }
    })
  }
  for (const y of [0.046, 0.14, 0.234])
    mesh(stand, new T.TorusGeometry(0.016, 0.0016, 6, 18), steel, 0, y, 0.016).rotation.x = quarter
  mesh(p, easedBox(0.486, 0.02, 0.062, 0.005), matte, -0.189, 0.01, 0.066)
  box(p, black, -0.203, 0.069, -0.061, 0.03, 0.157, 0.013).rotation.x = -0.123
}

function planter(p) {
  const a = group(p, 10.97, height, 19.379)
  const terraCotta = mat(0x9d422a, 0.385)
  mesh(a, new T.CylinderGeometry(0.083, 0.055, 0.146, 28), terraCotta, 0, 0.074, 0)
  for (const [y, r] of [
    [0.012, 0.06],
    [0.134, 0.086],
  ])
    cylinder(a, terraCotta, 0, y, 0, r, 0.019, 24)
  cylinder(a, kick, 0, 0.148, 0, 0.075, 0.01, 24)
  const leaf = mat(0x557237, 0.74, 0, { side: T.DoubleSide })
  for (let i = 0; i < 15; i++) {
    const stem = group(a, 0, 0.153, 0, i * 2.4)
    const shape = new T.PlaneGeometry(1, 1, 4, 11)
    const { position, uv } = shape.attributes
    for (let n = 0; n < uv.count; n++) {
      const t = uv.getY(n),
        s = uv.getX(n) - 0.5
      const q = (i % 5) * 0.241
      const width = 0.068 * Math.pow(Math.sin(Math.PI * t), 0.864)
      const height = (0.314 - 0.111 * q) * t - (0.086 + 0.096 * q) * t * t * t
      position.setXYZ(
        n,
        width * s + 0.021 * t * t,
        height + Math.abs(s) * width * 0.27,
        (0.108 + 0.086 * q) * Math.pow(t, 1.43),
      )
    }
    shape.computeVertexNormals()
    mesh(stem, shape, leaf, 0, 0, 0)
    tube(
      stem,
      leaf,
      [
        [0, 0, 0],
        [0, 0.073, 0],
        [0.004, 0.113, 0.042],
      ],
      0.0025,
      5,
    )
  }
}
