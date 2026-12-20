import { font } from './font.js'
import * as T from 'three'
import { tex, mat, wood, easedBox, box, mesh, cylinder, group, plane, canvas } from './kit.js'
import {
  butter,
  sand,
  ivory,
  edge,
  oak,
  tawny,
  white,
  bronze,
  rubber,
  steel,
  black,
  matte,
  alarm,
  porcelain,
  label,
  power,
  wainscot,
  reveal,
  stud,
  tube,
  louver,
  plaster,
} from './fixtures.js'
import { aisleX, stage } from './floor.js'
import { board, column } from './millwork.js'
import { booth, radioFace } from './booth.js'
import { iceMachine } from './ice.js'

const PI = Math.PI
const wallX = 10.98,
  end = 10.98
const entrance = 9.15,
  span = 2.88,
  sideDoor = 10.23
const clear = mat(0xb6c3bd, 0.071, 0.35, {
  transparent: true,
  opacity: 0.235,
  depthWrite: false,
  side: T.DoubleSide,
})
clear.userData.finish = 'glazing'
const doorframe = wood(0x744c38)
const leaf = wood(0xa6765d)
const pull = mat(0xc3b5a1, 0.235, 0.72)
pull.userData.finish = 'pull'
leaf.bumpScale = 0.000105
leaf.userData.finish = 'veneer'
leaf.userData.keepDetail = true

function clock(p) {
  const a = group(p, 2.23, 2.79, 0.046)
  stud(a, black, 0, 0, 0, 0.169, 0.091, 42)
  stud(a, steel, 0, 0, 0.05, 0.162, 0.02, 42)
  const map = canvas(384, 384, (c) => {
    c.fillStyle = '#fffaf2'
    c.fillRect(0, 0, 384, 384)
    c.translate(192, 192)
    c.fillStyle = '#18201f'
    c.font = font(33, 'bold')
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    for (let i = 1; i <= 60; i++) {
      const theta = (PI * i) / 30
      c.save()
      c.rotate(theta)
      c.fillRect(-1, -182, i % 5 ? 2 : 4, i % 5 ? 8 : 16)
      c.restore()
      if (i % 5 === 0) c.fillText(i / 5, 142 * Math.sin(theta), -142 * Math.cos(theta))
    }
    for (const [a, w, len] of [
      [3.49, 9, 95],
      [4.19, 6, 129],
      [0.81, 3, 141],
    ]) {
      c.save()
      c.rotate(a)
      if (w === 3) c.fillStyle = '#a32324'
      c.fillRect(-w / 2, -len, w, len + 15)
      c.restore()
    }
  })
  mesh(a, new T.CircleGeometry(0.153, 42), mat(0xffffff, 0.33, 0, { map }), 0, 0, 0.062)
}
function returnAir(p, x) {
  const a = group(p, x, 3.45, 0.279)
  box(a, bronze, 0, 0, 0, 1.02, 0.181, 0.013)
  box(a, black, 0, 0, 0.009, 0.984, 0.15, 0.009)
  for (let i = -3; i < 4; i++) box(a, matte, 0, i * 0.02, 0.018, 0.984, 0.008, 0.017).rotation.x = -0.48
  for (let i = -1; i < 2; i++) box(a, bronze, 0.311 * i, 0, 0.019, 0.009, 0.155, 0.021)
}

function lobby(p) {
  const paint = mat(0xe2d5b3, 0.89)
  const teal = mat(0x586d72, 0.71)
  const lamp = mat(0xe9ded2, 0.56, 0, { emissive: 0xffefda, emissiveIntensity: 3.5 })
  box(p, paint, 0, 1.53, -4.13, 3.3, 3.06, 0.14)
  box(p, paint, 0, 2.923, -2.02, 3.23, 0.09, 4.18)
  for (const s of [-1, 1]) {
    const a = group(p, s * 1.45, 0, -2.05, (-s * PI) / 2)
    const offset = s * 1.14
    box(a, paint, 0, 2.55, -0.051, 4.14, 0.82, 0.1)
    for (const [l, r] of [
      [-2.07, offset - 0.51],
      [offset + 0.51, 2.07],
    ]) {
      const center = (l + r) / 2
      box(a, paint, center, 1.07, -0.051, r - l, 2.14, 0.1)
      box(a, teal, center, 0.55, 0.003, r - l, 1.1, 0.015)
      box(a, edge, center, 1.12, 0.026, r - l, 0.043, 0.055)
      box(a, rubber, center, 0.049, 0.023, r - l, 0.098, 0.028)
    }
    reveal(a, offset, 0.008, 1.02, 2.14, bronze)
    const recess = group(a, offset, 0, 0)
    for (const i of [-1, 1]) box(recess, bronze, 0.542 * i, 1.07, -0.33, 0.067, 2.14, 0.67)
    box(recess, s > 0 ? teal : rubber, 0, 1.099, -0.659, 1.123, 2.2, 0.06)
    box(recess, rubber, 0, 2.176, -0.33, 1.05, 0.06, 0.67)
    box(recess, oak, 0, -0.024, -0.38, 1.05, 0.044, 0.54)
    if (s < 0) {
      const notices = group(a, 0.6, 1.78, 0.023)
      box(notices, edge, 0, 0, 0, 2.16, 1.08, 0.046)
      box(notices, ivory, 0, 0, 0.023, 2.112, 1.032, 0.009)
      for (const [x, y, angle, color] of [
        [-0.78, 0.18, -0.018, teal],
        [-0.41, -0.09, 0.074, matte],
        [-0.05, 0.21, 0.008, bronze],
        [0.34, 0.075, -0.036, alarm],
        [0.77, 0.17, -0.085, teal],
        [0.68, -0.24, 0.041, bronze],
      ]) {
        const paper = group(notices, x, y, 0.03)
        paper.rotation.z = angle
        box(paper, white, 0, 0, 0, 0.264, 0.349, 0.003)
        box(paper, color, 0, 0.078, 0.002, 0.222, 0.102, 0.002)
        for (let i = 0; i < 5; i++) box(paper, matte, 0, -0.008 - i * 0.018, 0.002, 0.218, 0.006, 0.002)
        stud(paper, bronze, 0, 0.158, 0.004, 0.006, 0.007)
      }
    }
  }
  for (const z of [-1.02, -3.07]) {
    box(p, porcelain, 0, 2.845, z, 1.24, 0.07, 0.34)
    box(p, lamp, 0, 2.804, z, 1.2, 0.017, 0.3).userData.lampArea = 0.3
  }
  box(p, teal, 0, 0.55, -4.05, 3.06, 1.1, 0.026)
  box(p, edge, 0, 1.12, -4.035, 3.06, 0.043, 0.055)
  box(p, rubber, 0, 0.049, -4.032, 3.06, 0.098, 0.028)
  box(p, wood(0xc6905f, 1.2, 2.4), 0, -0.046, -2.045, 3.2, 0.09, 4.15)
}

function veneer(p, i, y, w, h, glazed = false) {
  const g = new T.BoxGeometry(w, h, 0.056, glazed ? 34 : 13, glazed ? 77 : 29, 1)
  const { position, uv } = g.attributes
  if (glazed) {
    const insidePane = (j) =>
      Math.abs(position.getX(j)) < 0.31 && Math.abs(position.getY(j) + y - 1.541) < 0.31
    const indices = g.index.array
    const frame = []
    for (let j = 0; j < indices.length; j += 3) {
      const a = indices[j],
        b = indices[j + 1],
        c = indices[j + 2]
      if (!(insidePane(a) && insidePane(b) && insidePane(c))) frame.push(a, b, c)
    }
    g.setIndex(frame)
    g.clearGroups()
  }
  const grainStart = [0.31, 0.07, 0.64, 0.53][i + 1]
  for (let j = 0; j < uv.count; j++) {
    const along = (position.getY(j) + y) * (0.354 + 0.019 * i)
    const across = position.getX(j) * 0.61 + i * 0.305
    uv.setXY(j, grainStart + along, across)
  }
  mesh(p, g, leaf, 0, y, -0.006)
}

function entryDoor(p, i) {
  const a = group(p, i * 0.96, 0, 0)
  const hinge = i === -1 ? -1 : 1
  veneer(a, i, 1.0695, 0.947, 2.091, true)
  for (const side of [-1, 1]) {
    for (const z of [0.023, -0.035]) {
      box(a, doorframe, 0.311 * side, 1.541, z, 0.018, 0.626, 0.015, 0.002)
      box(a, doorframe, 0, 1.541 + side * 0.304, z, 0.604, 0.018, 0.015, 0.002)
    }
    box(a, bronze, 0.304 * side, 1.541, -0.006, 0.01, 0.584, 0.048)
    box(a, bronze, 0, 1.541 + side * 0.299, -0.006, 0.618, 0.014, 0.048)
  }
  plane(a, clear, 0, 1.541, -0.006, 0.607, 0.598)
  plane(a, clear, 0, 2.385, -0.032, 0.945, 0.41)
  const hx = -hinge * 0.371
  for (const y of [0.265, 1.067, 1.9]) {
    box(a, matte, 0.437 * hinge, y, 0.024, 0.04, 0.116, 0.006)
    cylinder(a, steel, 0.46 * hinge, y, 0.03, 0.007, 0.125, 10)
  }
  box(a, steel, hinge * 0.274, 2.041, 0.067, 0.303, 0.078, 0.084, 0.009)
  box(a, matte, hinge * 0.12, 2.102, 0.11, 0.248, 0.016, 0.022).rotation.y = hinge * 0.32
  box(a, matte, hinge * 0.083, 2.121, 0.091, 0.206, 0.015, 0.018).rotation.y = -hinge * 0.56
  cylinder(a, steel, hinge * 0.004, 2.111, 0.15, 0.016, 0.047)
  const plate = new T.Shape()
    .moveTo(0, 0.206)
    .bezierCurveTo(0.2, 0.141, 0.2, -0.141, 0, -0.206)
    .closePath()
  const shield = new T.ExtrudeGeometry(plate, {
    depth: 0.004,
    bevelSegments: 1,
    bevelSize: 0.0015,
    bevelThickness: 0.001,
  })
  mesh(a, shield, pull, -hinge * 0.429, 0.966, hinge > 0 ? 0.024 : 0.028).rotation.y = hinge > 0 ? 0 : PI
  for (const side of [-1, 1]) {
    const grip = group(a, hx, 0, side === 1 ? 0 : -0.012, side === 1 ? 0 : PI)
    const bend = side < 0 ? -hinge * 0.048 : 0
    for (const y of [0.851, 1.081]) stud(grip, pull, 0, y, 0.03, 0.023, 0.018, 20)
    tube(
      grip,
      pull,
      [
        [0, 0.851, 0.038],
        [bend * 0.72, 0.851, 0.082],
        [bend, 0.874, 0.103],
        [bend, 1.058, 0.103],
        [bend * 0.72, 1.081, 0.082],
        [0, 1.081, 0.038],
      ],
      0.013,
      16,
    )
  }
  stud(a, steel, hx, 1.165, 0.027, 0.022, 0.014, 18)
  box(a, black, hx, 1.165, 0.035, 0.004, 0.016, 0.002)
}

function entry(a) {
  lobby(a)
  reveal(a, 0, 0.032, span, 2.575, doorframe)
  box(a, steel, 0, 0.003, -0.016, span, 0.006, 0.125)
  box(a, doorframe, 0, 2.157, -0.025, span, 0.076, 0.116)
  box(a, rubber, 0, 2.117, -0.006, span, 0.006, 0.042)
  box(a, doorframe, 0, 2.61, -0.037, span, 0.077, 0.073)
  for (const side of [-1, 1]) {
    box(a, doorframe, side * 0.48, 2.384, -0.026, 0.046, 0.392, 0.093)
    box(a, bronze, side * 0.48, 1.064, -0.014, 0.01, 2.119, 0.036)
    box(a, rubber, side * 0.48, 1.064, -0.006, 0.014, 2.119, 0.024)
    box(a, bronze, side * 1.43, 1.064, -0.017, 0.028, 2.119, 0.054)
    box(a, doorframe, side * 1.445, 1.287, -0.037, 0.048, 2.574, 0.073)
  }
  for (const i of [-1, 0, 1]) entryDoor(a, i)
  box(a, butter, 0, 3.091, 0.08, 3.19, 0.912, 0.224)
}

function serviceDoor(a) {
  reveal(a, 0, 0.033, 0.944, 2.134, doorframe)
  box(a, rubber, 0, 1.067, -0.06, 0.953, 2.134, 0.049)
  box(a, steel, 0, 0.004, -0.016, 0.944, 0.008, 0.125)
  veneer(a, 2, 1.07, 0.933, 2.118)
  for (const y of [0.265, 1.067, 1.9]) cylinder(a, steel, 0.469, y, 0.031, 0.008, 0.125, 12)
  stud(a, steel, -0.389, 1.011, 0.03, 0.04, 0.018, 26)
  stud(a, matte, -0.389, 1.011, 0.06, 0.011, 0.047, 16)
  box(a, steel, -0.327, 1.011, 0.085, 0.155, 0.021, 0.025, 0.008)
  stud(a, steel, -0.389, 1.093, 0.027, 0.021, 0.012)
  box(a, black, -0.389, 1.094, 0.034, 0.004, 0.016, 0.002)
}

function switches(a) {
  for (const y of [1.34, 1.491]) {
    box(a, porcelain, 0, y, 0.01, 0.209, 0.128, 0.019, 0.005)
    for (let i = -1; i <= 1; i++) {
      box(a, white, i * 0.064, y, 0.023, 0.043, 0.073, 0.011, 0.003).rotation.x = i * 0.169
      for (const s of [-1, 1]) stud(a, matte, i * 0.064, y + s * 0.049, 0.02, 0.002, 0.002)
    }
  }
}

function recycling(p) {
  const blueBin = mat(0x245495, 0.54, 0, { bumpMap: tex('paint.jpg', 1, 1, false), bumpScale: 0.00022 })
  const dark = mat(0x142f51, 0.74)
  mesh(p, easedBox(0.483, 0.728, 0.429, 0.039), blueBin, 0, 0.386, 0)
  box(p, dark, 0, 0.022, 0, 0.438, 0.042, 0.394, 0.019)
  box(p, dark, 0, 0.749, 0, 0.501, 0.025, 0.453, 0.01)
  const lid = new T.Shape()
  lid.moveTo(-0.215, 0.234).lineTo(0.215, 0.234)
  for (const s of [1, -1]) {
    lid.quadraticCurveTo(s * 0.264, s * 0.234, s * 0.264, s * 0.188)
    lid.lineTo(s * 0.264, -s * 0.188)
    lid.quadraticCurveTo(s * 0.264, -s * 0.234, s * 0.215, -s * 0.234)
    lid.lineTo(-s * 0.215, -s * 0.234)
  }
  const slot = new T.Path()
  slot.absarc(0.104, 0, 0.064, -PI / 2, PI / 2)
  slot.absarc(-0.104, 0, 0.064, PI / 2, 1.5 * PI)
  lid.holes.push(slot)
  const top = new T.ExtrudeGeometry(lid, {
    depth: 0.05,
    bevelThickness: 0.009,
    bevelSize: 0.007,
    bevelSegments: 3,
    curveSegments: 10,
  })
  mesh(p, top, blueBin, 0, 0.771, 0).rotation.x = -PI / 2
  box(p, black, 0, 0.763, 0, 0.35, 0.006, 0.14)
  const logo = canvas(384, 288, (c) => {
    c.fillStyle = '#eeeef3'
    c.textAlign = 'center'
    c.font = font(46, 'bold')
    c.fillText('RECYCLE', 192, 267)
    c.translate(192, 116)
    for (let i = 0; i < 3; i++) {
      c.beginPath()
      const arrow = [
        [-92, -18],
        [-37, -108],
        [-4, -108],
        [18, -70],
        [34, -78],
        [19, -28],
        [-32, -42],
        [-14, -52],
        [-25, -70],
        [-58, 1],
      ]
      for (const [x, y] of arrow) c.lineTo(x, y)
      c.fill()
      c.rotate((2 * PI) / 3)
    }
  })
  plane(p, mat(0xffffff, 0.65, 0, { map: logo, alphaTest: 0.5 }), 0, 0.478, 0.215, 0.29, 0.218)
}

function iceWindow(p) {
  const cool = mat(0x61878e, 0.64, 0, { emissive: 0x71979f, emissiveIntensity: 0.35 })
  const light = mat(0xcbd5d7, 0.63, 0, { emissive: 0xb3cfdd, emissiveIntensity: 0.48 })
  box(p, cool, 1.24, 1.4, -0.9, 0.06, 2.78, 1.51)
  box(p, cool, -1.24, 1.4, -0.9, 0.06, 2.78, 1.51)
  box(p, cool, 0, 1.4, -1.634, 2.54, 2.84, 0.095)
  box(p, light, 0, 2.743, -0.899, 2.5, 0.048, 1.514).userData.lampArea = 0.24
  box(p, ivory, 0, 0.04, -0.899, 2.5, 0.081, 1.515)
  box(p, steel, -0.43, 1.02, -1.36, 1.19, 2.04, 0.409)
  box(p, matte, -0.43, 2.04, -1.35, 1.235, 0.034, 0.49)
  for (const x of [-0.68, -0.18]) {
    box(p, matte, x, 1.485, -1.15, 0.011, 1.054, 0.011)
    box(p, steel, x + 0.052, 1.61, -1.12, 0.023, 0.245, 0.056, 0.009)
  }
  for (const y of [0.977, 2.237]) {
    box(p, matte, 0, y, -0.051, 1.964, 0.061, 0.211)
    box(p, steel, 0, y, 0.06, 1.962, 0.042, 0.02, 0.003)
  }
  for (const x of [-0.95, 0.95]) box(p, matte, x, 1.607, -0.051, 0.062, 1.203, 0.212)
  for (const s of [-1, 1]) {
    const z = s * 0.022 - 0.055
    for (const x of [-0.455, 0.455]) box(p, steel, 0.454 * s + x, 1.607, z, 0.032, 1.204, 0.033)
    for (const y of [1.023, 2.191]) box(p, steel, 0.454 * s, y, z, 0.902, 0.032, 0.038)
    plane(p, clear, 0.454 * s, 1.607, z, 0.902, 1.194)
  }
}

function iceStation(p, block) {
  iceWindow(group(p, -0.13, 0, 0))
  iceMachine(group(p, -0.49, 0, 0))
  block(wallX - 0.5, -0.49, 0.99, 0.78)
  block(wallX - 0.1, 0.11, 0.21, 0.42)
  const vent = group(p, 1.68, 0, 0)
  box(vent, sand, 0, 0.456, 0.183, 1.5, 0.912, 0.366)
  box(vent, rubber, 0, 0.05, 0.187, 1.513, 0.1, 0.384)
  mesh(vent, easedBox(1.551, 0.035, 0.405, 0.01), matte, 0, 0.913, 0.203)
  louver(vent, 0, 0.475, 0.376, 1.025, 0.416)
  block(wallX - 0.206, 1.68, 0.412, 1.55)
  cylinder(p, ivory, 0.99, 2.655, 0.021, 0.013, 1.974)
  box(p, porcelain, 0.99, 1.648, 0.027, 0.086, 0.114, 0.052, 0.004)
  for (const y of [1.889, 3.255]) box(p, porcelain, 0.99, y, 0.021, 0.039, 0.023, 0.033)
  const towel = group(p, -2.72, 1.503, 0.102)
  box(towel, black, 0, 0, 0, 0.324, 0.306, 0.199, 0.037)
  box(towel, rubber, 0, -0.044, 0.055, 0.294, 0.185, 0.114, 0.026)
  box(towel, steel, 0, 0.078, 0.101, 0.065, 0.02, 0.004, 0.002)
  box(towel, white, 0, -0.177, 0.073, 0.184, 0.086, 0.001).rotation.x = -0.13
  block(wallX - 0.107, -2.72, 0.214, 0.324)
}

function yearbookPoster(p) {
  const paper = canvas(960, 576, (c, w, h) => {
    const sky = c.createLinearGradient(0, 0, w, h)
    sky.addColorStop(0, '#d3eceb')
    sky.addColorStop(1, '#75b4c9')
    c.fillStyle = sky
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#204561'
    c.fillRect(0, 406, w, 170)
    c.font = font(60, 'bold')
    c.fillText('Our stories, told in', 48, 96)
    c.fillText('the yearbook.', 48, 166)
    c.translate(480, 390)
    for (const s of [-1, 1]) {
      c.save()
      c.scale(s, 1)
      const pages = [
        '#965636',
        '#bb9072',
        '#f5e3be',
        '#cebfa1',
        '#ffefd2',
        '#cdbd9a',
        '#efe1c9',
        '#faf3e3',
      ]
      for (const [i, color] of pages.entries()) {
        c.fillStyle = color
        c.beginPath()
        c.moveTo(0, -84)
        c.quadraticCurveTo(133, -158 - i * 7, 307, -111 - i * 4)
        c.lineTo(371 - i * 5, 93 - i * 6)
        c.quadraticCurveTo(168, 29 - i * 10, 0, 105 - i * 2)
        c.fill()
      }
      c.restore()
    }
    c.font = font(24, 'bold')
    c.fillStyle = '#ffffff'
    c.fillText('TAMS', -434, 142)
  })
  plane(p, mat(0xffffff, 0.62, 0, { map: paper }), 8.58, 1.759, 0.006, 1.21, 0.726)
}

function iceWall(p, block) {
  const a = group(p, wallX, 0, 0, -PI / 2)
  plaster(a, butter, radioFace, end, [
    [-1.09, 0.977, 0.83, 2.237],
    [sideDoor - 0.472, 0, sideDoor + 0.472, 2.134],
  ])
  box(a, butter, (radioFace + end) / 2, 3.627, 0.015, end - radioFace, 0.068, 0.055)
  for (const [x0, x1] of [
    [radioFace, -1.1],
    [0.84, sideDoor - 0.548],
    [sideDoor + 0.548, end],
  ])
    wainscot(a, (x0 + x1) / 2, 0, x1 - x0)
  wainscot(a, -0.13, 0, 1.94, 0, 0.928)
  iceStation(a, block)
  yearbookPoster(a)
  serviceDoor(group(a, sideDoor, 0, 0))
  block(wallX - 0.055, sideDoor, 0.11, 1.096, true)
  for (const x of [-7.43, -4.486, -1.447, 2.907, 7.79]) power(a, x, 0.356, 0.042)
}

export function entranceWall(front, block) {
  const left = -entrance - span / 2,
    right = -entrance + span / 2
  plaster(front, butter, -wallX, 6.1, [[left, 0, right, 2.58]])
  for (const [x0, x1] of [
    [-wallX, left - 0.076],
    [right + 0.076, 6.1],
  ])
    wainscot(front, (x0 + x1) / 2, 0, x1 - x0)

  const a = group(front, -entrance, 0, 0)
  entry(a)
  block(entrance, end - 0.081, span, 0.162, true)
  switches(group(a, -1.66, 0, 0))
  clock(a)
  recycling(group(a, 1.91, 0, 0.383, -0.073))
  block(entrance - 1.91, end - 0.383, 0.57, 0.525)

  const fire = group(a, 2.69, 0, 0)
  for (const x of [0, 0.321]) {
    cylinder(fire, matte, x, 2.961, 0.019, 0.009, 1.398, 10)
    for (const y of [2.57, 3.407]) box(fire, steel, x, y, 0.021, 0.037, 0.017, 0.027)
  }
  box(fire, alarm, 0, 2.243, 0.036, 0.119, 0.153, 0.071, 0.008)
  box(fire, white, 0, 2.254, 0.074, 0.085, 0.07, 0.031, 0.01)
  box(fire, porcelain, 0.321, 2.243, 0.031, 0.135, 0.114, 0.06, 0.009)
  box(fire, alarm, 0, 1.439, 0.038, 0.105, 0.137, 0.073, 0.006)
  box(fire, steel, 0, 1.423, 0.084, 0.081, 0.023, 0.022)
  label(fire, 0, 1.478, 0.077, 0.082, 0.025, '#ae221a', '#fff', ['FIRE'], 164)
  cylinder(fire, matte, 0, 1.836, 0.019, 0.009, 0.674)
}

function stageDivider(p, block) {
  const a = group(p, 3.91, stage.height, 9.69)
  const baluster = new T.LatheGeometry(
    [
      [0.023, 0],
      [0.023, 0.098],
      [0.03, 0.103],
      [0.03, 0.118],
      [0.021, 0.136],
      [0.02, 0.168],
      [0.032, 0.201],
      [0.031, 0.23],
      [0.021, 0.252],
      [0.018, 0.276],
      [0.027, 0.288],
      [0.027, 0.304],
      [0.019, 0.336],
      [0.016, 0.429],
      [0.02, 0.48],
      [0.03, 0.507],
      [0.032, 0.544],
      [0.021, 0.566],
      [0.019, 0.604],
      [0.031, 0.613],
      [0.03, 0.629],
      [0.023, 0.641],
      [0.023, 0.718],
    ].map((q) => new T.Vector2(...q)),
    12,
  )
  for (let k = -10; k <= 10; k++) mesh(a, baluster, edge, k * 0.175, 0.04, 0)
  box(a, tawny, 0, 0.026, 0, 3.848, 0.052, 0.084, 0.009)
  box(a, oak, 0, 0.768, 0, 3.848, 0.026, 0.076, 0.006)
  box(a, edge, 0, 0.802, 0, 3.848, 0.052, 0.109, 0.017)
  box(a, tawny, -1.917, 0.423, 0, 0.098, 0.846, 0.098, 0.005)
  box(a, edge, -1.917, 0.857, 0, 0.118, 0.038, 0.118, 0.007)
  mesh(a, new T.SphereGeometry(0.049, 16, 12), edge, -1.917, 0.912, 0)
  block(3.91, 9.69, 3.94, 0.12)
}

function post(p, x, i) {
  const a = group(p, x, 0, 0)
  column(a, i)
  board(a, 0, 1.239, 0, 0.572, 0.035, 0.572, i + 1)
  for (const [y, w, h, m] of [
    [1.259, 0.581, 0.013, oak],
    [1.219, 0.563, 0.011, tawny],
    [0.052, 0.558, 0.104, rubber],
    [0.009, 0.567, 0.018, bronze],
  ])
    box(a, m, 0, y, 0, w, h, w, 0.004)
  if (i === 1 || i === 3) {
    const route = group(a, 0, 0, 0, i === 3 ? PI / 2 : PI)
    cylinder(route, matte, 0, 2.364, 0.28, 0.008, 1.693, 8)
    for (const y of [1.651, 2.333, 3.016]) {
      box(route, steel, 0, y, 0.284, 0.04, 0.02, 0.012, 0.002)
      for (const s of [-1, 1]) stud(route, matte, s * 0.015, y, 0.291, 0.0025, 0.003)
    }
    box(route, matte, 0, 1.48, 0.29, 0.083, 0.117, 0.049, 0.004)
    power(route, 0, 1.48, 0.318)
  }
  if (i > 0) power(a, 0, 0.42, 0.277)
}

export function aisle(p, block) {
  const a = group(p, aisleX, 0, 0, -PI / 2)
  const columns = [-8.55, -3.96, 0.635, 5.23, 9.69]
  const joints = [-end, ...columns, end]
  for (let i = 0; i < joints.length - 1; i++) {
    const left = joints[i],
      right = joints[i + 1],
      x = (left + right) / 2
    board(a, x, 3.444, 0, right - left - 0.004, 0.466, 0.55, i)
    if (i) box(a, bronze, left, 3.442, 0, 0.006, 0.451, 0.54)
    for (const s of [-1, 1]) {
      const side = group(a, x, 0, s * 0.275, s < 0 ? PI : 0)
      box(side, tawny, 0, 3.224, 0.001, right - left - 0.004, 0.019, 0.011, 0.002)
      for (const u of [left - x + 0.06, right - x - 0.06]) {
        for (const y of [3.262, 3.572]) {
          stud(side, bronze, u, y, 0.0005, 0.005, 0.002, 10)
          box(side, matte, u, y, 0.0017, 0.007, 0.0012, 0.001).rotation.z = u * (i + 1)
        }
      }
    }
    returnAir(a, x)
  }
  columns.forEach((z, i) => {
    post(a, z, i)
    block(aisleX, z, 0.58, 0.58, true)
  })
  iceWall(p, block)
  booth(p, block)
  stageDivider(p, block)
}
