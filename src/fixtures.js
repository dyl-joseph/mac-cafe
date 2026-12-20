import { font } from './font.js'
import * as T from 'three'
import { tex, mat, wood, box, mesh, cylinder, plane, canvas } from './kit.js'
import { cap } from './millwork.js'

const PI = Math.PI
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
const caulk = mat(0x715b42, 0.68)
sand.map = tex('weave.jpg', 2.15, 1.75)
sand.color.set(0xf2d5a3)
for (const m of [sand, blue, butter, ivory]) m.userData.finish = 'wall'
const alarm = mat(0xc52d19),
  porcelain = mat(0xe8dbbf)
function label(p, x, y, z, w, h, bg, fg, lines, size = 90) {
  const map = canvas(768, Math.round((768 * h) / w), (c, W, H) => {
    c.fillStyle = bg
    c.fillRect(0, 0, W, H)
    c.fillStyle = fg
    c.font = font(size, 'bold')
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
const matte = mat(0x726957, 0.4, 0.45)
function stud(p, m, x, y, z, r, h, n = 12) {
  const stud = cylinder(p, m, x, y, z, r, h, n)
  stud.rotation.x = PI / 2
  return stud
}
function tube(p, m, points, r, sides = 8) {
  const curve = new T.CatmullRomCurve3(points.map((pt) => new T.Vector3(...pt)))
  mesh(p, new T.TubeGeometry(curve, points.length * 3, r, sides), m, 0, 0, 0)
}

function louver(p, x, y, z, w, h) {
  box(p, porcelain, x, y, z, w, h, 0.025, 0.006)
  box(p, bronze, x, y, z + 0.014, w - 0.046, h - 0.05, 0.006)
  const rows = Math.round((h - 0.059) / 0.017)
  for (let i = 0; i < rows; i++) {
    const v = y + (i - (rows - 1) / 2) * 0.017
    box(p, porcelain, x, v, z + 0.021, w - 0.045, 0.01, 0.018).rotation.x = -0.47
  }
  for (const i of [-1, 1])
    for (const j of [-1, 1])
      stud(p, matte, x + (w / 2 - 0.02) * i, y + j * (h / 2 - 0.019), z + 0.013, 0.003, 0.003)
}

function plaster(p, m, left, right, openings) {
  const height = 3.66
  const divisions = (edges) => {
    const stops = [...new Set(edges)].sort((a, b) => a - b)
    const points = [stops[0]]
    for (let k = 1; k < stops.length; k++) {
      const span = stops[k] - stops[k - 1]
      const n = Math.ceil(span / 0.082)
      for (let i = 1; i <= n; i++) points.push(stops[k - 1] + (i * span) / n)
    }
    return points
  }
  const xs = divisions([left, right, ...openings.flatMap(([x0, , x1]) => [x0, x1])])
  const ys = divisions([0, height, ...openings.flatMap(([, y0, , y1]) => [y0, y1])])
  const position = [],
    uv = [],
    indices = []
  const ids = new Map()
  function vertex(i, j) {
    const key = j * xs.length + i
    if (!ids.has(key)) {
      ids.set(key, ids.size)
      position.push(xs[i], ys[j], 0)
      uv.push((xs[i] - left) / (right - left), ys[j] / height)
    }
    return ids.get(key)
  }
  for (let j = 1; j < ys.length; j++) {
    for (let i = 1; i < xs.length; i++) {
      const x = (xs[i] + xs[i - 1]) / 2,
        y = (ys[j] + ys[j - 1]) / 2
      if (openings.some(([l, b, r, t]) => x > l && x < r && y > b && y < t)) continue
      const a = vertex(i - 1, j - 1),
        b = vertex(i, j - 1),
        c = vertex(i, j),
        d = vertex(i - 1, j)
      indices.push(a, b, d, b, c, d)
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(indices)
  mesh(p, g, m, 0, 0, 0)
}

export {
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
}
