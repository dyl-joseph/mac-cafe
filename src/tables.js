import { footprint } from './contact.js'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { wood, canvas } from './kit.js'
import { floorHeight } from './floor.js'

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
  const rows = []
  const slots = [0.632, 0.698, 0.764]
  function quarter(y, r, side, steps) {
    for (let i = 0; i <= steps; i++) {
      const angle = ((side < 0 ? i - steps : i) * Math.PI) / (2 * steps)
      rows.push(y + r * Math.sin(angle))
    }
  }
  if (back) {
    quarter(0.576, 0.045, -1, 6)
    for (const slot of slots) {
      quarter(slot - 0.003, 0.015, -1, 5)
      quarter(slot + 0.003, 0.015, 1, 5)
    }
    quarter(0.801, 0.048, 1, 6)
  } else {
    quarter(-0.146, 0.073, -1, 6)
    rows.push(-0.11, -0.04, 0.03, 0.1)
    quarter(0.135, 0.083, 1, 6)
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
        const key = Math.min(a, b) * (rows.length * colCount) + Math.max(a, b)
        if (!boundary.delete(key)) boundary.set(key, [a, b])
      }
    }
  }
  // Bow each skin across the grain. The front lip of the seat curves down.
  function bend(u, v) {
    return back
      ? new T.Vector3(u, v - 0.018 * (u / 0.212) ** 2, 0.24 + 0.19 * (v - 0.465) - 0.04 * (u / 0.18) ** 2)
      : new T.Vector3(
          u,
          0.429 +
            0.011 * (u / 0.201) ** 2 +
            0.012 * (v / 0.19) ** 2 -
            0.029 * (Math.max(v - 0.16, 0) / 0.06) ** 2,
          -v - 0.007,
        )
  }
  const position = [],
    normal = [],
    uv = [],
    index = []
  function vertex(key, w, edge = null) {
    const [u, v] = points[key]
    const point = bend(u, v)
    const du = bend(u + 0.0001, v).sub(point),
      dv = bend(u, v + 0.0001).sub(point)
    const n = new T.Vector3().crossVectors(du, dv).normalize()
    point.addScaledVector(n, w)
    if (edge) {
      const tangent = dv.multiplyScalar(edge.x).addScaledVector(du, -edge.y)
      n.crossVectors(tangent, n).normalize()
      point.addScaledVector(n, 0.003)
      uv.push(0.51 + u + edge.x * (0.003 + w * 0.5), 0.1 + v + edge.y * (0.003 + w * 0.5))
    } else {
      n.multiplyScalar(Math.sign(w))
      uv.push(0.51 + u, 0.1 + v)
    }
    normal.push(...n.toArray())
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
    sides[i] = [front[i], vertex(i, -0.004, direction), vertex(i, 0.004, direction), rear[i]]
  }
  for (const [a, b] of boundary.values()) {
    const p = sides[a],
      q = sides[b]
    for (let k = 0; k < 3; k++) index.push(p[k], q[k], q[k + 1], p[k], q[k + 1], p[k + 1])
  }
  return geometry(position, uv, index, normal)
}

const rake = Math.atan(0.19)
const rearRail = (y, offset = 0) => 0.172 + (0.05 + offset) / Math.cos(rake) + 0.19 * (y - 0.465)

function sideRail(lift) {
  const position = [],
    uv = [],
    index = [],
    normal = []
  const profile = []
  const corners = [
    [0.012, 0.014],
    [-0.012, 0.014],
    [-0.012, -0.014],
    [0.012, -0.014],
  ]
  for (const [q, [x, d]] of corners.entries()) {
    for (let i = 0; i <= 2; i++) {
      const theta = ((2 * q + i) * Math.PI) / 4
      const nx = Math.cos(theta),
        nd = Math.sin(theta)
      profile.push([x + 0.003 * nx, d + 0.003 * nd, nx, nd])
    }
  }
  profile.push(profile[0])
  let s = 0,
    prev
  function ring(y, z, angle, cap = 0) {
    if (prev) s += Math.hypot(y - prev.y, z - prev.z)
    const sn = Math.sin(angle),
      cs = Math.cos(angle)
    const start = position.length / 3
    let edge = 0.56
    for (const [i, [x, d, nx, nd]] of profile.entries()) {
      const u = cap ? x - nx * 0.0016 : x
      const w = cap ? d - nd * 0.0016 : d
      position.push(u, y + w * sn, z - w * cs)
      if (cap) normal.push(0, cap * cs, cap * sn)
      else normal.push(nx, nd * sn, -nd * cs)
      if (i) edge += Math.hypot(x - profile[i - 1][0], d - profile[i - 1][1])
      uv.push(s, edge)
      if (prev && i) {
        const a = prev.start + i - 1,
          b = start + i - 1
        index.push(a, a + 1, b + 1, a, b + 1, b)
      }
    }
    if (cap) {
      const center = position.length / 3
      position.push(0, y, z)
      normal.push(0, cap * cs, cap * sn)
      uv.push(s + cap * 0.014, (0.56 + edge) / 2)
      for (let i = start; i < center - 1; i++) {
        if (cap > 0) index.push(center, i, i + 1)
        else index.push(center, i + 1, i)
      }
    }
    prev = { y, z, start }
  }
  ring(0.008 - lift, -0.215, 0.12, -1)
  ring(0.0096 - lift, -0.215 + 0.0016 * Math.tan(0.12), 0.12)
  for (let j = 0; j <= 6; j++) {
    const t = 0.12 + ((Math.PI / 2 - 0.12) * j) / 6
    ring(0.365 + 0.05 * Math.sin(t), -0.12 - 0.05 * Math.cos(t), t)
  }
  for (let j = 0; j <= 6; j++) {
    const t = Math.PI / 2 + ((rake - Math.PI / 2) * j) / 6
    ring(0.465 - 0.05 * Math.sin(t), 0.172 + 0.05 * Math.cos(t), t)
  }
  ring(0.8074, rearRail(0.8074), rake)
  ring(0.809, rearRail(0.809), rake, 1)
  return geometry(position, uv, index, normal)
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
      const fastener = put(upper, new T.Group(), 0.18 * sign, y, rearRail(y, 0.017))
      fastener.rotation.x = Math.PI / 2 + rake
      cylinder(fastener, iron, 0, 0, 0, 0.0065, 0.0078, 0.0018, 14)
      cylinder(fastener, chrome, 0, 0.001, 0, 0.0048, 0.0063, 0.0019, 14)
      cylinder(fastener, iron, 0, 0.002, 0, 0.0022, 0.0024, 0.0006, 6)
    }
    put(upper, new T.Mesh(rail, frame), 0.18 * sign)
    box(upper, frame, 0.18 * sign, 0.207 - lift / 2, 0.191, 0.407 + lift, 0.036, 0.03, 0.003).rotation.set(
      -0.13,
      0,
      Math.PI / 2,
    )
    for (const z of [-0.215, 0.217 + lift * 0.065]) {
      cylinder(chair, chrome, 0.18 * sign, 0.007, z, 0.013, 0.011, 0.01, 14)
      footprint(chair, 0.18 * sign, 0, z, 0.024)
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
        const edge = cap ? -h : h - profile[0][0]
        uv.push(x + 0.5 + nx * edge, z + 0.5 + nz * edge)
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
        const center = pos.length / 3
        pt(0, 0, 0, 0)
        for (let j = 0; j < count; j++) indices.push(center, base + j, base + ((j + 1) % count))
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
      [-0.004, 0.003, 0.6],
    ],
    false,
  )
  surface(
    tall ? maple : walnut,
    [
      [-0.004, 0.003, 0.6],
      [-0.001, 0.0048, 0.78],
      [0, 0.006, 1],
    ],
    true,
  )
  if (tall) {
    for (const i of [-1, 1]) {
      for (const j of [-1, 1]) {
        box(group, maple, i * 0.763, -0.54, j * 0.326, 1.007, 0.06, 0.064, 0.003).rotation.z = Math.PI / 2
        footprint(group, i * 0.763, -1.05, j * 0.326, 0.044)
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
    footprint(group, x, -0.75, 0, 0.504)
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
  const shaft = put(pencil, new T.Group())
  cylinder(shaft, frame, 0, 0.094, 0, 0.0039, 0.0039, 0.157, 6)
  cylinder(shaft, chrome, 0, 0.175, 0, 0.004, 0.004, 0.012, 12)
  cylinder(shaft, stock, 0, 0.183, 0, 0.0037, 0.0037, 0.006, 12)
  cylinder(shaft, stock, 0, 0.009, 0, 0.0039, 0.0003, 0.015, 8)
  cylinder(shaft, iron, 0, 0.002, 0, 0.001, 0, 0.004, 6)
  shaft.rotation.z = Math.PI / 2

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
          56,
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
  const sticker = paint(0xffffff, 0.51)
  sticker.map = badge
  const wrap = new T.CylinderGeometry(0.04418, 0.04418, 0.033, 16, 1, true, -0.375, 0.75)
  put(flask, new T.Mesh(wrap, sticker), 0, 0.136, 0)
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

  const backpack = new T.Group()
  const nylon = paint(0xaf5b40, 0.82),
    webbing = paint(0x713931, 0.79),
    zip = paint(0xf7e5d6, 0.59, 0.08),
    leather = paint(0xb7794a, 0.59)
  nylon.userData.finish = webbing.userData.finish = 'fabric'
  zip.userData.keepDetail = true
  nylon.map = canvas(256, 256, (c) => {
    let seed = 381
    const pixels = c.createImageData(256, 256)
    for (let i = 0; i < 256 * 256; i++) {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
      const x = i % 256,
        y = i >> 8
      const thread = (x + y) % 4 < 2 ? 11 : -11
      const grid = x % 32 < 2 || y % 32 < 2 ? -12 : 0
      pixels.data.fill(186 + (seed >>> 27) + thread + grid, i * 4, i * 4 + 3)
      pixels.data[i * 4 + 3] = 255
    }
    c.putImageData(pixels, 0, 0)
  })
  nylon.bumpMap = nylon.map
  nylon.bumpScale = 0.00038
  webbing.map = canvas(128, 128, (c) => {
    c.fillStyle = '#d6d3cd'
    c.fillRect(0, 0, 128, 128)
    for (let y = 0; y < 128; y += 4) {
      c.fillStyle = '#3820194f'
      c.fillRect(0, y, 128, 1)
    }
    for (const x of [0, 116]) {
      c.fillStyle = '#88817e'
      c.fillRect(x, 0, 12, 128)
      c.fillStyle = '#ffdfae'
      for (let y = 0; y < 128; y += 16) c.fillRect(x ? 112 : 14, y, 2, 9)
    }
  })
  zip.map = canvas(64, 128, (c) => {
    c.fillStyle = '#824636'
    c.fillRect(0, 0, 64, 128)
    c.fillStyle = '#281e1d'
    c.fillRect(20, 0, 24, 128)
    for (let y = 0; y < 128; y += 8) {
      c.fillStyle = '#73605a'
      c.fillRect(23, y, 10, 5)
      c.fillRect(31, y + 4, 10, 4)
    }
    c.fillStyle = '#d7a17b'
    for (let y = 0; y < 128; y += 16) {
      c.fillRect(7, y, 2, 9)
      c.fillRect(55, y, 2, 9)
    }
  })
  for (const m of [nylon, webbing, zip]) m.map.wrapS = m.map.wrapT = T.RepeatWrapping
  leather.map = canvas(128, 128, (c) => {
    c.fillStyle = '#efdec6'
    c.fillRect(0, 0, 128, 128)
    c.strokeStyle = '#65442d'
    c.lineWidth = 3
    c.setLineDash([6, 4])
    c.strokeRect(8, 8, 112, 112)
    c.translate(64, 64)
    c.rotate(Math.PI / 4)
    for (const x of [-16, 16]) {
      c.fillStyle = '#fff5d2'
      c.fillRect(x - 5, -26, 11, 55)
      c.fillStyle = '#1f1411'
      c.fillRect(x - 5, -26, 10, 52)
    }
  })
  const V = (x, y, z) => new T.Vector3(x, y, z)
  function cloth(m, rows, cols, sample, cap = false) {
    const points = [],
      uv = [],
      indices = []
    for (let j = 0; j <= rows; j++) {
      for (let i = 0; i <= cols; i++) {
        const [p, u, v] = sample(j, i)
        const k = points.length / 3
        points.push(p.x, p.y, p.z)
        uv.push(u, v)
        if (i && j) {
          const a = k - cols - 2
          indices.push(a, k - 1, k, a, k, a + 1)
        }
      }
    }
    if (cap) {
      for (const start of [0, rows * (cols + 1)]) {
        const centre = points.length / 3
        const j = start ? rows : 0
        const q = sample(j, 0)[0].lerp(sample(j, cols / 2)[0], 0.5)
        points.push(q.x, q.y, q.z)
        uv.push(uv[(start + cols / 2) * 2], uv[start * 2 + 1])
        for (let i = start; i < start + cols; i++) {
          if (start) indices.push(centre, i + 1, i)
          else indices.push(centre, i, i + 1)
        }
      }
    }
    return put(backpack, new T.Mesh(geometry(points, uv, indices), m))
  }

  const tape = [
    [-1, -0.0004],
    [-0.55, 0.0013],
    [-0.28, 0.001],
    [0, 0.0019],
    [0.28, 0.001],
    [0.55, 0.0013],
    [1, -0.0004],
  ]
  function pullTab(pull, tilt) {
    box(pull, chrome, 0, 0, 0, 0.006, 0.014, 0.009, 0.002)
    const loop = put(
      pull,
      new T.Mesh(new T.TorusGeometry(0.004, 0.0012, 5, 14), chrome),
      -0.004,
      -0.008,
      0,
    )
    loop.rotation.y = Math.PI / 2
    const tag = box(pull, webbing, -0.002, -0.025, 0, 0.003, 0.03, 0.008, 0.001)
    tag.rotation.x = tilt
    tag.rotation.z = 0.13
  }

  function pocket(depth, offset, width, height, base, phase) {
    const { sin, cos, PI } = Math
    const n = 72
    const halfTape = 0.008 / depth
    const track = 0.16
    function shell(i, radius, t, lift = 0) {
      const a = (2 * PI * i) / n,
        c = cos(a),
        s = sin(a)
      const x = s * (1 + 0.35 * c * c) * (1 - 0.085 * c)
      const y = c * (1 + (c > 0 ? 0.12 : 0.4) * s * s)
      const slack = radius * radius * (1 - 0.45 * c)
      const folds = slack * (0.00195 * sin(7 * a + 3 * t + phase) + 0.00084 * cos(13 * a - 5 * t))
      const h = height * (0.485 + 0.515 * y * radius)
      const crease = 0.0023 * sin(76 * h + 3 * t + phase) * slack * s * s
      return V(
        x * (width * radius * (phase ? 1 + 0.25 * Math.min(0, t) : 1) + lift + folds + crease) +
          0.004 * sin(h * 14 + phase),
        base + Math.max(0, h + y * (lift + folds)),
        offset +
          depth * t -
          0.057 * h +
          t * (0.4 * radius * folds + 0.0025 * slack * sin(75 * h + 32 * width * s * radius)),
      )
    }
    const face = [
      [0.99, 0.49],
      [0.965, 0.67],
      [0.92, 0.8],
      [0.85, 0.9],
      [0.76, 0.95],
      [0.65, 0.977],
      [0.54, 0.989],
      [0.42, 0.995],
      [0.29, 0.998],
      [0.15, 1],
      [0.012, 1],
    ]
    const profile = [
      ...face
        .slice()
        .reverse()
        .map(([r, z]) => [r, -z]),
      [1, -0.26],
      [1, track - halfTape],
      [1, track],
      [1, track + halfTape],
      ...face,
    ]
    const body = cloth(
      nylon,
      profile.length - 1,
      n,
      (j, i) => {
        const [r, t] = profile[j]
        return [shell(i - n / 2, r, t), (i / n) * 5, (j / profile.length) * 3]
      },
      true,
    )
    const reach = 25
    const distance = [0]
    for (let i = -reach; i < reach; i++) {
      distance.push(distance.at(-1) + shell(i, 1, track).distanceTo(shell(i + 1, 1, track)))
    }
    cloth(zip, tape.length - 1, 2 * reach, (j, i) => {
      const [u, lift] = tape[j]
      const p = shell(i - reach, 1, track + halfTape * u, lift)
      return [p, 0.5 + u * 0.5, distance[i] / 0.034]
    })
    for (const i of phase ? [-10 - phase] : [-12, -9]) {
      const top = shell(i, 1, track, 0.004)
      const end = shell(i - 2, 1, track, 0.007)
      const pull = put(backpack, new T.Group(), top.x, top.y, top.z)
      pull.rotation.z = Math.atan2(end.x - top.x, top.y - end.y)
      pullTab(pull, 0.57 + 0.047 * i)
    }
    return body
  }
  pocket(0.09, 0, 0.161, 0.428, 0, 0)
  pocket(0.052, 0.078, 0.145, 0.313, 0.009, 1)
  const front = pocket(0.034, 0.122, 0.133, 0.178, 0.017, 2)
  const patch = box(backpack, leather, -0.004, 0.251, 0.116, 0.053, 0.053, 0.004, 0.0013)
  patch.rotation.set(-0.088, 0, 0.77)

  const ray = new T.Raycaster(V(0, 0, 0.2), V(0, 0, -1))
  function frontPoint(t, u) {
    ray.ray.origin.set(0.102 * t, 0.121 + 0.006 * t * t + 0.003 * t + 0.006 * u, 0.2)
    return ray.intersectObject(front, false)[0].point
  }
  cloth(zip, 28, tape.length - 1, (j, i) => {
    const [u, lift] = tape[i]
    const p = frontPoint(j / 14 - 1, u)
    p.z += lift
    return [p, 0.5 + 0.5 * u, j / 4]
  })
  const latch = frontPoint(0.64, 0)
  const pull = put(backpack, new T.Group(), latch.x, latch.y, latch.z + 0.004)
  pull.rotation.y = Math.PI / 2
  pullTab(pull, 0.21)

  function belt(width, thickness, axis, points) {
    const path = new T.CatmullRomCurve3(points.map((p) => V(...p)))
    const repeats = path.getLength() / 0.032
    const flat = (q) => Math.sign(q) * Math.abs(q) ** 0.45
    cloth(webbing, 28, 12, (j, i) => {
      const t = j / 28,
        a = (Math.PI * 2 * i) / 12
      const tangent = path.getTangentAt(t)
      const up = tangent.clone().cross(axis).normalize()
      const across = up.clone().cross(tangent)
      const x = flat(Math.cos(a))
      const p = path.getPointAt(t)
      const taper = width > 0.03 ? 1 - 0.42 * T.MathUtils.smoothstep(t, 0.79, 1) : 1
      p.addScaledVector(across, x * width * 0.5 * taper)
      p.addScaledVector(up, -flat(Math.sin(a)) * thickness * 0.5 * taper)
      return [p, 0.5 + 0.5 * x, t * repeats]
    })
  }
  belt(0.022, 0.004, V(0, 0, 1), [
    [-0.06, 0.396, -0.046],
    [-0.045, 0.451, -0.048],
    [-0.012, 0.462, -0.042],
    [0.031, 0.454, -0.04],
    [0.048, 0.401, -0.043],
  ])
  for (const s of [-1, 1]) {
    const back = -0.143 + 0.012 * s
    belt(0.046, 0.011, V(1, 0, 0), [
      [s * 0.065, 0.376, -0.062],
      [s * 0.092, 0.354, back + 0.02],
      [s * 0.128, 0.25, back - 0.009],
      [s * 0.154, 0.119, back],
    ])
    belt(0.024, 0.003, V(1, 0, 0), [
      [s * 0.154, 0.13, back],
      [s * 0.165, 0.052, back + 0.022],
      [s * 0.16, 0.028, -0.081],
      [s * 0.109, 0.038, -0.025],
    ])
    const slider = put(backpack, new T.Group(), s * 0.154, 0.119, back)
    slider.rotation.x = -0.14
    for (const side of [-1, 1]) {
      box(slider, iron, side * 0.016, 0, 0, 0.005, 0.025, 0.009, 0.002)
      box(slider, iron, 0, side * 0.01, 0, 0.033, 0.005, 0.009, 0.002)
    }
    box(slider, iron, 0, 0, 0.003, 0.033, 0.004, 0.005, 0.001)
  }

  // Fold-flat headphones, including the telescoping band, swivel pins,
  // rubber earpads, turned caps, and a loose braided lead running to the laptop.
  const headphones = new T.Group()
  for (const sign of [-1, 1]) {
    const ear = put(headphones, new T.Group(), sign * 0.057, 0, 0.038)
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
      headphones,
      graphite,
      [
        [sign * 0.103, 0.029, 0.038],
        [sign * 0.107, 0.031, 0.011],
        [sign * 0.104, 0.03, -0.024],
        [sign * 0.098, 0.028, -0.042],
      ],
      0.005,
    )
    const rail = box(headphones, chrome, sign * 0.099, 0.029, -0.041, 0.006, 0.019, 0.031, 0.001)
    rail.rotation.y = 0.28 * sign
  }
  const arch = []
  for (let j = 0; j <= 24; j++) {
    const a = (j * Math.PI) / 24
    arch.push([0.095 * Math.cos(a), 0.028, -0.05 - 0.084 * Math.sin(a)])
  }
  const band = cord(headphones, rubber, arch, 0.009, 44)
  band.scale.y = 1.68
  band.position.y = -0.019
  cord(
    headphones,
    graphite,
    arch.map(([x, y, z]) => [x * 1.078, y, z - 0.007]),
    0.005,
    44,
  )
  cord(
    headphones,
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
  cylinder(headphones, iron, 0.357, 0.01, -0.04, 0.004, 0.004, 0.022, 12).rotation.z = Math.PI / 2

  footprint(laptop, 0, 0, 0, 0.327, 0.21, 0.006)
  footprint(coffee, 0, 0, 0, 0.062)
  footprint(books, 0, 0, 0, 0.203, 0.261, 0.002)
  footprint(pages, 0, 0, 0, 0.354, 0.237, 0.002)
  footprint(flask, 0, 0, 0, 0.078)
  footprint(backpack, 0, 0, 0.017, 0.254, 0.208, 0.071)
  for (const sign of [-1, 1]) footprint(headphones, sign * 0.057, 0, 0.038, 0.086)
  return { laptop, coffee, books, notebook, pencil, pages, flask, backpack, headphones }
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
  scuffs.format = T.RGFormat
  for (const m of [materials.maple, materials.frame, materials.walnut]) {
    m.userData.finish = 'lacquer'
    m.roughnessMap = scuffs
    m.roughness = m === materials.walnut ? 0.395 : 0.435
    m.bumpScale = 0.00027
  }
  const low = chair(materials),
    high = chair(materials, 0.3),
    props = deskObjects(materials)
  const layouts = [
    // x, z, yaw, per-chair distance from desktop center and splay
    [-4.852, -5.49, Math.PI / 2, [0.51, -0.05, 0.55, 0.03, 0.5, 0.06, 0.61, -0.2]],
    [-4.86, -1.83, Math.PI / 2, [0.56, 0.05, 0.49, -0.08, 0.63, 0.38, 0.47, -0.03]],
    [-4.87, 1.83, Math.PI / 2, [0.51, -0.09, 0.54, 0.05, 0.66, 0.22, 0.5, 0.02]],
    [-4.85, 4.31, Math.PI / 2, [0.52, 0.14, 0.53, 0.01, 0.465, -0.09, 0.65, -0.37]],
    [8.42, -4.86, -Math.PI / 2, [0.49, -0.05, 0.58, 0.13, 0.54, -0.01, 0.53, 0.04]],
    [8.32, 3.64, -Math.PI / 2, [0.62, -0.18, 0.53, 0.05, 0.52, -0.1, 0.5, 0.04]],
    [-2.69, -10.46, 0, [0.5, 0.02, 0.61, -0.15]],
  ]
  layouts.forEach(([x, z, yaw, locations], id) => {
    const tall = yaw === 0
    const setting = put(scene, new T.Group(), x, floorHeight(x, z), z)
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
      if (!h && obj === 'notebook') footprint(p, 0, 0, 0, 0.156, 0.218, 0.003)
      if (obj === 'pencil' && h === 0.004) footprint(p, -0.095, -h, 0, 0.177, 0.008, 0.004)
      return p
    }
    if (id === 0) {
      place('laptop', 0.355, 0.124, 0)
      place('headphones', -0.174, 0.097)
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
