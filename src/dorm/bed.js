import * as T from 'three'
import { canvas, cylinder, easedBox, group, mat, mesh, tex } from '../kit.js'
import { footprint } from '../contact.js'
import { inch } from './plan.js'
import { once } from './once.js'

const { sin, cos, PI, abs, sign, exp } = Math
const { lerp, smoothstep } = T.MathUtils
const sides = [-1, 1]
const end = 40 * inch
const edge = 18.75 * inch
const post = 2 * inch
const deck = 0.065
const mattressHeight = 0.175
const steel = mat(0x38383d, 0.36, 0.23, { userData: { finish: 'enamel' } })
const joint = mat(0x27262a, 0.42, 0.18)
const rubber = mat(0x1d1d20, 0.73)
const nickel = mat(0xaaa59c, 0.27, 0.56)
const welt = mat(0xd0cfc6, 0.59)
const ticking = once(() => {
  const map = canvas(512, 256, (ctx, w, h) => {
    ctx.fillStyle = '#455666'
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = '#899399'
    for (let i = 0; i < 8; i++) ctx.fillRect(((i + 0.5) * w) / 8, 0, 1.5, h)
    const cloth = ctx.getImageData(0, 0, w, h)
    for (let i = 0; i < w * h; i++) {
      const n = sin(81.17 * i) * 791.3
      const grain = (n - Math.floor(n) - 0.5) * 9 + 0.8 * sin((i * PI) / 2)
      for (let k = 0; k < 3; k++) cloth.data[i * 4 + k] += grain
    }
    ctx.putImageData(cloth, 0, 0)
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.anisotropy = 8
  return mat(0xffffff, 0.48, 0, { map, bumpMap: tex('paint.jpg', 1.8, 2, false), bumpScale: 0.00026 })
})

function gingham() {
  const map = canvas(384, 384, (ctx, n) => {
    const cloth = ctx.createImageData(n, n)
    const thread = (k) => 4 * sin((PI * k) / 1.5) + 2 * sin((PI * k) / 4) + 3 * sin((PI * k) / 24)
    const seam = (a, b) => {
      const d = Math.min(a, n - a)
      if (d === 0 && b % 6 < 4) return 18
      return -34 * bell(d / 1.65) - 9 * bell(d / 5)
    }
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const fleck = sin(i * 87.13 + j * 249.19) * 6261.4
        const warp = 17 * (fleck - Math.floor(fleck) - 0.5) + thread(i) + thread(j)
        const check = (i % 24 < 12 ? 4 : -4) + (j % 24 < 12 ? 4 : -4)
        const c = 217 + warp + check + seam(i, j) + seam(j, i)
        const k = (i + j * n) * 4
        cloth.data[k] = cloth.data[k + 1] = cloth.data[k + 2] = c
        cloth.data[k + 3] = 255
      }
    ctx.putImageData(cloth, 0, 0)
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  return map
}

const fabrics = new Map()
let weave, quiltMap
function cotton(color, quilt = false) {
  const key = quilt ? 'quilt' + color : color
  if (!fabrics.has(key)) {
    weave ??= tex('weave.jpg')
    const m = mat(color, 0.89, 0, { map: quilt ? (quiltMap ??= gingham()) : weave })
    m.userData.finish = 'fabric'
    fabrics.set(key, m)
  }
  return fabrics.get(key)
}

function grid(cols, rows, point) {
  const g = new T.PlaneGeometry(1, 1, cols, rows)
  const { position, uv } = g.attributes
  for (let j = 0; j <= rows; j++) {
    for (let i = 0; i <= cols; i++) {
      const k = j * (cols + 1) + i
      const [x, y, z, u = x, v = z] = point(i, j)
      position.setXYZ(k, x, y, z)
      uv.setXY(k, 2 * u, 2 * v)
    }
  }
  g.computeVertexNormals()
  return g
}

const hexHead = new T.CylinderGeometry(0.0059, 0.0068, 0.0021, 6)
const socket = new T.CylinderGeometry(0.0025, 0.0025, 0.0004, 6)
function fastener(p, x, y, side) {
  cylinder(p, joint, x, y, side * (edge - 0.00265), 0.0095, 0.0016, 16).rotation.x = PI / 2
  mesh(p, hexHead, nickel, x, y, side * (edge - 0.00125)).rotation.set((side * PI) / 2, 0.29, 0)
  mesh(p, socket, rubber, x, y, side * (edge - 0.0002)).rotation.set((side * PI) / 2, -0.18, 0)
}

function frame(p, y) {
  const height = 1.588
  const upright = easedBox(post, height - 0.015, post, 0.0035)
  const foot = easedBox(post, 0.009, post, 0.002)
  const cap = easedBox(post - 0.001, 0.006, post - 0.001, 0.002)
  const rung = easedBox(0.028, 0.076, 2 * (edge - post), 0.003)
  const weld = easedBox(0.033, 0.08, 0.006, 0.0025)
  const slat = easedBox(0.044, 0.021, 2 * (edge - 0.041), 0.003)
  const ledge = easedBox(end * 2, 0.009, 0.026, 0.0015)
  const channel = easedBox(0.002, height - 0.052, 0.019, 0.0007)
  const rail = easedBox(end * 2, 0.059, 0.033, 0.003)
  const shape = new T.Shape()
  shape.moveTo(0, -0.063)
  shape.lineTo(0.029, -0.063)
  shape.lineTo(0.05, -0.029)
  shape.quadraticCurveTo(0.056, -0.02, 0.072, -0.017)
  shape.lineTo(0.151, 0.002)
  shape.lineTo(0.151, 0.057)
  shape.lineTo(0, 0.057)
  const plate = new T.ExtrudeGeometry(shape, {
    depth: 0.004,
    bevelSize: 0.001,
    bevelThickness: 0.001,
    bevelSegments: 1,
    curveSegments: 4,
  }).translate(0, 0, -0.002)
  for (const s of sides) {
    const x = s * (end + post / 2)
    for (const t of sides) {
      const z = t * (edge - post / 2)
      mesh(p, upright, steel, x, (height + 0.003) / 2, z)
      mesh(p, foot, rubber, x, 0.0045, z)
      mesh(p, cap, rubber, x, height - 0.003, z)
      footprint(p, x, 0, z, post, post, 0.003)
      mesh(p, channel, joint, s * (end - 0.001), height / 2, z)
      mesh(p, plate, joint, s * (end - 0.001), y, t * (edge - 0.005)).rotation.y = s > 0 ? PI : 0
      for (const d of [0.034, 0.118]) fastener(p, s * (end - d), y + 0.037, t)
    }
    for (let i = 0; i < 5; i++) {
      const h = (8 + i * 12) * inch
      mesh(p, rung, steel, x, h, 0)
      for (const t of sides) mesh(p, weld, joint, x, h, t * (edge - post - 0.003))
    }
    mesh(p, rail, steel, 0, y + 0.0295, s * (edge - 0.0245))
    mesh(p, ledge, joint, 0, y + deck - 0.0255, s * (edge - 0.053))
  }
  for (let i = -7; i <= 7; i++) mesh(p, slat, joint, 0.132 * i, y + deck - 0.0105, 0)
}

function guard(p, y) {
  const z = edge - 0.016
  const section = []
  for (let i = 0; i < 4; i++) {
    const a = (i * PI) / 2
    for (let j = 0; j < 4; j++) {
      const t = a + (PI * j) / 6
      section.push([
        0.011 * sign(cos(a + PI / 4)) + 0.003 * cos(t),
        0.008 * sign(sin(a + PI / 4)) + 0.003 * sin(t),
      ])
    }
  }
  const path = []
  for (let i = 0; i < 4; i++) path.push([-0.63, i * 0.0825, PI / 2])
  for (let i = 0; i <= 10; i++) {
    const a = (PI * (1 - i / 10)) / 2
    path.push([-0.535 - 0.095 * sin(a), 0.33 + 0.095 * cos(a), a])
  }
  const other = path
    .slice()
    .reverse()
    .map(([x, h, a]) => [-x, h, -a])
  for (let i = -5; i <= 5; i++) path.push([0.09 * i, 0.425, 0])
  path.push(...other)
  const tube = grid(path.length - 1, section.length, (i, j) => {
    const [x, h, a] = path[i]
    const [r, d] = section[j % section.length]
    return [x - r * sin(a), h + r * cos(a), d, i / 15, j / 50]
  })
  mesh(p, tube, steel, 0, y + 0.05, z)
  mesh(p, easedBox(1.232, 0.029, 0.019, 0.003), steel, 0, y + 0.343, z)
  for (const s of sides) {
    mesh(p, easedBox(0.039, 0.084, 0.028, 0.003), joint, s * 0.63, y + 0.046, z - 0.0006)
    mesh(p, easedBox(0.035, 0.007, 0.027, 0.002), steel, s * 0.63, y + 0.091, z)
    fastener(p, s * 0.63, y + 0.033, 1)
  }
}

function perimeter(cols, rows) {
  const ring = []
  for (let i = 0; i < cols; i++) ring.push([i, 0])
  for (let j = 0; j < rows; j++) ring.push([cols, j])
  for (let i = cols; i > 0; i--) ring.push([i, rows])
  for (let j = rows; j > 0; j--) ring.push([0, j])
  return ring
}

function mattress(p, y, bare) {
  const half = bare ? 1.008 : 0.996
  const width = bare ? 0.44 : 0.424
  const surface = bare ? ticking() : cotton(0xfffcf4)
  const xs = bare ? 86 : 52,
    zs = bare ? 44 : 26
  const corner = 0.042
  function axis(i, n, a) {
    if (i < 3) return -a + (i * corner) / 3
    if (i > n - 3) return a - ((n - i) * corner) / 3
    return lerp(-a + corner, a - corner, (i - 3) / (n - 6))
  }
  function point(i, j, h, inset) {
    const u = axis(i, xs, half)
    const v = axis(j, zs, width)
    const a = Math.max(0, abs(u) + corner - half)
    const b = Math.max(0, abs(v) + corner - width)
    const k = ((1 - inset / corner) * Math.max(a, b)) / (Math.hypot(a, b) || 1)
    const x = u + sign(u) * a * (k - 1)
    const z = v + sign(v) * b * (k - 1)
    const crown = (bare ? 0.008 : 0.004) * (1 - (x / half) ** 6) * (1 - (z / width) ** 6)
    const crease = bell((x + 0.26 + z * 0.29 + 0.01 * sin(15 * z)) / 0.028) * bell((z - 0.08) / 0.21)
    const tuck = bare
      ? 0.0035 * bell((abs(z) - width) / 0.052) * sin(20 * x + sin(32 * x)) +
        0.0025 * bell((abs(x) - half) / 0.06) * sin(24 * z + 0.6)
      : 0
    const wave =
      0.0019 * sin(13 * x + 3 * z) +
      0.0015 * cos(18 * z - 7 * x) +
      0.0007 * sin(35 * x + 11 * z) -
      0.004 * crease +
      tuck
    const edge = smoothstep(abs(z), width - 0.036, width)
    const creaseDepth = 0.0034 * sin(28 * x + 3 * sin(51 * x) + 20 * h) + 0.0015 * sin(64 * x - 12 * h)
    const gather = edge * creaseDepth * sin((PI * h) / mattressHeight)
    return [x, h + (h / mattressHeight) * (crown + wave), z + (bare ? 0.35 : 1) * sign(z) * gather]
  }
  for (const s of sides) {
    const g = grid(xs, zs, (i, j) => point(i, s > 0 ? j : zs - j, s > 0 ? mattressHeight : 0, 0.019))
    mesh(p, g, surface, 0, y, 0)
  }
  const ring = perimeter(xs, zs)
  let distance = 0
  const lengths = [0]
  const loop = ring.map(([i, j]) => new T.Vector3(...point(i, j, 0, 0)))
  for (let i = 0; i < loop.length; i++) {
    distance += loop[i].distanceTo(loop[(i + 1) % loop.length])
    lengths.push(distance)
  }
  const repeat = Math.round(distance * 16) / 16
  function band(material, profile) {
    const g = grid(ring.length, profile.length - 1, (i, j) => {
      const [a, b] = ring[i % ring.length]
      const [inset, h] = profile[j]
      return [...point(a, b, h, inset), (lengths[i] * repeat) / distance, h]
    })
    mesh(p, g, material, 0, y, 0)
  }
  const lower = [
    [0.019, 0],
    [0.007, 0.003],
    [0.002, 0.009],
  ]
  const upper = lower.map(([d, h]) => [d, mattressHeight - h]).reverse()
  band(surface, [
    ...lower,
    [0, 0.019],
    [-0.002, 0.073],
    [-0.002, 0.114],
    [0, mattressHeight - 0.019],
    ...upper,
  ])
  if (!bare) return
  const roll = [
    [0.003, 0.007],
    [-0.002, 0.008],
    [-0.004, 0.011],
    [-0.004, 0.015],
    [-0.002, 0.018],
    [0.002, 0.019],
  ]
  band(welt, roll)
  band(welt, roll.map(([d, h]) => [d, mattressHeight - h]).reverse())
}

function bell(t) {
  return exp(-t * t)
}

function pillow(p, y, phase) {
  const cols = 40,
    rows = 58
  function face(i, j, top) {
    const u = sin((i / cols - 0.5) * PI)
    const v = sin((j / rows - 0.5) * PI)
    const fill = (1 - u * u) * (1 - v * v)
    const x = 0.207 * u * (0.967 + 0.033 * v ** 4) + 0.003 * sin(9 * v + phase) * u ** 4
    const z = 0.343 * v * (1 - 0.038 * u ** 6) + 0.005 * cos(12 * u + v) * v ** 4
    const edge =
      0.044 + 0.003 * u - 0.009 * v + 0.006 * sin(7 * v + 4 * u + phase) + 0.004 * cos(12 * u - 5 * v)
    const dent = bell((u + 0.23) / 0.51) * bell((v - 0.15) / 0.48)
    const creases =
      0.014 * bell((v - 0.46 - 0.35 * u) / 0.054) * bell((u + 0.89) / 0.46) +
      0.016 * bell((u + 0.13 + 0.51 * v) / 0.082) * bell((v - 0.92) / 0.4) +
      0.01 * bell((u - 0.69 - 0.23 * v) / 0.068) * bell((v + 0.9) / 0.47) +
      0.012 * bell((v + 0.01 - 0.36 * u) / 0.057) * bell((u - 0.97) / 0.36)
    const lift = 0.126 - 0.041 * dent - 1.66 * creases + 0.007 * cos(8 * u + v * 3) * sin(5 * v - 3 * u)
    const upper = edge + lift * fill ** 0.39
    const lower = 0.001 + (edge - 0.001) * exp(-8 * fill)
    return [x, top ? upper : lower, z]
  }
  const pillowcase = group(p, -0.775, y, 0.016 * cos(phase), 0.021 * cos(phase))
  for (const top of [true, false]) {
    const g = grid(cols, rows, (i, j) => face(i, top ? j : rows - j, top))
    mesh(pillowcase, g, cotton(0xfffcf4), 0, 0, 0)
  }
  const path = perimeter(cols, rows).map(([i, j]) => new T.Vector3(...face(i, j, true)))
  const seam = new T.TubeGeometry(new T.CatmullRomCurve3(path, true), 180, 0.0021, 6, true)
  mesh(pillowcase, seam, cotton(0xe3dac9), 0, 0, 0)
}

function foldedLinens(p, y, support) {
  function cloth(material, cols, rows, sample) {
    const g = grid(cols, rows, (i, j) => sample(i / cols, j / rows))
    mesh(p, g, material, 0, y, 0)
  }
  const navy = cotton(0x35496a)
  for (let layer = 0; layer < 4; layer++) {
    const folded = layer % 2
    const small = layer >= 2
    function bundle(u, v, side) {
      const x =
        0.685 +
        (small ? 0.023 : 0) +
        0.008 * folded +
        ((small ? 0.141 : 0.18) - 0.006 * folded) * u +
        0.011 * sin(5 * v + layer * 0.28) -
        0.018 * v
      const z =
        0.005 +
        (small ? 0.013 : 0) +
        ((small ? 0.255 : 0.305) - 0.006 * folded) * v +
        0.007 * sin(5 * u + layer * 0.2) +
        0.02 * u
      const base = support(x, z)[1]
      const sag = 0.0014 * sin(7 * u - 6 * v) + 0.0016 * cos(13 * u + 4 * v)
      const level = small ? 0.056 + 0.0175 * folded : 0.012 + 0.023 * folded
      const halfHeight = (small ? 0.009 : 0.012) * ((1 - u ** 22) * (1 - v ** 32)) ** 0.43
      return [x, base + level + sag + side * halfHeight, z]
    }
    for (const side of sides)
      cloth(small ? cotton(0xefe1c7) : navy, 22, 32, (u, v) =>
        bundle(sin(PI * (u - 0.5)), side * sin(PI * (v - 0.5)), side),
      )
    if (layer === 3)
      for (const [u0, w] of [
        [-0.72, 0.082],
        [-0.55, 0.025],
      ]) {
        cloth(navy, 2, 32, (u, v) => {
          const q = bundle(u0 + w * u, sin(PI * (v - 0.5)), 1)
          q[1] += 0.0012
          return q
        })
      }
  }
}

function hemReach(dx, dz, drop) {
  const corner = dx ** 4 + dz ** 4
  return {
    span: corner ** 0.25 || 1,
    reach: (corner - ((dx * dz) / drop) ** 4) ** 0.25,
  }
}

function covers(p, y, color, linens) {
  const phase = linens ? 2.3 : 0
  pillow(p, y, phase)
  const duvet = cotton(color, true)
  const linen = cotton(0xfff8e8)
  const stitch = (q) => 1 - bell(3.3 * sin(PI * q))
  const rows = 112
  const drop = 0.262,
    radius = 0.091
  const foot = 0.921,
    side = 0.359
  const last = foot + drop,
    lip = side + drop
  function point(u, v, lift = 0) {
    const dx = Math.max(0, u - foot)
    const dz = Math.max(0, abs(v) - side)
    const { span, reach } = hemReach(dx, dz, drop)
    const angle = Math.min(PI / 2, reach / radius)
    const down = (radius * (1 - cos(angle)) + reach - radius * angle) / (drop - radius * (PI / 2 - 1))
    const round = smoothstep(reach, 0.015, 0.152)
    const head = 1 - smoothstep(u, -0.55, -0.17)
    const bend = 0.024 * sin(8 * v + phase) + 0.012 * sin(17 * v - 1.6) + 0.016 * v
    const t = u + 0.31 * v + 0.028 * sin(9 * v + phase)
    const tuck =
      bell((t - 0.12) / 0.043) * bell((v - 0.26) / 0.26) +
      bell((u - 0.52 + 0.54 * v) / 0.042) * bell((v + 0.19) / 0.34) +
      bell((u + 0.17 - 0.45 * v) / 0.061) * bell((v - 0.22) / 0.35) +
      0.8 * bell((u - 0.74 + 0.115 * sin(6 * v)) / 0.048) * bell((v - 0.28) / 0.34)
    const ripple =
      sin(27 * u + 8 * v + phase + 2 * sin(7 * u - 4 * v)) +
      0.53 * cos(54 * u + 6 * v + 4 * sin(4 * u + 2 * v))
    const cross = 4 * u + 0.094 * sin(7 * v + phase) + 0.04 * sin(16 * u)
    const along = 4 * v + 0.093 * sin(6 * u + phase) + 0.04 * cos(11 * v)
    const puff = stitch(cross) * stitch(along)
    const loft =
      0.051 +
      0.01 * sin(9 * u + 6 * v + phase) +
      0.008 * cos(17 * v - 4 * u) +
      0.005 * ripple +
      0.027 * tuck +
      0.004 * sin(32 * v + 6 * u) * sin(11 * u + 3 * v) +
      0.016 * puff
    const gather =
      0.009 * sin(14 * u + phase + 4 * v) + 0.01 * ripple + 0.006 * sin(65 * u - 13 * v + phase)
    const pin = 1 - smoothstep(abs(u - 0.63), 0.024, 0.074)
    const hem = smoothstep(reach, 0.248, drop)
    const roll = 0.011 * sin(12 * u + phase) + 0.007 * cos(21 * u + v + phase) + 0.007 * sin(17 * v - 3 * u)
    const pleat = 0.003 + 0.015 * Math.tanh((gather + 0.019 * tuck + 0.01 * (puff - 0.5)) / 0.018)
    const edge = radius * sin(angle) - 0.003 * hem
    const ease = 0.01 * (1 - smoothstep(abs(v), 0.36, 0.46)) + 0.003 * cos(24 * v + phase)
    const x = u - dx + (dx / span) * (edge + round * ease) + bend * head
    const z = v - sign(v) * dz * (1 - (edge + round * (lerp(pleat, -0.008, pin) + 0.28 * lift)) / span)
    const height = lerp(loft + lift, -0.155 + 0.5 * roll, down) + 0.003 * hem
    return [x, height, z, cross / 2, along / 2]
  }
  if (linens) foldedLinens(p, y, point)
  function panel(m, section) {
    const g = grid(section.length - 1, rows, (i, j) => {
      const [u, h] = section[i]
      return point(u, lerp(-lip, lip, j / rows), h)
    })
    mesh(p, g, m, 0, y, 0)
  }
  const quilt = Array.from({ length: 141 }, (_, i) => [lerp(-0.34, last, i / 140), 0])
  panel(duvet, quilt)
  const trim = cotton(color)
  const rim = []
  for (const [u] of quilt) rim.push([u, lip])
  for (let i = 1; i < rows; i++) rim.push([last, lerp(lip, -lip, i / rows)])
  for (let i = quilt.length - 1; i >= 0; i--) rim.push([quilt[i][0], -lip])
  const binding = [
    [0, 0],
    [0.002, -0.003],
    [0, -0.006],
    [-0.004, -0.008],
    [-0.009, -0.007],
    [-0.012, 0.003],
  ]
  function bind(rim, material) {
    const g = grid(rim.length - 1, binding.length - 1, (i, j) => {
      const [u, v, lift] = rim[i]
      const [x, h, z] = point(u, v, lift)
      const [inset, k] = binding[j]
      const dx = Math.max(0, u - foot)
      const dz = Math.max(0, abs(v) - side)
      const d = Math.hypot(dx, dz)
      return [x + (inset * dx) / d, h + k, z + (sign(v) * inset * dz) / d, i * 0.011, k]
    })
    mesh(p, g, material, 0, y, 0)
  }
  bind(rim, trim)

  const cuff = [
    [-0.493, -0.11],
    [-0.504, -0.053],
    [-0.516, -0.017],
    [-0.514, 0.002],
    [-0.508, 0.015],
    [-0.498, 0.021],
    [-0.485, 0.02],
    [-0.463, 0.014],
    [-0.441, 0.011],
    [-0.421, 0.008],
    [-0.405, 0.009],
    [-0.386, 0.011],
    [-0.374, 0.011],
    [-0.367, 0.011],
    [-0.361, 0.011],
    [-0.358, 0.011],
    [-0.347, 0.011],
    [-0.337, 0.009],
    [-0.332, 0.004],
    [-0.333, -0.005],
  ]
  panel(linen, cuff.slice(0, 13))
  panel(trim, cuff.slice(12, 14))
  panel(linen, cuff.slice(13, 15))
  panel(trim, cuff.slice(14, 16))
  panel(linen, cuff.slice(15))
  bind(
    cuff.map(([u, h]) => [u, lip, h]),
    linen,
  )
  bind(cuff.map(([u, h]) => [u, -lip, h]).reverse(), linen)
}

export function bed(clearance = 18.5 * inch, color = null, { linens = false } = {}) {
  const unit = new T.Group()
  const base = group(unit, 0, 0, 0)
  base.name = 'Steel frame'
  frame(base, clearance)
  const padding = group(unit, 0, 0, 0)
  padding.name = color === null ? 'Twin XL mattress' : 'Twin XL mattress and bedding'
  mattress(padding, clearance + deck, color === null)
  if (color !== null) covers(padding, clearance + deck + mattressHeight, color, linens)
  if (clearance > 1.1) {
    const rail = group(unit, 0, 0, 0)
    rail.name = 'Guardrail'
    guard(rail, clearance)
  }
  return unit
}
