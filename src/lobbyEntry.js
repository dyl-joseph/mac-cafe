import { kiosk, screen, entrance } from './floor.js'
import * as T from 'three'
import { font } from './font.js'
import { box, canvas, cylinder, easedBox, group, mat, mesh, plane, tex } from './kit.js'
import {
  alarm,
  black,
  bronze,
  edge,
  ivory,
  matte,
  oak,
  rubber,
  steel,
  stud,
  tube,
  white,
} from './fixtures.js'
import { footprint } from './contact.js'
import {
  quarter,
  graphic,
  hingedLeaf,
  timber,
  birch,
  doorGlass,
  brass,
  stripe,
  paper,
  plaque,
  slate,
  ochre,
  plinth,
  navy,
} from './lobbyFixtures.js'

function automaticDoorMark(leaf) {
  const disc = canvas(256, 256, (c) => {
    c.fillStyle = '#15191a'
    c.fillRect(0, 0, 256, 256)
    c.strokeStyle = '#edb438'
    c.lineWidth = 6
    c.beginPath()
    c.arc(128, 128, 119, 0, Math.PI * 2)
    c.stroke()
    c.fillStyle = '#edb438'
    c.textAlign = 'center'
    c.font = font(25, 'bold')
    c.fillText('AUTOMATIC', 128, 78)
    c.fillText('DOOR', 128, 202)
    c.fillRect(0, 94, 256, 62)
    c.fillStyle = '#171817'
    c.font = font(42, 'bold')
    c.fillText('CAUTION', 128, 141)
  })
  const face = new T.CircleGeometry(0.079, 40)
  const vinyl = mat(0xffffff, 0.41, 0, { map: disc })
  for (const side of [-1, 1]) {
    const sticker = group(leaf, 0, 1.53, 0.003 * side, side < 0 ? Math.PI : 0)
    mesh(sticker, face, vinyl, 0, 0, 0)
    graphic(sticker, 'activate', 0, -0.086, -0.001, 0.157, 0.045, 256, (c, w, h) => {
      c.fillStyle = '#173662'
      c.fillRect(-4, -4, w + 8, h + 8)
      c.fillStyle = '#ffffff'
      c.textAlign = 'center'
      c.font = font(23, 'bold')
      c.fillText('ACTIVATE SWITCH', w / 2, 30)
      c.fillText('TO OPERATE', w / 2, 57)
    })
  }
}

const entranceGlass = doorGlass('foyer')
const aluminum = mat(0xaca79b, 0.382, 0.27, {
  bumpMap: tex('paint.jpg', 1, 1, false),
  bumpScale: 0.00022,
  userData: { probe: 'foyer' },
})

function innerLeaf(p, side) {
  const leaf = group(p, entrance.halfWidth * side, 0, entrance.hinge + 0.479, -quarter)
  for (const s of [-1, 1]) {
    mesh(leaf, easedBox(0.082, 2.248, 0.061, 0.003), aluminum, s * 0.441, 1.144, 0)
    box(leaf, bronze, s * 0.405, 1.17, 0, 0.02, 2.119, 0.066)
    box(leaf, rubber, s * 0.396, 1.17, 0, 0.009, 2.112, 0.034)
  }
  for (const [y, h] of [
    [0.123, 0.206],
    [1.027, 0.137],
    [2.215, 0.104],
  ]) {
    mesh(leaf, easedBox(0.813, h, 0.061, 0.003), aluminum, 0, y, 0)
    if (y >= 1) box(leaf, bronze, 0, y - h / 2 + 0.007, 0, 0.809, 0.022, 0.067)
    if (y <= 2) box(leaf, bronze, 0, y + h / 2 - 0.007, 0, 0.809, 0.022, 0.067)
  }
  for (const [y, h] of [
    [0.588, 0.751],
    [1.626, 1.065],
  ])
    plane(leaf, entranceGlass, 0, y, 0, 0.806, h)
  mesh(leaf, easedBox(0.881, 0.102, 0.062, 0.004), steel, 0, 1.028, -0.059 * side)
  mesh(leaf, easedBox(0.695, 0.068, 0.038, 0.01), matte, -0.023, 1.026, -0.108 * side)
  box(leaf, black, -0.023, 1.026, -0.128 * side, 0.698, 0.044, 0.009)
  for (const x of [-0.409, 0.409]) box(leaf, matte, x, 1.031, -0.066 * side, 0.091, 0.135, 0.081)
  tube(
    leaf,
    steel,
    [
      [0.383, 0.89, 0.022 * side],
      [0.383, 0.89, 0.091 * side],
      [0.383, 0.912, 0.107 * side],
      [0.383, 1.314, 0.107 * side],
      [0.383, 1.334, 0.091 * side],
      [0.383, 1.334, 0.023 * side],
    ],
    0.012,
    10,
  )
  for (const y of [0.89, 1.334]) {
    stud(leaf, steel, 0.383, y, 0.034 * side, 0.023, 0.01, 20)
    for (const x of [0.368, 0.398]) stud(leaf, bronze, x, y, 0.04 * side, 0.0022, 0.002)
  }
  stud(leaf, steel, 0.434, 1.126, 0.035 * side, 0.021, 0.012, 24)
  box(leaf, rubber, 0.434, 1.126, 0.042 * side, 0.003, 0.015, 0.003)
  for (const y of [0.193, 1.008, 2.034]) cylinder(leaf, steel, -0.479, y, 0.034 * side, 0.01, 0.121, 12)
  box(leaf, steel, -0.295, 2.212, -0.063 * side, 0.277, 0.069, 0.062, 0.009)
  tube(
    leaf,
    steel,
    [
      [-0.203, 2.229, -0.079 * side],
      [-0.293, 2.248, -0.275 * side],
      [-0.478, 2.304, -0.233 * side],
    ],
    0.012,
    8,
  )
  if (side === -1) automaticDoorMark(leaf)
  hingedLeaf(leaf, side)
}

function wainscot(p, w, n) {
  const unit = w / n
  plane(p, ivory, 0, 2.045, 0.032, w, 1.87)
  plane(p, birch, 0, 0.569, 0.032, w, 1.139)
  for (let i = 0; i <= n; i++)
    timber(p, birch, ((i - n / 2) * (w - 0.068)) / n, 0.569, 0.046, 0.068, 1.102, 0.042)
  for (const [y, h, d] of [
    [0.065, 0.13, 0.06],
    [1.083, 0.112, 0.063],
    [1.144, 0.032, 0.09],
  ])
    timber(p, birch, 0, y, 0.044, w, h, d)
  for (let i = 0; i < n; i++) {
    const inset = group(p, ((i - (n - 1) / 2) * (w - 0.068)) / n, 0.58, 0.038)
    for (const sign of [-1, 1]) {
      box(inset, oak, (sign * ((w - 0.068) / n - 0.079)) / 2, 0, 0.012, 0.022, 0.905, 0.019)
      box(inset, oak, 0, sign * 0.441, 0.012, unit - 0.076, 0.022, 0.019)
    }
  }
}

function rack(p, block) {
  const a = group(p, 10.8, 0, 33.531, -quarter)
  for (let i = -1; i <= 1; i++) {
    const x = i * 0.394
    tube(
      a,
      white,
      [
        [x, 0.01, 0.126],
        [x, 0.159, 0.126],
        [x, 0.846, 0.126],
        [x, 0.897, 0.135],
        [x, 0.923, 0.185],
        [x, 0.923, 0.381],
        [x, 0.893, 0.426],
        [x, 0.826, 0.429],
        [x, 0.159, 0.429],
        [x, 0.01, 0.429],
      ],
      0.014,
      10,
    )
    for (const v of [0.126, 0.429]) cylinder(a, rubber, x, 0.019, v, 0.019, 0.035, 10)
    for (let j = 0; j < 14; j++) box(a, white, x, 0.105 + 0.055 * j, 0.273, 0.006, 0.005, 0.3)
    footprint(a, x, 0.002, 0.277, 0.027, 0.32, 0.01)
  }
  for (let i = 0; i < 5; i++) {
    const y = 0.097 + i * 0.168
    for (const z of [0.119, 0.424]) {
      box(a, white, 0, y, z, 0.798, 0.011, 0.009)
      box(a, white, 0, y + 0.028, z, 0.798, 0.008, 0.008)
    }
    for (let j = 0; j <= 13; j++) box(a, white, 0.057 * j - 0.37, y, 0.273, 0.006, 0.006, 0.299)
    if (i !== 2) {
      const x = i % 2 === 1 ? -0.196 : 0.196,
        stack = group(a, x, y, 0.279)
      for (let j = 0; j < 5 + i; j++) {
        const page = box(
          stack,
          j === 4 ? navy : paper,
          0.002 * Math.sin(j * 17),
          0.011 + 0.013 * j,
          0.005 * Math.cos(j * 19),
          0.299,
          0.012,
          0.261,
        )
        page.rotation.y = 0.026 * Math.sin(j * 31)
      }
    }
  }
  box(a, white, 0, 0.853, 0.123, 0.792, 0.024, 0.022)
  plaque(a, 'UNT    North Texas Daily', 0, 0.934, 0.111, 0.59, 0.102, '#ece7db', '#124834')
  block(10.523, 33.531, 0.327, 0.81, true)
}

function pendant(p) {
  const a = group(p, 9.15, 2.98, 33.33)
  cylinder(a, bronze, 0, -0.022, 0, 0.09, 0.044, 24)
  cylinder(a, brass, 0, -0.111, 0, 0.013, 0.179)
  mesh(a, new T.CylinderGeometry(0.021, 0.129, 0.091, 8), bronze, 0, -0.209, 0)
  for (const [y, r] of [
    [-0.247, 0.134],
    [-0.469, 0.111],
  ])
    cylinder(a, brass, 0, y, 0, r, 0.019, 8)
  for (let j = 0; j < 8; j++) {
    const side = group(a, 0, -0.357, 0, j * quarter * 0.5)
    box(side, bronze, 0, 0, 0.116, 0.008, 0.231, 0.008).rotation.x = 0.116
  }
  const light = mat(0xf8e5bc, 0.38, 0.1, { emissive: 0xffdf99, emissiveIntensity: 1.72 })
  mesh(a, new T.CylinderGeometry(0.127, 0.102, 0.209, 8), light, 0, -0.358, 0)
  mesh(a, new T.CylinderGeometry(0.105, 0.019, 0.063, 8), bronze, 0, -0.506, 0)
  mesh(a, new T.SphereGeometry(0.021, 14, 10), brass, 0, -0.545, 0)
}

export function vestibule(p, block) {
  const frame = group(p, entrance.x, 0, entrance.z)
  const button = group(frame, -1.33, 0.988, -0.073, Math.PI)
  stud(button, bronze, 0, 0, 0.014, 0.078, 0.029, 32)
  stud(button, rubber, 0, 0, 0.029, 0.066, 0.009, 32)
  stud(button, steel, 0, 0, 0.036, 0.058, 0.01, 32)
  for (const s of [-1, 1]) {
    const side = group(frame, s * 1.338, 0, 0)
    box(side, ochre, 0, 2.055, 0, 0.626, 1.85, 0.144)
    box(side, slate, 0, 0.565, 0, 0.626, 1.13, 0.144)
    timber(side, stripe, 0, 1.13, -0.083, 0.626, 0.049, 0.025)
    box(side, plinth, 0, 0.049, -0.08, 0.626, 0.098, 0.022)
    wainscot(group(side, 0, 0, 0.042), 0.626, 1)
    wainscot(group(frame, s * 1.65, 0, 1.261, -s * quarter), 2.38, 4)
    timber(frame, birch, s * 1.021, 1.186, 0, 0.087, 2.372, 0.239)
    timber(frame, oak, s * 1.061, 1.184, 0, 0.026, 2.365, 0.255)
    box(frame, aluminum, s * 0.986, 1.148, 0, 0.035, 2.295, 0.16)
    innerLeaf(frame, s)
    block(entrance.x + s * 1.332, entrance.z, 0.665, 0.163, true)
    const gapBehindRack = s > 0 ? 0.626 : 0
    block(
      entrance.x + s * entrance.halfWidth + gapBehindRack / 2,
      entrance.z + 0.553,
      0.149 + gapBehindRack,
      0.971,
      true,
    )
  }
  box(frame, ochre, 0, 2.66, 0, 2.064, 0.64, 0.15)
  plane(frame, ivory, 0, 2.67, 0.078, 2.046, 0.62)
  box(frame, aluminum, 0, 2.317, 0, 1.994, 0.061, 0.156)
  timber(frame, birch, 0, 2.352, 0, 2.146, 0.092, 0.24)
  timber(frame, oak, 0, 2.396, 0, 2.169, 0.029, 0.255)
  box(frame, steel, 0, 0.004, 0, 1.934, 0.009, 0.139)
  for (const z of [-0.041, -0.02, 0.001, 0.022, 0.043]) box(frame, matte, 0, 0.009, z, 1.931, 0.002, 0.006)
  const side = group(p, 10.8, 1.773, 33.546, -quarter)
  const felt = mat(0x488799, 0.89, 0, { map: tex('weave.jpg', 1.235, 0.982) })
  box(side, felt, 0, 0, 0.058, 1.37, 0.917, 0.041)
  for (const s of [-1, 1]) {
    timber(side, edge, s * 0.691, 0, 0.064, 0.021, 0.956, 0.043)
    timber(side, edge, 0, s * 0.467, 0.064, 1.374, 0.021, 0.043)
  }
  const reader = group(p, 7.5, 1.282, 33.605, quarter)
  box(reader, steel, 0, 0, 0.054, 0.155, 0.245, 0.042)
  box(reader, matte, 0, 0.019, 0.081, 0.127, 0.174, 0.022)
  stud(reader, alarm, 0, 0.08, 0.094, 0.006, 0.006, 12)
  plaque(reader, 'PLEASE CLOSE\nDOOR BEHIND YOU', 0, 0.284, 0.058, 0.315, 0.141, '#922823', '#f7eddf')
  rack(p, block)
  pendant(p)
  const matting = mat(0x423735, 0.96, 0, {
    map: tex('carpet.jpg', 1.33, 1.565),
    bumpMap: tex('carpet.jpg', 1.33, 1.565, false),
    bumpScale: 0.0013,
  })
  box(frame, rubber, 0, 0.004, 1.266, 1.729, 0.008, 2.306)
  plane(frame, matting, 0, 0.009, 1.266, 1.66, 2.236, 0, -quarter)
  for (let i = 0; i < 62; i++) box(frame, darkStrip, i * 0.02666 - 0.813, 0.009, 1.266, 0.002, 0.0018, 2.225)
}
const darkStrip = mat(0x211f1c, 0.9)

function cup(p, x, y, z, size, metal) {
  const a = group(p, x, y, z)
  a.scale.setScalar(size)
  box(a, black, 0, 0.021, 0, 0.17, 0.042, 0.137, 0.005)
  box(a, bronze, 0, 0.053, 0, 0.151, 0.022, 0.117, 0.005)
  box(a, brass, 0, 0.026, 0.071, 0.112, 0.024, 0.005)
  const silhouette = [
    [0.062, 0.064],
    [0.062, 0.073],
    [0.044, 0.087],
    [0.029, 0.104],
    [0.013, 0.135],
    [0.017, 0.153],
    [0.031, 0.161],
    [0.031, 0.172],
    [0.021, 0.183],
    [0.032, 0.193],
    [0.058, 0.205],
    [0.078, 0.237],
    [0.088, 0.291],
    [0.092, 0.313],
    [0.102, 0.319],
    [0.102, 0.329],
    [0.093, 0.329],
    [0.081, 0.293],
    [0.063, 0.239],
    [0.051, 0.225],
    [0, 0.211],
  ]
  mesh(
    a,
    new T.LatheGeometry(
      silhouette.map(([r, h]) => new T.Vector2(r, h)),
      40,
    ),
    metal,
    0,
    0,
    0,
  )
  for (const [y, r] of [
    [0.165, 0.031],
    [0.303, 0.091],
    [0.325, 0.102],
  ]) {
    mesh(a, new T.TorusGeometry(r, 0.00185, 6, 40), metal, 0, y, 0).rotation.x = quarter
  }
  for (const s of [-1, 1])
    tube(
      a,
      metal,
      [
        [s * 0.08, 0.294, 0],
        [s * 0.131, 0.314, 0],
        [s * 0.147, 0.299, 0],
        [s * 0.136, 0.269, 0],
        [s * 0.094, 0.232, 0],
        [s * 0.072, 0.217, 0],
      ],
      0.006,
      12,
    )
}

function pillars(p, x, y, z, size, metal) {
  const a = group(p, x, y, z)
  a.scale.setScalar(size)
  for (const h of [0.026, 0.378]) {
    box(a, black, 0, h, 0, 0.193, 0.048, 0.133)
    box(a, metal, 0, h + 0.023, 0, 0.201, 0.009, 0.142)
  }
  for (const s of [-1, 1]) {
    cylinder(a, metal, s * 0.071, 0.207, 0, 0.014, 0.303, 10)
    for (const h of [0.081, 0.33]) cylinder(a, bronze, s * 0.071, h, 0, 0.021, 0.037, 12)
  }
  box(a, metal, 0, 0.025, 0.068, 0.146, 0.028, 0.004)
  for (const x of [-0.063, 0.063]) stud(a, black, x, 0.026, 0.071, 0.002, 0.0016)
  for (const h of [0.014, 0.026, 0.035])
    box(a, bronze, 0, h, 0.0704, h === 0.026 ? 0.101 : 0.069, 0.002, 0.0008)
  for (let j = 0; j < 6; j++) {
    const post = group(a, 0, 0.212, 0, (j * Math.PI) / 3)
    cylinder(post, metal, 0, 0, 0.015, 0.003, 0.312, 8)
  }
  cylinder(a, black, 0, 0.212, 0, 0.014, 0.312, 18)
  cylinder(a, metal, 0, 0.413, 0, 0.023, 0.034, 10)
  stud(a, metal, 0, 0.489, 0, 0.068, 0.018, 20)
  stud(a, bronze, 0, 0.489, 0.009, 0.054, 0.009, 20)
  stud(a, metal, 0, 0.489, 0.015, 0.047, 0.008, 8)
  mesh(a, new T.TorusGeometry(0.058, 0.0025, 7, 32), metal, 0, 0.489, 0.012)
  for (let j = 0; j < 12; j++) {
    const t = (j * Math.PI) / 6
    stud(a, metal, 0.06 * Math.cos(t), 0.489 + 0.06 * Math.sin(t), 0.014, 0.0035, 0.003)
  }
}

export function awards(p, block) {
  const z = 17.379
  const a = group(p, 7.5, 0, z, quarter)
  const cherry = mat(0x652527, 0.29, 0.045, {
    map: tex('oak.jpg', 0.85, 1.1),
    bumpMap: tex('oak.jpg', 0.85, 1.1, false),
    bumpScale: 0.00016,
  })
  const back = mat(0x403332, 0.58, 0, { map: tex('weave.jpg', 1.7, 2.8) })
  const gold = mat(0xf3c778, 0.156, 0.907)
  const silver = mat(0xe3e0d6, 0.169, 0.884)
  for (const m of [gold, silver]) {
    m.userData.probe = 'cabinet'
    m.userData.finish = 'trophy'
  }
  const enamel = mat(0x453527, 0.275, 0.475)
  const crystal = mat(0xc2e6dc, 0.061, 0.04, {
    transparent: true,
    opacity: 0.066,
    depthWrite: false,
    side: T.DoubleSide,
    userData: { finish: 'glazing', probe: 'cabinet' },
  })
  timber(a, cherry, 0, 0.957, 0.054, 1.131, 1.905, 0.064)
  box(a, back, 0, 0.996, 0.09, 1.1, 1.772, 0.012)
  mesh(a, easedBox(1.056, 0.094, 0.41, 0.006), plinth, 0, 0.047, 0.258)
  footprint(a, 0, 0.002, 0.258, 1.058, 0.409, 0.017)
  for (const y of [0.156, 1.858]) {
    timber(a, cherry, 0, y, 0.269, 1.144, 0.152, 0.461, 0.006)
    timber(a, enamel, 0, y - 0.074, 0.277, 1.128, 0.009, 0.451, 0.002)
  }
  for (const s of [-1, 1]) {
    for (const at of [0.107, 0.47]) {
      timber(a, cherry, s * 0.548, 1.005, at, 0.038, 1.56, 0.041)
      box(a, enamel, s * 0.53, 1.005, at, 0.009, 1.556, 0.031)
    }
    plane(a, crystal, 0.549 * s, 1.005, 0.292, 0.347, 1.556, quarter)
    plane(a, crystal, 0.265 * s, 1.005, 0.476 + s * 0.006, 0.536, 1.558)
    box(a, steel, 0.006 * s, 1.005, 0.476 + s * 0.006, 0.004, 1.56, 0.009)
    stud(a, brass, s * 0.031, 0.978, 0.491, 0.0155, 0.017, 24)
    stud(a, bronze, s * 0.031, 0.978, 0.502, 0.01, 0.006, 16)
    for (const y of [0.846, 1.344])
      for (const at of [0.152, 0.423]) box(a, bronze, 0.519 * s, y - 0.012, at, 0.028, 0.016, 0.025, 0.003)
  }
  for (const y of [0.846, 1.344]) {
    plane(a, crystal, 0, y, 0.28, 1.082, 0.35, 0, -quarter)
    box(a, steel, 0, y - 0.004, 0.454, 1.064, 0.007, 0.005)
  }
  for (const [i, x] of [-0.398, -0.129, 0.118, 0.393].entries()) {
    const stand = group(a, x, 0.232, 0.265 + 0.029 * Math.sin(i * 83), 0.26 * Math.cos(27 * i))
    pillars(stand, 0, 0, 0, [0.91, 0.761, 1.04, 0.84][i], i % 2 ? silver : gold)
  }
  for (const [i, x] of [-0.351, 0, 0.351].entries()) {
    const stand = group(a, x, 0.847, 0.277, 0.197 * Math.sin(i * 67))
    cup(stand, 0, 0, 0, [0.945, 1.276, 1.036][i], i === 2 ? silver : gold)
  }
  for (const [i, x] of [-0.382, -0.123, 0.151, 0.393].entries()) {
    const plate = group(a, x, 1.353, 0.293, 0.16 - 0.13 * i)
    const w = 0.177 + 0.012 * (i % 3),
      h = i % 2 ? 0.285 : 0.345
    plate.rotation.x = -0.23
    timber(plate, i === 2 ? plinth : cherry, 0, h / 2, 0, w, h, 0.022, 0.004)
    box(plate, i % 2 ? brass : steel, 0, h / 2, 0.013, w - 0.022, h - 0.026, 0.006)
    box(plate, enamel, 0, h / 2, 0.018, w - 0.031, h - 0.034, 0.004)
    stud(plate, gold, 0, h * 0.68, 0.023, 0.038, 0.008, 28)
    stud(plate, bronze, 0, h * 0.68, 0.028, 0.032, 0.006, 28)
    stud(plate, gold, 0, h * 0.68, 0.033, 0.025, 0.005, 6)
    graphic(plate, 'award' + i, 0, h * 0.313, 0.0206, w - 0.046, h * 0.299, 235, (c, width, height) => {
      c.fillStyle = '#2d2620'
      c.fillRect(-4, -4, width + 8, height + 8)
      c.fillStyle = '#cfb47e'
      c.textAlign = 'center'
      c.font = '20px Georgia,serif'
      c.fillText('McCONNELL HALL', width / 2, height * 0.237, width - 12)
      c.fillRect(22, height * 0.32, width - 44, 1.6)
      c.font = 'italic 24px Georgia,serif'
      c.fillText(
        ['Leadership', 'Community', 'Service', 'Excellence'][i],
        width / 2,
        height * 0.551,
        width - 16,
      )
      c.font = '14px Georgia,serif'
      c.fillText('University of North Texas', width / 2, height * 0.781, width - 12)
    })
  }
  block(7.763, z, 0.517, 1.149, true)
}

export function display(p, block) {
  const a = group(p, screen.x, 0, screen.z, quarter)
  const bezel = mat(0x151618, 0.22, 0.29)
  const face = mat(0x101216, 0.099, 0.46)
  const body = mat(0x212223, 0.385, 0.21, { bumpMap: tex('varnish.jpg', 1, 2, false), bumpScale: 0.00008 })
  mesh(a, easedBox(0.695, 0.016, 0.398, 0.006), rubber, 0, 0.008, -0.042)
  mesh(a, easedBox(0.735, 0.035, 0.466, 0.014), body, 0, 0.028, -0.042)
  mesh(a, easedBox(0.714, 1.812, 0.163, 0.025), body, 0, 0.9395, -0.126)
  mesh(a, easedBox(0.77, 1.855, 0.079, 0.024), bezel, 0, 0.9595, -0.044)
  mesh(a, easedBox(0.758, 1.806, 0.015, 0.006), face, 0, 0.9725, -0.008)
  box(a, bezel, 0, 0.704, 0.0011, 0.721, 0.003, 0.0012)
  for (const side of [-1, 1]) {
    const edge = group(a, 0.358 * side, 0.951, -0.139, side * quarter)
    for (let j = 0; j < 19; j++) box(edge, black, 0, 0.58 + j * 0.009, 0, 0.082, 0.0045, 0.005)
    box(edge, rubber, 0, -0.572, 0.002, 0.085, 0.128, 0.008, 0.003)
    for (let j = 0; j < 5; j++) stud(edge, steel, 0.005, -0.607 + 0.017 * j, 0.007, 0.0046, 0.005, 16)
  }
  const logo = canvas(384, 80, (c, w, h) => {
    c.fillStyle = '#fff'
    c.font = 'bold 58px Georgia,serif'
    c.textAlign = 'center'
    c.fillText('ViewSonic', w / 2, h * 0.731, w * 0.955)
  })
  const print = mat(0xebe6d7, 0.42, 0.1, { map: logo, alphaTest: 0.25 })
  plane(a, print, 0, 0.585, 0.002, 0.178, 0.037)
  stud(a, black, 0, 1.855, 0.001, 0.009, 0.009, 24)
  stud(a, steel, 0, 1.855, 0.006, 0.003, 0.003, 18)
  footprint(a, 0, 0, -0.045, 0.725, 0.421, 0.016)
  block(screen.x - 0.042, screen.z, 0.466, 0.77, true)
  const lamp = group(p, kiosk.wall - kiosk.recess / 2, kiosk.soffit, screen.z)
  const frost = mat(0xfff2de, 0.38, 0, { emissive: 0xffecd2, emissiveIntensity: 1.34 })
  cylinder(lamp, bronze, 0, -0.008, 0, 0.153, 0.022, 36)
  cylinder(lamp, white, 0, -0.031, 0, 0.139, 0.032, 36)
  const opal = new T.SphereGeometry(0.131, 40, 12, 0, Math.PI * 2, quarter, quarter)
  opal.scale(1, 0.622, 1)
  mesh(lamp, opal, frost, 0, -0.046, 0).userData.lampArea = 0.042
  box(
    p,
    ochre,
    kiosk.wall - kiosk.recess * 0.5,
    (2.98 + kiosk.soffit) / 2,
    screen.z,
    kiosk.recess,
    2.98 - kiosk.soffit,
    kiosk.front - kiosk.back,
  )
}
