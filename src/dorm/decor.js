import * as T from 'three'
import { canvas, group, mat, mesh, wood } from '../kit.js'
import { footprint } from '../contact.js'
import { font } from '../font.js'
import { printed, grain, sequence } from './stationery.js'
import { plan } from './plan.js'
import { build, surfaceGrid, tuples } from './props.js'

const { PI, abs, cos, floor, max, min, sin, sqrt } = Math

const rug = { x: 1.96, z: -1.055, width: 1.23, depth: 1.77 }
export function onRug(x, z) {
  return abs(x - rug.x) < rug.width / 2 && abs(z - rug.z) < rug.depth / 2
}

function flatweave() {
  const map = canvas(512, 512, (ctx, w, h) => {
    const random = sequence(1901)
    const image = ctx.createImageData(w, h)
    const rows = 40,
      beads = 20
    const tones = Array.from({ length: rows * beads }, () => random())
    const lines = Array.from({ length: rows }, () => random())
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const bow = 0.13 * sin((x / w) * 4 * PI + floor((y * rows) / h) * 0.7)
        const v = (((y * rows) / h + bow) % rows) + (y * rows < h && bow < 0 ? rows : 0)
        const row = floor(v) % rows
        const u = (x * beads) / w + (row % 2) / 2
        const bead = floor(u) % beads
        const fx = 2 * (u % 1) - 1,
          fy = 2 * (v % 1) - 1
        const height = sqrt(max(0, 1 - fx ** 6)) * sqrt(max(0, 1 - fy * fy))
        const twist = 0.055 * sin((u * 5.5 + fy) * 2 * PI)
        const shade =
          0.53 + 0.36 * height + 0.12 * (tones[row * beads + bead] - 0.5) + 0.09 * (lines[row] - 0.5)
        const value = 255 * min(1, shade + twist * height + (random() - 0.5) * 0.07)
        const i = 4 * (y * w + x)
        image.data[i] = image.data[i + 1] = image.data[i + 2] = value
        image.data[i + 3] = 255
      }
    ctx.putImageData(image, 0, 0)
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.anisotropy = 8
  return map
}

function twill() {
  const map = canvas(128, 128, (ctx, w, h) => {
    const random = sequence(55)
    ctx.fillStyle = '#cfcfcf'
    ctx.fillRect(0, 0, w, h)
    ctx.lineWidth = 1.6
    for (let i = -16; i < 32; i++) {
      ctx.strokeStyle = `rgba(20,20,20,${0.2 + random() * 0.12})`
      ctx.beginPath()
      ctx.moveTo(i * 8, 0)
      ctx.lineTo(i * 8 + 128, 128)
      ctx.stroke()
    }
    ctx.lineCap = 'round'
    for (const [color, width, shift] of [
      ['#565656', 6, 1.5],
      ['#ffffff', 3.6, 0],
    ]) {
      ctx.strokeStyle = color
      ctx.lineWidth = width
      for (const x of [12, 54, 97]) {
        ctx.beginPath()
        ctx.moveTo(x, 34 + shift)
        ctx.lineTo(x + 23, 34 + shift)
        ctx.stroke()
      }
    }
  })
  map.wrapS = T.RepeatWrapping
  map.anisotropy = 8
  return map
}

function carpet(parent) {
  const p = group(parent, rug.x, 0, rug.z)
  const { width, depth } = rug
  footprint(p, 0, 0, 0, width, depth, 0.01)
  const map = flatweave()
  const yarn = (color) =>
    mat(color, 0.96, 0, { map, bumpMap: map, bumpScale: 0.0011, userData: { finish: 'fabric' } })
  const wool = yarn(0xe6d8bb),
    teal = yarn(0x5e7f7b),
    ochre = yarn(0xc8984c)
  const tile = 0.19,
    hem = 0.017
  const height = (x, z) => 0.0069 + 0.00045 * sin(5 * x + 3.1 * z) + 0.0003 * sin(13 * z - 7 * x)
  const inner = depth / 2 - hem
  const ends = [
    [inner, wool],
    [0.79, ochre],
    [0.782, wool],
    [0.771, teal],
    [0.728, wool],
    [0.717, ochre],
    [0.709, wool],
  ]
  const bands = [
    ...ends.map(([z, material], i) => [-z, -(ends[i + 1]?.[0] ?? -0.709), material]),
    ...ends.slice(0, -1).map(([z, material], i) => [ends[i + 1][0], z, material]),
  ]
  for (const [from, to, material] of bands)
    mesh(
      p,
      surfaceGrid(
        14,
        Math.ceil((to - from) / 0.09),
        (u, v) => {
          const x = (u - 0.5) * (width - 2 * hem),
            z = T.MathUtils.lerp(to, from, v)
          return [x, height(x, z), z]
        },
        (u, v) => [((u - 0.5) * (width - 2 * hem)) / tile, -T.MathUtils.lerp(to, from, v) / tile],
      ),
      material,
      0,
      0,
      0,
    )

  const path = []
  const radius = 0.011
  for (const [corner, [sx, sz]] of [
    [1, 1],
    [1, -1],
    [-1, -1],
    [-1, 1],
  ].entries()) {
    const cx = sx * (width / 2 - radius),
      cz = sz * (depth / 2 - radius)
    for (let i = 0; i <= 5; i++) {
      const a = corner * (PI / 2) + (i / 5) * (PI / 2)
      path.push([cx, cz, sin(a), cos(a)])
    }
    const next = [
      [1, -1],
      [-1, -1],
      [-1, 1],
      [1, 1],
    ][corner]
    const nx = next[0] * (width / 2 - radius),
      nz = next[1] * (depth / 2 - radius)
    const [, , ax, az] = path.at(-1)
    const steps = Math.ceil(Math.hypot(nx - cx, nz - cz) / 0.1)
    for (let i = 1; i < steps; i++)
      path.push([T.MathUtils.lerp(cx, nx, i / steps), T.MathUtils.lerp(cz, nz, i / steps), ax, az])
  }
  path.push(path[0])
  const travel = [0]
  for (let i = 1; i < path.length; i++) {
    const at = ([x, z, a, b]) => [x + a * radius, z + b * radius]
    const [ax, az] = at(path[i - 1]),
      [bx, bz] = at(path[i])
    travel.push(travel[i - 1] + Math.hypot(bx - ax, bz - az))
  }
  const section = tuples(
    3,
    [
      0.012, 0.0005, 0, 0.0125, 0.003, 0.13, 0.0112, 0.0062, 0.27, 0.0085, 0.008, 0.4, 0.003, 0.0083, 0.6,
      -0.0075, 0.0081, 0.9, -0.0095, 0.0062, 1,
    ],
  ).reverse()
  const tape = mat(0x526b69, 0.94, 0, { map: twill(), userData: { finish: 'fabric' } })
  mesh(
    p,
    surfaceGrid(
      path.length - 1,
      section.length - 1,
      (u, v) => {
        const [x, z, a, b] = path[Math.round(u * (path.length - 1))],
          [out, y] = section[Math.round((1 - v) * (section.length - 1))]
        return [x + a * (out - 0.001), y, z + b * (out - 0.001)]
      },
      (u, v) => [
        travel[Math.round(u * (path.length - 1))] / 0.032,
        section[Math.round((1 - v) * (section.length - 1))][2],
      ],
    ),
    tape,
    0,
    0,
    0,
  )
}

function lunarMonth(ctx, w, h) {
  ctx.fillStyle = '#25384a'
  ctx.fillRect(0, 0, w, h)
  grain(ctx, w, h, 0.09)
  const cell = (w - 120) / 6,
    line = (h - 150) / 5,
    r = line * 0.385
  const seas = [
    [-0.3, -0.36, 0.33, 0.27],
    [0.23, -0.31, 0.21, 0.2],
    [0.4, -0.02, 0.24, 0.2],
    [-0.52, 0.06, 0.26, 0.42],
    [-0.17, 0.3, 0.24, 0.17],
    [0.71, -0.24, 0.1, 0.14],
    [0.54, 0.28, 0.14, 0.17],
  ]
  const newMoon = Date.UTC(2026, 8, 11, 3, 27)
  const eveningUtcHour = 2
  const synodicDays = 29.530588
  for (let day = 1; day <= 30; day++) {
    const elapsed = (Date.UTC(2026, 8, day + 1, eveningUtcHour) - newMoon) / 864e5
    const phase = (elapsed / synodicDays + 1) % 1
    const x = 60 + (((day - 1) % 6) + 0.5) * cell,
      y = 36 + (floor((day - 1) / 6) + 0.5) * line
    ctx.fillStyle = '#334a5e'
    ctx.beginPath()
    ctx.arc(x, y, r, 0, 2 * PI)
    ctx.fill()
    const side = phase < 0.5 ? 1 : -1
    ctx.save()
    ctx.beginPath()
    for (const [bulge, from] of [
      [side, -PI / 2],
      [side * cos(phase * 2 * PI), PI / 2],
    ])
      for (let i = 0; i <= 32; i++) {
        const a = from * (1 - i / 16)
        ctx.lineTo(x + r * bulge * cos(a), y + r * sin(a))
      }
    ctx.clip()
    ctx.fillStyle = '#efe5cc'
    ctx.fillRect(x - r, y - r, 2 * r, 2 * r)
    ctx.fillStyle = 'rgba(128,126,112,.27)'
    for (const [u, v, a, b] of seas) {
      ctx.beginPath()
      ctx.ellipse(x + u * r, y + v * r, a * r, b * r, u, 0, 2 * PI)
      ctx.fill()
    }
    ctx.restore()
    ctx.fillStyle = '#c9ab70'
    ctx.textAlign = 'left'
    ctx.textBaseline = 'alphabetic'
    ctx.font = font(18, '500')
    ctx.fillText(day, x + r * 0.92, y + r * 0.98)
  }
  ctx.fillStyle = '#eadfc4'
  ctx.font = font(36, '600')
  ctx.fillText('September moons', 86, h - 47)
  ctx.textAlign = 'right'
  ctx.font = font(22, '500')
  ctx.fillText('Denton, Texas, 2026', w - 86, h - 48)
}

function wallPrint(parent) {
  const p = group(parent, 0.585, 2.154, plan.windowZ)
  p.rotation.z = -0.004
  const w = 0.646,
    h = 0.49
  const walnut = wood(0x90765c, 1.1, 0.12)
  const profile = tuples(
    2,
    [
      0, 0.001, 0, 0.0185, 0.0015, 0.021, 0.0085, 0.0215, 0.014, 0.0185, 0.0165, 0.0175, 0.018, 0.0155,
      0.018, 0.009,
    ],
  )
  for (let side = 0; side < 4; side++) {
    const long = side % 2 ? h : w,
      reach = side % 2 ? w : h
    const stick = surfaceGrid(
      6,
      profile.length - 1,
      (u, v) => {
        const [inset, z] = profile[Math.round(v * (profile.length - 1))]
        return [(u - 0.5) * (long - 2 * inset), -reach / 2 + inset, z]
      },
      (u, v) => [u * long + side * 0.37, v],
    )
    mesh(p, stick, walnut, 0, 0, 0).rotation.z = (side * PI) / 2
  }
  const mount = (a, b, za, zb, color, finish = 'matte') => {
    for (let side = 0; side < 4; side++) {
      const long = side % 2 ? 1 : 0
      const strip = surfaceGrid(6, 1, (u, v) => {
        const size = v ? b : a
        return [(u - 0.5) * size[long], -size[1 - long] / 2, v ? zb : za]
      })
      build(p, strip, finish, color).rotation.z = (side * PI) / 2
    }
  }
  const outer = [w - 0.034, h - 0.034],
    opening = [0.516, 0.366]
  mount(outer, opening, 0.0112, 0.0112, 'paper')
  mount(opening, [opening[0] - 0.0036, opening[1] - 0.0036], 0.0112, 0.0094, 'white')
  const map = printed(1280, 908, lunarMonth)
  map.anisotropy = 8
  mesh(
    p,
    surfaceGrid(6, 5, (u, v) => [(u - 0.5) * opening[0], (v - 0.5) * opening[1], 0.0093]),
    mat(0xffffff, 0.87, 0, { map }),
    0,
    0,
    0,
  )
}

export function decor(parent) {
  const p = group(parent, 0, 0, 0)
  p.name = 'Rug and wall art'
  carpet(p)
  wallPrint(p)
}
