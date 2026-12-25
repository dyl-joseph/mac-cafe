import * as T from 'three'
import { shadeTop } from './shades.js'
import { group, box, mat, cylinder, easedBox, mesh, wood, tex } from './kit.js'

const lacquer = wood(0xd6975c),
  returnWood = wood(0xa56a3f),
  lip = wood(0xf4c690),
  biscuit = mat(0xe4d8be, 0.41)
const tarnished = mat(0xba9957, 0.32, 0.78),
  nickel = mat(0x9c9d94, 0.3, 0.72),
  gasket = mat(0x564f42, 0.83),
  putty = mat(0xbeb197, 0.75)
const screen = mat(0x696665, 0.91, 0, {
  map: tex('weave.jpg', 2.7, 1.26),
  transparent: true,
  opacity: 0.961,
  depthWrite: false,
})
screen.userData.finish = 'shade'
screen.userData.albedo = [0.063, 0.058, 0.055]
nickel.userData.keepDetail = gasket.userData.keepDetail = true

function worn(name, bumpScale, albedo) {
  const surface = tex(name + '-surface.webp', 1, 1, false)
  const m = mat(0xffffff, 1, 0, {
    map: tex(name + '.webp'),
    bumpMap: surface,
    bumpScale,
    roughnessMap: surface,
  })
  m.userData.albedo = albedo
  return m
}

let paint, timber, vinyl

function wrap(g, map) {
  const uv = g.attributes.uv
  for (const face of g.groups) {
    const first = g.index.getX(face.start)
    const next = face.start + face.count
    const end = next === g.index.count ? uv.count : g.index.getX(next)
    for (let i = first; i < end; i++) {
      const [u, v] = map(face.materialIndex, uv.getX(i), uv.getY(i))
      uv.setXY(i, u, v)
    }
  }
}

export function column(p, index) {
  paint ??= worn('columns', 0.00147, [0.093, 0.205, 0.278])
  vinyl ??= mat(0xf2d5a3, 0.76, 0, {
    map: tex('post-base.webp'),
    bumpMap: tex('post-base.webp', 1, 1, false),
    bumpScale: 0.00061,
  })
  paint.userData.finish = vinyl.userData.finish = 'wall'
  const order = [1, 3, 1, 3, 0, 2]
  const uv = (side, u, v) => [(u + order[side]) / 4, (4 - index + v) / 5]
  const upper = easedBox(0.53, 1.993, 0.53, 0.006)
  const lower = easedBox(0.547, 1.24, 0.547, 0.004)
  wrap(upper, uv)
  wrap(lower, uv)
  mesh(p, upper, paint, 0, 2.216, 0)
  mesh(p, lower, vinyl, 0, 0.62, 0)
}

export function board(p, x, y, z, w, h, d, index) {
  timber ??= worn('timber', 0.00112, [0.287, 0.121, 0.046])
  const g = easedBox(w, h, d, 0.005)
  const bands = [1, 2, 3, 5, 0, 2]
  wrap(g, (side, u, v) => {
    const band = (index + bands[side]) % 8
    const fraction = (side < 2 ? d : w) / 4.6
    const start = ((1 - fraction) * ((band * 7) % 5)) / 4
    const vertical = h < 0.1 && side !== 2 && side !== 3 ? (v * h) / 0.46 : v
    return [start + u * fraction, (7 - band + 0.003 + vertical * 0.994) / 8]
  })
  mesh(p, g, timber, x, y, z)
}

// Cut mouldings by sweeping the actual face profile along the trim.
// Each segment gets separate normals for the sharp detail in highlights.
export function profile(parent, x, y, z, length, section, finish) {
  const pos = [],
    uv = [],
    idx = [],
    n = Math.max(2, Math.floor(length / 0.083))
  let offset = 0
  for (let j = 1; j < section.length; j++) {
    const [u, v] = section[j - 1],
      [w, h] = section[j],
      l = Math.hypot(w - u, h - v)
    for (let i = 0; i <= n; i++) {
      const a = pos.length / 3
      const t = (i * length) / n - length * 0.5
      pos.push(t, u, v, t, w, h)
      uv.push(t / 1.72, offset, t / 1.72, offset + l * 2.6)
      if (i < n) idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3)
    }
    offset += l * 2.6
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  return mesh(parent, geo, finish, x, y, z)
}
export function cap(parent, x, y, z, w) {
  profile(
    parent,
    x,
    y,
    z,
    w,
    [
      [-0.051, 0.034],
      [-0.045, 0.044],
      [-0.04, 0.045],
      [-0.039, 0.053],
      [-0.036, 0.055],
      [-0.033, 0.055],
      [-0.027, 0.049],
      [-0.023, 0.048],
      [-0.021, 0.05],
      [-0.019, 0.056],
      [0.011, 0.056],
      [0.016, 0.06],
      [0.02, 0.066],
      [0.028, 0.066],
      [0.033, 0.064],
      [0.036, 0.059],
      [0.036, -0.004],
    ],
    lacquer,
  )
  box(parent, returnWood, x, y - 0.044, z + 0.038, w, 0.006, 0.007)
  for (let i = 0; i < Math.floor(w / 0.72); i++) {
    cylinder(
      parent,
      returnWood,
      x - w / 2 + 0.36 + i * 0.72,
      y - 0.007,
      z + 0.056,
      0.0023,
      0.001,
      7,
    ).rotation.x = Math.PI * 0.5
  }
}
export function trimWindow(p, w, b, t, index, drop) {
  const g = group(p, 0, 0, 0)
  for (let sign of [-1, 1]) {
    const cx = sign * w * 0.25,
      x = sign * (w * 0.5 - 0.012)
    // Recessed stops and bead, glazing gaskets, meeting rail and two sash lifts.
    box(g, biscuit, x, 1.806, -0.081, 0.025, 2.25, 0.054)
    box(g, putty, x, 1.806, -0.054, 0.011, 2.25, 0.006)
    box(g, biscuit, sign * 0.051, 1.807, -0.087, 0.018, 2.245, 0.022)
    box(g, gasket, sign * 0.063, 1.807, -0.143, 0.005, 2.22, 0.022)
    box(g, gasket, sign * (w / 2 - 0.056), 1.807, -0.143, 0.005, 2.22, 0.022)
    for (const j of [-1, 1]) {
      box(g, biscuit, cx + j * 0.151, 1.806, -0.125, 0.009, t - b, 0.012)
      box(g, putty, cx + j * 0.151 + 0.009, 1.806, -0.138, 0.004, t - b, 0.008)
    }
    for (const y of [1.35, 2.41]) box(g, biscuit, cx, y, -0.123, w / 2 - 0.111, 0.011, 0.015)
    profile(
      g,
      cx,
      1.786,
      -0.077,
      w / 2 - 0.06,
      [
        [-0.043, -0.018],
        [-0.034, 0.003],
        [-0.02, 0.007],
        [-0.016, 0.011],
        [-0.008, 0.011],
        [-0.005, 0.018],
        [0.012, 0.018],
        [0.017, 0.013],
        [0.022, 0.006],
        [0.074, 0.003],
        [0.079, 0.0],
        [0.079, -0.031],
      ],
      biscuit,
    )
    box(g, nickel, cx, 1.873, -0.089, 0.09, 0.014, 0.041, 0.006)
    const hook = cylinder(g, nickel, cx, 1.886, -0.09, 0.018, 0.021, 16)
    box(g, tarnished, cx + 0.019, 1.9, -0.077, 0.075, 0.012, 0.018, 0.005).rotation.y = 0.28
    for (let j of [-1, 1]) {
      const ax = cx + 0.277 * j
      box(g, nickel, ax, b + 0.052, -0.067, 0.079, 0.029, 0.014, 0.005)
      box(g, nickel, ax, b + 0.063, -0.053, 0.073, 0.008, 0.033, 0.003)
      for (let k of [-1, 1])
        cylinder(g, tarnished, ax + 0.029 * k, b + 0.051, -0.059, 0.003, 0.003, 10).rotation.x =
          Math.PI * 0.5
    }
  }
  // Rail nosing, apron and MDF reveal.
  profile(
    p,
    0,
    b,
    0,
    w + 0.098,
    [
      [-0.091, 0.037],
      [-0.085, 0.051],
      [-0.078, 0.057],
      [-0.055, 0.059],
      [-0.048, 0.065],
      [-0.046, 0.073],
      [-0.043, 0.084],
      [-0.038, 0.09],
      [-0.009, 0.09],
      [0, 0.086],
      [0.005, 0.076],
      [0.005, -0.17],
    ],
    lip,
  )
  box(p, returnWood, 0, b - 0.092, 0.046, w + 0.042, 0.012, 0.015)
}
export function shade(p, w, i, drop) {
  box(p, screen, 0, shadeTop - drop / 2, 0.032, w + 0.034, drop, 0.018)
  cylinder(p, gasket, 0, shadeTop + 0.002 - drop, 0.033, 0.014, w + 0.048, 18).rotation.z = Math.PI / 2
  const x = -w / 2 - 0.077
  // Rolled vinyl hem and pull loop. A finer beaded chain catches the sidelight.
  for (let side of [-1, 1]) {
    box(p, returnWood, side * (w / 2 + 0.078), 3.063, 0.076, 0.034, 0.224, 0.145)
    box(p, tarnished, side * (w / 2 + 0.043), 2.963, 0.069, 0.016, 0.071, 0.072)
    for (let k of [3.012, 3.118]) {
      cylinder(p, nickel, side * (w / 2 + 0.033), k, 0.119, 0.007, 0.01, 12).rotation.x = Math.PI * 0.5
      box(p, gasket, side * (w / 2 + 0.033), k, 0.124, 0.009, 0.002, 0.001)
    }
    const len = 1.29 + i * 0.013
    cylinder(p, gasket, x + side * 0.011, 2.95 - len / 2, 0.072, 0.0019, len, 5)
    for (let n = 0; n < 49; n++)
      cylinder(p, nickel, x + side * 0.011, 2.928 - (n * len) / 50, 0.072, 0.0032, 0.0049, 5)
  }
  box(p, biscuit, x, 1.66 - i * 0.013, 0.071, 0.036, 0.072, 0.023, 0.011)
  for (const side of [-1, 1]) {
    box(p, returnWood, 0, 3.064 + side * 0.106, 0.118, w + 0.177, 0.015, 0.012, 0.002)
  }
}
