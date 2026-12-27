import * as T from 'three'
import { box, canvas, cylinder, easedBox, group, mat, mesh, plane, tex, wood } from './kit.js'
import { alarm, black, bronze, edge, matte, porcelain, rubber, steel, stud, tube, white } from './fixtures.js'
import { footprint } from './contact.js'
import { font } from './font.js'

export const halfTurn = Math.PI
export const quarter = Math.PI / 2
const paint = (color) => {
  const m = mat(color, 0.81, 0, { bumpMap: tex('paint.jpg', 2, 2, false), bumpScale: 0.00066 })
  m.userData.finish = 'wall'
  return m
}

export const ochre = paint(0xf0d6a5)
export const slate = paint(0x7899a2)
export const stripe = wood(0xb27745)
export const birch = wood(0xf0b671)
export const doorOak = wood(0xc99f70)
export const jamb = wood(0x835135)
export const plinth = mat(0x534339)
export const brass = mat(0xcaa368, 0.32, 0.73)
export const agedBronze = mat(0x7a573a, 0.36, 0.52)
const taupe = mat(0x9b8167, 0.43, 0.08)
export const glass = mat(0xc0d3dd, 0.13, 0.22, {
  transparent: true,
  opacity: 0.18,
  depthWrite: false,
  side: T.DoubleSide,
})
glass.userData.finish = 'glazing'

export function doorGlass(probe) {
  const pane = glass.clone()
  pane.color.set(0xb6c2c4)
  pane.metalness = 0.055
  pane.opacity = 0.134
  pane.userData.probe = probe
  return pane
}

export const paper = mat(0xf9f7ed, 0.79)
const navy = mat(0x34435b, 0.9, 0, { map: tex('weave.jpg', 1.4, 0.73) })
const cork = mat(0xe0bd8b, 0.88, 0, { map: tex('weave.jpg', 2, 1) })
const mirror = mat(0xe9e9eb, 0.065, 0.99)
const mirrorRim = black.clone()
const mirrorBack = birch.clone()
for (const finish of [mirror, mirrorRim, mirrorBack]) finish.userData.overhead = true

const aggregate = canvas(768, 768, (ctx, w, h) => {
  let seed = 47051
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const chips = ['#afa394', '#c9bda8', '#f3ecdf', '#fff9eb', '#ece3cd', '#8b8176']
  ctx.fillStyle = '#e2d9c4'
  ctx.fillRect(0, 0, w, h)
  for (let i = 0; i < 31800; i++) {
    const x = w * random(),
      y = h * random(),
      r = 0.6 + 4.7 * random() ** 4
    ctx.fillStyle = chips[Math.floor(random() * chips.length)]
    ctx.globalAlpha = 0.29 + 0.61 * random()
    ctx.beginPath()
    ctx.moveTo(x - r, y)
    ctx.lineTo(x - random() * r, y - r)
    ctx.lineTo(x + r, y - r * random())
    ctx.lineTo(x + random() * r, y + r)
    ctx.closePath()
    ctx.fill()
  }
})
aggregate.wrapS = aggregate.wrapT = T.RepeatWrapping
const terrazzo = mat(0xfffcf6, 0.454, 0.013, {
  map: aggregate,
  bumpMap: tex('paint.jpg', 1.2, 1.2, false),
  bumpScale: 0.0003,
  userData: { ground: true },
})

export function stone(p, x, y, z, w, h, d) {
  const g = new T.BoxGeometry(w, h, d, Math.ceil(w / 0.095), Math.ceil(h / 0.095), Math.ceil(d / 0.095))
  const { position, uv, normal } = g.attributes
  for (let i = 0; i < position.count; i++) {
    const u = Math.abs(normal.getX(i)) > 0.7 ? z + position.getZ(i) : x + position.getX(i)
    const v = Math.abs(normal.getY(i)) > 0.7 ? z + position.getZ(i) : y + position.getY(i)
    uv.setXY(i, u * 1.29, v * 1.29)
  }
  mesh(p, g, terrazzo, x, y, z)
}

export function timber(p, m, x, y, z, w, h, d, bevel = 0.003) {
  const g = easedBox(w, h, d, bevel)
  const { position, uv, normal } = g.attributes
  const seed = 0.31 + 0.47 * Math.sin(17 * x + 11 * y + 3 * z + p.position.x + p.position.z)
  for (let i = 0; i < position.count; i++) {
    const horizontal = Math.abs(normal.getX(i)) > 0.7 ? position.getZ(i) : position.getX(i)
    const vertical = Math.abs(normal.getY(i)) > 0.7 ? position.getZ(i) : position.getY(i)
    const upright = h > w && h > d
    uv.setXY(
      i,
      0.5 + (upright ? vertical : horizontal) * 0.493 + seed,
      0.5 + (upright ? horizontal : vertical) * 0.82 - seed,
    )
  }
  return mesh(p, g, m, x, y, z)
}

const prints = new Map()
let sheet,
  nextX = 0,
  nextY = 0,
  line = 0
export function graphic(p, id, x, y, z, w, h, pixels, draw) {
  const width = pixels,
    height = Math.round((pixels * h) / w)
  if (!prints.has(id)) {
    if (nextX + width + 8 > 1024) {
      nextX = 0
      nextY += line
      line = 0
    }
    if (!sheet || nextY + height + 8 > 750) {
      sheet = mat(0xffffff, 0.65, 0, { map: canvas(1024, 750, () => {}) })
      nextX = nextY = line = 0
    }
    const c = sheet.map.image.getContext('2d')
    c.save()
    c.translate(nextX + 4, nextY + 4)
    draw(c, width, height)
    c.restore()
    sheet.map.needsUpdate = true
    prints.set(id, [sheet, nextX + 4, nextY + 4, width, height])
    nextX += width + 8
    line = Math.max(line, height + 8)
  }
  const [m, u, v, a, b] = prints.get(id)
  const item = plane(p, m, x, y, z, w, h, 0, 0, 0.075)
  const { uv } = item.geometry.attributes
  for (let i = 0; i < uv.count; i++)
    uv.setXY(i, (u + 1 + uv.getX(i) * (a - 2)) / 1024, 1 - (v + 1 + (1 - uv.getY(i)) * (b - 2)) / 750)
  return item
}

export function plaque(p, text, x, y, z, w, h, bg = '#282225', fg = '#ffedcc') {
  const lines = text.split('\n')
  box(p, bronze, x, y, z, w + 0.004, h + 0.004, 0.011)
  graphic(
    p,
    text + bg,
    x,
    y,
    z + 0.0065,
    w,
    h,
    Math.min(420, Math.max(168, Math.round(w * 850))),
    (c, W, H) => {
      c.fillStyle = bg
      c.fillRect(-4, -4, W + 8, H + 8)
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.fillStyle = fg
      c.font = font((H * 0.59) / lines.length, 'bold')
      for (const [i, s] of lines.entries())
        c.fillText(s, W / 2, H * (0.5 + ((i - (lines.length - 1) / 2) * 0.83) / lines.length), W * 0.91)
    },
  )
}

let castings
function inscription() {
  const map = canvas(1024, 720, (c) => {
    function relief(x, y, w, h, ground, metal, draw) {
      c.save()
      c.translate(x, y)
      const cast = c.createLinearGradient(0, 0, w, h)
      cast.addColorStop(0, ground[0])
      cast.addColorStop(0.5, ground[1])
      cast.addColorStop(1, ground[0])
      c.fillStyle = cast
      c.fillRect(0, 0, w, h)
      for (let i = 0; i < 2600; i++) {
        c.fillStyle = i % 2 ? '#0000001c' : '#fff0c80e'
        c.fillRect((i * 97.3 + 31 * Math.sin(i)) % w, (i * 53.9 + 23 * Math.cos(i * 3)) % h, 2, 2)
      }
      c.strokeStyle = c.fillStyle = metal
      c.lineWidth = 3
      c.strokeRect(9, 9, w - 18, h - 18)
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      draw(w)
      c.restore()
    }
    const write = (text, x, y, size, width) => {
      c.font = font(size, 'bold')
      c.fillText(text, x, y, width)
    }
    const worn = (x, y, width, size, seed) => {
      const h = size * 0.7,
        w = size * 0.42,
        t = size * 0.13
      let at = x - width / 2
      for (let i = 0; at < x + width / 2 - size; i++) {
        const r = Math.floor(Math.abs(Math.sin(seed * 31.7 + i * 12.9)) * 977)
        if (r % 8) {
          c.fillRect(at, y - h / 2, t, h)
          if (r % 3) c.fillRect(at, y - h / 2, w, t)
          if (r % 5 > 1) c.fillRect(at, y - t / 2, w * 0.86, t)
          if (r % 7 > 2) c.fillRect(at, y + h / 2 - t, w, t)
          if (r % 4 === 1) c.fillRect(at + w - t, y - h / 2, t, h)
        }
        at += size * 0.62
      }
    }
    relief(0, 0, 400, 704, ['#44332a', '#5d4635'], '#cfa674', (w) => {
      write('W. JOSEPH McCONNELL', w / 2, 38, 26, 343)
      c.save()
      c.translate(w / 2, 154)
      c.beginPath()
      c.rect(-72, -88, 144, 176)
      c.clip()
      const field = c.createRadialGradient(-18, -30, 8, 0, 0, 122)
      field.addColorStop(0, '#765a3f')
      field.addColorStop(1, '#2b2019')
      c.fillStyle = field
      c.fillRect(-72, -88, 144, 176)
      const form = c.createLinearGradient(-48, -40, 50, 34)
      form.addColorStop(0, '#d0aa77')
      form.addColorStop(0.55, '#92714d')
      form.addColorStop(1, '#4b3727')
      c.fillStyle = form
      c.beginPath()
      c.moveTo(-68, 90)
      c.bezierCurveTo(-65, 43, -43, 36, -16, 27)
      c.lineTo(-16, 8)
      c.lineTo(16, 8)
      c.lineTo(16, 27)
      c.bezierCurveTo(43, 36, 65, 43, 68, 90)
      c.fill()
      c.beginPath()
      c.ellipse(0, -20, 28, 38, 0, 0, Math.PI * 2)
      c.fill()
      c.fillStyle = '#5b442f'
      c.beginPath()
      c.moveTo(-30, -18)
      c.bezierCurveTo(-37, -74, 36, -76, 30, -18)
      c.bezierCurveTo(25, -45, 0, -45, -14, -47)
      c.bezierCurveTo(-24, -42, -25, -31, -30, -18)
      c.fill()
      c.fillStyle = '#4834244d'
      for (const s of [-1, 1]) {
        c.beginPath()
        c.ellipse(s * 11, -23, 8, 4, 0, 0, Math.PI * 2)
        c.fill()
      }
      c.beginPath()
      c.moveTo(1, -22)
      c.lineTo(6, -7)
      c.lineTo(-2, -5)
      c.fill()
      c.fillRect(-8, 3, 16, 2.5)
      c.strokeStyle = '#483424'
      c.lineWidth = 3
      for (const s of [-1, 1]) {
        c.beginPath()
        c.moveTo(s * 15, 29)
        c.lineTo(s * 25, 47)
        c.lineTo(s * 4, 88)
        c.stroke()
      }
      c.restore()
      c.strokeRect(w / 2 - 74, 64, 148, 180)
      for (const [i, line] of [
        'HOME OF THE TEXAS ACADEMY OF',
        'MATHEMATICS AND SCIENCE',
        'AT THE UNIVERSITY OF NORTH TEXAS',
      ].entries())
        write(line, w / 2, 275 + 22 * i, 16, 340)
      for (const [i, line] of [
        'Young scholars come to this hall from',
        'across the state to live and learn together',
        'while they are still in high school.',
        '',
        'These rooms hold study groups, music,',
        'late conversations and lasting friendships.',
        'Everyone who lives here becomes',
        'part of the story.',
        '',
        'May all who pass this way find curiosity,',
        'kindness and the courage to ask',
        'the next question.',
      ].entries())
        write(line, w / 2, 364 + 23.5 * i, 16, 346)
      write('DENTON, TEXAS', w / 2, 674, 16)
    })
    relief(408, 0, 592, 400, ['#4b4b31', '#6b6843'], '#d8c792', (w) => {
      write('McCONNELL HALL', w / 2, 45, 35)
      write('1961', w / 2, 83, 23)
      write('BOARD OF REGENTS', w / 2, 118, 19)
      for (let i = 0; i < 4; i++)
        for (const s of [-1, 1])
          worn(w / 2 + s * 137, 151 + 25 * i, 220 - 23 * ((i + s + 3) % 3), 15, i * 5 + s)
      for (let i = 0; i < 4; i++) worn(w / 2, 267 + 25 * i, 350 - 57 * (i % 3), 15, i + 41)
      write('DENTON, TEXAS', w / 2, 370, 18)
    })
  })
  const m = mat(0xffffff, 0.46, 0.28, { map, bumpMap: map, bumpScale: 0.0011 })
  m.userData.albedo = [0.052, 0.038, 0.024]
  return m
}

const memorials = {
  portrait: { w: 0.5, h: 0.88, crop: [0, 0, 400, 704] },
  dedication: { w: 0.62, h: 0.419, crop: [408, 0, 592, 400] },
}
export function memorial(p, kind, x, y) {
  const {
    w,
    h,
    crop: [u, v, a, b],
  } = memorials[kind]
  castings ??= inscription()
  box(p, agedBronze, x, y, 0.011, w + 0.02, h + 0.02, 0.02)
  const { uv } = plane(p, castings, x, y, 0.0225, w, h, 0, 0, 0.09).geometry.attributes
  for (let i = 0; i < uv.count; i++)
    uv.setXY(i, (u + 1 + uv.getX(i) * (a - 2)) / 1024, 1 - (v + 1 + (1 - uv.getY(i)) * (b - 2)) / 720)
  for (const s of [-1, 1]) {
    box(p, agedBronze, x + s * (w / 2 + 0.004), y, 0.0235, 0.012, h + 0.02, 0.008)
    box(p, agedBronze, x, y + s * (h / 2 + 0.004), 0.0235, w, 0.012, 0.008)
    for (const t of [-1, 1])
      stud(p, agedBronze, x + s * (w / 2 - 0.024), y + t * (h / 2 - 0.024), 0.025, 0.007, 0.006, 10)
  }
}

export function restroomSign(p, x, y) {
  const w = 0.152,
    h = 0.238
  box(p, black, x, y, 0.006, w + 0.004, h + 0.004, 0.01)
  graphic(p, 'restroom', x, y, 0.0122, w, h, 230, (c, W, H) => {
    c.fillStyle = '#292b2e'
    c.fillRect(-4, -4, W + 8, H + 8)
    c.fillStyle = c.strokeStyle = '#f2eee3'
    c.lineCap = c.lineJoin = 'round'
    const head = (x, y) => {
      c.beginPath()
      c.arc(x, y, 10, 0, Math.PI * 2)
      c.fill()
    }
    const limb = (width, ...points) => {
      c.lineWidth = width
      c.beginPath()
      for (const [x, y] of points) c.lineTo(x, y)
      c.stroke()
    }
    head(42, 58)
    c.fillRect(30, 73, 24, 53)
    for (const s of [-1, 1]) {
      limb(8, [42 + s * 14, 78], [42 + s * 17, 118])
      limb(10, [42 + s * 6.5, 122], [42 + s * 6.5, 177])
    }
    head(99, 58)
    c.beginPath()
    c.moveTo(90, 73)
    c.lineTo(108, 73)
    c.lineTo(121, 138)
    c.lineTo(77, 138)
    c.fill()
    for (const s of [-1, 1]) {
      limb(8, [99 + s * 11, 77], [99 + s * 23, 116])
      limb(9, [99 + s * 6.5, 136], [99 + s * 6.5, 177])
    }
    head(162, 64)
    limb(10, [163, 82], [166, 122], [191, 122], [202, 160], [211, 157])
    limb(7, [165, 99], [187, 99])
    c.lineWidth = 7
    c.beginPath()
    c.arc(169, 143, 31, -2.25, 0.62, true)
    c.stroke()
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.font = font(33, 'bold')
    c.fillText('INDIVIDUAL', W / 2, 231, W * 0.86)
    c.fillText('RESTROOM', W / 2, 273, W * 0.86)
  })
}

export function convex(p, yaw, r = 0.237, probe) {
  stud(p, white, 0, 0, 0.006, 0.043, 0.012, 20)
  const head = group(p, 0, 0, 0, yaw)
  box(head, white, 0, 0, 0.121, 0.023, 0.036, 0.234)
  const cap = group(head, 0, 0, 0.25)
  cap.rotation.x = 0.26
  stud(cap, mirrorRim, 0, 0, -0.022, 0.041, 0.019, 20)
  stud(cap, mirrorBack, 0, 0, -0.008, r * 0.985, 0.009, 40)
  const shape = new T.SphereGeometry(1, 36, 10, 0, 2 * Math.PI, 0, 1.04)
  shape.scale(r * 1.12, r * 0.39, r * 1.12)
  const silver = probe ? mirror.clone() : mirror
  if (probe) silver.userData.probe = probe
  const reflection = mesh(cap, shape, silver, 0, 0, -r * 0.191)
  reflection.rotation.x = quarter
  mesh(cap, new T.TorusGeometry(0.987 * r, 0.009, 8, 48), mirrorRim, 0, 0, 0)
}

export function bin(p, block, x, z, angle = 0) {
  const a = group(p, x, 0, z, angle)
  const lathe = (m, points) =>
    mesh(
      a,
      new T.LatheGeometry(
        points.map(([u, v]) => new T.Vector2(u, v)),
        32,
      ),
      m,
      0,
      0,
      0,
    )
  lathe(taupe, [
    [0.17, 0.01],
    [0.183, 0.035],
    [0.186, 0.644],
    [0.191, 0.655],
    [0.192, 0.684],
    [0.187, 0.697],
    [0.181, 0.702],
  ])
  lathe(brass, [
    [0.181, 0],
    [0.194, 0.009],
    [0.195, 0.026],
    [0.183, 0.042],
  ])
  const dome = (m, r, ...sweep) => mesh(a, new T.SphereGeometry(r, 32, 14, ...sweep), m, 0, 0.7, 0)
  dome(taupe, 0.183, 0, 2 * Math.PI, 0, quarter)
  // SphereGeometry starts at -x, so +z, the front of the bin, is a quarter turn along phi.
  dome(brass, 0.1865, quarter - 1.02, 2.04, 0.24, 1.17)
  footprint(a, 0, 0, 0, 0.37)
  block(x, z, 0.34, 0.34)
}

export function pullStation(p) {
  box(p, alarm, 0, 0, 0.026, 0.09, 0.128, 0.049, 0.005)
  box(p, rubber, 0, -0.005, 0.053, 0.074, 0.055, 0.004)
  box(p, white, 0, 0.001, 0.062, 0.068, 0.02, 0.016)
  plaque(p, 'FIRE', 0, 0.041, 0.055, 0.076, 0.025, '#bb2117', '#fff8ea')
}

const satin = mat(0xd5d1c9, 0.26, 0.58)

function screw(p, finish, x, y, z, angle) {
  stud(p, finish, x, y, z, 0.0032, 0.0016, 12)
  box(p, bronze, x, y, z + 0.0009, 0.0043, 0.0008, 0.0003).rotation.z = angle
}

export function buttHinge(p, finish, x, y, z, inward) {
  const hinge = group(p, x, y, z)
  box(hinge, finish, inward * 0.017, 0, 0.0016, 0.035, 0.105, 0.0034)
  cylinder(hinge, bronze, 0, 0, 0.006, 0.0056, 0.106, 12)
  for (let i = -2; i <= 2; i++) cylinder(hinge, finish, 0, i * 0.021, 0.006, 0.007, 0.0195, 16)
  for (const i of [-1, 0, 1]) screw(hinge, finish, inward * (i ? 0.024 : 0.014), i * 0.037, 0.0035, i - 0.28)
}

export function lever(a, reach, finish = satin) {
  stud(a, bronze, 0, 0, 0.002, 0.042, 0.005, 32)
  stud(a, finish, 0, 0, 0.007, 0.04, 0.01, 40)
  stud(a, matte, 0, 0, 0.013, 0.019, 0.005, 24)
  stud(a, finish, 0, 0, 0.029, 0.014, 0.03, 24)
  for (const side of [-1, 1]) screw(a, finish, 0.029 * side, 0, 0.012, 0.55 * side)
  tube(
    a,
    finish,
    [
      [0, 0, 0.024],
      [0, 0, 0.049],
      [0.012 * reach, 0, 0.065],
      [0.047 * reach, 0.001, 0.067],
      [0.117 * reach, 0.001, 0.067],
      [0.128 * reach, 0, 0.058],
      [0.129 * reach, 0, 0.041],
    ],
    0.0118,
    16,
  )
  stud(a, finish, 0.129 * reach, 0, 0.041, 0.0118, 0.002, 16)
}

function lock(a) {
  stud(a, satin, 0, 0.085, 0.001, 0.021, 0.016, 28)
  stud(a, brass, 0, 0.085, 0.01, 0.012, 0.004, 20)
  box(a, rubber, 0, 0.085, 0.013, 0.0038, 0.016, 0.003)
}

const casing = mat(0x89725b, 0.46, 0.26)
const kickPlate = mat(0xc9bfa9, 0.32, 0.64, {
  bumpMap: tex('varnish.jpg', 1, 0.4, false),
  bumpScale: 0.00008,
})

export function hingedLeaf(leaf, id) {
  const hardware = new Map()
  leaf.traverse((o) => {
    if (!o.isMesh) return
    if (!hardware.has(o.material)) {
      const moving = o.material.clone()
      moving.userData.hinge = id
      moving.userData.noSupport = true
      hardware.set(o.material, moving)
    }
    o.material = hardware.get(o.material)
  })
}

export function door(p, w = 0.922, h = 2.125, finish = jamb, handleSide = -1, kick = false) {
  const frame = kick ? casing : jamb
  box(p, rubber, 0, h / 2, 0.006, w + 0.028, h, 0.014)
  timber(p, finish, 0, h / 2, 0.027, w - 0.016, h - 0.032, 0.04)
  for (const side of [-1, 1]) {
    timber(p, frame, side * (w / 2 + 0.031), h / 2, 0.037, 0.062, h, 0.084)
    timber(p, kick ? casing : stripe, side * (w / 2 + 0.062), h / 2, 0.03, 0.012, h, 0.056)
    box(p, bronze, side * (w / 2 - 0.001), h / 2, 0.06, 0.006, h, 0.021)
  }
  timber(p, frame, 0, h + 0.034, 0.037, w + 0.136, 0.068, 0.084)
  box(p, steel, 0, 0.004, 0.031, w, 0.008, 0.098)
  const latch = group(p, handleSide * (w / 2 - 0.093), 1.002, 0.047)
  lever(latch, -handleSide)
  lock(latch)
  if (kick) {
    box(p, kickPlate, 0, 0.146, 0.049, w - 0.041, 0.249, 0.004)
    for (const y of [0.041, 0.251])
      for (const x of [-0.5, 0, 0.5]) screw(p, steel, x * (w - 0.078), y, 0.051, x + y)
    return
  }
  for (const y of [0.277, 1.045, 1.882])
    buttHinge(p, steel, -handleSide * (w / 2 - 0.005), y, 0.047, handleSide)
}

const topics = [
  ['TAMS', 'Science Fair', 'RESEARCH  •  DISCOVERY', '#1b514c', '#a1cec1'],
  ['THE WITNESS', 'Yearbook', 'PHOTOGRAPHS  &  MEMORIES', '#282e54', '#f0b18a'],
  ['M c C O N N E L L', 'Hall Council', 'COMMUNITY MEETING', '#732829', '#eec585'],
  ['MAC CAFÉ', 'Open Mic', 'MUSIC  •  POETRY  •  COMEDY', '#372140', '#e8b6c2'],
  ['TAMS', 'Spring Picnic', 'MAC PARK', '#2f4a65', '#9dd0f4'],
  ['C L U B S', 'Robotics', 'OPEN WORKSHOP', '#174056', '#90e1dd'],
  ['H O P E', 'Blood Drive', 'GIVE  •  SERVE  •  CARE', '#8c282b', '#f4dec5'],
  ['S M I T T Y', 'Game Night', 'POOL  •  TABLE TENNIS', '#514525', '#c4d1a1'],
]
export function flyer(p, x, y, z, index, w = 0.215, angle = 0) {
  const n = index % topics.length
  const a = group(p, x, y, z)
  a.rotation.z = angle
  const h = w * 1.295
  const [org, title, tag, color, accent] = topics[n]
  box(a, paper, 0, 0, 0, w, h, 0.002)
  graphic(a, 'poster' + n, 0, 0, 0.0025, w, h, 182, (c, W, H) => {
    c.fillStyle = n % 2 === 0 ? '#f5f0e8' : color
    c.fillRect(-4, -4, W + 8, H + 8)
    const ink = n % 2 === 0 ? color : '#fff8eb'
    c.fillStyle = n % 2 === 0 ? color : accent
    c.fillRect(-3, -3, W + 6, 30)
    c.fillStyle = n % 2 === 0 ? '#fff3e4' : color
    c.font = font(11, 'bold')
    c.textAlign = 'center'
    c.fillText(org, W / 2, 17, W * 0.89)
    c.fillStyle = ink
    c.font = font(25, 'bold')
    c.fillText(title, W / 2, 61, W * 0.88)
    c.save()
    c.translate(W * 0.5, 113)
    c.strokeStyle = n % 2 === 0 ? color : accent
    c.fillStyle = accent
    c.lineWidth = 2.4
    if (n === 1 || n === 3) {
      c.beginPath()
      for (let i = 0; i < 23; i++) {
        const x = (i - 11) * 4
        const h = 4 + Math.abs(Math.sin(2 * i + 0.7 * n) * Math.sin(i * 0.39)) * 29
        c.fillRect(x - 1.35, -h, 2.7, 2 * h)
      }
      c.beginPath()
      c.arc(0, 0, 41, 0, Math.PI * 2)
      c.stroke()
    } else if (n === 4 || n === 7) {
      for (let s = 0; s < 5; s++) {
        c.strokeStyle = s % 2 ? color : accent
        c.beginPath()
        for (let i = 0; i < 25; i++) {
          const x = (i - 12) * 4
          const h = (s - 2) * 9 - 7 * Math.cos(i * 0.45 - 1.32)
          c.lineTo(x, h)
        }
        c.stroke()
      }
      c.beginPath()
      c.arc(-21, -30, 11, 0, Math.PI * 2)
      c.fill()
    } else if (n === 6) {
      c.fillStyle = ink
      c.beginPath()
      c.moveTo(0, -42)
      c.bezierCurveTo(4, -31, 29, -4, 29, 9)
      c.bezierCurveTo(29, 43, -29, 43, -29, 9)
      c.bezierCurveTo(-29, -4, -4, -31, 0, -42)
      c.fill()
      c.fillStyle = accent
      c.fillRect(-12, 1, 24, 7)
      c.fillRect(-3.5, -7.5, 7, 24)
    } else
      for (let j = 0; j < 5 + n; j++) {
        c.beginPath()
        c.rotate(Math.PI / (5 + n))
        c.ellipse(0, 0, 38, 10 + n, 0, 0, Math.PI * 2)
        c.stroke()
      }
    if (n === 0 || n === 5) {
      c.beginPath()
      c.arc(0, 0, 7, 0, Math.PI * 2)
      c.fill()
    }
    c.restore()
    c.fillStyle = ink
    c.font = font(10, 'bold')
    c.fillText(tag, W / 2, 173, W * 0.9)
    for (let j = 0; j < 4; j++)
      c.fillRect(19, 185 + j * 5, Math.floor((0.58 + 0.1 * Math.sin(n * 3 + j * 8)) * W), 1.55)
    c.fillStyle = accent
    c.fillRect(-4, H - 11, W + 8, 16)
    for (let i = 0; i < 8; i++)
      for (let j = 0; j < 8; j++)
        if ((i * 3 + j * 7 + n) % 11 < 6) c.fillRect(W - 29 + 2 * i, 185 + j * 2, 2, 2)
  })
  stud(a, n % 2 ? alarm : brass, 0, h / 2 - 0.013, 0.005, 0.005, 0.007, 8)
}

export function notices(p, w, h, indices = [], m = porcelain) {
  box(p, jamb, 0, 0, 0.018, w + 0.03, h + 0.03, 0.033)
  box(p, m, 0, 0, 0.038, w, h, 0.009)
  for (const side of [-1, 1]) {
    timber(p, edge, side * (w / 2 + 0.009), 0, 0.037, 0.019, h + 0.038, 0.025)
    timber(p, edge, 0, side * (h / 2 + 0.009), 0.037, w, 0.018, 0.025)
  }
  const count = Math.ceil(indices.length / 2)
  const step = w / (count + 0.23)
  for (const [i, index] of indices.entries()) {
    const x = ((i % count) - (count - 1) * 0.5 + 0.075 * Math.sin(i * 12.1 + index * 3.117)) * step
    const y = (i < count ? 0.21 : -0.21) * h + 0.031 * Math.sin(i * 3.76)
    flyer(
      p,
      x,
      y,
      0.052,
      index,
      Math.min(step * 0.81, h * 0.258) * (0.977 + 0.115 * Math.sin(index * 19.123)),
      0.056 * Math.sin(i * 8.3 + 0.85),
    )
  }
}

export function bench(p, block) {
  const z = 29.865
  const a = group(p, 10.8, 0, z, -quarter)
  const cushion = mat(0x8e92a2, 0.84, 0, {
    map: tex('carpet.jpg', 0.48, 0.37),
    bumpMap: tex('carpet.jpg', 0.48, 0.37, false),
    bumpScale: 0.001,
  })
  cushion.userData.finish = 'fabric'
  for (const side of [-1, 1]) {
    timber(a, edge, side * 1.024, 0.213, 0.312, 0.045, 0.424, 0.565, 0.012)
    footprint(a, side * 1.024, 0, 0.312, 0.045, 0.56, 0.006)
  }
  timber(a, edge, 0, 0.3, 0.316, 2.01, 0.086, 0.55)
  timber(a, edge, 0, 0.334, 0.587, 2.018, 0.131, 0.039, 0.008)
  for (let i = -1; i <= 1; ++i) {
    const seat = group(a, 0.663 * i, 0.404, 0.309)
    mesh(seat, easedBox(0.652, 0.137, 0.517, 0.036), cushion, 0, 0, 0)
    mesh(seat, easedBox(0.655, 0.014, 0.52, 0.006), navy, 0, -0.023, 0)
  }
  block(10.48, z, 0.566, 2.08)
  const casework = group(a, 0, 1.626, 0.048)
  box(casework, matte, 0, 0, 0.04, 1.68, 1.176, 0.077)
  box(casework, cork, 0, 0, 0.083, 1.61, 1.112, 0.018)
  const portrait = group(casework, -0.01, 0.009, 0.105)
  portrait.rotation.z = -0.006
  graphic(portrait, 'charter', 0, 0, 0, 1.37, 0.957, 607, (c, W, H) => {
    const gradient = c.createRadialGradient(0.48 * W, 0.53 * H, 0.08 * W, 0.42 * W, 0.47 * H, W * 0.7)
    gradient.addColorStop(0, '#ebcf9a')
    gradient.addColorStop(1, '#b67f4c')
    c.fillStyle = gradient
    c.fillRect(-5, -5, W + 10, H + 10)
    c.strokeStyle = '#7e5439'
    c.lineWidth = 2
    c.strokeRect(9, 9, W - 18, H - 18)
    c.strokeRect(14, 14, W - 28, H - 28)
    c.textAlign = 'center'
    c.font = 'bold 39px Georgia, serif'
    c.fillStyle = '#633e2c'
    c.fillText('McConnell Hall', W / 2, 65)
    c.font = 'italic 20px Georgia, serif'
    c.fillText('Texas Academy of Mathematics and Science', W / 2, 93)
    c.lineWidth = 1.4
    for (let i = 0; i < 103; i++) {
      const x = 29 + (i % 10) * 55 + Math.cos(i * 11) * 6,
        y = 124 + Math.floor(i / 10) * 25
      c.strokeStyle = ['#633b31', '#575040', '#664132', '#604747'][i % 4]
      c.beginPath()
      c.moveTo(x, y)
      for (let j = 0; j < 5; j++) {
        const r = Math.sin(i * 123 + j * 2.4)
        c.bezierCurveTo(x + 6 * j + 8, y - 12 + 5 * r, x + 6 * j - 3, y + 7 * r, x + 6 * j + 6, y - 3 * r)
      }
      c.stroke()
    }
    c.font = font(11, 'bold')
    c.fillText('UNIVERSITY OF NORTH TEXAS    •    DENTON', W * 0.5, H - 26)
  })
  for (const side of [-1, 1]) {
    box(casework, white, 0, side * 0.565, 0.094, 1.692, 0.042, 0.099)
    box(casework, white, 0.823 * side, 0, 0.094, 0.043, 1.164, 0.099)
    box(casework, white, 0.011 * side, 0, 0.128, 0.022, 1.112, 0.042)
    plane(casework, glass, side * 0.409, 0, 0.122 + side * 0.004, 0.781, 1.096)
  }
  stud(casework, steel, 0.012, -0.03, 0.153, 0.016, 0.015)
  const stand = group(a, -1.287, 0, 0.295)
  box(stand, black, 0, 0.009, 0, 0.305, 0.018, 0.27)
  cylinder(stand, black, 0, 0.58, 0, 0.016, 1.15)
  box(stand, black, 0, 1.112, 0, 0.163, 0.448, 0.021, 0.006)
  box(stand, white, 0, 1.217, 0.052, 0.148, 0.247, 0.105, 0.021)
  box(stand, plinth, 0, 1.12, 0.107, 0.058, 0.026, 0.01)
  plaque(stand, 'Use Me!', 0.017, 1.39, 0.041, 0.22, 0.077, '#f2bb80', '#4f392d')
  block(10.5, z - 1.287, 0.274, 0.301, true)
}

export { cork, navy }
