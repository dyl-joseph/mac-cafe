import { profile, cap, trimWindow, shade } from './millwork.js'
import { gallery } from './gallery.js'
import * as T from 'three'
import { tex, mat, wood, box, mesh, cylinder, group, plane, canvas } from './kit.js'
const PI = Math.PI,
  H = 3.66,
  L = 10.98
const paint = (c) => mat(c, 0.8, 0, { bumpMap: tex('paint.jpg', 4, 2, false), bumpScale: 0.00072 })
const blue = paint(0x527d92),
  butter = paint(0xf3d7a4),
  sand = paint(0xd3b582),
  ivory = paint(0xf5ebd2)
const edge = wood(0xbe7a42),
  oak = wood(0xe4a768),
  tawny = wood(0xa16439),
  white = mat(0xebe5d6, 0.35)
const bronze = mat(0x55402e, 0.38, 0.45),
  rubber = mat(0x2e2928),
  steel = mat(0xbdbeb8, 0.29, 0.72),
  black = mat(0x1e1d20, 0.48, 0.25)
const glass = mat(0xc8def0, 0.15, 0.32, { transparent: true, opacity: 0.078, depthWrite: false })
const caulk = mat(0x715b42, 0.68)
sand.map = tex('weave.jpg', 2.15, 1.75)
sand.color.set(0xf2d5a3)
for (const m of [sand, blue, butter, ivory]) m.userData.finish = 'wall'
glass.userData.finish = 'window'
glass.opacity = 0.135
const alarm = mat(0xc52d19),
  porcelain = mat(0xe8dbbf)
function label(p, x, y, z, w, h, bg, fg, lines, size = 90) {
  const map = canvas(768, Math.round((768 * h) / w), (c, W, H) => {
    c.fillStyle = bg
    c.fillRect(0, 0, W, H)
    c.fillStyle = fg
    c.font = 'bold ' + size + 'px Arial'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    lines.forEach((s, i) =>
      c.fillText(s, W / 2, H / 2 + (i - (lines.length - 1) / 2) * size * 1.27, W * 0.94),
    )
  })
  return plane(p, mat(0xffffff, 0.6, 0, { map }), x, y, z, w, h)
}
function power(p, x, y, z) {
  box(p, porcelain, x, y, z, 0.078, 0.119, 0.009, 0.003)
  for (let i of [-1, 1]) {
    cylinder(p, white, x, y + i * 0.026, z + 0.005, 0.021, 0.006).rotation.x = PI / 2
    for (let j of [-1, 1])
      box(p, rubber, x + j * 0.007, y + i * 0.026 + 0.004, z + 0.009, 0.003, 0.009, 0.002)
    cylinder(p, rubber, x, y + i * 0.026 - 0.009, z + 0.009, 0.003, 0.002, 6).rotation.x = PI / 2
  }
}
function wainscot(p, x, z, w, y = 0, h = 1.24) {
  box(p, sand, x, y + h / 2, z + 0.017, w, h, 0.038)
  cap(p, x, y + h, z, w)
  box(p, caulk, x, y + 0.109, z + 0.04, w, 0.007, 0.013)
  box(p, rubber, x, y + 0.052, z + 0.04, w, 0.104, 0.014)
  box(p, bronze, x, y + 0.006, z + 0.049, w, 0.012, 0.012)
}
function reveal(p, x, z, w, h, m) {
  for (let i of [-1, 1]) box(p, m, x + i * (w / 2 + 0.038), h / 2, z, 0.076, h, 0.068)
  box(p, m, x, h + 0.038, z, w + 0.152, 0.076, 0.068)
}
function windowBay(p, i) {
  const door = i === 0,
    b = door ? 0 : 0.68,
    t = door ? 2.76 : 2.94,
    w = door ? 1.96 : 1.88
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
      label(
        p,
        cx,
        1.53,
        -0.115,
        0.249,
        0.198,
        '#f3f1e9',
        '#a42c19',
        ['EMERGENCY EXIT', 'ONLY', 'ALARM WILL SOUND'],
        70,
      )
    }
    box(p, steel, 0, 0.009, 0, w, 0.018, 0.2)
    box(p, porcelain, 1.21, 1.54, 0.02, 0.1, 0.14, 0.045)
    box(p, alarm, 1.21, 1.54, 0.05, 0.078, 0.096, 0.032)
  }
  plane(p, glass, 0, (b + t) / 2, -0.17, w, t - b)
  const drop = [0.34, 0.38, 0.52, 0.32, 0.45, 0.6][i]
  box(p, edge, 0, 3.063, 0.049, w + 0.18, 0.23, 0.13)
  box(p, tawny, 0, 2.944, 0.052, w + 0.18, 0.018, 0.137)
  shade(p, w, i, drop)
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
function doors(p, x) {
  reveal(p, x, 0.065, 2.03, 2.55, edge)
  for (let j of [-1, 1]) {
    const a = x + 0.507 * j
    box(p, oak, a, 1.1, 0.059, 1.008, 2.2, 0.063)
    box(p, steel, a, 0.12, 0.097, 0.95, 0.18, 0.014)
    box(p, edge, a, 1.64, 0.094, 0.53, 0.65, 0.034)
    box(p, mat(0x302e27, 0.08, 0.5), a, 1.64, 0.114, 0.46, 0.58, 0.009)
    box(p, bronze, a, 2.374, 0.082, 0.999, 0.342, 0.061)
    box(p, steel, x + 0.098 * j, 1.04, 0.122, 0.068, 0.23, 0.039)
    cylinder(p, steel, x + 0.098 * j, 1.05, 0.153, 0.017, 0.085).rotation.x = PI / 2
    box(p, steel, x + 0.156 * j, 1.05, 0.195, 0.15, 0.024, 0.025, 0.008)
  }
  box(p, porcelain, x, 2.75, 0.103, 0.363, 0.184, 0.074)
  const sign = label(p, x, 2.75, 0.142, 0.334, 0.158, '#fff4dc', '#be2010', ['E X I T'], 219)
  sign.material.emissiveMap = sign.material.map
  sign.material.emissive.set(0xffffff)
  sign.material.emissiveIntensity = 1.7
}
export function hall(p, block) {
  const floor = mat(0xfff1d5, 0.7, 0, {
    map: tex('floor.jpg', 4.8, 2.68),
    normalMap: tex('floor-n.jpg', 4.8, 2.68, false),
    normalScale: new T.Vector2(0.19, 0.19),
    roughnessMap: tex('floor-r.jpg', 4.8, 2.68, false),
  })
  floor.userData.finish = 'maple'
  floor.userData.albedo = [0.41, 0.217, 0.095]
  const carpet = mat(0x9e9c99, 0.94, 0, {
    map: tex('carpet.jpg', 2.38, 4.12),
    bumpMap: tex('carpet.jpg', 2.38, 4.12, false),
    bumpScale: 0.0012,
  })
  carpet.userData.finish = 'pile'
  carpet.userData.albedo = [0.063, 0.067, 0.071]
  const lower = group(p, 0, 0, 0, -PI / 2)
  // Only model the maple where it is visible, keeping continuous board UVs.
  for (let [a, b, c, d] of [
    [-10.98, 5.495, -6.1, -4.045],
    [-10.98, 5.495, 5.495, 6.1],
    [5.495, 10.98, -6.1, 6.1],
  ]) {
    const patch = plane(lower, floor, (a + b) / 2, 0, -(c + d) / 2, b - a, d - c, 0, -PI / 2, 0.039)
    const uv = patch.geometry.attributes.uv
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, (a + uv.getX(i) * (b - a) + 10.98) / 21.96, (c + uv.getY(i) * (d - c) + 6.1) / 12.2)
    }
  }
  for (let x of [-4.05, 5.5]) box(p, bronze, x, 0.003, -2.74, 0.014, 0.009, 16.48)
  box(p, bronze, 0.725, 0.003, 5.5, 9.55, 0.009, 0.014)
  plane(p, carpet, 0.725, 0.008, -2.74, 9.55, 16.48, 0, -PI / 2, 0.034)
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
  speaker(win, 0, 2.76, 0.097, 0.36)
  speaker(win, -7.32, 2.72, 0.091, 0.47)
  const front = group(p, 0, 0, L, PI),
    back = group(p, 0, 0, -L)
  for (let a of [front, back]) {
    // Carry the plaster behind the perpendicular return. A flush butt
    // joint between separately tessellated surfaces leaks single sky samples.
    box(a, butter, -2.44, H / 2, -0.1, 17.08, H, 0.2).scale.x = 1.009
    box(a, butter, -2.44, 3.537, 0.083, 17.08, 0.246, 0.17).scale.x = 1.009
    wainscot(a, 0, 0, 12.2)
    wainscot(a, a === front ? -8.54 : 8.54, 0, 4.88, 0.46, 1.02)
    for (let x of [-4.14, 0.01, 4.47]) power(a, x, 1.035, 0.04)
  }
  // mirrored position of the raised wing at the projection end
  back.children[0].position.x = back.children[1].position.x = 2.44
  for (let [a, sgn] of [
    [front, -1],
    [back, 1],
  ]) {
    // Painted conduit, junction boxes, and the reveals along the soffit.
    profile(
      a,
      sgn * 2.44,
      3.413,
      0,
      17.08,
      [
        [-0.01, -0.003],
        [-0.007, 0.014],
        [-0.005, 0.022],
        [-0.002, 0.028],
        [0.001, 0.034],
        [0.003, 0.17],
      ],
      butter,
    )
    const electrical = group(a, sgn * 5.154, 0, 0.034)
    cylinder(electrical, ivory, 0, 2.84, 0, 0.012, 1.2)
    box(electrical, alarm, 0, 2.214, 0.011, 0.114, 0.157, 0.084, 0.012)
    box(electrical, white, 0, 2.224, 0.054, 0.083, 0.082, 0.041, 0.012)
    label(electrical, 0, 2.16, 0.056, 0.08, 0.024, '#b72412', '#ffffff', ['F I R E'], 132)
  }
  box(front, edge, 2.617, 1.415, 0.067, 6.17, 2.44, 0.101)
  box(front, white, 2.617, 1.415, 0.116, 6.049, 2.317, 0.008)
  const seal = mat(0xffffff, 0.37, 0, { map: tex('seal.png') })
  plane(front, seal, 2.617, 1.415, 0.126, 6.04, 2.31, 0, 0, 0.058)
  box(front, oak, 2.617, 0.193, 0.13, 6.18, 0.048, 0.146)
  for (let j of [-1, 1]) {
    box(front, tawny, 2.617, 1.415 + j * 1.184, 0.131, 6.158, 0.029, 0.014)
    box(front, oak, 2.617 + j * 3.048, 1.415, 0.133, 0.024, 2.345, 0.012)
    for (let k of [-1, 1])
      cylinder(front, steel, 2.617 + j * 3.048, 1.415 + k * 1.132, 0.142, 0.005, 0.005).rotation.x = PI / 2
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
  doors(front, -8.37)
  doors(back, 8.41)
  for (let a of [front, back])
    for (let el of a.children) {
      if (
        el.position.x * (a === front ? -1 : 1) > 7 &&
        el.position.y < 3 &&
        el.geometry?.parameters?.width < 3
      )
        el.position.y += 0.46
    }
  box(back, black, -1.2, 2.017, 0.094, 4.29, 2.4, 0.046)
  // Slight ripples and rolled edges in the pull-down projection screen.
  const screen = plane(back, mat(0xf4f1ea, 0.78), -1.2, 2.017, 0.132, 4.23, 2.344, 0, 0, 0.037)
  const screenPoints = screen.geometry.attributes.position
  for (let i = 0; i < screenPoints.count; i++) {
    const x = screenPoints.getX(i),
      y = screenPoints.getY(i)
    const curl = 0.01 * Math.exp((Math.abs(x) - 2.115) * 25)
    const wave = 0.0024 * Math.sin(5 * x + y * 0.5) + 0.0012 * Math.cos(x * 13 + y * 0.14)
    screenPoints.setZ(i, curl + wave * (1 - 0.64 * y))
  }
  screen.geometry.computeVertexNormals()
  for (let side of [-1, 1]) {
    box(back, steel, -1.2 + side * 2.24, 3.25, 0.107, 0.026, 0.12, 0.184, 0.006)
    box(back, black, -1.2 + side * 2.17, 0.807, 0.112, 0.032, 0.044, 0.054, 0.005)
  }
  const ring = mesh(back, new T.TorusGeometry(0.024, 0.0028, 6, 20), steel, -1.2, 0.774, 0.128)
  ring.rotation.y = 0.12
  box(back, white, -1.2, 3.25, 0.107, 4.47, 0.11, 0.183, 0.016)
  box(back, black, -1.2, 0.807, 0.112, 4.36, 0.036, 0.048)
  box(back, edge, 4.4, 1.736, 0.052, 1.319, 0.864, 0.102)
  box(back, mat(0x303437, 0.15, 0.45), 4.4, 1.736, 0.11, 1.22, 0.763, 0.025)
  box(back, oak, 4.4, 1.317, 0.153, 1.356, 0.043, 0.311)
  for (let x of [2.75, 3.18]) box(back, sand, x, 2.31, 0.012, 0.029, 2.19, 0.03)
  speaker(back, 5.47, 2.77, 0.013, -0.54)
  gallery(p, block, carpet, floor)
}
