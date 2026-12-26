import * as T from 'three'
import { font } from '../font.js'
import { box, canvas, group, mat, mesh, plane } from '../kit.js'
import { X, Y, right, at, points, pairs, fillet, turn, aim, sweep, eased, metric, slab } from './forms.js'
import { cove, trim, plastic, dark, chrome, steel, screw, wallPlate, toggle, hinge } from './hardware.js'
import { diffuser, pitch, plaster, wallTile, floorTile } from './surfaces.js'
import { grabBar, shower, toilet, paperHolder, towelBar, robeHook } from './bath.js'
import { vanity } from './vanity.js'
import { printed } from './stationery.js'
const doorPaint = mat(0xae9787, 0.52, 0, { userData: { finish: 'veneer' } })
function knob(p, x, y, z) {
  const profile = pairs([
    0, 0, 0.0335, 0, 0.0335, 0.0025, 0.029, 0.0075, 0.0145, 0.0105, 0.0118, 0.016, 0.0118, 0.026, 0.0165,
    0.031, 0.0248, 0.0385, 0.0272, 0.0465, 0.0258, 0.0545, 0.0205, 0.0605, 0.0085, 0.0628, 0.0052, 0.0621,
    0.0052, 0.0645, 0, 0.0648,
  ])
  aim(turn(p, chrome, x, y, z, profile, 28, 0.0025), 0, 0, 1)
}

function door(p, x, z, width, top, hall) {
  const face = group(p, x, 0, z, hall ? Math.PI : 0)
  face.name = hall ? 'Hall door' : 'Bath door'
  const bottom = 0.011,
    h = top - bottom,
    y = bottom + h / 2
  const leaf = eased(face, doorPaint, 0, y, 0, width, h, 0.04, 0.0018, 0.038)
  metric(leaf.geometry, width, h, 0.04)
  const latch = 0.064 - width / 2
  for (const side of [0, Math.PI]) {
    const s = side ? -1 : 1
    const front = group(face, 0, 0, 0, side)
    knob(front, s * latch, 0.966, 0.02)
    if (!hall) continue
    const rose = pairs([0, 0, 0.031, 0, 0.031, 0.003, 0.026, 0.011, 0.0195, 0.0125, 0, 0.0125])
    aim(turn(front, chrome, s * latch, 1.118, 0.02, rose, 28), 0, 0, 1)
  }
  for (const height of hall ? [0.966, 1.118] : [0.966])
    eased(face, steel, -width / 2, height, 0, 0.0018, 0.057, 0.0286, 0.0004)
  if (!hall) return
  aim(turn(face, chrome, latch, 1.118, 0.032, pairs([0, 0, 0.0065, 0, 0.0065, 0.011, 0, 0.011]), 14), 0, 0, 1)
  eased(face, chrome, latch, 1.118, 0.0485, 0.0095, 0.036, 0.015, 0.0035).rotation.z = 0.06
  const viewer = pairs([0.0062, -0.003, 0.0062, 0.0015, 0.0085, 0.0032, 0.0115, 0.0022, 0.0122, 0])
  aim(turn(face, chrome, 0, 1.52, 0.02, viewer, 24, 0.0006), 0, 0, 1)
  aim(turn(face, dark, 0, 1.52, 0.0195, pairs([0.0064, 0.001, 0, 0.0022]), 16, 0), 0, 0, 1)
  for (const height of [0.23, 1.02, 1.79]) hinge(face, width / 2 + 0.002, height, 0.0262)
}

function frame(p, path, section, up) {
  sweep(p, trim, points(path), fillet(points(section), 0.0022, true, 2), up)
}

function pennant(parent) {
  const map = canvas(512, 256, (ctx, w, h) => {
    ctx.fillStyle = '#215a4e'
    ctx.fillRect(0, 0, w, h)
    ctx.strokeStyle = ctx.fillStyle = '#f9ebc8'
    ctx.lineWidth = 7
    ctx.beginPath()
    ctx.moveTo(44, 9)
    ctx.lineTo(491, h / 2)
    ctx.lineTo(44, h - 9)
    ctx.stroke()
    ctx.fillRect(0, 0, 32, h)
    for (const [i, letter] of [...'TAMS'].entries()) {
      ctx.font = '900 ' + (134 - i * 24) + 'px Georgia, serif'
      ctx.textBaseline = 'middle'
      ctx.textAlign = 'center'
      ctx.fillText(letter, [99, 204, 300, 377][i], h / 2 + 4)
    }
    const cloth = ctx.getImageData(0, 0, w, h)
    for (let k = 0; k < w * h; k++) {
      const nap = 3 * Math.sin(k * 2.21) + 7 * Math.sin(41 * k + 12 * Math.sin(k / 257))
      for (let c = 0; c < 3; c++) cloth.data[4 * k + c] += nap
    }
    ctx.putImageData(cloth, 0, 0)
  })
  const flag = group(parent, 0.084, 1.766, 0.022)
  flag.rotation.z = -0.047
  const g = new T.PlaneGeometry(1, 1, 18, 6)
  const { position, uv } = g.attributes
  for (let i = 0; i < position.count; i++) {
    const u = uv.getX(i),
      v = 0.5 + (uv.getY(i) - 0.5) * (1 - 0.986 * u)
    const sag = 0.006 * Math.sin(Math.PI * u)
    position.setXYZ(
      i,
      (u - 0.5) * 0.398,
      (v - 0.5) * 0.167 - sag,
      0.002 + sag * (0.64 + 0.46 * Math.sin(9 * u - 2 * v)),
    )
    uv.setXY(i, u, v)
  }
  g.computeVertexNormals()
  mesh(flag, g, mat(0xffffff, 0.97, 0, { map, userData: { finish: 'fabric' } }), 0, 0, 0).name =
    'TAMS pennant'
  for (const [x, y] of [
    [-0.188, 0.071],
    [-0.188, -0.071],
    [0.168, 0],
  ]) {
    const tack = turn(
      flag,
      steel,
      x,
      y,
      0.002,
      pairs([0.0048, 0, 0.0052, 0.002, 0.003, 0.004, 0, 0.0045]),
      10,
      0,
    )
    tack.rotation.x = right
  }
}

function notice(p, plan) {
  const map = printed(384, 496, (c, w) => {
    c.fillStyle = '#f6f2e8'
    c.fillRect(0, 0, w, 496)
    c.fillStyle = '#31605a'
    c.fillRect(24, 24, w - 48, 58)
    c.fillStyle = '#fffaf0'
    c.font = font(30, '600')
    c.textAlign = 'center'
    c.fillText('ROOM LAYOUT', w / 2, 64)
    c.fillStyle = '#393633'
    c.font = font(24, '500')
    c.fillText('McConnell Hall · Room 190', w / 2, 118)
    const scale = 50,
      ox = 86,
      oz = 146
    const px = (x) => ox + x * scale,
      pz = (z) => oz + (z - plan.windowZ) * scale
    c.strokeStyle = '#393633'
    c.lineWidth = 5
    c.strokeRect(px(0), pz(plan.windowZ), plan.width * scale, plan.depth * scale)
    const hallX = plan.sinkX - plan.passage
    c.strokeRect(
      px(hallX - plan.partition - plan.bath),
      pz(0),
      (plan.bath + plan.partition) * scale,
      plan.entryDepth * scale,
    )
    c.strokeRect(px(plan.sinkX), pz(0), plan.counter * scale, plan.entryDepth * scale)
    c.fillStyle = '#f6f2e8'
    c.fillRect(px(hallX) + 4, pz(0) - 4, plan.passage * scale - 8, 8)
    c.fillStyle = '#31605a'
    c.font = font(16, '600')
    c.fillText('C1', px(plan.width / 2), pz(plan.windowZ / 2))
    c.fillRect(px(0.05), pz(-2.18), 0.95 * scale, 2.13 * scale)
    c.fillRect(px(0.15), pz(plan.windowZ + 0.06), 2.13 * scale, 0.95 * scale)
    c.fillStyle = '#b6a391'
    c.fillRect(
      px(plan.closetX),
      pz(plan.windowZ + 0.1),
      plan.cabinetDepth * scale,
      (plan.depth - 0.2) * scale,
    )
  })
  const card = plane(p, mat(0xffffff, 0.5, 0, { map }), -0.255, 1.5, 0.0212, 0.142, 0.1834)
  card.name = 'Room plan'
}

function tiled(p, x, y, z, w, h, angle, base = 0) {
  const part = plane(p, wallTile(), x, y + h / 2, z, w, h, angle, 0, 0.034)
  const { uv } = part.geometry.attributes
  for (let i = 0; i < uv.count; i++)
    uv.setXY(i, (base + uv.getX(i) * w) / (8 * pitch), (y + uv.getY(i) * h) / (8 * pitch))
}

function ventilation(p, x, z) {
  const grille = group(p, x, 0, z)
  const lip = fillet(pairs([0, 0, 0.0225, 0, 0.0195, 0.0068, 0.003, 0.0088, 0, 0.0055]), 0.0015, true, 2)
  const h = 0.105
  const corners = points([
    [-h, 0, 0],
    [-h, 0, -h],
    [h, 0, -h],
    [h, 0, h],
    [-h, 0, h],
    [-h, 0, 0],
  ])
  sweep(
    grille,
    trim,
    corners,
    lip.map((q) => at(q.x, -q.y)),
    Y,
  )
  box(grille, dark, 0, -0.0006, 0, 2 * h, 0.0012, 2 * h)
  for (let i = 0; i < 9; i++)
    box(grille, trim, 0, -0.0045, 0.023 * (i - 4), 2 * h, 0.0014, 0.017).rotation.x = 0.36
}

function entryCeiling(p, plan, west, outer, hallX, center) {
  const { height, partition: t, passage, counterLength, entryDepth, sinkX } = plan
  const ceiling = group(p, 0, height, 0)
  ceiling.name = 'Entry ceiling'
  box(
    ceiling,
    trim,
    (west + outer) / 2,
    0.025,
    (entryDepth + t) / 2,
    outer - west + t,
    0.05,
    counterLength + t,
  )
  box(ceiling, trim, center, 0.025, t / 2, passage, 0.05, t)
  const module = 0.6096
  const bar = (x0, z0, x1, z1) =>
    slab(ceiling, plastic, (x0 + x1) / 2, -0.0016, (z0 + z1) / 2, x1 - x0, 0.0032, z1 - z0)
  for (let x = outer - module; x > hallX + 0.1; x -= module)
    bar(x - 0.012, x > sinkX ? t : 0, x + 0.012, entryDepth)
  for (let z = t + module; z < entryDepth - 0.1; z += module) bar(hallX, z - 0.012, outer, z + 0.012)
  bar(hallX, 0, hallX + 0.02, entryDepth)
  bar(outer - 0.02, t, outer, entryDepth)
  bar(hallX, entryDepth - 0.02, outer, entryDepth)
  bar(sinkX, t, outer, t + 0.02)

  const x = 1.12,
    z = 0.74
  turn(
    ceiling,
    chrome,
    x,
    0,
    z,
    pairs([0.1525, -0.03, 0.153, -0.0345, 0.158, -0.035, 0.1675, -0.028, 0.174, -0.007, 0.174, 0]),
    48,
    0.003,
  )
  turn(ceiling, dark, x, 0, z, pairs([0.1385, -0.0325, 0.1395, -0.0355, 0.154, -0.0335]), 48, 0)
  const lens = turn(
    ceiling,
    diffuser,
    x,
    0,
    z,
    pairs([0, -0.042, 0.075, -0.0411, 0.122, -0.0385, 0.14, -0.034]),
    48,
    0,
  )
  lens.userData.lampArea = 0.24
  ventilation(ceiling, 1.42, 1.34)
}

export function entry(parent, block, collider, plan) {
  const { height, bath, partition: t, passage, counter, counterLength, entryDepth, sinkX, width } = plan
  const d = t + bath
  const hallX = sinkX - passage,
    east = hallX - t,
    west = east - bath,
    outer = sinkX + counter
  const p = group(parent, 0, 0, 0)
  p.name = 'Entry and private bath'
  function partition(x0, z0, x1, z1) {
    const x = (x0 + x1) / 2,
      z = (z0 + z1) / 2
    slab(p, plaster(), x, height / 2, z, x1 - x0, height, z1 - z0, 1, 0.052)
    block(x, z, x1 - x0, z1 - z0)
  }
  partition(west - t, t, west, d)
  partition(west - t, d, hallX, d + t)
  partition(sinkX, entryDepth, outer + t, entryDepth + t)
  partition(outer, 0, outer + t, entryDepth)
  partition(width, 0, outer, t)

  const start = t + 0.078,
    end = start + 0.812,
    lintel = 2.05,
    middle = (start + end) / 2
  partition(east, t, hallX, start)
  partition(east, end, hallX, d)
  slab(p, plaster(), east + t / 2, (height + lintel) / 2, middle, t, height - lintel, end - start)
  const half = t / 2,
    lap = half + 0.013
  frame(
    p,
    [
      [east + half, 0, start],
      [east + half, lintel, start],
      [east + half, lintel, end],
      [east + half, 0, end],
    ],
    [
      [0.034, -half],
      [0.034, -lap],
      [-0.019, -lap],
      [-0.019, 0.038 - half],
      [-0.034, 0.038 - half],
      [-0.034, half - 0.03],
      [-0.019, half - 0.03],
      [-0.019, lap],
      [0.034, lap],
      [0.034, half],
    ],
    X,
  )
  cove(p, hallX, entryDepth - 0.013, hallX, end + 0.034)

  const pin = [east - 0.0205, end - 0.021]
  const pivot = group(p, pin[0], 0, pin[1], T.MathUtils.degToRad(80))
  pivot.name = 'Bath door hinge'
  const size = end - start - 0.043
  door(pivot, -size / 2 - 0.003, -0.0245, size, lintel - 0.023, false)
  const hinges = [0.23, 1.02, 1.79]
  for (const y of hinges) hinge(pivot, 0, y, 0)
  collider(pivot, true)
  for (const y of hinges) {
    const plate = group(p, east + 0.009, y, end - 0.019, Math.PI)
    eased(plate, steel, 0, 0, 0.0006, 0.034, 0.101, 0.0016, 0.0005)
    for (const [a, b] of [
      [-0.007, 0.035],
      [0.006, 0.012],
      [-0.007, -0.012],
      [0.006, -0.035],
    ])
      screw(plate, a, b, 0.0013)
  }
  const strike = group(p, east + 0.007, 0.966, start + 0.019)
  eased(strike, steel, 0, 0, 0.0005, 0.03, 0.07, 0.0014, 0.0005)
  box(strike, dark, 0, 0, 0.0013, 0.013, 0.025, 0.0004)

  const center = sinkX - passage / 2
  slab(p, plaster(), center, (height + lintel) / 2, entryDepth + half, passage, height - lintel, t)
  const outside = -t - 0.012
  frame(
    p,
    [
      [hallX, 0, entryDepth],
      [hallX, lintel, entryDepth],
      [sinkX, lintel, entryDepth],
      [sinkX, 0, entryDepth],
    ],
    [
      [0, 0.014],
      [-0.036, 0.014],
      [-0.036, -0.0425],
      [-0.051, -0.0425],
      [-0.051, -0.074],
      [-0.036, -0.074],
      [-0.036, outside],
      [0.018, outside],
      [0.018, -t],
      [0, -t],
    ],
    at(0, 0, -1),
  )
  door(p, center, entryDepth + 0.02, passage - 0.08, lintel - 0.04, true)
  const hallDoor = p.getObjectByName('Hall door')
  notice(hallDoor, plan)
  pennant(hallDoor)
  block(center, entryDepth + half, passage, t)
  const saddle = fillet(pairs([0.066, 0, 0.056, 0.0075, -0.07, 0.0075, -0.08, 0]), 0.003, true, 2)
  sweep(
    p,
    steel,
    points([
      [hallX + 0.036, 0, entryDepth + 0.052],
      [sinkX - 0.036, 0, entryDepth + 0.052],
    ]),
    saddle,
    Y,
  )
  const plaque = group(p, center, 1.71, entryDepth + 0.0405)
  const number = printed(256, 128, (ctx) => {
    ctx.fillStyle = '#273d34'
    ctx.fillRect(0, 0, 256, 128)
    ctx.fillStyle = '#fffbee'
    ctx.font = font(86, '600')
    ctx.textAlign = 'center'
    ctx.fillText('190', 128, 95)
  })
  eased(plaque, steel, 0, 0, 0.0025, 0.164, 0.084, 0.005, 0.0015)
  plane(plaque, mat(0xffffff, 0.48, 0, { map: number }), 0, 0, 0.0054, 0.154, 0.074)

  entryCeiling(p, plan, west, outer, hallX, center)

  const floor = plane(p, floorTile(), (west + east) / 2, 0, (d + t) / 2, bath, bath, 0, -right, 0.033)
  floor.name = 'Bath floor'
  const { uv } = floor.geometry.attributes
  for (let i = 0; i < uv.count; i++) uv.setXY(i, 4 * uv.getX(i), 4 * uv.getY(i))
  const sill = eased(p, mat(0xd9d2c5, 0.3), east + half, 0.002, middle, t, 0.012, end - start, 0.004)
  sill.name = 'Bath threshold'

  const skim = 0.004
  tiled(p, west + skim, 0, (t + d) / 2, bath, height, right)
  tiled(p, (west + east) / 2, 0, t + skim, bath, height, 0)
  tiled(p, (west + east) / 2, 0, d - skim, bath, height, Math.PI)
  tiled(p, east - skim, 0, (end + d) / 2, d - end, height, -right)
  tiled(p, east - skim, 0, (t + start) / 2, start - t, height, -right)
  tiled(p, east - skim, lintel, middle, end - start, height - lintel, -right)

  const side = 0.84
  shower(group(p, west + side / 2, 0, d - side / 2, -right))
  block(west + side / 2, d - side / 2, side, side)
  const wcZ = t + (bath - side) / 2
  paperHolder(group(p, west + 0.61, 0.67, d - side, -right))
  toilet(group(p, west + 0.35, 0, wcZ, -right))
  block(west + 0.35, wcZ, 0.7, 0.39)
  const sideBar = group(p, west, 0, t + skim, Math.PI)
  grabBar(sideBar, -0.86, -0.2, 0.795, 0)
  robeHook(p, west + skim, 1.5, wcZ + 0.27, right)
  towelBar(group(p, west + side + 0.245, 1.26, d - skim, Math.PI), 0.36)
  toggleBank(p, hallX, end + 0.15)

  const vanityZ = t + counterLength / 2
  block(sinkX + counter / 2, vanityZ, counter, counterLength)
  return vanity(group(p, sinkX + counter / 2, 0, vanityZ, -right), counterLength, counter)
}

function toggleBank(p, x, z) {
  const plate = wallPlate(p, x, 1.16, z, right, 0.116, 0.023)
  for (const a of [-0.023, 0.023]) toggle(plate, a)
}
