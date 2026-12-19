import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { wood, canvas } from './kit.js'

const put = (group, mesh, x = 0, y = 0, z = 0) => {
  mesh.position.set(x, y, z)
  group.add(mesh)
  return mesh
}
const box = (group, m, x, y, z, w, h, d, r = 0) =>
  put(group, new T.Mesh(r ? new RoundedBoxGeometry(w, h, d, 1, r) : new T.BoxGeometry(w, h, d), m), x, y, z)
const cylinder = (group, m, x, y, z, rt, rb, h, n = 16) =>
  put(group, new T.Mesh(new T.CylinderGeometry(rt, rb, h, n), m), x, y, z)
const paint = (color, roughness = 0.52, metalness = 0) =>
  new T.MeshStandardMaterial({ color, roughness, metalness })

function geometry(position, uv, index, normal) {
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(index)
  if (normal) g.setAttribute('normal', new T.Float32BufferAttribute(normal, 3))
  else g.computeVertexNormals()
  return g
}

// The plywood starts as a grid. The voids in the back are cut through both
// skins and trimmed with the same rolled edge as the outside perimeter.
function plywood(back) {
  const points = [],
    faces = [],
    boundary = new Map(),
    thickness = 0.007
  const rows = back
    ? [0.531, 0.535, 0.544, 0.558, 0.576]
    : [-0.219, -0.214, -0.199, -0.176, -0.146, -0.11, -0.04, 0.03, 0.1, 0.135, 0.17, 0.196, 0.212, 0.218]
  const slots = [0.632, 0.698, 0.764]
  if (back) {
    for (const slot of slots) {
      for (const dy of [-0.018, -0.016, -0.011, 0, 0.011, 0.016, 0.018]) rows.push(slot + dy)
    }
    rows.push(0.801, 0.819, 0.835, 0.845, 0.849)
  }
  const arc = (d, r) => (d > 0 ? Math.sqrt(Math.max(0, r * r - d * d)) - r : 0)
  const colCount = 11,
    last = colCount - 1
  for (const [j, v] of rows.entries()) {
    const width = back
      ? 0.215 + arc(0.576 - v, 0.045) + arc(v - 0.801, 0.048)
      : 0.224 + arc(-0.146 - v, 0.073) + arc(v - 0.135, 0.083)
    const nearest = Math.min(...slots.map((c) => Math.abs(c - v)))
    const hole = back && nearest < 0.0181 ? 0.144 + arc(nearest - 0.003, 0.015) : 0.124
    const removed = back && j && slots.some((c) => Math.abs((rows[j - 1] + v) * 0.5 - c) < 0.018)
    for (let k = 0; k < colCount; k++) {
      let u = k === 0 ? -width : k === last ? width : hole * ((k - 1) / 4 - 1)
      if (!back) u = width * (k / 5 - 1)
      points.push([u, v])
      if (!j || !k || (removed && k > 1 && k < last)) continue
      const i = points.length - 1
      const quad = [i - colCount - 1, i - colCount, i, i - 1]
      faces.push(quad)
      for (let c = 0; c < 4; c++) {
        const a = quad[c],
          b = quad[(c + 1) % 4]
        const key = Math.min(a, b) * 1000 + Math.max(a, b)
        if (!boundary.delete(key)) boundary.set(key, [a, b])
      }
    }
  }
  // Bow each skin across the grain. The front lip of the seat curves down.
  function bend(u, v, w) {
    return back
      ? new T.Vector3(
          u,
          v - 0.018 * (u / 0.212) ** 2,
          0.24 + 0.19 * (v - 0.465) - 0.04 * (u / 0.18) ** 2 + w,
        )
      : new T.Vector3(
          u,
          0.429 +
            0.011 * (u / 0.201) ** 2 +
            0.012 * (v / 0.19) ** 2 -
            0.029 * (Math.max(v - 0.16, 0) / 0.06) ** 2 +
            w,
          -v - 0.007,
        )
  }
  const position = [],
    normal = [],
    uv = [],
    index = []
  function vertex(key, w, offset = 0, edge = null) {
    const [x, y] = points[key]
    const u = x + (edge?.x || 0) * offset,
      v = y + (edge?.y || 0) * offset
    const point = bend(u, v, w)
    const du = bend(u + 0.0001, v, w).sub(point),
      dv = bend(u, v + 0.0001, w).sub(point)
    const n = edge
      ? du.multiplyScalar(edge.x).addScaledVector(dv, edge.y)
      : du.cross(dv).multiplyScalar(Math.sign(w))
    normal.push(...n.normalize().toArray())
    uv.push(0.51 + u, 0.1 + v)
    position.push(...point.toArray())
    return position.length / 3 - 1
  }
  const front = [],
    rear = [],
    directions = new Map()
  for (const quad of faces) {
    for (const i of quad) {
      front[i] ??= vertex(i, -thickness)
      rear[i] ??= vertex(i, thickness)
    }
    const [a, b, c, d] = quad
    index.push(front[a], front[c], front[b], front[a], front[d], front[c])
    index.push(rear[a], rear[b], rear[c], rear[a], rear[c], rear[d])
  }
  for (const [a, b] of boundary.values()) {
    const outward = new T.Vector2(points[b][1] - points[a][1], points[a][0] - points[b][0]).normalize()
    for (const i of [a, b]) {
      if (!directions.has(i)) directions.set(i, new T.Vector2())
      directions.get(i).add(outward)
    }
  }
  const sides = []
  for (const [i, direction] of directions) {
    direction.normalize()
    sides[i] = [front[i], vertex(i, -0.004, 0.003, direction), vertex(i, 0.004, 0.003, direction), rear[i]]
  }
  for (const [a, b] of boundary.values()) {
    const p = sides[a],
      q = sides[b]
    for (let k = 0; k < 3; k++) index.push(p[k], q[k], q[k + 1], p[k], q[k + 1], p[k + 1])
  }
  return geometry(position, uv, index, normal)
}

// Steam-bent side rails. Sweep the eased rectangular profile around both
// bends, keeping the grain aligned with the stock all the way up the back.
function sideRail(lift) {
  const position = [],
    uv = [],
    index = []
  const profile = [
    [0.015, 0.014],
    [0.012, 0.017],
    [-0.012, 0.017],
    [-0.015, 0.014],
    [-0.015, -0.014],
    [-0.012, -0.017],
    [0.012, -0.017],
    [0.015, -0.014],
  ]
  let s = 0,
    prev
  function ring(y, z, angle) {
    if (prev) s += Math.hypot(y - prev[0], z - prev[1])
    for (const [i, [x, d]] of profile.entries()) {
      const b = position.length / 3,
        a = b - i + ((i + 1) % 8)
      position.push(x, y + d * Math.sin(angle), z - d * Math.cos(angle))
      uv.push(s, 0.6 + x + d)
      if (prev) index.push(b - 8, a - 8, a, b - 8, a, b)
    }
    prev = [y, z]
  }
  ring(0.008 - lift, -0.215, 0.12)
  for (let j = 0; j <= 5; j++) {
    const t = 0.12 + ((Math.PI / 2 - 0.12) * j) / 5
    ring(0.365 + 0.05 * Math.sin(t), -0.12 - 0.05 * Math.cos(t), t)
  }
  for (let j = 0; j <= 5; j++) {
    const t = Math.PI / 2 + ((0.188 - Math.PI / 2) * j) / 5
    ring(0.465 - 0.05 * Math.sin(t), 0.172 + 0.05 * Math.cos(t), t)
  }
  ring(0.809, 0.288, 0.188)
  const end = position.length / 3 - 8
  for (let j = 1; j < 7; j++) index.push(0, j + 1, j, end, end + j, end + j + 1)
  return geometry(position, uv, index)
}

function chair(materials, lift = 0) {
  const { maple, frame, chrome, iron } = materials
  const chair = new T.Group(),
    rail = sideRail(lift)
  const upper = put(chair, new T.Group(), 0, lift)
  put(upper, new T.Mesh(plywood(false), maple))
  put(upper, new T.Mesh(plywood(true), maple))
  for (const sign of [-1, 1]) {
    // Countersunk back fasteners with a chamfered washer and hex socket.
    for (const y of [0.56, 0.77]) {
      const fastener = put(upper, new T.Group(), 0.18 * sign, y, 0.239 + 0.19 * (y - 0.465))
      fastener.rotation.x = Math.PI / 2 - 0.188
      cylinder(fastener, iron, 0, 0, 0, 0.0065, 0.0078, 0.0018, 14)
      cylinder(fastener, chrome, 0, 0.001, 0, 0.0048, 0.0063, 0.0019, 14)
      cylinder(fastener, iron, 0, 0.002, 0, 0.0024, 0.0024, 0.0002, 6)
    }
    put(upper, new T.Mesh(rail, frame), 0.18 * sign)
    box(upper, frame, 0.18 * sign, 0.207 - lift / 2, 0.191, 0.407 + lift, 0.036, 0.03, 0.003).rotation.set(
      -0.13,
      0,
      Math.PI / 2,
    )
    for (const z of [-0.215, 0.217 + lift * 0.065]) {
      cylinder(chair, chrome, 0.18 * sign, 0.007, z, 0.013, 0.011, 0.01, 14)
      cylinder(chair, iron, 0.18 * sign, 0.0015, z, 0.012, 0.011, 0.003, 12)
    }
    box(upper, frame, 0.18 * sign, 0.196 - lift * 0.45, 0.001, 0.027, 0.03, 0.382, 0.002)
  }
  for (const z of [-0.135, 0.14]) box(upper, frame, 0, 0.389, z, 0.338, 0.076, 0.026, 0.003)
  if (lift) {
    box(chair, frame, 0, 0.249, -0.189, 0.335, 0.034, 0.035, 0.002)
    box(chair, chrome, 0, 0.268, -0.189, 0.329, 0.006, 0.036, 0.002)
  }
  return chair
}

// Tables are built lengthwise along local X. Front edges meet the wall on
// the negative Z side. All object coordinates on a desktop use its surface as 0.
function studyTable(group, materials, tall) {
  const { frame, maple, iron, chrome, walnut, rubber } = materials
  // Radius corners in plan. The exposed plywood band is a separate rolled profile.
  function surface(material, profile, cap) {
    const pos = [],
      uv = [],
      indices = [],
      norms = []
    const steps = 8,
      nx = 22,
      nz = 10
    let prev = 0
    for (const [row, [h, inset, up]] of profile.entries()) {
      const r = 0.036 - inset
      const base = pos.length / 3
      function pt(x, z, nx, nz) {
        pos.push(x, h, z)
        const side = Math.sqrt(Math.max(0, 1 - up ** 2))
        norms.push(nx * side, up, nz * side)
        uv.push(x + 0.5, z + 0.5 + h)
      }
      for (let j = 0; j < 4; j++) {
        const a = (j < 1 || j === 3 ? 1 : -1) * 0.804,
          b = (j < 2 ? 1 : -1) * 0.364
        for (let k = 0; k <= steps; k++) {
          const theta = ((j + k / steps) * Math.PI) / 2,
            c = Math.cos(theta),
            s = Math.sin(theta)
          pt(a + c * r, b + s * r, c, s)
        }
        for (let k = 1; k < (j % 2 ? nz : nx); k++) {
          if (j % 2) pt(a + Math.sign(a) * r, b * (1 - (2 * k) / nz), Math.sign(a), 0)
          else pt(a * (1 - (2 * k) / nx), b + Math.sign(b) * r, 0, Math.sign(b))
        }
      }
      const count = pos.length / 3 - base
      if (row)
        for (let j = 0; j < count; j++) {
          let t = (j + 1) % count
          indices.push(prev + j, base + j, prev + t, prev + t, base + j, base + t)
        }
      prev = base
      if (cap && row === profile.length - 1) {
        const id = pos.length / 3
        for (let j = 0; j <= nz; j++)
          for (let i = 0; i <= nx; i++) {
            pt(0.804 * ((2 * i) / nx - 1), 0.364 * ((2 * j) / nz - 1), 0, 0)
            const x = id + j * (nx + 1) + i
            if (i && j) indices.push(x - nx - 2, x - 1, x, x - nx - 2, x, x - nx - 1)
          }
        const corners = [id + nz * (nx + 1) + nx, id + nz * (nx + 1), id, id + nx]
        let c = base
        for (let j = 0; j < 4; j++) {
          const anchor = corners[j],
            delta = [-1, -nx - 1, 1, nx + 1][j]
          for (let k = 0; k < steps; k++, c++) indices.push(anchor, c + 1, c)
          for (let k = 0; k < (j % 2 ? nz : nx); k++, c++) {
            const d = anchor + k * delta,
              next = c + 1 === base + count ? base : c + 1
            indices.push(d, next, c, d, d + delta, next)
          }
        }
      } else if (!cap && !row) {
        for (let j = 1; j < count - 1; j++) indices.push(base, base + j, base + j + 1)
      }
    }
    put(group, new T.Mesh(geometry(pos, uv, indices, norms), material))
  }
  surface(
    frame,
    [
      [-0.035, 0.008, -1],
      [-0.033, 0.003, -0.7],
      [-0.03, 0, 0],
      [-0.01, 0, 0],
      [-0.007, 0.0008, 0.36],
      [-0.004, 0.003, 0.83],
    ],
    false,
  )
  surface(
    tall ? maple : walnut,
    [
      [-0.004, 0.003, 0],
      [-0.001, 0.004, 0.73],
      [0, 0.006, 1],
    ],
    true,
  )
  if (tall) {
    for (const i of [-1, 1]) {
      for (const j of [-1, 1]) {
        box(group, maple, i * 0.763, -0.54, j * 0.326, 1.007, 0.06, 0.064, 0.003).rotation.z = Math.PI / 2
        cylinder(group, rubber, i * 0.763, -1.045, j * 0.326, 0.023, 0.021, 0.01, 10)
      }
      box(group, frame, 0, -0.077, i * 0.318, 1.48, 0.083, 0.033, 0.003)
      box(group, frame, i * 0.758, -0.077, 0, 0.595, 0.083, 0.033, 0.003).rotation.y = Math.PI / 2
    }
    box(group, frame, 0, -0.789, -0.283, 1.53, 0.053, 0.045, 0.003)
    return
  }
  for (const x of [-0.4, 0.4]) {
    box(group, iron, x, -0.047, 0, 0.372, 0.024, 0.372, 0.005)
    cylinder(group, iron, x, -0.394, 0, 0.054, 0.054, 0.677, 20)
    cylinder(group, iron, x, -0.717, 0, 0.067, 0.091, 0.032, 20)
    cylinder(group, iron, x, -0.732, 0, 0.246, 0.26, 0.016, 32)
    cylinder(group, chrome, x, -0.741, 0, 0.257, 0.258, 0.003, 32)
    cylinder(group, rubber, x, -0.745, 0, 0.253, 0.252, 0.009, 32)
  }
}

function deskObjects(materials) {
  const { iron, rubber, chrome, frame } = materials
  const stock = paint(0xebe8dc),
    green = paint(0x125d4c),
    graphite = paint(0x32343a, 0.37, 0.33)
  function print(group, image, w, h, x, y, z, glow = 0) {
    const m = paint(0xffffff, 0.51)
    m.map = image
    if (glow) {
      m.emissive.set(0xffffff)
      m.emissiveMap = image
      m.emissiveIntensity = glow
    }
    return put(group, new T.Mesh(new T.PlaneGeometry(w, h), m), x, y, z)
  }

  const laptop = new T.Group()
  box(laptop, rubber, 0, 0.002, 0, 0.309, 0.004, 0.19, 0.0015)
  box(laptop, graphite, 0, 0.009, 0, 0.332, 0.014, 0.216, 0.004)
  box(laptop, chrome, 0, 0.016, 0, 0.129, 0.0006, 0.073).position.z = 0.056
  box(laptop, graphite, 0, 0.0165, 0.056, 0.127, 0.0007, 0.071)
  const keyboard = canvas(768, 256, (c) => {
    c.fillStyle = '#1a1b21'
    c.fillRect(0, 0, 768, 256)
    for (let j = 0; j < 6; j++)
      for (let i = 0; i < 15; i++) {
        if (j === 5 && i > 4 && i < 10) continue
        const x = 4 + i * 51,
          y = 3 + j * 42,
          w = j === 5 && i === 4 ? 300 : 45
        c.fillStyle = '#43444a'
        c.fillRect(x, y, w, 38)
        c.fillStyle = '#24252b'
        c.fillRect(x, y + 1, w, 35)
        c.fillStyle = '#c8c8ce'
        c.fillRect(x + 18, y + 14, j === 5 ? 12 : 7, 7)
      }
  })
  print(laptop, keyboard, 0.304, 0.105, 0, 0.0165, -0.042).rotation.x = -Math.PI / 2
  // Raised, individually labelled keys. Each long key spans several columns.
  const rows = [
    'esc · · · · · · · · · · · · · ⏻',
    '` 1 2 3 4 5 6 7 8 9 0 - + delete',
    'tab Q W E R T Y U I O P [ ] |',
    'caps A S D F G H J K L : " return',
    'shift Z X C V B N M < > ? shift',
    'fn ctrl alt cmd _ cmd alt ◀ ▲ ▶',
  ]
  const labels = canvas(1024, 360, (c) => {
    c.fillStyle = '#17191d'
    c.fillRect(0, 0, 1024, 360)
    c.font = '18px sans-serif'
    c.textBaseline = 'middle'
    c.textAlign = 'center'
    rows.forEach((text, j) => {
      const keys = text.split(' '),
        remain = 15 - keys.length
      let cursor = 0
      for (const [i, key] of keys.entries()) {
        const wide =
          j === 5 ? key === '_' : j === 1 ? i === keys.length - 1 : i === 0 || i === keys.length - 1
        const units = wide ? 1 + remain * (j === 1 || j === 5 ? 1 : 0.5) : 1
        const center = (cursor + 0.5 * units) / 15
        c.fillStyle = '#303036'
        c.beginPath()
        c.roundRect((cursor / 15) * 1024 + 3, 60 * j + 3, (units / 15) * 1024 - 6, 54, 7)
        c.fill()
        c.fillStyle = '#e4e5e9'
        if (key !== '_') c.fillText(key, center * 1024, 60 * j + 30)
        box(
          laptop,
          iron,
          (center - 0.5) * 0.304,
          0.0173,
          -0.0945 + (j + 0.5) * 0.0175,
          (units * 0.304) / 15 - 0.0018,
          0.002,
          0.016,
          0.0008,
        )
        cursor += units
      }
    })
  })
  print(laptop, labels, 0.304, 0.105, 0, 0.01835, -0.042).rotation.x = -Math.PI / 2
  for (const sign of [-1, 1]) {
    for (const z of [-0.067, -0.048])
      box(laptop, rubber, 0.166 * sign, 0.01, z, 0.0009, 0.003, 0.011, 0.00035)
    cylinder(laptop, graphite, 0.103 * sign, 0.014, -0.102, 0.004, 0.004, 0.084, 14).rotation.z =
      Math.PI / 2
  }
  const lid = put(laptop, new T.Group(), 0, 0.015, -0.103)
  lid.rotation.x = -0.34
  box(lid, graphite, 0, 0.107, 0, 0.332, 0.218, 0.007, 0.003)
  box(lid, iron, 0, 0.106, 0.0036, 0.329, 0.213, 0.001)
  cylinder(lid, rubber, 0, 0.207, 0.0045, 0.002, 0.002, 0.001, 10).rotation.x = Math.PI / 2
  const editor = canvas(1024, 596, (c) => {
    c.fillStyle = '#161d26'
    c.fillRect(0, 0, 1024, 596)
    c.fillStyle = '#202a37'
    c.fillRect(0, 0, 1024, 32)
    c.fillRect(0, 36, 153, 539)
    c.fillStyle = '#395e76'
    c.fillRect(0, 577, 1024, 19)
    c.fillStyle = '#cad6e2'
    c.font = '13px monospace'
    c.fillText(
      '   File   Edit   View   Run   Terminal                                     analysis.py',
      5,
      19,
    )
    c.fillText('  EXPLORER', 8, 67)
    const lines = [
      'import numpy as np',
      'import matplotlib.pyplot as plt',
      '',
      'def wave(x, n):',
      '    phase = n * np.pi * x',
      '    return np.sin(phase)',
      '',
      'x = np.linspace(0, 1, 200)',
      'for n in range(1, 4):',
      '    plt.plot(x, wave(x, n))',
      '',
      'plt.grid(True)',
      'plt.show()',
    ]
    ;['▾ PHYSICS', '   analysis.py', '   plots.ipynb', '   notes.md'].forEach((l, i) =>
      c.fillText(l, 16, 104 + 22 * i),
    )
    lines.forEach((l, i) => {
      c.fillStyle = '#77859d'
      c.fillText(String(i + 1).padStart(2), 179, 69 + 22 * i)
      c.fillStyle = ['#a5bded', '#dba378', '#9fcfa8', '#e9d3bc'][i % 4]
      c.fillText(l, 218, 69 + 22 * i)
    })
    c.fillStyle = '#233341'
    c.fillRect(597, 78, 398, 267)
    c.strokeStyle = '#526274'
    for (let i = 0; i <= 6; i++) {
      c.beginPath()
      c.moveTo(626, 105 + i * 35)
      c.lineTo(962, 105 + i * 35)
      c.stroke()
      c.beginPath()
      c.moveTo(626 + i * 56, 105)
      c.lineTo(626 + i * 56, 315)
      c.stroke()
    }
    for (let n = 1; n < 4; n++) {
      c.beginPath()
      c.strokeStyle = ['', '#7fb9fb', '#58d7bb', '#ffbc57'][n]
      c.lineWidth = 4
      for (let i = 0; i <= 336; i++) c.lineTo(626 + i, 210 - 96 * Math.sin((n * Math.PI * i) / 336))
      c.stroke()
    }
    c.fillStyle = '#3c4757'
    c.fillRect(153, 415, 871, 2)
    c.fillStyle = '#dce8ef'
    c.fillText('PROBLEMS    OUTPUT    TERMINAL', 181, 444)
    c.fillText('> python analysis.py', 181, 486)
    c.fillText('> _', 181, 507)
  })
  print(lid, editor, 0.315, 0.184, 0, 0.105, 0.0043, 0.95)

  const coffee = new T.Group()
  cylinder(coffee, stock, 0, 0.065, 0, 0.044, 0.03, 0.13, 28)
  cylinder(coffee, stock, 0, 0.005, 0, 0.031, 0.031, 0.01)
  const sleeve = paint(0xe1c69e, 0.86)
  sleeve.map = canvas(1024, 222, (c) => {
    c.fillStyle = '#ddb587'
    c.fillRect(0, 0, 1024, 222)
    c.fillStyle = '#3d2c201a'
    for (let i = 0; i < 1024; i += 4) c.fillRect(i, 0, 1, 222)
    for (const x of [0, 512, 1024]) {
      c.beginPath()
      c.arc(x, 110, 79, 0, Math.PI * 2)
      c.fillStyle = '#044d3d'
      c.fill()
      c.beginPath()
      c.arc(x, 110, 72, 0, Math.PI * 2)
      c.strokeStyle = '#ffefe5'
      c.lineWidth = 2
      c.stroke()
      c.textAlign = 'center'
      c.fillStyle = '#ffffff'
      c.font = 'bold 49px Georgia,serif'
      c.fillText('UNT', x, 127)
    }
  })
  cylinder(coffee, sleeve, 0, 0.064, 0, 0.0416, 0.036, 0.052, 28)
  cylinder(coffee, iron, 0, 0.131, 0, 0.046, 0.047, 0.009, 32)
  cylinder(coffee, iron, 0, 0.138, 0, 0.041, 0.043, 0.009, 32)
  cylinder(coffee, rubber, 0, 0.1426, 0.035, 0.003, 0.003, 0.0009, 10).scale.x = 2

  const books = new T.Group()
  box(books, green, 0, 0.001, 0, 0.203, 0.002, 0.261, 0.0007)
  box(books, green, 0, 0.033, 0, 0.203, 0.002, 0.261, 0.0007)
  box(books, green, -0.1, 0.017, 0, 0.004, 0.034, 0.261, 0.0017)
  for (const [i, shade] of [0xf3bf43, 0xf67d74, 0x8cbcad].entries()) {
    box(books, paint(shade), 0.102, 0.019 + i * 0.004, -0.083 + i * 0.034, 0.022, 0.0006, 0.016)
  }
  box(books, stock, 0.002, 0.017, 0, 0.2, 0.029, 0.255)
  const cover = canvas(512, 660, (c) => {
    c.fillStyle = '#104d4c'
    c.fillRect(0, 0, 512, 660)
    c.fillStyle = '#f2f1d9'
    c.font = 'bold 76px Georgia,serif'
    c.fillText('Calculus', 46, 128)
    c.font = '19px sans-serif'
    c.fillText('EARLY TRANSCENDENTALS', 50, 176)
    for (let i = 0; i < 64; i++) {
      c.strokeStyle = i % 2 ? '#7cbca9' : '#c1c07c'
      c.beginPath()
      c.ellipse(306, 497, 105, 228, i * 0.02, 0.2, 6.26)
      c.stroke()
    }
  })
  print(books, cover, 0.2, 0.258, 0, 0.0341, 0).rotation.x = -Math.PI / 2
  const notebook = new T.Group()
  box(notebook, graphite, 0, 0.008, 0, 0.156, 0.016, 0.218, 0.003)
  box(notebook, stock, 0.002, 0.008, 0, 0.154, 0.012, 0.213)
  box(notebook, rubber, 0.063, 0.016, 0, 0.007, 0.002, 0.218)
  const pencil = new T.Group()
  cylinder(pencil, frame, 0, 0.094, 0, 0.0039, 0.0039, 0.157, 6)
  cylinder(pencil, chrome, 0, 0.175, 0, 0.004, 0.004, 0.012, 12)
  cylinder(pencil, stock, 0, 0.183, 0, 0.0037, 0.0037, 0.006, 12)
  cylinder(pencil, stock, 0, 0.009, 0, 0.0039, 0.0003, 0.015, 8)
  cylinder(pencil, iron, 0, 0.002, 0, 0.001, 0, 0.004, 6)
  pencil.rotation.z = Math.PI / 2

  function cord(parent, material, points, r, segments = 24, closed = false) {
    const curve = new T.CatmullRomCurve3(
      points.map((p) => new T.Vector3(...p)),
      closed,
    )
    return put(parent, new T.Mesh(new T.TubeGeometry(curve, segments, r, 7, closed), material))
  }
  function turned(parent, material, profile) {
    return put(
      parent,
      new T.Mesh(
        new T.LatheGeometry(
          profile.map((p) => new T.Vector2(...p)),
          32,
        ),
        material,
      ),
    )
  }

  // A double-wall flask with a turned stainless lip, wide cap and folding bail.
  const flask = new T.Group()
  const sage = paint(0x65867f, 0.42, 0.18)
  turned(flask, sage, [
    [0.001, 0.002],
    [0.037, 0.002],
    [0.042, 0.004],
    [0.044, 0.012],
    [0.044, 0.18],
    [0.043, 0.202],
    [0.041, 0.209],
    [0.034, 0.216],
    [0.032, 0.218],
    [0.031, 0.224],
  ])
  cylinder(flask, rubber, 0, 0.002, 0, 0.041, 0.039, 0.004, 32)
  cylinder(flask, chrome, 0, 0.223, 0, 0.032, 0.033, 0.009, 32)
  cylinder(flask, iron, 0, 0.24, 0, 0.033, 0.035, 0.026, 32)
  cylinder(flask, graphite, 0, 0.253, 0, 0.031, 0.033, 0.004, 32)
  for (let i = 0; i < 44; i++) {
    const a = (i * Math.PI) / 22
    cylinder(flask, iron, 0.0338 * Math.cos(a), 0.238, 0.0338 * Math.sin(a), 0.0006, 0.001, 0.018, 6)
  }
  cord(
    flask,
    graphite,
    [
      [-0.035, 0.239, 0],
      [-0.037, 0.261, 0],
      [-0.03, 0.279, 0],
      [0, 0.28, 0],
      [0.03, 0.279, 0],
      [0.037, 0.261, 0],
      [0.035, 0.239, 0],
    ],
    0.0055,
  )
  for (const sign of [-1, 1])
    cylinder(flask, chrome, 0.04 * sign, 0.239, 0, 0.004, 0.004, 0.002, 10).rotation.z = Math.PI / 2
  const badge = canvas(320, 320, (c) => {
    c.fillStyle = '#fbf6df'
    c.fillRect(0, 0, 320, 320)
    c.fillStyle = '#134a4e'
    c.beginPath()
    c.arc(160, 160, 143, 0, Math.PI * 2)
    c.fill()
    c.fillStyle = '#f8bb65'
    c.beginPath()
    c.arc(179, 105, 56, 0, Math.PI * 2)
    c.fill()
    c.fillStyle = '#fff7df'
    c.beginPath()
    for (const [x, y] of [
      [42, 187],
      [120, 99],
      [182, 172],
      [211, 140],
      [277, 187],
    ])
      c.lineTo(x, y)
    c.fill()
    c.font = 'bold 41px sans-serif'
    c.textAlign = 'center'
    c.fillText('TAMS', 160, 242)
  })
  print(flask, badge, 0.033, 0.033, 0, 0.136, 0.0443)
  // Slightly curved pages on a laid-open lab notebook.
  const pages = new T.Group()
  box(pages, green, 0, 0.003, 0, 0.354, 0.005, 0.237, 0.002)
  const sheet = canvas(1440, 960, (c) => {
    c.fillStyle = '#fffcec'
    c.fillRect(0, 0, 1440, 960)
    for (let page = 0; page < 2; page++) {
      const x = page * 720
      c.fillStyle = '#98b3c8'
      for (let i = 0; i < 27; i++) c.fillRect(x + 38, 94 + i * 32, 648, 1)
      c.fillStyle = '#243850'
      c.font = 'italic 35px Georgia,serif'
      c.fillText(page ? 'Harmonic motion' : 'Physics Lab  /  Waveforms', x + 69, 82)
      c.font = 'italic 23px Georgia,serif'
      const left = [
        'Standing waves in a string',
        'f = v / λ       T = 1 / f',
        'L = nλ / 2',
        'v = √(F / μ)',
        'fₙ = n / (2L) √(F / μ)',
        '',
        'L = 0.82 m,    F = 2.45 N',
        'μ = 1.25 × 10⁻³ kg/m',
        '',
        'n                  λ                  f',
        '1                1.640             27.0 Hz',
        '2                0.820             54.0 Hz',
        '3                0.547             81.0 Hz',
      ]
      const right = [
        'y = A sin (ωt + ϕ)',
        'v = Aω cos (ωt + ϕ)',
        'a = −ω² y',
        '',
        'ω = 2πf       k = 2π / λ',
        'E = ½ k x² + ½ m v²',
      ]
      ;(page ? right : left).forEach((line, k) => c.fillText(line, x + 65, 165 + 41 * k + 2 * Math.sin(k)))
      c.strokeStyle = '#1d4666'
      c.lineWidth = 2
      c.beginPath()
      c.moveTo(x + 61, 765)
      c.lineTo(x + 630, 765)
      c.stroke()
      for (let k = 1; k < 4; k++) {
        c.beginPath()
        for (let t = 0; t <= 520; t++)
          c.lineTo(x + 72 + t, 765 + (45 + k * 19) * Math.sin((t * k * Math.PI) / 260))
        c.stroke()
      }
    }
  })
  const paper = paint(0xffffff, 0.8)
  paper.map = sheet
  for (const sign of [-1, 1]) {
    for (let layer = 0; layer < 4; layer++) {
      const g = new T.PlaneGeometry(0.17, 0.23, 16, 4)
      const { position, uv } = g.attributes
      g.rotateX(-Math.PI / 2)
      for (let i = 0; i < position.count; i++) {
        const x = position.getX(i) + 0.085 * sign,
          t = Math.abs(x) / 0.17
        position.setXYZ(
          i,
          x,
          0.006 + 0.0013 * layer + 0.008 * Math.sin(t ** 0.4 * Math.PI) + 0.001 * t ** 4,
          position.getZ(i),
        )
        uv.setX(i, x / 0.34 + 0.5)
      }
      g.computeVertexNormals()
      put(pages, new T.Mesh(g, layer === 3 ? paper : stock))
    }
    box(pages, stock, 0.083 * sign, 0.007, 0, 0.165, 0.004, 0.228)
  }

  // Woven backpack formed from nested, slightly crushed oval panels. The
  // changing cross sections create soft shoulders and folds near the base.
  const backpack = new T.Group()
  const nylon = paint(0xa3563f, 0.81),
    seam = paint(0x522e2b, 0.67),
    leather = paint(0x382a26, 0.62)
  const weave = canvas(256, 256, (c) => {
    let seed = 381
    for (let y = 0; y < 256; y++)
      for (let x = 0; x < 256; x++) {
        seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
        const l = 156 + Math.floor((seed / 4294967296) * 57) + ((x + y) % 2 ? 26 : 0)
        c.fillStyle = 'rgb(' + l + ',' + l + ',' + l + ')'
        c.fillRect(x, y, 1, 1)
      }
  })
  weave.wrapS = weave.wrapT = T.RepeatWrapping
  weave.repeat.set(5, 3)
  nylon.bumpMap = weave
  nylon.bumpScale = 0.00074
  nylon.map = weave
  function pocket(depth, offset, width, height, base, phase) {
    const body = new T.Group()
    put(backpack, body, 0, base, offset)
    const pos = [],
      uv = [],
      ind = []
    function p(t, theta) {
      const sx = Math.sin(theta),
        sz = Math.cos(theta)
      const bulge = Math.pow(Math.max(0, 1 - Math.abs(2 * t - 1) ** (t > 0.5 ? 2.6 : 5)), 0.33)
      const crinkle =
        (0.04 * Math.sin(6 * theta + t * 8) +
          0.027 * Math.cos(11 * theta - t * 6) +
          0.04 * Math.sin(54 * t - 3 * theta) * Math.cos(3 * theta)) *
        (1 - t)
      const radial = bulge * (1 + crinkle)
      const flare = (u) => Math.sign(u) * Math.pow(Math.abs(u), 0.62)
      return [
        width * radial * flare(sx) * (1.04 - 0.13 * t) + 0.009 * Math.sin(t * 7 + phase),
        height * Math.max(t * 0.09, (t - 0.076) / 0.924),
        depth * radial * flare(sz) - 0.017 * t,
      ]
    }
    const n = 52,
      m = 34
    for (let j = 0; j <= m; j++)
      for (let i = 0; i <= n; i++) {
        const t = j / m,
          a = (i / n) * Math.PI * 2
        pos.push(...p(t, a))
        uv.push(i / n, t)
        if (i && j) {
          const k = j * (n + 1) + i
          ind.push(k - n - 2, k - n - 1, k, k - n - 2, k, k - 1)
        }
      }
    put(body, new T.Mesh(geometry(pos, uv, ind), nylon))
    const outline = []
    for (let j = 0; j <= 23; j++) outline.push(p(0.11 + j * 0.036, -1.44))
    for (let j = 0; j <= 15; j++) outline.push(p(0.963, -1.44 + (2.88 * j) / 15))
    for (let j = 23; j >= 0; j--) outline.push(p(0.11 + j * 0.036, 1.44))
    cord(body, seam, outline, 0.005, 65)
    cord(
      body,
      graphite,
      outline.map(([x, y, z]) => [x * 1.026, y * 1.008, z]),
      0.0016,
      65,
    )
    const [x, y, z] = p(0.78, -1.44)
    const pull = put(body, new T.Group(), x - 0.005, y, z)
    box(pull, chrome, 0, 0, 0, 0.006, 0.014, 0.008, 0.002)
    box(pull, leather, -0.002, -0.025, 0, 0.006, 0.04, 0.013, 0.002).rotation.x = -0.19
  }
  pocket(0.093, 0, 0.164, 0.431, 0, 0)
  pocket(0.048, 0.085, 0.146, 0.31, 0.025, 1)
  pocket(0.035, 0.123, 0.136, 0.172, 0.04, 2)
  cord(
    backpack,
    seam,
    [
      [-0.054, 0.388, -0.027],
      [-0.04, 0.442, -0.017],
      [0, 0.465, -0.015],
      [0.038, 0.448, -0.024],
      [0.046, 0.384, -0.03],
    ],
    0.01,
  )
  cord(
    backpack,
    seam,
    [
      [-0.119, 0.143, 0.134],
      [-0.066, 0.144, 0.151],
      [0.018, 0.14, 0.155],
      [0.09, 0.141, 0.142],
      [0.119, 0.14, 0.123],
    ],
    0.004,
  )
  box(backpack, leather, 0, 0.258, 0.117, 0.05, 0.046, 0.007, 0.003).rotation.z = 0.78
  for (const sign of [-1, 1]) {
    box(backpack, seam, 0.006 * sign, 0.258, 0.121, 0.003, 0.018, 0.002)
    const strap = cord(
      backpack,
      seam,
      [
        [sign * 0.071, 0.383, -0.044],
        [sign * 0.108, 0.351, -0.124],
        [sign * 0.161, 0.154, -0.127],
        [sign * 0.165, 0.046, -0.086],
        [sign * 0.124, 0.022, -0.015],
      ],
      0.017,
    )
    const geom = strap.geometry
    // Flatten the tubing along the strap's narrow dimension.
    const verts = geom.attributes.position
    for (let j = 0; j <= 24; j++) {
      const z = geom.parameters.path.getPointAt(j / 24).z
      for (let i = 0; i <= 7; i++) {
        const k = j * 8 + i
        verts.setZ(k, z + (verts.getZ(k) - z) * 0.32)
      }
    }
    geom.computeVertexNormals()
    box(backpack, iron, 0.16 * sign, 0.116, -0.125, 0.04, 0.022, 0.016, 0.003)
  }

  // Fold-flat headphones, including the telescoping band, swivel pins,
  // rubber earpads, turned caps, and a loose braided lead running to the laptop.
  const phones = new T.Group()
  for (const sign of [-1, 1]) {
    const ear = put(phones, new T.Group(), sign * 0.057, 0, 0.038)
    ear.rotation.y = -sign * 0.19
    const pad = put(ear, new T.Mesh(new T.TorusGeometry(0.034, 0.012, 12, 40), rubber), 0, 0.012, 0)
    pad.rotation.x = -Math.PI / 2
    pad.scale.y = 1.19
    cylinder(ear, iron, 0, 0.022, 0, 0.045, 0.044, 0.006, 40).scale.z = 1.14
    cylinder(ear, chrome, 0, 0.025, 0, 0.044, 0.044, 0.0015, 40).scale.z = 1.14
    cylinder(ear, graphite, 0, 0.034, 0, 0.039, 0.044, 0.017, 40).scale.z = 1.14
    cylinder(ear, iron, 0, 0.043, 0, 0.034, 0.037, 0.004, 40).scale.z = 1.14
    cylinder(ear, graphite, 0, 0.045, 0, 0.026, 0.026, 0.0015, 40)
    cylinder(ear, chrome, sign * 0.044, 0.029, 0, 0.007, 0.007, 0.009, 16).rotation.z = Math.PI / 2
    cord(
      phones,
      graphite,
      [
        [sign * 0.103, 0.029, 0.038],
        [sign * 0.107, 0.031, 0.011],
        [sign * 0.104, 0.03, -0.024],
        [sign * 0.098, 0.028, -0.042],
      ],
      0.005,
    )
    const rail = box(phones, chrome, sign * 0.099, 0.029, -0.041, 0.006, 0.019, 0.031, 0.001)
    rail.rotation.y = 0.28 * sign
  }
  const arch = []
  for (let j = 0; j <= 24; j++) {
    const a = (j * Math.PI) / 24
    arch.push([0.095 * Math.cos(a), 0.028, -0.05 - 0.084 * Math.sin(a)])
  }
  const band = cord(phones, rubber, arch, 0.009, 44)
  band.scale.y = 1.68
  band.position.y = -0.019
  cord(
    phones,
    graphite,
    arch.map(([x, y, z]) => [x * 1.078, y, z - 0.007]),
    0.005,
    44,
  )
  cord(
    phones,
    rubber,
    [
      [0.096, 0.026, 0.065],
      [0.123, 0.021, 0.09],
      [0.172, 0.003, 0.118],
      [0.219, 0.002, 0.07],
      [0.195, 0.002, -0.021],
      [0.183, 0.002, -0.091],
      [0.21, 0.002, -0.11],
      [0.263, 0.003, -0.05],
      [0.286, 0.003, -0.035],
      [0.328, 0.004, -0.04],
      [0.351, 0.01, -0.04],
    ],
    0.0018,
    72,
  )
  cylinder(phones, iron, 0.357, 0.01, -0.04, 0.004, 0.004, 0.022, 12).rotation.z = Math.PI / 2

  const mobile = new T.Group()
  const blue = paint(0x476277, 0.33, 0.29)
  box(mobile, blue, 0, 0.005, 0, 0.078, 0.01, 0.157, 0.0049)
  box(mobile, graphite, -0.018, 0.011, -0.055, 0.033, 0.004, 0.036, 0.0019)
  for (const [x, z] of [
    [-0.026, -0.063],
    [-0.026, -0.047],
    [-0.011, -0.055],
  ]) {
    cylinder(mobile, chrome, x, 0.014, z, 0.007, 0.007, 0.003, 18)
    cylinder(mobile, iron, x, 0.0159, z, 0.006, 0.006, 0.001, 18)
    cylinder(mobile, blue, x, 0.0166, z, 0.0028, 0.0028, 0.0006, 14)
  }
  cylinder(mobile, stock, -0.011, 0.014, -0.068, 0.003, 0.003, 0.001)
  box(mobile, chrome, 0.039, 0.005, -0.032, 0.001, 0.003, 0.018)
  return { laptop, coffee, books, notebook, pencil, pages, flask, backpack, phones, mobile }
}

export function tables(scene, block) {
  const materials = {
    maple: wood(0xeeba80, 1.12, 1.12).clone(),
    frame: wood(0xdf9e5b, 1.12, 1.12).clone(),
    walnut: wood(0x7c5640, 0.96, 1.08).clone(),
    iron: paint(0x252526, 0.37, 0.37),
    chrome: paint(0xc2bdb3, 0.26, 0.77),
    rubber: paint(0x171714, 0.82),
  }
  // Tiny scratches and worn clear coat break up window highlights.
  const scuffs = canvas(1024, 1024, (c) => {
    let seed = 7384
    const rand = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
    c.fillStyle = '#bbbbbb'
    c.fillRect(0, 0, 1024, 1024)
    for (let i = 0; i < 5600; i++) {
      const x = rand() * 1024,
        y = rand() * 1024
      c.strokeStyle = rand() > 0.5 ? '#fff4' : '#4321'
      c.lineWidth = 0.3 + rand() * 1.5
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(x + (rand() - 0.5) * 64, y + (rand() - 0.5) * 28)
      c.stroke()
    }
    for (let i = 0; i < 13; i++) {
      c.strokeStyle = '#fff3'
      c.lineWidth = 1 + rand() * 3
      c.beginPath()
      c.arc(rand() * 1024, rand() * 1024, 31 + rand() * 15, rand() * 3, 4 + rand() * 2)
      c.stroke()
    }
  })
  scuffs.wrapS = scuffs.wrapT = T.RepeatWrapping
  scuffs.colorSpace = T.NoColorSpace
  for (const m of [materials.maple, materials.frame, materials.walnut]) {
    m.roughnessMap = scuffs
    m.roughness = m === materials.walnut ? 0.395 : 0.435
    m.bumpScale = 0.00027
  }
  const low = chair(materials),
    high = chair(materials, 0.3),
    props = deskObjects(materials)
  const layouts = [
    // x, floor y, z, yaw, per-chair distance from desktop center and splay
    [-5.052, 0, -5.49, Math.PI / 2, [0.51, -0.05, 0.55, 0.03, 0.5, 0.06, 0.61, -0.2]],
    [-5.06, 0, -1.83, Math.PI / 2, [0.56, 0.05, 0.49, -0.08, 0.63, 0.38, 0.47, -0.03]],
    [-5.07, 0, 1.83, Math.PI / 2, [0.51, -0.09, 0.54, 0.05, 0.66, 0.22, 0.5, 0.02]],
    [-5.06, 0, 5.49, Math.PI / 2, [0.52, 0.14, 0.53, 0.01, 0.465, -0.09, 0.65, -0.37]],
    [9, 0.46, -5, -Math.PI / 2, [0.49, -0.05, 0.58, 0.13, 0.54, -0.01, 0.53, 0.04]],
    [9, 0.46, 5, -Math.PI / 2, [0.62, -0.18, 0.53, 0.05, 0.52, -0.1, 0.5, 0.04]],
    [-2.69, 0, -10.46, 0, [0.5, 0.02, 0.61, -0.15]],
  ]
  layouts.forEach(([x, y, z, yaw, locations], id) => {
    const tall = yaw === 0
    const setting = put(scene, new T.Group(), x, y, z)
    setting.rotation.y = yaw
    const desk = put(setting, new T.Group(), 0, tall ? 1.05 : 0.75)
    studyTable(desk, materials, tall)
    block(x, z, tall ? 1.68 : 0.8, tall ? 0.8 : 1.68)
    for (let i = 0; i < locations.length; i += 2) {
      const side = i >= 4 || tall ? 1 : -1
      const sx = (i % 4 ? 1 : -1) * (0.397 + 0.021 * Math.sin(i + id))
      const sz = side * locations[i]
      const a = locations[i + 1] + (side > 0 ? 0 : Math.PI)
      put(setting, (tall ? high : low).clone(), sx, 0, sz).rotation.y = a
      const back = new T.Vector3(sx + 0.05 * Math.sin(a), 0, sz + 0.05 * Math.cos(a))
      setting.localToWorld(back)
      block(back.x, back.z, 0.49, 0.49)
    }
    const place = (obj, x, z, a = 0, h = 0) => {
      const p = put(desk, props[obj].clone(), x, h, z)
      p.rotation.y = a
      return p
    }
    if (id === 0) {
      place('laptop', 0.355, 0.124, 0)
      place('phones', -0.174, 0.097)
      place('mobile', 0.605, 0.249, 0.18)
      place('coffee', 0.615, 0.073, 0.46)
      place('notebook', -0.509, 0.159, -0.14)
      place('pencil', -0.431, 0.17, -0.48, 0.021)
    }
    if (id === 1) {
      place('backpack', 0.535, -0.052, 0.49)
      place('flask', 0.209, 0.095, -0.41)
      place('pages', -0.309, 0.186, -0.13)
      place('pencil', 0.112, 0.12, 1.08, 0.004)
    }
    if (id === 3) {
      place('flask', -0.571, -0.075, -1.69)
      place('laptop', -0.188, -0.182, 2.97)
      place('mobile', 0.067, -0.258, 2.84)
    }
    if (id === 4) {
      place('pages', 0.219, 0.167, 0.33)
      place('pencil', 0.502, 0.237, -0.91, 0.004)
    }
    if (id === 2) {
      place('books', -0.335, 0.098, 0.16)
      place('notebook', -0.589, 0.126, -0.21)
      place('pencil', -0.028, 0.19, 0.59, 0.004)
    }
    if (id === 5) place('coffee', -0.542, -0.17, -0.15)
    if (tall) {
      place('books', 0.46, 0.072, -0.29)
      place('notebook', 0.477, 0.076, 0.059, 0.0345)
      place('coffee', -0.34, 0.178, -0.5)
    }
  })
}
