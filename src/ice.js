import { font } from './font.js'
import * as T from 'three'
import { box, canvas, cylinder, easedBox, mat, mesh, plane } from './kit.js'

function brushedSteel() {
  let seed = 1984
  const random = () => (seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296
  const grain = canvas(512, 1024, (c, w, h) => {
    c.fillStyle = '#f2f2f2'
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < 10500; i++) {
      c.fillStyle = i % 2 ? '#fff' : '#545454'
      c.globalAlpha = 0.005 + 0.034 * random()
      c.fillRect(random() * (w + 200) - 200, random() * h, 7 + 198 * random(), 0.3 + random())
    }
    c.globalAlpha = 1
    const ripple = c.createLinearGradient(0, 0, w, 6)
    for (let i = 0; i <= 20; i++)
      ripple.addColorStop(i / 20, 'rgba(53,49,45,' + (i % 20 ? random() * 0.055 : 0) + ')')
    c.fillStyle = ripple
    c.fillRect(0, 0, w, h)
  })
  const finish = canvas(256, 512, (c, w, h) => {
    c.fillStyle = '#aeaeae'
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < 125; i++) {
      const x = random() * w,
        y = random() * h,
        r = 10 + 64 * random()
      const fade = c.createRadialGradient(x, y, 0, x, y, r)
      fade.addColorStop(0, i % 2 ? '#ffffff66' : '#443e363f')
      fade.addColorStop(1, '#80808000')
      c.fillStyle = fade
      c.fillRect(x - r, y - r, 2 * r, 2 * r)
    }
    for (let i = 0; i < 1600; i++) {
      c.fillStyle = i % 2 ? '#ffffff1d' : '#23232316'
      c.fillRect(random() * 340 - 90, random() * h, 4 + random() * 106, random() * 1.6)
    }
  })
  finish.colorSpace = T.NoColorSpace
  finish.format = T.RGFormat
  for (const t of [grain, finish]) t.wrapS = t.wrapT = T.RepeatWrapping
  return mat(0xe5edf2, 0.36, 0.65, { map: grain, bumpMap: grain, bumpScale: 0.0003, roughnessMap: finish })
}

function decals(parent) {
  const art = canvas(512, 1024, (c) => {
    const fill = (color, x, y, w, h) => {
      c.fillStyle = color
      c.fillRect(x, y, w, h)
    }
    const text = (line, x, y, size, color = '#202122') => {
      c.font = font(size, 'bold')
      c.fillStyle = color
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.fillText(line, x, y)
    }
    fill('#fcfaf3', 0, 0, 512, 1024)
    const lines = [
      'Please hold your',
      'cup under the',
      'ice chute',
      'before pressing',
      'the button.',
      'Thank you!',
    ]
    lines.forEach((s, i) => text(s, 256, 119 + i * 78 + (i === 5 ? 26 : 0), 46))
    fill('#212326', 0, 655, 512, 95)
    for (const [x, color, title] of [
      [102, '#95c7a6', 'POWER'],
      [256, '#d0d7da', 'CLEAN'],
      [410, '#ab5947', 'SERVICE'],
    ]) {
      c.beginPath()
      c.arc(x, 685, 10, 0, Math.PI * 2)
      c.fillStyle = color
      c.fill()
      text(title, x, 720, 17, '#dbdcdf')
    }
    fill('#24282b', 0, 765, 260, 83)
    text('PUSH FOR ICE', 130, 806, 27, '#f3f3ef')
    fill('#a22e21', 285, 767, 220, 42)
    text('CAUTION', 395, 789, 29, '#fff')
    text('MOVING PARTS', 395, 834, 19)
    text('WATER FILTER', 138, 920, 27)
    fill('#386585', 0, 944, 274, 9)
    text('REPLACE CARTRIDGE', 138, 977, 18)
    fill('#afb4b6', 304, 881, 208, 103)
    text('ICE', 408, 932, 73, '#383e41')
  })
  const printed = mat(0xffffff, 0.59, 0, { map: art })
  return function patch(x, y, z, w, h, u, v, du, dv, yaw = 0, step = 0.035) {
    const label = plane(parent, printed, x, y, z, w, h, yaw, 0, step)
    const uv = label.geometry.attributes.uv
    for (let i = 0; i < uv.count; i++)
      uv.setXY(i, (u + du * uv.getX(i)) / 512, 1 - (v + dv * (1 - uv.getY(i))) / 1024)
    return label
  }
}

function casework(parent, material, width, bottom, top, back, front, r = 0.004) {
  const g = easedBox(width, top - bottom, front - back, r)
  mesh(parent, g, material, 0, (top + bottom) / 2, (front + back) / 2)
}

function profile(parent, material, shape, back, front, round = 0.0015) {
  const face = new T.ExtrudeGeometry(shape, {
    depth: front - back - 2 * round,
    curveSegments: 15,
    bevelEnabled: !!round,
    bevelThickness: round,
    bevelSize: round,
    bevelSegments: 1,
  })
  mesh(parent, face, material, 0, 0, back + round)
}

function dispenser(p, steel, trim, charcoal, dark, patch) {
  casework(p, steel, 0.758, 0.158, 0.574, 0.8, 0.922)
  casework(p, steel, 0.758, 0.997, 1.338, 0.8, 0.922)
  box(p, dark, 0, 0.7855, 0.805, 0.752, 0.423, 0.01)
  const opening = new T.Path()
    .moveTo(-0.192, 0.585)
    .lineTo(0.192, 0.585)
    .lineTo(0.192, 0.925)
    .quadraticCurveTo(0.192, 0.971, 0.143, 0.971)
    .lineTo(-0.143, 0.971)
    .quadraticCurveTo(-0.192, 0.971, -0.192, 0.925)
    .closePath()
  const well = new T.Shape()
    .moveTo(-0.378, 0.574)
    .lineTo(-0.378, 0.997)
    .lineTo(0.378, 0.997)
    .lineTo(0.378, 0.574)
    .closePath()
  well.holes.push(opening)
  profile(p, charcoal, well, 0.81, 0.922, 0)
  const crest = (shape) =>
    shape
      .bezierCurveTo(-0.19, 0.997, -0.17, 1.083, 0, 1.083)
      .bezierCurveTo(0.17, 1.083, 0.19, 0.997, 0.269, 0.997)
  const hood = crest(new T.Shape().moveTo(-0.378, 0.574).lineTo(-0.378, 0.997).lineTo(-0.269, 0.997))
    .lineTo(0.378, 0.997)
    .lineTo(0.378, 0.574)
    .lineTo(0.213, 0.574)
    .quadraticCurveTo(0.19, 0.545, 0.15, 0.545)
    .lineTo(-0.15, 0.545)
    .quadraticCurveTo(-0.19, 0.545, -0.213, 0.574)
    .closePath()
  hood.holes.push(opening)
  profile(p, charcoal, hood, 0.922, 0.938, 0)
  const arch = crest(new T.Shape().moveTo(-0.269, 0.997))
    .bezierCurveTo(0.196, 1.018, 0.17, 1.099, 0, 1.099)
    .bezierCurveTo(-0.17, 1.099, -0.196, 1.018, -0.269, 0.997)
    .closePath()
  profile(p, trim, arch, 0.922, 0.941, 0)
  box(p, dark, 0, 1.024, 0.942, 0.162, 0.065, 0.008, 0.004)
  box(p, trim, 0, 1.024, 0.95, 0.149, 0.053, 0.008, 0.004)
  patch(0, 1.024, 0.955, 0.139, 0.043, 3, 768, 254, 76)

  for (const side of [-1, 1]) {
    box(p, dark, side * 0.063, 0.939, 0.868, 0.009, 0.064, 0.116)
    for (let i = 0; i < 3; i++)
      box(p, charcoal, side * (0.067 + i * 0.016), 0.775, 0.812, 0.005, 0.243, 0.004)
  }
  box(p, dark, 0, 0.942, 0.921, 0.117, 0.058, 0.01)
  box(p, charcoal, 0, 0.922, 0.929, 0.135, 0.016, 0.006)
  box(p, trim, 0, 0.919, 0.9325, 0.126, 0.003, 0.001)

  box(p, dark, 0, 0.593, 0.9025, 0.368, 0.016, 0.185, 0.005)
  for (const s of [-1, 1]) {
    box(p, charcoal, 0.178 * s, 0.613, 0.8965, 0.012, 0.024, 0.173)
    box(p, dark, 0.112 * s, 0.604, 0.8965, 0.008, 0.006, 0.173)
  }
  box(p, charcoal, 0, 0.613, 0.989, 0.368, 0.024, 0.012, 0.004)
  for (let i = 0; i < 13; i++) box(p, trim, 0, 0.609, 0.822 + i * 0.0127, 0.34, 0.004, 0.004)
}

function filter(p, ivory, trim, dark, patch) {
  const x = 0.66,
    z = 0.105
  box(p, trim, x, 0.51, 0.047, 0.103, 0.083, 0.022)
  box(p, dark, x, 0.51, z, 0.106, 0.054, 0.094, 0.008)
  cylinder(p, ivory, x, 0.474, z, 0.032, 0.018)
  mesh(p, new T.CylinderGeometry(0.032, 0.043, 0.022, 20), ivory, x, 0.454, z)
  cylinder(p, ivory, x, 0.321, z, 0.043, 0.244, 20)
  mesh(p, new T.CylinderGeometry(0.043, 0.036, 0.01, 20), ivory, x, 0.194, z)
  const tag = patch(x, 0.358, z, 0.093, 0.043, 6, 884, 262, 129, 0.18, 0.009)
  const pos = tag.geometry.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const a = pos.getX(i) / 0.044
    pos.setXYZ(i, Math.sin(a) * 0.044, pos.getY(i), Math.cos(a) * 0.044)
  }
  tag.geometry.computeVertexNormals()
  cylinder(p, trim, x, 0.618, 0.051, 0.031, 0.03).rotation.x = Math.PI / 2
  cylinder(p, dark, x, 0.618, 0.078, 0.014, 0.024).rotation.x = Math.PI / 2
  box(p, trim, x, 0.618, 0.105, 0.03, 0.03, 0.03, 0.004)
  cylinder(p, dark, x - 0.021, 0.618, 0.105, 0.011, 0.012, 8).rotation.z = Math.PI / 2
  cylinder(p, dark, 0.383, 1.225, 0.125, 0.016, 0.006, 12).rotation.z = Math.PI / 2
  cylinder(p, trim, 0.392, 1.225, 0.125, 0.011, 0.012, 8).rotation.z = Math.PI / 2
  for (const side of [-1, 1])
    cylinder(p, trim, x + side * 0.065, 0.51, z, 0.011, 0.024, 8).rotation.z = Math.PI / 2
  for (const line of [
    [
      [0.583, 0.51, z],
      [0.558, 0.51, z],
      [0.535, 0.51, 0.113],
      [0.487, 0.583, 0.133],
      [0.51, 0.915, 0.151],
      [0.453, 1.182, 0.133],
      [0.424, 1.225, 0.125],
      [0.398, 1.225, 0.125],
    ],
    [
      [0.737, 0.51, z],
      [0.761, 0.51, z],
      [0.786, 0.5, z],
      [0.794, 0.413, 0.126],
      [0.68, 0.33, 0.185],
      [0.467, 0.361, 0.158],
      [0.455, 0.537, 0.128],
      [0.58, 0.618, z],
      [0.633, 0.618, z],
    ],
  ]) {
    const curve = new T.CatmullRomCurve3(line.map((v) => new T.Vector3(...v)))
    mesh(p, new T.TubeGeometry(curve, 48, 0.005, 7), ivory, 0, 0, 0)
  }
}

function rubberMat(p) {
  const map = canvas(512, 768, (c, w, h) => {
    c.fillStyle = '#333536'
    c.fillRect(0, 0, w, h)
    c.strokeStyle = '#24272a'
    c.lineWidth = 4
    c.strokeRect(13, 16, w - 26, h - 32)
    for (let y = 24; y < h - 24; y += 16) {
      c.fillStyle = '#484a4b'
      c.fillRect(19, y, w - 38, 8)
      c.fillStyle = '#595a5b'
      c.fillRect(19, y, w - 38, 2)
      c.fillStyle = '#1a1b1b'
      c.fillRect(19, y + 9, w - 38, 4)
    }
    for (let i = 0; i < 2800; i++) {
      c.fillStyle = i % 2 ? '#b6b3b217' : '#08080822'
      c.fillRect((i * 173 + i * i * 11) % w, (i * 93 + i * i * 53) % h, 1 + (i % 3), 1)
    }
  })
  const rubber = mat(0xb6b9b8, 0.8, 0, { map, bumpMap: map, bumpScale: 0.0016 })
  casework(p, rubber, 0.61, 0, 0.009, 0.915, 1.725, 0.003)
}

export function iceMachine(parent) {
  const p = parent,
    steel = brushedSteel(),
    trim = mat(0xc9d1d5, 0.23, 0.65),
    charcoal = mat(0x404447, 0.39, 0.06),
    dark = mat(0x1e2124, 0.43),
    ivory = mat(0xeae9e2, 0.47),
    patch = decals(p)
  for (const x of [-0.311, 0.311]) {
    for (const z of [0.144, 0.849]) {
      cylinder(p, dark, x, 0.007, z, 0.026, 0.014, 12)
      cylinder(p, trim, x, 0.026, z, 0.016, 0.024, 8)
      mesh(p, new T.CylinderGeometry(0.027, 0.02, 0.096, 12), charcoal, x, 0.086, z)
      cylinder(p, dark, x, 0.14, z, 0.034, 0.012, 12)
    }
  }
  box(p, dark, 0, 0.152, 0.497, 0.743, 0.012, 0.812)
  casework(p, steel, 0.76, 0.158, 1.338, 0.075, 0.8)
  dispenser(p, steel, trim, charcoal, dark, patch)
  casework(p, trim, 0.762, 1.338, 1.35, 0.075, 0.925, 0.003)
  box(p, dark, 0, 1.356, 0.389, 0.749, 0.012, 0.614)
  casework(p, steel, 0.76, 1.362, 2.084, 0.075, 0.673)
  box(p, dark, 0, 1.723, 0.6745, 0.75, 0.714, 0.003)
  casework(p, steel, 0.758, 1.362, 2.084, 0.676, 0.694, 0.004)
  casework(p, trim, 0.762, 2.084, 2.1, 0.075, 0.694, 0.003)

  const brow = new T.Shape()
    .moveTo(-0.378, 2.036)
    .lineTo(-0.206, 2.036)
    .bezierCurveTo(0.135, 2.076, 0.109, 1.999, 0.378, 1.999)
    .lineTo(0.378, 2.096)
    .lineTo(-0.378, 2.096)
    .closePath()
  profile(p, trim, brow, 0.694, 0.704)
  patch(-0.294, 2.066, 0.705, 0.15, 0.049, 4, 658, 504, 89)
  patch(-0.296, 2.006, 0.695, 0.087, 0.035, 286, 766, 218, 89)
  patch(0.309, 2.046, 0.705, 0.083, 0.035, 308, 885, 200, 94)
  for (const x of [-0.353, 0.353]) {
    for (const [y, z] of [
      [0.187, 0.922],
      [1.307, 0.922],
      [1.394, 0.694],
      [1.985, 0.694],
    ]) {
      cylinder(p, charcoal, x, y, z + 0.0006, 0.006, 0.0012, 10).rotation.x = Math.PI / 2
      cylinder(p, trim, x, y, z + 0.002, 0.0047, 0.0016, 6).rotation.x = Math.PI / 2
    }
  }
  for (let i = 0; i < 18; i++) {
    const y = 1.49 + i * 0.023
    box(p, dark, -0.3805, y, 0.277, 0.001, 0.009, 0.285)
    box(p, trim, -0.382, y + 0.006, 0.277, 0.004, 0.003, 0.285)
  }
  const notice = patch(0.3813, 1.646, 0.376, 0.216, 0.279, 3, 2, 506, 647, Math.PI / 2)
  notice.rotateZ(-0.014)
  const paper = notice.geometry.attributes.position
  for (let i = 0; i < paper.count; i++) {
    const x = paper.getX(i),
      y = paper.getY(i)
    paper.setZ(i, 0.0012 * Math.cos(x * 48 + y * 13) + 0.003 * (x / 0.108) ** 6)
  }
  notice.geometry.computeVertexNormals()
  for (const s of [-1, 1])
    box(p, ivory, 0.383, 1.646 + 0.137 * s, 0.376, 0.0007, 0.017, 0.087).rotation.x = 0.028 * s
  filter(p, ivory, trim, dark, patch)
  rubberMat(p)
}
