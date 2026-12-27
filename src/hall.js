import * as T from 'three'
import { tex, mat, wood, easedBox, box, mesh, cylinder, group, plane, canvas, windowGlass } from './kit.js'
import { board, profile, trimWindow, shade } from './millwork.js'
import {
  blue,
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
  alarm,
  porcelain,
  label,
  power,
  wainscot,
  stud,
  tube,
  louver,
} from './fixtures.js'
import { aisleX, stage, tread } from './floor.js'
import { aisle, entranceWall } from './aisle.js'
import { shadeDrops } from './shades.js'

const PI = Math.PI,
  H = 3.66,
  L = 10.98

function windowBay(p, i) {
  const door = i === 0,
    b = door ? 0 : 0.68,
    t = door ? 2.76 : 2.94,
    w = door ? 1.96 : 1.88,
    glassZ = -0.17
  if (door) box(p, blue, 0, (2.94 + t) / 2, -0.15, w, 2.94 - t, 0.3)
  if (!door) {
    trimWindow(p, w, b, t, i)
    box(p, sand, 0, b / 2, -0.1295, w + 0.03, b, 0.33)
    box(p, oak, 0, b - 0.02, -0.055, w + 0.07, 0.046, 0.277)
    box(p, rubber, 0, 0.052, 0.039, w + 0.03, 0.104, 0.014)
    box(p, bronze, 0, 0.006, 0.048, w + 0.03, 0.012, 0.012)
    for (let j of [-1, 1]) {
      const cx = (j * w) / 4
      for (let k of [-1, 1])
        box(p, white, cx + k * (w / 4 - 0.027), (b + t) / 2, -0.126, 0.054, t - b, 0.074)
      for (let k of [b + 0.043, 1.79, 1.835, t - 0.043])
        box(p, white, cx, k, -0.115, w / 2 - 0.1, 0.067, 0.083)
      for (let k of [-1, 1]) box(p, ivory, cx + k * 0.151, (b + t) / 2, -0.143, 0.017, t - b, 0.026)
      for (let k of [1.35, 2.41]) box(p, ivory, cx, k, -0.142, w / 2, 0.019, 0.024)
    }
    box(p, white, 0, 1.788, -0.073, 0.064, 0.025, 0.028)
  } else {
    for (let j of [-1, 1]) {
      let cx = (j * w) / 4
      for (let k of [-1, 1]) box(p, bronze, cx + k * (w / 4 - 0.043), 1.36, -0.09, 0.086, 2.72, 0.092)
      for (let [y, h] of [
        [0.12, 0.24],
        [0.95, 0.18],
        [2.32, 0.12],
        [2.71, 0.1],
      ])
        box(p, bronze, cx, y, -0.087, w / 2, h, 0.099)
      box(p, steel, cx, 1, 0.025, 0.77, 0.058, 0.05, 0.012)
      box(p, bronze, cx, 1, -0.013, 0.84, 0.093, 0.067)
      box(p, steel, cx + j * 0.22, 2.239, -0.004, 0.234, 0.06, 0.064)
    }
    const warning = label(
      p,
      -w / 4,
      1.53,
      glassZ + 0.001,
      0.249,
      0.198,
      '#f3f1e9',
      '#a42c19',
      ['EMERGENCY EXIT', 'ONLY', 'ALARM WILL SOUND'],
      70,
    )
    const other = warning.clone()
    other.position.x = w / 4
    p.add(other)
    box(p, steel, 0, 0.009, 0, w, 0.018, 0.2)
    const exit = label(p, 0, 3.235, 0.148, 0.318, 0.133, '#541510', '#ffbfaa', ['EXIT'], 305)
    exit.material.emissive.set(0xff3d16)
    exit.material.emissiveMap = exit.material.map
    exit.material.emissiveIntensity = 4
    box(p, bronze, 0, 3.235, 0.093, 0.345, 0.156, 0.093, 0.01)
    box(p, porcelain, 1.21, 1.54, 0.02, 0.1, 0.14, 0.045)
    box(p, alarm, 1.21, 1.54, 0.055, 0.081, 0.115, 0.042, 0.005)
    box(p, steel, 1.21, 1.53, 0.079, 0.069, 0.016, 0.016)
    label(p, 1.21, 1.571, 0.077, 0.068, 0.02, '#bd2919', '#fff', ['FIRE'], 172)
  }
  plane(p, windowGlass, 0, (b + t) / 2, glassZ, w, t - b)
  board(p, 0, 3.063, 0.049, w + 0.18, 0.23, 0.13, 7 - i)
  box(p, tawny, 0, 2.944, 0.052, w + 0.18, 0.018, 0.137)
  shade(p, w, i, shadeDrops[i])
  if (i > 0) power(p, 1.378, 1.04, 0.041)
}
function speaker(parent, x, y, z, ry) {
  const p = group(parent, x, y, z, ry)
  box(p, black, 0, -0.24, -0.05, 0.17, 0.61, 0.09)
  box(p, black, 0, -0.39, 0.165, 0.08, 0.048, 0.4)
  const cab = group(p, 0, 0, 0.23)
  cab.rotation.x = -0.155
  box(cab, black, 0, 0, 0, 0.465, 0.748, 0.356, 0.036)
  box(cab, rubber, 0, 0, 0.176, 0.428, 0.697, 0.025, 0.011)
  for (let r of [0.168, 0.145, 0.056])
    cylinder(
      cab,
      r === 0.145 ? black : rubber,
      0,
      -0.119,
      r === 0.168 ? 0.196 : r === 0.145 ? 0.199 : 0.202,
      r,
      0.018,
      32,
    ).rotation.x = PI / 2
  box(cab, black, 0, 0.187, 0.195, 0.347, 0.17, 0.027, 0.011)
  const map = canvas(64, 64, (c) => {
    c.fillStyle = '#333234'
    c.fillRect(0, 0, 64, 64)
    c.globalCompositeOperation = 'destination-out'
    for (let j = 0; j < 8; j++)
      for (let i = 0; i < 8; i++) {
        c.beginPath()
        c.arc(4 + i * 8, 4 + j * 8, 3, 0, 7)
        c.fill()
      }
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.repeat.set(8, 14)
  plane(cab, mat(0xffffff, 0.43, 0.25, { map, alphaTest: 0.46 }), 0, 0, 0.219, 0.41, 0.671)
  label(cab, 0, -0.3, 0.222, 0.085, 0.034, '#151515', '#dedede', ['Peavey'], 178)
  const path = new T.CatmullRomCurve3([
    new T.Vector3(0.1, -0.2, 0.09),
    new T.Vector3(0.16, -0.53, 0.15),
    new T.Vector3(0.24, -0.59, 0.063),
    new T.Vector3(0.3, -0.38, 0),
  ])
  mesh(p, new T.TubeGeometry(path, 16, 0.006, 6), black, 0, 0, 0)
}

function lectern(p, block) {
  const a = group(p, -5.54, stage.height, 9.522, 1.45)
  const face = wood(0xf4be7d)
  const sidePanel = (x, w) => {
    const g = easedBox(w, 1.115, 0.424, 0.004)
    const { position, uv } = g.attributes
    for (let i = 0; i < position.count; i++) {
      const z = position.getZ(i),
        y = position.getY(i)
      position.setY(i, y - 0.242 * z * (y / 1.115 + 0.5))
      uv.setXY(i, 0.5 + y * 0.618, 0.47 + (x + z + position.getX(i)) * 0.493)
    }
    g.computeVertexNormals()
    mesh(a, g, face, x, 0.626, 0)
  }
  for (const sign of [-1, 1]) {
    sidePanel(0.276 * sign, 0.024)
    for (const z of [-0.174, 0.174]) cylinder(a, rubber, 0.233 * sign, 0.013, z, 0.019, 0.026, 10)
  }
  mesh(a, easedBox(0.602, 0.056, 0.46, 0.005), edge, 0, 0.049, 0)
  mesh(a, easedBox(0.535, 1.116, 0.022, 0.002), oak, 0, 0.635, -0.197)
  for (const y of [0.092, 0.76, 1.015]) {
    mesh(a, easedBox(0.532, 0.022, 0.399, 0.003), oak, 0, y, 0.01)
    for (const s of [-1, 1]) stud(a, bronze, 0.276 * s, y, 0.213, 0.004, 0.003)
  }
  const top = group(a, 0, 1.193, 0)
  top.rotation.x = 0.2375
  mesh(top, easedBox(0.637, 0.031, 0.533, 0.005), face, 0, 0, 0)
  box(top, edge, 0, 0.036, 0.239, 0.568, 0.042, 0.017, 0.004)
  for (const s of [-1, 1]) stud(top, bronze, 0.237 * s, 0.033, 0.248, 0.004, 0.0025)
  block(-5.54, 9.522, 0.598, 0.697)
}

function whiteboard(front) {
  box(front, edge, 2.617, 1.415, 0.067, 6.17, 2.44, 0.101)
  box(front, white, 2.617, 1.415, 0.116, 6.049, 2.317, 0.008)
  const seal = mat(0xffffff, 0.37, 0, { map: tex('seal.png') })
  plane(front, seal, 2.617, 1.415, 0.126, 6.04, 2.31, 0, 0, 0.058)
  box(front, oak, 2.617, 0.193, 0.13, 6.18, 0.048, 0.146)
  for (let j of [-1, 1]) {
    box(front, tawny, 2.617, 1.415 + j * 1.184, 0.131, 6.158, 0.029, 0.014)
    box(front, oak, 2.617 + j * 3.048, 1.415, 0.133, 0.024, 2.345, 0.012)
    for (let k of [-1, 1])
      cylinder(front, steel, 2.617 + j * 3.048, 1.415 + k * 1.132, 0.142, 0.005, 0.005).rotation.x =
        PI / 2
  }
  // Whiteboard markers, end plugs and felt eraser.
  for (let j = 0; j < 3; j++) {
    const x = 4.285 + j * 0.178
    cylinder(front, white, x, 0.229, 0.173, 0.012, 0.121).rotation.z = PI / 2
    cylinder(front, [black, alarm, blue][j], x - 0.068, 0.229, 0.173, 0.013, 0.033).rotation.z = PI / 2
    cylinder(front, black, x + 0.048, 0.229, 0.173, 0.0128, 0.012).rotation.z = PI / 2
  }
  box(front, rubber, 0.75, 0.235, 0.164, 0.137, 0.037, 0.057, 0.009)
  box(front, black, 0.75, 0.255, 0.164, 0.141, 0.009, 0.059)
}

function cableTray(p, x, y, w) {
  for (let sign of [-1, 1]) box(p, steel, x, y + 0.031 * sign, 0.064, w, 0.009, 0.046)
  box(p, rubber, x, y - 0.02, 0.033, w, 0.013, 0.021)
  const n = Math.floor(w / 0.101)
  for (let i = 0; i < n; i++) box(p, steel, x + (i - (n - 1) / 2) * 0.101, y, 0.087, 0.004, 0.062, 0.004)
}

const grille = mat(0x1b1b1b, 0.7, 0.16, { map: tex('weave.jpg', 0.3, 3) })
function columnSpeaker(p, x, y) {
  for (const h of [-0.36, 0.36]) box(p, black, x, y + h, 0.069, 0.068, 0.079, 0.138)
  box(p, black, x, y, 0.125, 0.129, 1.05, 0.11, 0.031)
  box(p, grille, x, y, 0.176, 0.115, 1.025, 0.021, 0.01)
  stud(p, steel, x, y - 0.448, 0.188, 0.007, 0.003)
}

function heater(p, block) {
  const casing = mat(0x42606c, 0.62, 0.12, {
    bumpMap: tex('paint.jpg', 2.1, 0.22, false),
    bumpScale: 0.00054,
  })
  const left = -5.37,
    right = 7.76,
    w = right - left
  const x = (left + right) / 2
  box(p, rubber, x, 0.048, 0.126, w, 0.096, 0.199)
  box(p, black, x, 0.351, 0.117, w, 0.022, 0.115)
  for (let i = 0; i < 5; i++) {
    const panel = group(p, left + ((i + 0.5) * w) / 5, 0, 0)
    mesh(panel, easedBox(w / 5 - 0.003, 0.272, 0.209, 0.004), casing, 0, 0.208, 0.153)
    mesh(panel, easedBox(w / 5 - 0.003, 0.029, 0.122, 0.006), casing, 0, 0.35, 0.219)
    for (let s of [-1, 1]) {
      stud(panel, bronze, s * (w / 10 - 0.032), 0.319, 0.258, 0.005, 0.003, 10)
      box(panel, casing, s * (w / 10 - 0.007), 0.348, 0.104, 0.014, 0.028, 0.116)
    }
    for (let j = 0; j < 6; j++) box(panel, casing, 0, 0.361, 0.071 + j * 0.015, w / 5, 0.006, 0.006)
  }
  block(-5.96, -x, 0.28, w)
}

function windows(p, block) {
  const win = group(p, -6.1, 0, 0, PI / 2)
  // Span each pair of openings with one solid pier. A continuous lintel
  // eliminates visible joints in the painted face over the windows.
  box(win, blue, 0, 3.3, -0.147, L * 2, 0.72, 0.294)
  let jamb = L
  function pier(end) {
    const center = (jamb + end) * 0.5,
      width = jamb - end
    const extra = Math.abs(center) > 10 ? 0.075 : 0
    const pierBody = box(
      win,
      blue,
      center + Math.sign(center) * extra * 0.5,
      1.47,
      -0.147,
      width,
      2.94,
      0.294,
    )
    pierBody.scale.x = 1 + extra / width
    wainscot(win, center, 0, width)
  }
  for (let i = 0; i < 6; i++) {
    const x = 9.15 - 3.66 * i,
      half = i === 0 ? 0.98 : 0.94
    pier(x + half)
    windowBay(group(win, x, 0, 0), i)
    jamb = x - half
  }
  pier(-L)
  box(win, blue, 0, 3.53, 0.061, 21.96, 0.26, 0.122)
  cableTray(win, 0, 3.293, 21.96)
  for (const x of [-7.32, 0]) {
    columnSpeaker(win, x, 2.44)
    cylinder(win, black, x, 3.095, 0.051, 0.007, 0.353, 8)
  }
  louver(win, 10.545, 0.746, 0.047, 0.71, 0.356)
  heater(win, block)
}

function sealFloorReflections(p) {
  for (const s of [-1, 1]) {
    plane(p, rubber, 2.44, -1.6, s * L, 17.08, 3.2, s > 0 ? PI : 0, 0, 22)
    plane(p, rubber, 2.44 + s * 8.54, -1.6, 0, 2 * L, 3.2, (-s * PI) / 2, 0, 22)
  }
}

function flooring(p) {
  sealFloorReflections(p)
  const maple = mat(0xfff1d5, 0.7, 0, {
    map: tex('floor.jpg', 4.8, 2.68),
    normalMap: tex('floor-n.jpg', 4.8, 2.68, false),
    normalScale: new T.Vector2(0.19, 0.19),
    roughnessMap: tex('floor-r.jpg', 4.8, 2.68, false),
  })
  maple.userData.finish = 'maple'
  maple.userData.albedo = [0.41, 0.217, 0.095]
  const carpet = mat(0xa8a8a3, 0.94, 0, {
    map: tex('carpet.jpg', 3.05, 4.12),
    bumpMap: tex('carpet.jpg', 3.05, 4.12, false),
    bumpScale: 0.0012,
  })
  carpet.userData.finish = 'pile'
  carpet.userData.albedo = [0.072, 0.076, 0.079]
  function planks(left, right, rear, front, y) {
    const z = (rear + front) / 2,
      x = (left + right) / 2
    const patch = plane(p, maple, x, y, z, right - left, front - rear, 0, -PI / 2, 0.041)
    const { uv, position } = patch.geometry.attributes
    for (let i = 0; i < uv.count; i++)
      uv.setXY(i, (z - position.getY(i) + L) / (2 * L), (x + position.getX(i) + 6.1) / 12.2)
  }
  const width = aisleX + 6.1,
    length = L + tread.front
  plane(p, carpet, (aisleX - 6.1) / 2, 0, (tread.front - L) / 2, width, length, 0, -PI / 2, 0.035)
  planks(aisleX, L, -L, tread.front, 0)
  planks(tread.end, L, tread.front, L, 0)
  box(p, bronze, aisleX, 0.001, (tread.front - L) / 2, 0.018, 0.004, length)
  planks(-6.1, tread.end, tread.front, stage.front, tread.height)
  planks(stage.end, tread.end, stage.front, L, tread.height)
  planks(-6.1, stage.end, stage.front, L, stage.height)
  const riser = wood(0xb47a46, 3.1, 0.12)
  for (const { front, end, height } of [tread, stage]) {
    const x = (end - 6.1) / 2,
      z = (front + L) / 2
    const y = height - tread.height / 2
    box(p, riser, x, y, front + 0.016, end + 6.1, tread.height, 0.032)
    box(p, riser, end - 0.016, y, z, 0.032, tread.height, L - front)
    box(p, tawny, x, height - 0.012, front, end + 6.1, 0.025, 0.024, 0.004)
    box(p, edge, end + 0.002, height - 0.012, z, 0.022, 0.025, L - front, 0.004)
    for (let k = 0; k < 3; k++)
      box(p, bronze, x, height + 0.0008, front + 0.019 + k * 0.009, end + 6.08, 0.0015, 0.003)
  }
}

function screens(p) {
  const glass = mat(0x1b1d21, 0.184, 0.38, { roughnessMap: tex('varnish.jpg', 0.57, 0.4, false) })
  const panel = mat(0x161619, 0.33, 0.13)
  const led = mat(0x8d130b, 0.5, 0, { emissive: 0xe03717, emissiveIntensity: 0.55 })
  for (const sign of [-1, 1]) {
    const x = sign * 2.53 - 0.15
    box(p, rubber, x, 2.255, 0.044, 0.825, 0.447, 0.082)
    box(p, panel, x, 2.255, 0.107, 2.27, 1.291, 0.071, 0.011)
    box(p, glass, x, 2.26, 0.143, 2.235, 1.256, 0.003)
    box(p, black, x, 1.61, 0.146, 0.166, 0.016, 0.01, 0.002)
    stud(p, led, x + 1.031, 1.623, 0.145, 0.003, 0.002)
    columnSpeaker(p, x + 1.37 * sign, 2.27)
    tube(
      p,
      ivory,
      [
        [x, 2.3, 0.027],
        [x, 1.38, 0.027],
        [x, 1.28, 0.027],
      ],
      0.011,
    )
    power(p, x + sign * 0.72, 0.32, 0.041)
  }
  cableTray(p, -0.12, 3.043, 11.89)
  box(p, ivory, 0, 2.29, 0.021, 0.028, 1.466, 0.045)
  box(p, ivory, -1.02, 1.525, 0.019, 2.07, 0.026, 0.038)
  box(p, steel, 0, 1.476, 0.07, 0.267, 0.041, 0.164, 0.007)
  cylinder(p, white, 0, 1.526, 0.093, 0.081, 0.075, 24)
  mesh(p, new T.SphereGeometry(0.073, 20, 14), white, 0, 1.588, 0.093)
  stud(p, black, 0, 1.598, 0.158, 0.039, 0.052, 24)
  stud(p, glass, 0, 1.598, 0.187, 0.03, 0.007, 24)
  box(p, alarm, -0.423, 2.48, 0.043, 0.112, 0.154, 0.086, 0.009)
  box(p, white, -0.423, 2.491, 0.088, 0.079, 0.078, 0.025, 0.009)
  cylinder(p, ivory, -0.423, 2.814, 0.023, 0.01, 0.532)
  box(p, porcelain, 0.422, 2.51, 0.033, 0.13, 0.11, 0.066, 0.008)
}

export function hall(p, block) {
  block(-6.11, 0, 0.196, 22, true)
  block(11, 0, 0.216, 22, true)
  block(2.44, -11, 17.1, 0.396, true)
  block(0.78, 11, 13.86, 0.396, true)
  block(10.8, 11, 0.42, 0.396, true)
  flooring(p)
  windows(p, block)
  const front = group(p, 0, 0, L, PI),
    back = group(p, 0, 0, -L)
  entranceWall(front, block)
  box(back, ivory, 2.44, H / 2, -0.1, 17.21, H, 0.2)
  for (const [a, x, finish] of [
    [front, -2.44, butter],
    [back, 2.44, ivory],
  ]) {
    box(a, finish, x, 3.537, 0.083, 17.21, 0.246, 0.17)
    profile(
      a,
      x,
      3.413,
      0,
      17.09,
      [
        [-0.01, -0.003],
        [-0.007, 0.014],
        [-0.005, 0.022],
        [-0.002, 0.028],
        [0.001, 0.034],
        [0.003, 0.17],
      ],
      finish,
    )
  }
  wainscot(back, -0.12, 0, 11.96)
  for (const x of [-4.14, -0.13, 4.47]) power(front, x, 1.035, 0.04)
  whiteboard(group(front, 0, stage.height - 0.086, 0))
  lectern(p, block)
  screens(back)
  speaker(p, 5.83, 2.7, -8.55, -PI / 2)
  aisle(p, block)
}
