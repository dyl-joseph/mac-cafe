import * as T from 'three'
import { box, canvas, cylinder, group, mat, plane, tex, wood } from './kit.js'
import {
  alarm,
  black,
  bronze,
  edge,
  ivory,
  label,
  matte,
  oak,
  porcelain,
  power,
  rubber,
  steel,
  stud,
  tawny,
  white,
} from './fixtures.js'
import { profile } from './millwork.js'
import {
  ochre,
  slate as lower,
  stripe as rail,
  plinth as base,
  timber,
  lever,
  buttHinge,
} from './lobbyFixtures.js'
import { games } from './smittyGames.js'
import { seating } from './smittySeats.js'
import { smittyBounds, smittyPartition, gameWall } from './floor.js'
import { machines } from './smittyMachines.js'

const half = Math.PI / 2
const height = 2.98
const door = 30.75
const { left, right, back, front } = smittyBounds
const casement = wood(0xe6b373)
const hardware = mat(0xb59861, 0.26, 0.65)
const glass = mat(0xd4e0ed, 0.11, 0.12, {
  transparent: true,
  opacity: 0.14,
  depthWrite: false,
  side: T.DoubleSide,
  userData: { finish: 'glazing' },
})

function paint(color) {
  return mat(color, 0.81, 0, {
    bumpMap: tex('paint.jpg', 3, 1.6, false),
    bumpScale: 0.00058,
    userData: { finish: 'wall' },
  })
}

function cutWall(p, finish, start, end, openings) {
  let cursor = start
  const panel = (x0, x1, y0, y1) => {
    if (x1 > x0 && y1 > y0) plane(p, finish, (x0 + x1) / 2, (y0 + y1) / 2, 0, x1 - x0, y1 - y0, 0, 0, 0.077)
  }
  for (const [x, w, low, high] of openings) {
    panel(cursor, x - w / 2, 0, height)
    panel(x - w / 2, x + w / 2, 0, low)
    panel(x - w / 2, x + w / 2, high, height)
    cursor = x + w / 2
  }
  panel(cursor, end, 0, height)
}

function moulding(p, x, w, continuous = true) {
  if (continuous) {
    box(p, oak, x, 0.064, 0.011, w, 0.128, 0.022)
    box(p, edge, x, 0.011, 0.018, w, 0.022, 0.028)
    box(p, casement, x, 0.127, 0.014, w, 0.015, 0.028)
    box(p, edge, x, 2.584, 0.01, w, 0.024, 0.02)
  }
  profile(
    p,
    x,
    height,
    0,
    w,
    [
      [-0.133, 0],
      [-0.132, 0.024],
      [-0.119, 0.024],
      [-0.113, 0.016],
      [-0.095, 0.026],
      [-0.085, 0.04],
      [-0.079, 0.057],
      [-0.067, 0.057],
      [-0.062, 0.046],
      [-0.056, 0.046],
      [-0.038, 0.089],
      [-0.038, 0.11],
      [-0.026, 0.116],
      [-0.015, 0.119],
      [-0.015, 0.128],
      [0, 0.128],
    ],
    ivory,
  )
  box(p, edge, x, height - 0.135, 0.011, w, 0.011, 0.02)
}

const sashEnamel = mat(0xc5bfb2, 0.44, 0.08, { bumpMap: tex('paint.jpg', 1, 1, false), bumpScale: 0.00023 })

function sash(p, drop) {
  for (const s of [-1, 1]) {
    timber(p, casement, s * 0.811, 1.45, 0.018, 0.126, 2.9, 0.04)
    box(p, edge, s * 0.865, 1.45, 0.041, 0.026, 2.9, 0.018)
    timber(p, oak, s * 0.751, 1.45, 0.039, 0.022, 2.9, 0.023)
    box(p, ivory, s * 0.76, 1.715, -0.075, 0.06, 2.07, 0.17)
    box(p, sashEnamel, s * 0.696, 1.715, -0.124, 0.068, 2.07, 0.072)
    box(p, sashEnamel, 0, 1.715 + s * 0.994, -0.124, 1.42, 0.082, 0.072)
    box(p, rubber, s * 0.659, 1.715, -0.128, 0.009, 1.913, 0.011)
    box(p, rubber, 0, 1.715 + s * 0.949, -0.128, 1.315, 0.01, 0.011)
    const y = 1.715 + s * 0.48
    for (const x of [-0.336, 0, 0.336]) box(p, sashEnamel, x, y, -0.118 + s * 0.009, 0.021, 0.957, 0.024)
    for (const j of [-1, 1]) box(p, sashEnamel, 0, y + j * 0.158, -0.118 + s * 0.009, 1.34, 0.022, 0.024)
    box(p, sashEnamel, 0, 1.715 + s * 0.028, -0.112 + s * 0.012, 1.34, 0.055, 0.064)
  }
  box(p, bronze, 0, 1.713, -0.085, 1.34, 0.007, 0.024)
  box(p, hardware, 0, 1.728, -0.066, 0.079, 0.029, 0.026, 0.004)
  for (const x of [-0.028, 0.028]) stud(p, bronze, x, 1.728, -0.053, 0.0031, 0.003)
  stud(p, hardware, 0, 1.732, -0.047, 0.012, 0.016, 20)
  box(p, hardware, 0.024, 1.734, -0.037, 0.063, 0.011, 0.009, 0.004).rotation.z = 0.072
  plane(p, glass, 0, 1.715, -0.137, 1.35, 1.94)
  timber(p, oak, 0, 2.756, 0.018, 1.55, 0.152, 0.044)
  box(p, rail, 0, 2.68, 0.012, 1.51, 0.093, 0.061)
  box(p, rubber, 0, 2.661, 0.037, 1.476, 0.065, 0.02)
  timber(p, casement, 0, 0.682, -0.027, 1.67, 0.045, 0.263, 0.009)
  profile(
    p,
    0,
    0.661,
    0.028,
    1.575,
    [
      [-0.016, 0.03],
      [-0.012, 0.042],
      [-0.003, 0.049],
      [0, 0.067],
    ],
    edge,
  )
  timber(p, oak, 0, 0.643, 0.04, 1.545, 0.04, 0.038)
  timber(p, casement, 0, 0.326, 0.008, 1.507, 0.652, 0.019)
  for (const s of [-1, 1]) {
    timber(p, oak, s * 0.671, 0.365, 0.025, 0.155, 0.516, 0.019)
    timber(p, oak, 0, 0.365 + s * 0.215, 0.029, 1.25, 0.073, 0.021)
    box(p, edge, 0, 0.365 + s * 0.184, 0.025, 1.199, 0.012, 0.02)
    box(p, edge, s * 0.595, 0.365, 0.027, 0.013, 0.366, 0.019)
  }
  timber(p, oak, 0, 0.056, 0.029, 1.54, 0.112, 0.026)
  const cloth = mat(0xe2d4bc, 0.9, 0, {
    map: tex('weave.jpg', 1.7, drop * 1.1),
    transparent: true,
    opacity: 0.946,
    depthWrite: false,
    side: T.DoubleSide,
    userData: { finish: 'shade', albedo: [0.49, 0.438, 0.348] },
    emissive: 0xffdfae,
    emissiveIntensity: 0.135,
    emissiveMap: canvas(384, 512, (c, w, h) => {
      const field = c.createLinearGradient(0, 0, 0, h)
      field.addColorStop(0, '#756958')
      field.addColorStop(0.125, '#d5cfc0')
      field.addColorStop(0.42, '#fffbef')
      field.addColorStop(0.96, '#d2c5b9')
      field.addColorStop(1, '#a09586')
      c.fillStyle = field
      c.fillRect(0, 0, w, h)
      const sides = c.createLinearGradient(0, 0, w, 0)
      for (const side of [0, 1]) {
        const sign = side ? -1 : 1
        sides.addColorStop(side, '#38291d9a')
        sides.addColorStop(side + sign * 0.062, '#41362819')
        sides.addColorStop(side + sign * 0.22, '#41362800')
      }
      c.fillStyle = sides
      c.fillRect(0, 0, w, h)
    }),
  })
  const shade = plane(p, cloth, 0, 2.654 - drop / 2, -0.012, 1.431, drop, 0, 0, 0.052)
  const { position } = shade.geometry.attributes
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i),
      y = position.getY(i)
    position.setZ(i, 0.004 * Math.sin(x * 9 + y * 3) + 0.002 * Math.cos(x * 19 - y * 2))
  }
  shade.geometry.computeVertexNormals()
  cylinder(p, sashEnamel, 0, 2.654 - drop, -0.012, 0.011, 1.436, 16).rotation.z = half
  for (const x of [0.701, 0.716]) {
    cylinder(p, bronze, x, 2.004, 0.019, 0.0015, 1.306, 6)
    for (let n = 0; n < 69; n++) cylinder(p, matte, x, 1.382 + 0.0184 * n, 0.019, 0.003, 0.0045, 6)
  }
  box(p, porcelain, 0.709, 1.358, 0.019, 0.023, 0.037, 0.015, 0.005)
  box(p, porcelain, 0.729, 1.355, 0.009, 0.045, 0.013, 0.009, 0.003)
}

function townscape(p) {
  const picture = canvas(576, 832, (c, w, h) => {
    let seed = 1326
    const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
    const polygon = (color, ...points) => {
      c.fillStyle = color
      c.beginPath()
      for (let i = 0; i < points.length; i += 2) c.lineTo(points[i], points[i + 1])
      c.closePath()
      c.fill()
    }
    const sky = c.createLinearGradient(0, 0, 0, h)
    sky.addColorStop(0, '#6597a9')
    sky.addColorStop(0.45, '#e4ddbc')
    sky.addColorStop(0.57, '#bc9665')
    sky.addColorStop(1, '#f9deb6')
    c.fillStyle = sky
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#f5efdf'
    for (let i = 0; i < 32; i++) c.fillRect(rand() * w, rand() * 301, rand() * 120, rand() * 9)
    for (const s of [-1, 1]) {
      c.save()
      c.translate(293, 434)
      c.scale(s, 1)
      polygon('#b2a28e', 0, 0, 350, 83, 350, 443)
      for (let i = 0; i < 9; i++) {
        const x = 19 * Math.pow(1.39, i),
          y = x * (1.06 + rand() * 0.96),
          dx = x * 0.5
        const brick = ['#855045', '#bb8667', '#815744', '#e4bc86', '#a56546', '#70463d'][
          Math.floor(rand() * 6)
        ]
        polygon(brick, x, -y, x + dx, -y - dx * 0.95, x + dx, (x + dx) * 0.29, x, x * 0.29)
        polygon('#583731', x, -y, x + dx, -y - dx * 0.95, x + dx, -y - dx * 0.95 + 0.07 * x, x, -y + 0.06 * x)
        for (const k of [-0.54, -0.24, 0.06]) {
          c.fillStyle = '#423434'
          c.fillRect(x + dx * 0.2, y * k, dx * 0.52, y * 0.145)
          c.fillStyle = '#ecd8a5'
          c.fillRect(x + dx * 0.2, y * k + y * 0.105, dx * 0.52, y * 0.041)
        }
        polygon('#493d3f', x, 0, x + dx, -dx * 0.22, x + dx, 0, x, 0.1 * x)
        polygon('rgba(139,82,58,.28)', x, x * 0.4, x + dx, (x + dx) * 0.4, x + dx, x * 2.75, x, 2.6 * x)
      }
      c.restore()
    }
    c.fillStyle = '#d8b389'
    c.fillRect(250, 222, 78, 222)
    c.fillRect(220, 340, 135, 110)
    polygon('#505558', 244, 223, 289, 160, 335, 223)
    c.fillStyle = '#704733'
    c.fillRect(284, 106, 6, 71)
    c.fillRect(264, 251, 48, 58)
    c.fillStyle = '#f1e5b3'
    c.beginPath()
    c.arc(288, 278, 17, 0, 2 * Math.PI)
    c.fill()
    for (let i = 0; i < 22000; i++) {
      c.fillStyle = rand() > 0.51 ? 'rgba(245,224,184,.11)' : 'rgba(62,35,29,.095)'
      c.fillRect(w * rand(), h * rand(), rand() * 7, rand() * 21)
    }
  })
  box(p, rubber, 0, 0, 0, 0.683, 0.886, 0.045)
  box(p, edge, 0, 0, 0.024, 0.635, 0.839, 0.011)
  box(p, ivory, 0, 0, 0.032, 0.616, 0.818, 0.008)
  plane(p, mat(0xffffff, 0.43, 0, { map: picture }), 0, 0, 0.037, 0.561, 0.765)
}

function northWall(p) {
  const map = canvas(896, 636, (c, w, h) => {
    let seed = 388
    const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
    const sky = c.createLinearGradient(0, 0, 0, h)
    sky.addColorStop(0, '#6690b2')
    sky.addColorStop(0.43, '#f3efe4')
    sky.addColorStop(0.431, '#496a8d')
    sky.addColorStop(1, '#b0d4d5')
    c.fillStyle = sky
    c.fillRect(0, 0, w, h)
    for (const s of [1, -1]) {
      c.save()
      if (s < 0) {
        c.translate(w, -30)
        c.scale(-1, 1)
      }
      const colors = s < 0 ? ['#6d7585', '#8e939a', '#dadbd3'] : ['#485d74', '#717f8a', '#c7d0d9']
      for (let x = 0; x < 559; x++) {
        const level = 81 + x * 0.354 + 32 * Math.sin(x * 0.012) + 11 * Math.sin(x * 0.039) + 19 * rand()
        c.fillStyle = colors[0]
        c.fillRect(x, level, 1, 310 - level)
        const ridge = 3 + Math.abs(43 * Math.cos(x * 0.016) + 22 * Math.sin(x * 0.09)) + 20 * rand()
        c.fillStyle = colors[1]
        c.fillRect(x, level, 2, ridge)
        c.fillStyle = colors[2]
        c.fillRect(x, level, 1, ridge * rand() * 0.66)
      }
      c.restore()
    }
    for (let i = 0; i < 1800; i++) {
      c.fillStyle = i % 3 ? '#e4ede73d' : '#3135593b'
      c.fillRect(rand() * w, 309 + rand() * 330, rand() * 37, rand() * 5)
    }
    for (const s of [1, -1])
      for (let i = 0; i < 550; i++) {
        const left = s > 0,
          u = (left ? 380 : 272) * rand(),
          x = left ? u : w - u
        const y = h * 0.76 + 133 * rand() - 0.12 * u,
          length = 14 + rand() ** 3 * 152 * (1 - u / 386)
        c.strokeStyle = ['#263d43', '#28535a', '#6b6151', '#926045', '#553737'][i % 5]
        c.beginPath()
        c.moveTo(x, y)
        c.lineTo(x - 4, y - length)
        c.lineWidth = 3
        c.stroke()
        for (let j = 0; j < 14; j++) {
          const branch = rand(),
            base = y - branch * length
          c.beginPath()
          c.moveTo(x - 4 * branch, base)
          c.lineTo(x + (rand() - 0.5) * length * (1 - branch) * 0.61, base + 6)
          c.stroke()
        }
      }
    for (let i = 0; i < 13000; i++) {
      c.fillStyle = i % 2 ? '#ecdac623' : '#44424724'
      c.fillRect(rand() * w, rand() * h, rand() * 12, rand() * 5)
    }
  })
  const art = group(p, -0.652, 1.66, 0.023)
  box(art, black, 0, 0, 0, 1.035, 0.779, 0.045)
  box(art, matte, 0, 0, 0.023, 0.956, 0.7, 0.009)
  box(art, ivory, 0, 0, 0.031, 0.943, 0.686, 0.01)
  plane(art, mat(0xffffff, 0.46, 0, { map }), 0, 0, 0.037, 0.857, 0.61)

  const horn = group(p, -1.952, 2.02, 0)
  box(horn, alarm, 0, 0, 0.027, 0.128, 0.175, 0.055, 0.006)
  box(horn, steel, 0, 0.029, 0.057, 0.093, 0.075, 0.012)
  box(horn, white, 0, 0.029, 0.071, 0.085, 0.065, 0.024, 0.005)
  for (let i = 0; i < 5; i++) box(horn, bronze, 0, -0.021 - 0.009 * i, 0.055, 0.073, 0.004, 0.003)
  for (const x of [-2.54, -1.761, 2.353, 6.78]) power(p, x, 0.317, 0.005)
  box(p, porcelain, 2.952, 1.24, 0.008, 0.145, 0.113, 0.014, 0.004)
  for (const x of [2.921, 2.983]) {
    box(p, matte, x, 1.24, 0.017, 0.031, 0.064, 0.007)
    box(p, white, x, 1.24, 0.023, 0.026, 0.061, 0.008).rotation.x = 0.143
  }
}

function windows(p) {
  const wall = group(p, 0, 0, front, Math.PI)
  const windows = [
    [-4.6, 1.084],
    [-1.44, 0.927],
    [1.72, 1.828],
  ]
  cutWall(
    wall,
    paint(0x516965),
    -right,
    -left,
    windows.map(([x]) => [x, 1.58, 0.68, 2.75]),
  )
  for (const [x, drop] of windows) sash(group(wall, x, 0, 0), drop)
  for (const [a, b] of [
    [-right, -5.467],
    [-3.733, -2.307],
    [-0.573, 0.853],
    [2.587, -left],
  ]) {
    moulding(wall, (a + b) / 2, b - a)
  }
  for (const [x] of windows) moulding(wall, x, 1.734, false)
  townscape(group(wall, 0.14, 1.827, 0.023))
  for (const x of [-6.72, -3.06, 0.27]) power(wall, x, 0.343, 0.004)
}

function doorLeaf(p, sign) {
  const panel = group(p, 0, 0, 0, sign * Math.PI * 0.5)
  const leaf = group(panel, sign * 0.42, 0, 0)
  for (const s of [-1, 1]) {
    timber(leaf, rail, s * 0.374, 1.066, 0, 0.092, 2.12, 0.048)
    timber(leaf, edge, s * 0.331, 1.274, 0, 0.02, 1.527, 0.059)
    timber(leaf, edge, 0, 1.276 + s * 0.768, 0, 0.662, 0.023, 0.054)
    timber(leaf, edge, s * 0.291, 0.255, 0, 0.021, 0.347, 0.057)
    timber(leaf, edge, 0, 0.255 + s * 0.163, 0, 0.561, 0.021, 0.057)
    const latch = group(leaf, sign * 0.373, 0.974, s * 0.024, s < 0 ? Math.PI : 0)
    lever(latch, -sign * s, hardware)
  }
  for (const y of [0.244, 1.032, 1.915]) buttHinge(leaf, hardware, -sign * 0.419, y, 0.024, sign)
  const edgePlate = group(leaf, sign * 0.42, 0.974, 0, sign * half)
  box(edgePlate, hardware, 0, 0, 0.0008, 0.026, 0.074, 0.002, 0.0008)
  box(edgePlate, bronze, 0, 0, 0.002, 0.018, 0.031, 0.002)
  box(edgePlate, steel, 0, 0, 0.005, 0.013, 0.026, 0.011, 0.002)
  for (const y of [-0.027, 0.027]) stud(edgePlate, bronze, 0, y, 0.002, 0.0027, 0.001)
  timber(leaf, rail, 0, 0.253, 0, 0.66, 0.494, 0.048)
  timber(leaf, tawny, 0, 0.255, 0, 0.568, 0.32, 0.051)
  timber(leaf, rail, 0, 2.092, 0, 0.66, 0.077, 0.048)
  for (const x of [-0.109, 0.109]) timber(leaf, rail, x, 1.28, 0, 0.026, 1.54, 0.038)
  for (const y of [0.835, 1.128, 1.421, 1.714]) timber(leaf, rail, 0, y, 0, 0.65, 0.026, 0.038)
  plane(leaf, glass, 0, 1.274, 0, 0.651, 1.526)
}

function foyer(p, block) {
  const inside = group(p, right - smittyPartition, 0, door, -half)
  const outside = group(p, right, 0, door, half)
  const wallCenter = right - smittyPartition / 2
  const casing = group(p, wallCenter, 0, door, half)
  cutWall(inside, paint(0xe8c288), gameWall - door, front - door, [[0, 1.72, 0, 2.57]])
  cutWall(outside, ochre, door - front, door - back, [[0, 1.72, 0, 2.57]])
  for (const [a, b] of [
    [back, door - 0.86],
    [door + 0.86, front],
  ]) {
    const z = (a + b) / 2
    block(wallCenter, z, smittyPartition + 0.04, b - a, true)
    const innerStart = Math.max(a, gameWall)
    moulding(inside, (innerStart + b) / 2 - door, b - innerStart)
    box(outside, lower, door - z, 0.56, 0.003, b - a, 1.12, 0.008)
    box(outside, rail, door - z, 1.13, 0.0145, b - a, 0.048, 0.029)
    box(outside, base, door - z, 0.049, 0.012, b - a, 0.098, 0.024)
  }
  moulding(inside, 0, 1.72, false)
  for (const s of [-1, 1]) {
    timber(casing, rail, 0.866 * s, 1.29, 0, 0.047, 2.58, 0.159)
    for (const side of [-1, 1]) {
      timber(casing, tawny, 0.911 * s, 1.33, 0.083 * side, 0.104, 2.66, 0.032)
      timber(casing, rail, 0.955 * s, 1.33, 0.101 * side, 0.022, 2.66, 0.015)
    }
    doorLeaf(group(casing, -s * 0.836, 0, -0.056), s)
    block(6.965, door + s * 0.836, 0.892, 0.083, true)
    block(6.676, door + s * 0.836, 0.182, 0.218, true)
  }
  for (const y of [2.16, 2.573]) timber(casing, rail, 0, y, 0, 1.772, 0.065, 0.159)
  for (const s of [-1, 1]) timber(casing, tawny, 0, 2.617, s * 0.083, 1.928, 0.09, 0.036)
  for (const x of [-0.425, 0, 0.425]) timber(casing, rail, x, 2.365, 0, 0.035, 0.386, 0.042)
  plane(casing, glass, 0, 2.36, 0, 1.69, 0.348)
  box(casing, steel, 0, 0.003, 0, 1.713, 0.006, 0.117)
  label(casing, 0, 2.621, 0.106, 0.435, 0.078, '#1b1714', '#f2e3c1', ['SMITTY'], 102)
}

function roof(p) {
  const center = (left + right) / 2,
    z = (front + back) / 2
  const plaster = mat(0xe3dac8, 0.92, 0, { bumpMap: tex('paint.jpg', 6, 5, false), bumpScale: 0.001 })
  plane(p, plaster, center, height, z, right - left, front - back, 0, half)
  const map = canvas(512, 512, (c, w, h) => {
    const light = c.createLinearGradient(0, 0, 0, h)
    for (let i = 0; i <= 16; i++)
      light.addColorStop(i / 16, i % 4 === 0 ? '#9b927e' : i % 2 ? '#c3c0aa' : '#ecebde')
    c.fillStyle = light
    c.fillRect(0, 0, w, h)
    c.fillStyle = 'rgba(66,62,54,.22)'
    for (let x = 0; x < w; x += 5) for (let y = 0; y < h; y += 4) c.fillRect(x + 2 * (y % 8 === 0), y, 2, 1)
  })
  const opal = mat(0xf8f5ea, 0.48, 0, { map, emissive: 0xfff2d5, emissiveIntensity: 3.35, emissiveMap: map })
  for (const x of [-1.972, 1.8, 5.573])
    for (const zz of [27.98, 30.42, 32.86]) {
      const light = group(p, x, height, zz)
      box(light, bronze, 0, -0.025, 0, 0.922, 0.05, 0.646)
      box(light, edge, 0, -0.066, 0, 0.952, 0.051, 0.671)
      box(light, tawny, 0, -0.094, 0, 0.955, 0.009, 0.674)
      plane(light, opal, 0, -0.101, 0, 0.908, 0.626, 0, half).userData.lampArea = 0.522
      for (let j = -1; j <= 1; j++) box(light, ivory, 0.227 * j, -0.104, 0, 0.003, 0.006, 0.642)
      box(light, ivory, 0, -0.104, 0, 0.911, 0.006, 0.003)
    }
  for (const x of [-0.24, 3.68]) {
    const vent = group(p, x, height, 27.72)
    box(vent, porcelain, 0, -0.015, 0, 0.49, 0.03, 0.49)
    box(vent, matte, 0, -0.035, 0, 0.426, 0.014, 0.426)
    for (let i = 0; i < 5; i++)
      box(vent, ivory, 0, -0.044 - i * 0.012, 0, 0.353 - 0.064 * i, 0.015, 0.353 - 0.064 * i)
    const smoke = group(p, x, height, 31.9)
    for (const [y, r, h] of [
      [-0.008, 0.081, 0.016],
      [-0.022, 0.062, 0.016],
      [-0.033, 0.059, 0.005],
      [-0.046, 0.05, 0.02],
    ])
      cylinder(smoke, h === 0.005 ? bronze : porcelain, 0, y, 0, r, h, 24)
  }
}

export function smitty(p, block) {
  const carpet = mat(0xcec6ae, 0.91, 0, {
    map: tex('carpet.jpg', 2.8, 2.02),
    bumpMap: tex('carpet.jpg', 2.8, 2.02, false),
    bumpScale: 0.0011,
    userData: { finish: 'pile', albedo: [0.088, 0.084, 0.076] },
  })
  plane(p, carpet, (left + right) / 2, 0, (front + back) / 2, right - left, front - back, 0, -half, 0.047)
  const paintwork = paint(0xe9c788)
  const west = group(p, left, 0, 0, half)
  const north = group(p, 0, 0, gameWall)
  for (const [wall, start, end] of [
    [west, -front, -gameWall],
    [north, left, right - smittyPartition],
  ]) {
    cutWall(wall, paintwork, start, end, [])
    moulding(wall, (start + end) / 2, end - start)
  }
  block(left - 0.05, (front + back) / 2, 0.1, front - back, true)
  block((left + right) / 2, (back + gameWall) / 2, right - left, smittyPartition, true)
  block((left + right) / 2, front + 0.05, right - left, 0.1, true)
  northWall(north)
  windows(p)
  foyer(p, block)
  roof(p)
  for (const build of [games, seating, machines]) {
    const part = group(p, 0, 0, 0)
    part.name = build.name
    build(part, block)
  }
}
