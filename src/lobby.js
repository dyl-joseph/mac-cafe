import {
  cafe,
  kiosk,
  mailBay,
  lobbyBays,
  smittyBounds,
  lobbySteps,
  stairwell,
  ramp,
  landingHeight,
} from './floor.js'
import * as T from 'three'
import { box, canvas, cylinder, easedBox, group, mat, mesh, plane, tex } from './kit.js'
import { alarm, black, bronze, matte, oak, power, label, steel, stud, tube, white } from './fixtures.js'
import { font } from './font.js'
import { profile } from './millwork.js'
import { footprint } from './contact.js'
import {
  halfTurn,
  quarter,
  stripe,
  ochre,
  slate,
  plinth,
  timber,
  stone,
  birch,
  doorOak,
  buttHinge,
  jamb,
  glass,
  graphic,
  flyer,
  brass,
  door,
  plaque,
  memorial,
  restroomSign,
  agedBronze,
  notices,
  bench,
  bin,
  convex,
  pullStation,
} from './lobbyFixtures.js'
import { mainStairs } from './mainStairs.js'
import { frontDesk } from './lobbyDesk.js'
import { mail } from './lobbyMail.js'
import { vestibule, awards, display } from './lobbyEntry.js'

const H = 2.98
const passageAxis = (lobbySteps.back + lobbySteps.front) / 2
const doubleDoor = 15.35
const foyerRestroom = 25.86

function flooring(p) {
  const lacquer = mat(0xffe8d4, 0.65, 0, {
    map: tex('floor.jpg', 4.8, 2.68),
    normalMap: tex('floor-n.jpg', 4.8, 2.68, false),
    normalScale: new T.Vector2(0.205, 0.205),
    roughnessMap: tex('floor-r.jpg', 4.8, 2.68, false),
  })
  lacquer.userData.finish = 'maple'
  lacquer.userData.albedo = [0.41, 0.207, 0.095]
  const tile = canvas(768, 384, (c, w, h) => {
    c.fillStyle = '#edeadd'
    c.fillRect(0, 0, w, h)
    for (let i = 1; i < 15500; i++) {
      const x = (253 * i + Math.sin(i * 114) * 101 + w) % w
      const y = (91 * i + Math.cos(i * 159) * 85 + h) % h
      c.fillStyle = i % 7 ? '#39372b27' : '#342f274c'
      c.fillRect(x, y, 0.65 + (i % 3) * 0.34, 0.82 + (i % 5) * 0.24)
    }
    c.strokeStyle = '#b8b2a5'
    c.lineWidth = 3
    c.strokeRect(3, 3, w - 6, h - 6)
    c.strokeStyle = '#f9f8f0'
    c.lineWidth = 4
    c.strokeRect(7, 7, w - 14, h - 14)
  })
  tile.wrapS = tile.wrapT = T.RepeatWrapping
  const ceiling = mat(0xeee9dd, 0.86, 0, { map: tile, bumpMap: tile, bumpScale: 0.0009 })
  const plaster = mat(0xeee9db, 0.91, 0, {
    bumpMap: tex('paint.jpg', 1.3, 3.8, false),
    bumpScale: 0.00047,
  })
  for (const [left, right, back, front] of lobbyBays) {
    const w = right - left,
      d = front - back,
      x = (left + right) / 2,
      z = (back + front) / 2
    const margin = 0.06
    const start = Math.max(cafe.front, back - margin)
    const end = front + margin
    const center = (start + end) / 2
    plane(p, plinth, x, H + 0.095, center, w + 2 * margin, end - start, 0, quarter, 4)
    plane(p, plinth, x, -0.09, center, w + 2 * margin, end - start, 0, -quarter, 4)
    const grid = front === lobbySteps.front ? passageAxis - 0.305 : 11.695
    const smooth = front <= ramp.back && left >= kiosk.wall - kiosk.recess && right <= stairwell.left
    const top = plane(p, smooth ? plaster : ceiling, x, H, z, w, d, 0, quarter, smooth ? 0.07 : 0.095)
    const ground = plane(p, lacquer, x, 0, z, w, d, 0, -quarter, 0.052)
    for (const slab of [ground, top]) {
      const { position, uv } = slab.geometry.attributes
      for (let i = 0; i < uv.count; i++) {
        const u = x + position.getX(i),
          v = z + (slab === top ? 1 : -1) * position.getY(i)
        if (slab !== top) uv.setXY(i, (v + 10.98) / 21.96, (u + 6.1) / 12.2)
        else if (!smooth) uv.setXY(i, (u - 8.54) / 1.22, (v - grid) / 0.61)
      }
    }
  }
  return lacquer
}

function lampGlass() {
  const pattern = canvas(512, 256, (c, w, h) => {
    const fade = c.createLinearGradient(0, 0, 0, h)
    for (const [at, t] of [
      [0, '#999077'],
      [0.25, '#fff9ed'],
      [0.49, '#d3ccb7'],
      [0.74, '#fffefb'],
      [1, '#9b958e'],
    ])
      fade.addColorStop(at, t)
    c.fillStyle = fade
    c.fillRect(0, 0, w, h)
    const vignette = c.createLinearGradient(0, 0, w, 0)
    for (const [at, t] of [
      [0, '#28201666'],
      [0.091, '#28201600'],
      [0.915, '#28201600'],
      [1, '#28201688'],
    ])
      vignette.addColorStop(at, t)
    c.fillStyle = vignette
    c.fillRect(0, 0, w, h)
    c.beginPath()
    for (let i = -h; i < w + h; i += 6)
      for (const sign of [-1, 1]) {
        c.moveTo(i, 0)
        c.lineTo(i + h * sign, h)
      }
    c.strokeStyle = '#66554031'
    c.lineWidth = 1.4
    c.stroke()
  })
  return mat(0xeee7da, 0.42, 0, {
    emissive: 0xfff5e8,
    emissiveIntensity: 2.05,
    map: pattern,
    emissiveMap: pattern,
  })
}

function ceilingFixtures(p) {
  const diffuser = lampGlass()
  function panel(x, z, w = 1.202, d = 0.596, strength = 0.366) {
    const a = group(p, x, H, z)
    box(a, white, 0, -0.017, 0, w, 0.034, d)
    box(a, matte, 0, -0.035, 0, w - 0.029, 0.008, d - 0.029)
    plane(a, diffuser, 0, -0.04, 0, w - 0.045, d - 0.045, 0, quarter).userData.lampArea = strength
    for (const s of [-1, 1])
      for (const t of [-1, 1]) box(a, steel, w * 0.377 * s, -0.036, (d * 0.5 - 0.01) * t, 0.024, 0.006, 0.016)
  }
  const opal = mat(0xede7da, 0.36, 0, { emissive: 0xffefd4, emissiveIntensity: 3.65 })
  for (const z of [12.16, 14.34, 16.65, 18.77, 20.71, 22.345]) {
    for (const x of [8.442, 9.855]) {
      const lamp = group(p, x, H, z)
      cylinder(lamp, white, 0, -0.004, 0, 0.113, 0.01, 40)
      cylinder(lamp, steel, 0, -0.01, 0, 0.103, 0.008, 40)
      cylinder(lamp, bronze, 0, -0.014, 0, 0.097, 0.004, 40)
      cylinder(lamp, opal, 0, -0.017, 0, 0.09, 0.006, 40).userData.lampArea = 0.218
    }
  }
  panel(9.15, passageAxis, 1.197, 0.53, 0.368)
  panel(9.15, 26.03, 1.197, 0.53, 0.368)
  panel(5.41, 15.13, 1.17, 0.573, 0.329)
  for (const x of [2.44, 4.88, 7.32]) panel(x, passageAxis, 0.612, 0.576, 0.346)
  for (const x of [11.59, 14.03, 16.47, 18.3, 20.13]) panel(x, passageAxis, 0.612, 0.576, 0.398)
  for (const x of [11.59, 14.03]) for (const z of [19.32, 21.76]) panel(x, z, 1.198, 0.59, 0.482)
  for (const z of [27.32, 29.22, 31.03, 33.31])
    for (const x of [8.39, 9.91]) {
      cylinder(p, white, x, H - 0.014, z, 0.112, 0.026, 20)
      cylinder(p, bronze, x, H - 0.031, z, 0.092, 0.01, 20)
      const lens = cylinder(p, diffuser, x, H - 0.04, z, 0.082, 0.012, 22)
      lens.userData.lampArea = 0.12
    }
  for (const [x, z] of [
    [9.15, 15.05],
    [14.03, 20.54],
    [3.81, 16.04],
    [9.15, 28.39],
    [9.15, 30.41],
    [6.1, passageAxis],
    [12.81, passageAxis],
  ]) {
    const a = group(p, x, H, z)
    box(a, white, 0, -0.012, 0, 0.562, 0.024, 0.562)
    box(a, plinth, 0, -0.026, 0, 0.505, 0.008, 0.505)
    for (let j = 0; j < 4; j++) {
      const side = group(a, 0, 0, 0, j * quarter)
      for (let i = 0; i < 5; i++)
        box(side, steel, 0, -0.053, 0.229 - 0.043 * i, 0.46 - 0.086 * i, 0.009, 0.047).rotation.x = -0.48
    }
    box(a, white, 0, -0.048, 0, 0.079, 0.034, 0.079)
  }
  for (const [x, z] of [
    [7.93, 13.22],
    [9.15, 19.93],
    [13.42, 20.54],
    [8.54, 25.42],
    [6.39, 14.24],
    [9.15, 32.13],
  ]) {
    cylinder(p, white, x, H - 0.012, z, 0.074, 0.024)
    cylinder(p, plinth, x, H - 0.027, z, 0.059, 0.009)
    cylinder(p, white, x, H - 0.036, z, 0.052, 0.012)
    cylinder(p, alarm, x + 0.014, H - 0.043, z, 0.003, 0.004, 8)
  }
}

function paintWall(p, w, cuts, bottom = slate, top = ochre, elevation = 0, slope = 0, height = H) {
  if (top === bottom) {
    plane(p, top, 0, H / 2, 0, w, H, 0, 0, 0.086)
    box(p, plinth, 0, 0.053, 0.011, w, 0.106, 0.022)
    return
  }
  const half = w / 2
  const rail = elevation + 1.13
  const upper = plane(p, top, 0, (height + rail) * 0.5, 0, w, height - rail, 0, 0, 0.092)
  const lower = plane(p, bottom, 0, elevation + 0.565, 0, w, 1.13, 0, 0, 0.092)
  if (slope) {
    const { position, uv } = upper.geometry.attributes
    for (let i = 0; i < position.count; i++)
      position.setY(i, position.getY(i) + (1 - uv.getY(i)) * slope * position.getX(i))
    lower.geometry.applyMatrix4(new T.Matrix4().makeShear(slope, 0, 0, 0, 0, 0))
  }
  let start = -half
  for (const [x, width] of [...cuts, [half, 0]]) {
    const end = x - width / 2
    const span = end - start
    const middle = (start + end) / 2
    if (span > 0.001) {
      const trim = profile(
        p,
        middle,
        rail + slope * middle,
        0,
        span,
        [
          [-0.024, -0.003],
          [-0.024, 0.019],
          [-0.018, 0.023],
          [-0.014, 0.023],
          [-0.011, 0.028],
          [0.016, 0.028],
          [0.022, 0.026],
          [0.024, 0.021],
          [0.024, -0.003],
        ],
        stripe,
      )
      if (slope) {
        trim.geometry.applyMatrix4(new T.Matrix4().makeShear(slope, 0, 0, 0, 0, 0))
      } else {
        box(p, plinth, middle, elevation + 0.049, 0.008, span, 0.098, 0.016)
        box(p, bronze, middle, elevation + 0.007, 0.019, span, 0.014, 0.009)
      }
    }
    start = x + width / 2
  }
}

function weekBoard(p) {
  const w = 2.87,
    h = 0.948
  notices(p, w, h)
  graphic(p, 'week', 0, 0, 0.044, w - 0.004, h - 0.004, 1006, (c, W, H) => {
    c.fillStyle = '#e8e6da'
    c.fillRect(-4, -4, W + 8, H + 8)
    c.lineWidth = 1.4
    c.textAlign = 'center'
    for (const [i, title] of [
      'Sunday',
      'Monday',
      'Tuesday',
      'Wednesday',
      'Thursday',
      'Friday',
      'Saturday',
    ].entries()) {
      c.fillStyle = ['#69745e', '#44546b', '#8e593d'][i % 3]
      c.fillRect((i * W) / 7 + 4, 6, W / 7 - 8, 29)
      c.fillStyle = '#faf8ef'
      c.font = font(17, 'bold')
      c.fillText(title, ((i + 0.5) * W) / 7, 27)
      c.fillStyle = '#646c7159'
      if (i) c.fillRect((i * W) / 7 - 1, 40, 1.5, H - 45)
    }
    for (let i = 0; i < 1700; i++) {
      c.fillStyle = i % 2 ? '#26345306' : '#fffef915'
      c.fillRect((i * 193) % W, (i * 77) % H, i % 17, 2)
    }
  })
  for (const [day, topic, index] of [
    [1, 1, 1],
    [2, 3, 0],
    [2, 0, 1],
    [4, 5, 0],
    [5, 6, 1],
    [6, 2, 0],
  ]) {
    const x = ((day - 3) * w) / 7 + Math.sin(day * 51 + index) * 0.024
    const y = 0.124 - index * 0.296 + 0.024 * Math.cos(day * 62)
    const note = group(p, x, y, 0.05)
    note.rotation.z = 0.06 * Math.sin(day * 12 + topic)
    flyer(note, 0, 0, 0, topic, 0.198)
  }
  box(p, steel, 0, -0.472, 0.071, w, 0.016, 0.071)
  for (const x of [-0.734, -0.583, 0.715]) {
    cylinder(p, white, x, -0.454, 0.084, 0.008, 0.129, 14).rotation.z = quarter
    cylinder(p, x > 0 ? alarm : black, x + 0.058, -0.454, 0.084, 0.009, 0.022, 14).rotation.z = quarter
  }
}

function shell(p, block) {
  const foyerEdge = smittyBounds.right
  function wall(x1, z1, x2, z2, cuts = [], bottom, top, elevation, slope) {
    const x = (x1 + x2) * 0.5,
      z = (z1 + z2) * 0.5
    const a = group(p, x, 0, z, Math.atan2(z1 - z2, x2 - x1))
    paintWall(a, Math.hypot(x2 - x1, z2 - z1), cuts, bottom, top, elevation, slope)
    plane(a, plinth, 0, H / 2, -0.074, Math.hypot(x2 - x1, z2 - z1) - 0.006, H + 0.26, 0, 0, 4)
    block(x, z, Math.abs(x2 - x1) || 0.035, Math.abs(z2 - z1) || 0.035, true)
    return a
  }
  for (const x of [7.605, 10.695]) plane(p, ochre, x, H / 2, 11.035, 0.21, H)
  plane(p, ochre, 9.15, (2.58 + H) / 2, 11.097, 2.9, H - 2.58)
  const { left, right, front, back, door: axis, radius } = mailBay
  const nearJamb = stairwell.doorway - stairwell.width / 2
  const farJamb = nearJamb + stairwell.width
  wall(right, back, right, cafe.front, [[(back + cafe.front) * 0.5 - 12.05, 1.06]])
  wall(10.8, cafe.front, 10.8, nearJamb, [[12.05 - (cafe.front + nearJamb) * 0.5, 1.06]])
  wall(10.8, farJamb, 10.8, 18.4)
  door(group(p, right, 0, 12.05, quarter))
  door(group(p, 10.8, 0, 12.05, -quarter))
  weekBoard(group(p, 10.8, 1.698, 14.601, -quarter))
  const cafeSign = group(p, 9.15, H - 0.166, 12.74)
  box(cafeSign, white, 0, 0.129, 0, 0.157, 0.072, 0.051, 0.008)
  mesh(cafeSign, easedBox(0.355, 0.199, 0.055, 0.009), white, 0, 0, 0)
  const letters = label(cafeSign, 0, 0, 0.03, 0.33, 0.17, '#48140f', '#ffd1be', ['EXIT'], 309)
  letters.material.emissive.set(0xff3521)
  letters.material.emissiveMap = letters.material.map
  letters.material.emissiveIntensity = 3.55
  const visitor = group(p, 10.8, 0, nearJamb - 0.244, -quarter)
  plaque(
    visitor,
    'ALL VISITORS\nMUST SIGN IN\nAT FRONT DESK',
    -0.213,
    1.733,
    0.007,
    0.268,
    0.186,
    '#a63a31',
    '#f3e6d6',
  )
  pullStation(group(visitor, 0.034, 1.25, 0.005))
  cylinder(visitor, steel, 0.034, 2.121, 0.017, 0.009, 1.718, 12)
  power(group(p, 7.5, 0, 12.912, quarter), 0, 0.33, 0.001)
  wall(left, back, right, back)
  const { shelfEnd, shelfWall } = mailBay
  wall(right, front, shelfEnd, front)
  wall(shelfEnd, front, shelfEnd, shelfWall)
  wall(shelfEnd, shelfWall, left, shelfWall)
  wall(left, shelfWall, left, axis + radius)
  wall(left, axis - radius, left, back)
  plane(p, ochre, left, (2.65 + H) / 2, axis, radius * 2, H - 2.65, quarter)
  const inner = kiosk.wall - kiosk.recess
  wall(right, ramp.back, right, kiosk.front, [[(ramp.back + kiosk.front) / 2 - 21.78, 1.061]])
  wall(right, kiosk.front, inner, kiosk.front)
  wall(inner, kiosk.front, inner, kiosk.back)
  wall(inner, kiosk.back, right, kiosk.back)
  wall(right, kiosk.back, right, front, [[(kiosk.back + front) / 2 - 18.6, 1.061]])
  for (const [z, handleSide] of [
    [21.78, 1],
    [18.6, -1],
  ]) {
    const frame = group(p, kiosk.wall, 0, z, quarter)
    door(frame, 0.925, 2.127, doorOak, handleSide, true)
    restroomSign(frame, handleSide * 0.718, 1.496)
  }
  display(p, block)
  awards(p, block)
  mainStairs(p, block)
  const dusk = mat(0x697f91, 0.81, 0, {
    bumpMap: tex('paint.jpg', 2, 2, false),
    bumpScale: 0.00058,
    userData: { finish: 'wall' },
  })
  wall(10.8, 18.4, 15.9, 18.4, [], dusk, dusk)
  wall(15.9, 18.4, 15.9, 22.7, [], ochre, ochre)
  const east = lobbySteps
  wall(15.9, east.back, east.start, east.back)
  const grade = landingHeight / (ramp.low - ramp.high)
  wall(ramp.end, ramp.back, ramp.high, ramp.back, [], slate, ochre, landingHeight)
  wall(ramp.high, ramp.back, ramp.low, ramp.back, [], slate, ochre, landingHeight / 2, -grade)
  const { x, width } = mapCase
  for (const [a, b] of [
    [ramp.low, x + width / 2],
    [x - width / 2, ramp.high],
  ]) {
    const height = (ramp.low - (a + b) / 2) * grade
    wall(a, ramp.front, b, ramp.front, [], slate, ochre, height, grade)
  }
  wall(ramp.high, ramp.front, ramp.end, ramp.front, [], slate, ochre, landingHeight)
  wall(foyerEdge, smittyBounds.back, foyerEdge, ramp.front, [
    [(smittyBounds.back + ramp.front) / 2 - foyerRestroom, 1.061],
  ])
  for (const [x, z, dx, dz] of [
    [foyerEdge, ramp.front, 1, -1],
    [foyerEdge, ramp.back, 1, 1],
    [10.8, east.front, -1, -1],
  ]) {
    box(p, stripe, x + dx * 0.014, 1.13, z + dz * 0.014, 0.028, 0.048, 0.028, 0.002)
    box(p, plinth, x + dx * 0.008, 0.049, z + dz * 0.008, 0.016, 0.098, 0.016)
  }
  wall(east.start, east.front, 10.8, east.front, [[(east.start + 10.8) / 2 - doubleDoor, 2.08]])
  const landingLevel = lobbySteps.count * lobbySteps.rise
  wall(ramp.end, ramp.front, ramp.end, ramp.back, [], slate, ochre, landingLevel)
  wall(east.end, east.back, east.end, east.front, [], slate, ochre, landingLevel)
  wall(10.8, east.front, 10.8, smittyBounds.front)
  worldMap(p, block, grade)
  memorial(group(p, 6.824, 0, ramp.back), 'portrait', 0, 1.733)
  for (const [x, z, angle] of [
    [10.8, 27.61, -quarter],
    [7.5, 22.5, quarter],
    [16.74, east.front, halfTurn],
  ]) {
    power(group(p, x, 0, z, angle), 0, 0.315, 0.001)
  }
}

const mapCase = { x: 5.975, width: 2.05, sill: 1.401, head: 2.692 }

function worldMap(parent, block, grade) {
  const { x, width, sill, head } = mapCase
  const a = group(parent, x, 0, ramp.front, halfTurn)
  paintWall(a, width, [], slate, ochre, (ramp.low - x) * grade, grade, sill)
  plane(a, ochre, 0, (H + head) / 2, 0, width, H - head)
  const center = (sill + head) / 2
  const hCase = head - sill
  timber(a, birch, 0, center, -0.228, width + 0.078, hCase + 0.101, 0.056)
  for (const s of [-1, 1]) {
    timber(a, birch, s * width * 0.5, center, -0.103, 0.047, hCase + 0.058, 0.242)
    timber(a, birch, 0, center + (s * hCase) / 2, -0.099, width + 0.056, 0.044, 0.259)
    timber(a, stripe, (s * (width + 0.031)) / 2, center, 0.017, 0.051, hCase + 0.087, 0.027)
    timber(a, stripe, 0, center + (s * (hCase + 0.034)) / 2, 0.021, width + 0.099, 0.054, 0.031)
  }
  timber(a, birch, 0, sill - 0.024, 0.014, width + 0.117, 0.049, 0.12, 0.007)
  block(x, ramp.front, width, 0.035, true)
  const p = group(a, 0, center, -0.2)
  const w = 1.84,
    h = w * (1872 / 3072)
  const atlas = mat(0xfff7e9, 0.61, 0, {
    map: tex('hall-map.webp'),
    userData: { keepDetail: true, albedo: [0.42, 0.48, 0.51] },
  })
  mesh(p, easedBox(w + 0.051, h + 0.051, 0.035, 0.004), black, 0, 0, 0.018)
  plane(p, atlas, 0, 0, 0.036, w, h, 0, 0, 0.055)
  plane(p, glass, 0, 0, 0.192, width - 0.04, hCase - 0.04)
  for (const s of [-1, 1]) {
    box(p, matte, s * (w / 2 + 0.011), 0, 0.036, 0.029, h + 0.05, 0.042, 0.003)
    box(p, matte, 0, s * (h / 2 + 0.011), 0.036, w - 0.005, 0.029, 0.042, 0.003)
    box(p, agedBronze, 0, s * (h / 2 - 0.002), 0.047, w - 0.003, 0.004, 0.003)
    box(p, agedBronze, s * (w / 2 - 0.002), 0, 0.047, 0.004, h - 0.004, 0.003)
  }
}

const landingCarpet = mat(0xd6be99, 0.94, 0, {
  map: tex('weave.jpg', 2.12, 2.47),
  bumpMap: tex('carpet.jpg', 1.27, 1.43, false),
  bumpScale: 0.0018,
  userData: { ground: true, carpet: true },
})
const stairEdge = mat(0x756a57, 0.72, 0, { userData: { noSupport: true } })
const nosing = mat(0xa8a6a0, 0.43, 0.54, { userData: { noSupport: true } })

function westRamp(p, block, lacquer) {
  const { low, high, end, back, front } = ramp
  const run = low - high
  const center = (low + high) / 2
  const z = (back + front) / 2
  const grade = landingHeight / run
  const floor = plane(p, lacquer, center, landingHeight / 2, z, run, front - back, 0, -quarter, 0.052)
  const { position, uv } = floor.geometry.attributes
  for (let i = 0; i < position.count; i++) {
    const u = position.getX(i),
      v = position.getY(i)
    position.setZ(i, -u * grade)
    uv.setXY(i, (u + center + 10.98) / 21.96, (z - v + 6.1) / 12.2)
  }
  floor.geometry.computeVertexNormals()
  stone(p, (end + high) / 2, (landingHeight - 0.012) / 2, z, high - end, landingHeight - 0.012, front - back)
  box(p, landingCarpet, (end + high) / 2, landingHeight - 0.006, z, high - end, 0.012, front - back)
  box(p, nosing, high, landingHeight + 0.002, z, 0.037, 0.006, front - back)
  for (const side of [-1, 1]) {
    const wall = z + side * (front - back) * 0.5
    const rail = group(p, 0, 0, wall - side * 0.091)
    const base = box(
      p,
      plinth,
      center,
      (landingHeight + 0.097) / 2,
      wall - side * 0.009,
      Math.hypot(run, landingHeight),
      0.099,
      0.018,
    )
    base.rotation.z = -Math.atan(grade)
    tube(
      rail,
      steel,
      [
        [low - 0.019, 0.913, side * 0.091],
        [low - 0.019, 0.913, side * 0.032],
        [low - 0.047, 0.913, 0],
        [low - 0.225, 0.926, 0],
        [high + 0.07, landingHeight + 0.912, 0],
        [high - 0.036, landingHeight + 0.921, 0],
        [high - 0.061, landingHeight + 0.921, side * 0.029],
        [high - 0.064, landingHeight + 0.921, side * 0.095],
      ],
      0.026,
      20,
    )
    for (let i = 0; i < 6; i++) {
      const x = low - 0.257 - (i * (run - 0.51)) / 5
      const y = 0.91 + Math.min(landingHeight, (low - x) * grade)
      stud(rail, steel, x, y - 0.078, side * 0.081, 0.033, 0.016, 24)
      tube(
        rail,
        steel,
        [
          [x, y - 0.078, side * 0.08],
          [x, y - 0.084, 0],
          [x, y - 0.012, 0],
        ],
        0.009,
        12,
      )
    }
    block(center - 0.04, wall - side * 0.047, run + 0.11, 0.129, true)
  }
  const jamb = group(p, high - 0.177, landingHeight, z, quarter)
  const width = front - back
  box(jamb, ochre, 0, H - landingHeight - 0.089, 0, width, 0.178, 0.135)
  for (const side of [-1, 1]) {
    const u = side * (width / 2 - 0.074)
    box(jamb, ochre, u, 1.747, 0, 0.15, 1.236, 0.127)
    box(jamb, slate, u, 0.565, 0, 0.15, 1.13, 0.127)
    box(jamb, plinth, u, 0.046, 0, 0.17, 0.092, 0.154)
    box(jamb, stripe, u, 1.13, 0, 0.168, 0.048, 0.157)
    block(jamb.position.x, z - u, 0.157, 0.17, true)
  }
  const landing = group(p, end + 0.03, landingHeight, z, quarter)
  door(landing, 0.998, 2.122, doorOak)
  plaque(landing, 'RESIDENTS ONLY', 0, 1.575, 0.06, 0.392, 0.105)
  block(end + 0.065, z, 0.14, front - back, true)
}

function landing(p, block) {
  const x = lobbySteps.start
  const { back, front, end, tread, rise, count } = lobbySteps
  const width = front - back,
    depth = end - x
  const a = group(p, x, 0, passageAxis, -quarter)
  const level = count * rise
  for (let i = 0; i < count; i++) {
    const y = (i + 1) * rise,
      z = -(i + 0.5) * tread
    stone(a, 0, y / 2, z, width, y, tread)
    box(a, stairEdge, 0, y - 0.015, z + 0.152, width, 0.025, 0.023)
    box(a, nosing, 0, y + 0.002, z + 0.126, width, 0.007, 0.044)
    for (let j = 0; j < 3; j++) box(a, stairEdge, 0, y + 0.006, z + 0.113 + j * 0.012, width, 0.002, 0.004)
  }
  const run = count * tread
  const center = -(depth + run) / 2
  stone(a, 0, (level - 0.01) / 2, center, width, level - 0.01, depth - run)
  box(a, landingCarpet, 0, level - 0.005, center, width, 0.01, depth - run)
  box(a, nosing, 0, level + 0.002, -run, width, 0.005, 0.039)
  for (const side of [-1, 1]) {
    const s = group(a, (side * width) / 2, 0, center, -side * quarter)
    paintWall(s, depth - run, [], slate, ochre, level)
    const stairWall = group(a, (side * width) / 2, 0, -run / 2, -side * quarter)
    paintWall(stairWall, run, [], slate, ochre, level / 2, (-side * rise) / tread)
    for (let i = 0; i < count; i++) {
      const along = side * (run / 2 - (i + 0.5) * tread)
      box(stairWall, plinth, along, (i + 1) * rise + 0.049, 0.008, tread, 0.098, 0.016)
    }
    const boundary = side * (width / 2)
    plane(a, plinth, boundary + side * 0.074, H / 2, -depth / 2, depth, H + 0.26, -side * quarter, 0, 4)
    block(x + depth / 2, passageAxis + boundary, depth, 0.035, true)
    block(x + 0.803, passageAxis + boundary - side * 0.039, 1.762, 0.104, true)
    const rail = group(a, side * (width * 0.5 - 0.064), 0, 0)
    tube(
      rail,
      white,
      [
        [0.069 * side, 1.366, -1.67],
        [0.026 * side, 1.366, -1.665],
        [0, 1.366, -1.633],
        [0, 1.366, -1.55],
        [0, 1.366, -1.195],
        [0, 1.356, -0.93],
        [0, 1.143, -0.465],
        [0, 0.955, -0.074],
        [0, 0.935, 0.042],
        [0.024 * side, 0.935, 0.074],
        [0.069 * side, 0.935, 0.078],
      ],
      0.025,
      18,
    )
    for (const [z, y] of [
      [-1.35, 1.366],
      [-0.12, 0.98],
    ]) {
      const bracket = group(rail, 0.064 * side, y - 0.066, z, -side * quarter)
      stud(bracket, steel, 0, 0, 0.005, 0.034, 0.011, 20)
      tube(
        bracket,
        steel,
        [
          [0, 0, 0.01],
          [0, 0, 0.049],
          [0, 0.015, 0.064],
          [0, 0.048, 0.064],
        ],
        0.009,
        12,
      )
    }
  }
  box(a, ochre, 0, H - 0.095, -1.849, width, 0.19, 0.17)
  for (const side of [-1, 1]) {
    const jamb = group(a, side * (width / 2 - 0.081), level, -1.85)
    box(jamb, ochre, 0, 1.747, 0, 0.163, 1.236, 0.168)
    box(jamb, slate, 0, 0.565, 0, 0.163, 1.13, 0.168)
    box(jamb, plinth, 0, 0.047, 0, 0.185, 0.094, 0.191)
    box(jamb, stripe, 0, 1.13, 0, 0.194, 0.047, 0.205)
    block(x + 1.85, passageAxis + jamb.position.x, 0.2, 0.19, true)
  }
  const cabinet = group(a, width / 2, 1.75, -1.253, -quarter)
  mesh(cabinet, easedBox(0.477, 0.51, 0.154, 0.012), white, 0, 0, 0.077)
  mesh(cabinet, easedBox(0.463, 0.492, 0.022, 0.005), steel, 0, 0, 0.162)
  box(cabinet, plinth, 0, 0.015, 0.174, 0.361, 0.321, 0.012)
  mesh(cabinet, easedBox(0.259, 0.232, 0.028, 0.012), alarm, 0, -0.017, 0.181)
  tube(
    cabinet,
    matte,
    [
      [-0.06, 0.087, 0.185],
      [-0.047, 0.125, 0.185],
      [0.047, 0.125, 0.185],
      [0.06, 0.087, 0.185],
    ],
    0.01,
    12,
  )
  box(cabinet, black, 0, -0.059, 0.196, 0.261, 0.036, 0.003)
  plaque(cabinet, 'AED', 0, 0.014, 0.196, 0.136, 0.066, '#af2117', '#fff8ee')
  for (const side of [-1, 1]) {
    cylinder(cabinet, steel, -0.23, 0.133 * side, 0.166, 0.009, 0.089, 14)
    stud(cabinet, steel, 0.205, 0.088 * side, 0.176, 0.008, 0.014, 10)
  }
  tube(
    cabinet,
    steel,
    [
      [0.205, 0.088, 0.18],
      [0.205, 0.072, 0.219],
      [0.205, -0.072, 0.219],
      [0.205, -0.088, 0.18],
    ],
    0.007,
    12,
  )
  plane(cabinet, glass, 0, 0.015, 0.198, 0.365, 0.33)
  plaque(cabinet, 'AED', 0, -0.191, 0.176, 0.174, 0.059, '#b0211c', '#fff7ee')
  const sign = group(cabinet, 0, 0.532, 0.11, quarter)
  box(sign, white, 0, 0, 0, 0.223, 0.218, 0.007, 0.003)
  for (const r of [0, halfTurn]) {
    const face = group(sign, 0, 0, 0, r)
    plaque(face, 'AED', 0, 0.047, 0.005, 0.174, 0.059, '#fff7e9', '#9e2223')
    box(face, alarm, 0, -0.038, 0.006, 0.073, 0.073, 0.002).rotation.z = quarter / 2
    for (const k of [-1, 1]) stud(face, alarm, k * 0.025, -0.013, 0.007, 0.026, 0.002, 22)
  }
  const exit = group(a, 0, level, -depth + 0.024)
  door(exit, 0.998, 2.122, doorOak, -1, true)
  plaque(exit, 'RESIDENTS ONLY', 0, 1.575, 0.06, 0.392, 0.105)
  block(end - 0.066, passageAxis, 0.138, width, true)
}

function guardRail(a, block, x) {
  tube(
    a,
    agedBronze,
    [
      [x, 0.004, 0.446],
      [x, 0.74, 0.446],
      [x, 0.872, 0.434],
      [x, 0.925, 0.39],
      [x, 0.925, 0.018],
    ],
    0.022,
    12,
  )
  cylinder(a, agedBronze, x, 0.009, 0.446, 0.067, 0.018, 22)
  cylinder(a, agedBronze, x, 0.026, 0.446, 0.034, 0.018, 18)
  stud(a, agedBronze, x, 0.925, 0.018, 0.043, 0.012, 20)
  footprint(a, x, 0, 0.446, 0.134)
  block(7.725, a.position.z - x, 0.45, 0.058, true)
}

function foyer(p, block) {
  bench(p, block)
  bin(p, block, 10.505, 31.43, -1.92)
  vestibule(p, block)
  const sideDoor = group(p, smittyBounds.right, 0, foyerRestroom, quarter)
  door(sideDoor, 0.925, 2.126, jamb, 1)
  restroomSign(sideDoor, 0.7, 1.55)
  block(smittyBounds.right + 0.043, foyerRestroom, 0.116, 1.045, true)
  const a = group(p, smittyBounds.right, 0, 28.63, quarter)
  convex(group(a, 0.419, 2.658, 0), 0.6, 0.293, 'foyer')
  convex(group(a, -0.2, 2.14, 0), 0.86, 0.223, 'foyer')
  memorial(a, 'dedication', -0.119, 1.62)
  for (const x of [-0.68, 1.79]) guardRail(a, block, x)
  const end = group(p, 9.15, 0, 34.5, halfTurn)
  pullStation(group(end, -1.33, 1.257, 0))
  box(end, alarm, -1.32, 2.214, 0.052, 0.101, 0.155, 0.082, 0.006)
  box(end, white, -1.32, 2.2, 0.103, 0.074, 0.071, 0.032)
  box(end, steel, -1.173, 1.266, 0.01, 0.082, 0.133, 0.017)
  stud(end, black, -1.173, 1.273, 0.031, 0.024, 0.023)
  power(end, 1.292, 0.349, 0.002)
}

function crossHall(p, block) {
  const { start, back, front } = lobbySteps
  const run = start - 10.8
  for (const z of [back + 0.169, front - 0.169]) {
    box(p, ochre, 10.8 + run / 2, H - 0.101, z, run, 0.202, 0.338)
    box(p, ochre, 10.8 + run / 2, H - 0.204, z, run, 0.026, 0.353)
  }
  const double = group(p, doubleDoor, 0, front, halfTurn)
  for (const s of [-1, 1]) {
    const panel = group(double, 0.464 * s, 0, 0)
    timber(panel, doorOak, 0, 1.08, 0.039, 0.915, 2.12, 0.065)
    box(panel, plinth, 0, 1.392, 0.076, 0.782, 1.246, 0.014)
    for (let i = 0; i < 47; i++)
      box(panel, matte, 0, 0.79 + 0.026 * i, 0.084, 0.744, 0.024, 0.008).rotation.x = -0.27
    plane(panel, glass, 0, 1.391, 0.099, 0.745, 1.222)
    for (let i = -1; i <= 1; i++) timber(panel, doorOak, i * 0.184, 1.39, 0.115, 0.022, 1.23, 0.025)
    for (let i = -2; i <= 2; i++) timber(panel, doorOak, 0, 1.39 + i * 0.211, 0.115, 0.761, 0.022, 0.026)
    for (const j of [-1, 1]) {
      timber(panel, doorOak, 0.395 * j, 1.39, 0.105, 0.037, 1.275, 0.043)
      timber(panel, doorOak, 0, 1.39 + j * 0.633, 0.105, 0.795, 0.044, 0.042)
    }
    const u = -s * 0.382
    stud(panel, brass, u, 1.012, 0.131, 0.024, 0.037, 20)
    tube(
      panel,
      brass,
      [
        [u, 1.012, 0.143],
        [u, 1.012, 0.193],
        [u + 0.11 * s, 1.012, 0.199],
      ],
      0.011,
      14,
    )
    for (const y of [0.31, 1.064, 1.889]) buttHinge(panel, brass, 0.456 * s, y, 0.0715, -s)
    timber(double, doorOak, s * 0.979, 1.237, 0.099, 0.104, 2.476, 0.193)
    timber(double, oak, s * 1.047, 1.237, 0.037, 0.037, 2.476, 0.074)
  }
  box(double, plinth, 0, 2.289, 0.036, 1.864, 0.219, 0.053)
  plane(double, glass, 0, 2.288, 0.089, 1.86, 0.214)
  timber(double, doorOak, 0, 2.164, 0.099, 1.875, 0.068, 0.193)
  timber(double, doorOak, 0, 2.441, 0.096, 2.159, 0.11, 0.192)
  plaque(double, 'COMPUTER LAB', 0, 2.165, 0.201, 0.269, 0.051)
  memorial(double, 'portrait', 1.721, 1.563)
  block(doubleDoor, front - 0.09, 2.11, 0.184, true)
}

export function lobby(p, block) {
  const lacquer = flooring(p)
  shell(p, block)
  ceilingFixtures(p)
  landing(p, block)
  westRamp(p, block, lacquer)
  frontDesk(p, block)
  foyer(p, block)
  crossHall(p, block)
  mail(p, block)
}
