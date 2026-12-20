import { footprint } from './contact.js'
import * as T from 'three'
import { floorHeight } from './floor.js'
import { wood } from './kit.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

const { PI, sin, cos, abs, min, max } = Math
const sides = [-1, 1]
const standard = (color, roughness = 0.75, metalness = 0) =>
  new T.MeshStandardMaterial({ color, roughness, metalness })
function add(parent, object, x, y, z, angle = 0) {
  object.position.set(x, y, z)
  object.rotation.y = angle
  parent.add(object)
  return object
}
function mesh(parent, geometry, material, ...at) {
  return add(parent, new T.Mesh(geometry, material), ...at)
}
function box(parent, material, w, h, d, ...at) {
  return mesh(parent, new T.BoxGeometry(w, h, d), material, ...at)
}
function geometry(xyz, uv, indices) {
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(indices)
  g.computeVertexNormals()
  return g
}
function randomStream(seed) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
}
function art(w, h, paint) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  paint(canvas.getContext('2d'))
  const tex = new T.CanvasTexture(canvas)
  tex.anisotropy = 4
  tex.colorSpace = T.SRGBColorSpace
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  return tex
}

function weave(type) {
  const seat = type === 'seat'
  const rand = randomStream(seat ? 891 : 149)
  const size = seat ? 512 : 1024
  const [r, g, b] = seat ? [107, 112, 124] : [121, 138, 108]
  const map = art(size, size, (ctx) => {
    const image = ctx.createImageData(size, size)
    const warp = Float32Array.from({ length: size }, () => (rand() - 0.5) * 27)
    const yarn = new Float32Array(size)
    for (let row = 0; row < size; row += 16) {
      yarn.fill(0)
      if (!seat) {
        let x = -Math.floor(126 * rand())
        while (x < size) {
          const end = x + 21 + Math.floor(108 * rand())
          const tint = rand() < 0.13 ? -29 : 43 + rand() * 32
          yarn.fill(tint, max(0, x), max(0, end))
          x = end + 12 + Math.floor(53 * rand())
        }
      }
      const lift = (rand() - 0.5) * (seat ? 3 : 11)
      for (let y = row; y < row + 16; y++) {
        const weft = (rand() - 0.5) * 16 + lift
        const v = (y * 2 * PI) / size
        const shed = y % 4 < 2
        for (let x = 0; x < size; x++) {
          const u = (x * 2 * PI) / size
          const edge = max(0, 3.7 * abs(x / size - 0.52) - 0.72)
          const fold = sin(11 * v + 3 * u) * cos(5 * v - u)
          const band = y - row - 7 + sin(u * 3 + v) + 1.7 * edge * fold + 0.035 * warp[x]
          const accent = yarn[x] * max(0, min(1, 1.97 - abs(band)))
          const nap = 4 * sin(3 * u + 2 * v) * cos(5 * v - u) + 6 * fold * edge
          const thread = x % 4 < 2 === shed ? warp[x] : weft
          const l = thread + nap + accent + (rand() - 0.5) * 43 + (x % 2 ? -6 : 6)
          const i = (y * size + x) * 4
          image.data[i] = r + l
          image.data[i + 1] = g + 0.86 * l
          image.data[i + 2] = b + 0.88 * l
          image.data[i + 3] = 255
        }
      }
    }
    ctx.putImageData(image, 0, 0)
    ctx.scale(size / 1024, size / 1024)
    ctx.fillStyle = seat ? '#43454f' : '#515b43'
    ctx.fillRect(0, 0, 24, 1024)
    ctx.fillStyle = seat ? '#6c707b' : '#778360'
    ctx.fillRect(5, 0, 14, 1024)
    for (let y = 0; y < 1024; y += 6) {
      ctx.fillStyle = seat ? '#989aa2' : rand() > 0.5 ? '#ccd0ad' : '#a7b68c'
      ctx.fillRect(4, y, 1.8, 4)
      ctx.fillRect(18, y, 1.8, 4)
      ctx.fillStyle = seat ? '#828693' : '#929d76'
      ctx.fillRect(10, y, 3, 5)
    }
  })
  return new T.MeshPhysicalMaterial({
    map,
    roughness: seat ? 0.8 : 0.87,
    bumpMap: map,
    bumpScale: seat ? 0.00052 : 0.00084,
    sheen: seat ? 0.51 : 0.42,
    sheenColor: seat ? 0xaeaeb5 : 0xadae8b,
    sheenRoughness: seat ? 0.78 : 0.86,
    specularIntensity: 0.41,
    userData: { finish: 'fabric', albedo: seat ? [0.15, 0.165, 0.204] : [0.215, 0.275, 0.17] },
  })
}

// Cross section of a bolster, sweeping up its front, across the top,
// down the back, and underneath. The piping is part of the section.
function bolster(w, h, d, r, type, offset) {
  const p = [],
    uv = [],
    idx = []
  const back = type === 'back'
  const seat = type === 'seat'
  const soft = back || seat
  const hx = w / 2,
    hy = h / 2,
    hz = d / 2
  const countX = soft ? 8 : 4
  const edgeDiv = soft ? 7 : 4
  const cornerDiv = soft ? 5 : 4
  const phase = offset * 6.283185
  const cuts = []
  for (const sign of sides) {
    const half = []
    for (let i = 0; i <= countX; i++) half.push([i / countX, 0, 'main'])
    // Rounded cord and a recessed crease where each side panel is sewn in.
    const welt = [
      [15, 0],
      [29, 0],
      [36, -0.0016],
      [39, 0.0015],
      [42, 0.003],
      [45, 0.002],
      [48, -0.0025],
      [57, 0],
      [73, 0],
      [90, 0],
    ]
    const smallWelt = [
      [19, 0],
      [34, -0.001],
      [42, 0.0022],
      [51, -0.0018],
      [68, 0],
      [90, 0],
    ]
    for (const [angle, dent] of soft ? welt : smallWelt) {
      const a = (angle * PI) / 180
      const row = [1 + ((r + dent) * sin(a)) / (hx - r), r - (r + dent) * cos(a)]
      const inner = soft ? 36 : 34,
        outer = soft ? 48 : 51
      if (angle <= inner) half.push([...row, 'main'])
      if (angle >= inner && angle <= outer) half.push([...row, 'welt', (angle - inner) / (outer - inner)])
      if (angle >= outer) half.push([...row, 'side'])
    }
    for (const [x, inset, chart, u] of half) {
      if (sign > 0 && x === 0) continue
      const row = [sign * x * (hx - r), inset, chart, u]
      if (sign < 0) cuts.unshift(row)
      else cuts.push(row)
    }
  }
  function profile(inset) {
    const arr = []
    const R = max(0.002, r - inset)
    const cy = hy - r,
      cz = hz - r
    for (let i = 0; i < 4; i++) {
      const sy = i === 1 || i === 2 ? 1 : -1
      const sz = i < 2 ? 1 : -1
      for (let j = 0; j <= cornerDiv; j++) {
        const a = ((i - 1 + j / cornerDiv) * PI) / 2
        arr.push([sy * cy + R * sin(a), sz * cz + R * cos(a)])
      }
      for (let j = 1; j < edgeDiv; j++) {
        const f = (j * 2) / edgeDiv - 1
        arr.push(i % 2 ? [sy * (cy + R), -sz * f * cz] : [-sy * f * cy, sz * (cz + R)])
      }
    }
    return arr
  }

  const count = profile(0).length
  function point(x, y, z) {
    const a = x / hx,
      b = y / hy,
      c = z / hz
    const ax = 1 - a * a,
      by = 1 - b * b,
      cz = 1 - c * c
    const rise = max(0, b),
      front = max(0, c)
    const bulge = ax * cz,
      flat = by * ax
    // The upholstery is tensioned at the welt. Give the inset panels a
    // little slack out toward the middle and a few puckers at the edges.
    const wave =
      0.0019 * sin(52 * x + 7 * c + phase) * sin(19 * z + phase) +
      0.0013 * cos(24 * x + 31 * y + phase) * sin(21 * z + phase)
    const wrinkle = (0.0014 * cos(55 * x + 57 * y + phase) + 0.002 * sin(39 * x + 8 * c + phase)) * a * a
    let xx = x,
      yy = y,
      zz = z
    if (back) {
      // Wraparound backrest with lumbar support and a gently raked head.
      const lumbar = Math.exp(-((b + 0.34) ** 2) / 0.21)
      const hollow = Math.exp(-((b - 0.29) ** 2) / 0.34)
      zz +=
        0.017 * c * flat +
        (0.029 * lumbar - 0.022 * hollow) * front * ax +
        0.047 * (a * a - 0.4) * by -
        0.047 * b +
        (0.011 - 0.015 * b) * c +
        wave +
        wrinkle
      yy += 0.027 * bulge * rise + 0.004 * ax * sin(9 * x + phase) + wave * 0.7
      xx += a * (0.009 * by * cz - 0.018 * rise ** 2 + 0.005 * b + wave)
    } else if (seat) {
      // Recovering foam. The dip is off centre, leaving a soft crown
      // around the outer edge and a shallow fall toward the back.
      const dip = Math.exp(-(((a - 0.095 * cos(phase)) / 0.52) ** 2 + ((c + 0.11) / 0.6) ** 2))
      xx += a * (0.013 * by * cz - 0.008 * c * c + 0.002 * cos(19 * z + phase))
      yy +=
        rise * (0.031 * bulge - (0.041 + 0.008 * sin(phase)) * dip + 0.023 * c) +
        0.006 * cz * b +
        wave +
        wrinkle
      zz += c * (0.019 * flat + 0.006 * ax) + wave
    } else {
      const frame = type === 'frame'
      yy += 0.003 * b * bulge + wave * 0.38
      xx += a * (0.004 * cz * by + (frame ? 0.015 : 0.005) * b + wave * 0.4)
      zz += c * (0.006 * flat + (frame ? 0.016 : 0.006) * b + wave * 0.4)
    }
    p.push(xx, yy, zz)
  }
  const baseline = profile(0)
  for (const [x, inset, chart, u] of cuts) {
    const ring = profile(inset)
    let distance = offset
    for (let i = 0; i <= count; i++) {
      const [y, z] = ring[i % count]
      if (i) {
        const [y0, z0] = baseline[i - 1],
          [y1, z1] = baseline[i % count]
        distance += Math.hypot(y1 - y0, z1 - z0)
      }
      point(x, y, z)
      if (chart === 'side') uv.push(0.52 + z / 0.94, y / 0.91 + offset)
      else if (chart === 'welt') uv.push((2 + 20 * u) / 1024, distance / 0.91)
      else
        uv.push(
          0.52 + (x + Math.sign(x) * inset * 0.51) / max(0.91, w * 1.1),
          (distance +
            0.002 * cos(16 * x + phase) * sin(11 * distance + phase) +
            0.0015 * sin(27 * x + 7 * y)) /
            0.91,
        )
    }
  }
  for (let row = 1; row < cuts.length; row++) {
    if (cuts[row - 1][2] !== cuts[row][2]) continue
    for (let k = 0; k < count; k++) {
      const a = (row - 1) * (count + 1) + k,
        b = a + count + 1
      idx.push(a, b, a + 1, a + 1, b, b + 1)
    }
  }
  for (const sign of sides) {
    const ring = profile(r)
    const start = p.length / 3
    const edge = sign < 0 ? 0 : (cuts.length - 1) * (count + 1)
    const scales = soft ? [0.63, 0.28] : [0.52]
    for (const scale of scales) {
      for (const [y, z] of ring) {
        point(hx * sign, y * scale, z * scale)
        uv.push(0.52 + (z * scale) / 0.94, (y * scale) / 0.91 + offset)
      }
    }
    const center = p.length / 3
    point(sign * hx, 0, 0)
    uv.push(0.52, offset)
    const face = (a, b, c) => (sign > 0 ? idx.push(a, c, b) : idx.push(a, b, c))
    for (let i = 0; i < count; i++) {
      const next = (i + 1) % count
      const inward = Math.hypot(...ring[i]) < Math.hypot(...ring[next])
      let a = edge + i,
        b = a + 1
      for (let j = 0; j < scales.length; j++) {
        const c = start + j * count + i,
          d = start + j * count + next
        if (inward) {
          face(a, b, d)
          face(a, d, c)
        } else {
          face(a, b, c)
          face(c, b, d)
        }
        a = c
        b = d
      }
      face(a, b, center)
    }
  }
  const g = geometry(p, uv, idx)
  const n = g.attributes.normal
  const sum = new T.Vector3(),
    end = new T.Vector3()
  for (let i = 0; i < cuts.length * (count + 1); i += count + 1) {
    sum.fromBufferAttribute(n, i).add(end.fromBufferAttribute(n, i + count)).normalize()
    n.setXYZ(i, sum.x, sum.y, sum.z)
    n.setXYZ(i + count, sum.x, sum.y, sum.z)
  }
  return g
}

// A hardwood edge band and a slightly eased edge on the laminated top.
function top(w, d, offset) {
  const pos = [],
    uv = [],
    indices = []
  const radii = [
    [-0.011, 0.003],
    [-0.01, 0.001],
    [-0.008, 0],
    [0.008, 0],
    [0.01, 0.001],
    [0.011, 0.003],
  ]
  let n
  for (const [y, inset] of radii) {
    const front = pos.length / 3
    for (let i = 0; i < 4; i++)
      for (let k = 0; k <= 7; k++) {
        const a = ((i + k / 7) * PI) / 2
        const x = (i === 0 || i === 3 ? 1 : -1) * (w / 2 - 0.058) + (0.058 - inset) * cos(a)
        const z = (i < 2 ? 1 : -1) * (d / 2 - 0.058) + (0.058 - inset) * sin(a)
        pos.push(x, y, z)
        uv.push(x + offset, z + offset + y)
      }
    n = pos.length / 3 - front
    if (front)
      for (let i = 0; i < n; i++) {
        const a = front + i,
          b = front + ((i + 1) % n)
        indices.push(a - n, a, b - n, a, b, b - n)
      }
  }
  const j = pos.length / 3 - n
  for (let i = 1; i < n - 1; i++) indices.push(0, i, i + 1, j, j + i + 1, j + i)
  return geometry(pos, uv, indices)
}

export function lounge(scene, block) {
  const cloth = weave('moss')
  const cushion = weave('seat')
  const oak = wood(0xf7bd72)
  oak.userData.finish = 'lacquer'
  oak.roughness = 0.41
  const foot = standard(0x262429, 0.62)
  const nickel = standard(0x8d8984, 0.36, 0.57)
  const rand = randomStream(724)
  const ring = new T.CylinderGeometry(0.033, 0.033, 0.038, 20)
  const pad = new T.CylinderGeometry(0.036, 0.032, 0.024, 20)
  const tabletop = 0.431
  const loungeChair = (x, z, a, tableWidth = 0, d = 0.78) => {
    const w = tableWidth || 0.745
    const base = add(scene, new T.Group(), x, floorHeight(x, z), z, a)
    const h = tableWidth ? 0.338 : 0.196
    mesh(
      base,
      bolster(
        w - 0.023,
        h,
        d - 0.033,
        tableWidth ? 0.047 : 0.049,
        tableWidth ? 'support' : 'frame',
        rand(),
      ),
      cloth,
      0,
      0.06 + h / 2,
      0,
    )
    if (tableWidth) {
      mesh(base, top(w + 0.003, d + 0.003, rand()), oak, 0, tabletop - 0.011, 0)
      mesh(base, top(w - 0.058, d - 0.058, rand()), foot, 0, 0.399, 0)
      mesh(base, top(w - 0.047, d - 0.047, rand()), nickel, 0, 0.393, 0)
    } else {
      mesh(
        base,
        bolster(w - 0.02, 0.186, 0.729, 0.068, 'seat', rand()),
        cushion,
        0,
        0.338,
        0.017,
        (rand() - 0.5) * 0.015,
      )
      mesh(
        base,
        bolster(w - 0.018, 0.478, 0.221, 0.081, 'back', rand()),
        cloth,
        0,
        0.635 + (rand() - 0.5) * 0.014,
        -0.24,
        (rand() - 0.5) * 0.023,
      )
    }
    for (const side of sides)
      for (const end of sides) {
        const u = side * (w / 2 - 0.08),
          v = end * (d / 2 - 0.08)
        footprint(base, u, 0, v, 0.065)
        mesh(base, pad, foot, u, 0.012, v)
        mesh(base, ring, nickel, u, 0.043, v)
      }
    const c = abs(cos(a)),
      s = abs(sin(a))
    block(x, z, w * c + d * s, d * c + w * s)
    return base
  }

  // Two banks with a north-south aisle and two full-width cross aisles.
  // Individual modules abut but don't form a perfectly regular grid.
  function sofa(x, z, a, count = 2) {
    for (let i = 0; i < count; i++) {
      const u = (i - (count - 1) / 2) * 0.758
      const v = (rand() - 0.5) * 0.031
      loungeChair(x + u * cos(a) + v * sin(a), z - u * sin(a) + v * cos(a), a + (rand() - 0.5) * 0.027)
    }
  }
  const sideTable = (x, z, a = 0) => loungeChair(x, z, a, 0.352, 0.755)
  const coffeeTable = (x, z, a = 0, w = 1.19) => loungeChair(x, z, a, w, 0.742)

  sofa(-1.98, -7.42, 0)
  sideTable(-0.999, -7.42)
  sofa(-1.98, -5.01, PI + 0.036)
  sideTable(-0.999, -5.01)
  sofa(-3.32, -6.23, PI / 2 + 0.042)
  const games = coffeeTable(-1.89, -6.19, -0.037)

  sofa(3.26, -7.06, 0, 3)
  sideTable(1.91, -7.06)
  coffeeTable(3.28, -5.89, 0.008, 1.41)
  loungeChair(4.62, -5.4, -2.58)

  sofa(-3.09, -1.53, PI / 2)
  sideTable(-3.09, -0.565, PI / 2)
  sofa(-0.659, -1.47, -PI / 2 - 0.052)
  const study = coffeeTable(-1.91, -1.52, PI / 2 - 0.035)
  loungeChair(-1.84, -2.88, 0.12)

  sofa(3.32, -2.77, 0)
  sideTable(4.29, -2.77)
  loungeChair(2.17, -0.64, 2.5)
  coffeeTable(3.3, -1.59, -0.08, 0.854)
  loungeChair(4.49, -1.48, -1.63)
  loungeChair(3.47, -0.34, PI - 0.04)

  sofa(-1.952, 2.21, 0, 3)
  const bottleStand = sideTable(-0.593, 2.21)
  const books = coffeeTable(-1.93, 3.38, 0.017, 1.423)
  loungeChair(-3.39, 3.98, 0.65 * PI)
  sofa(-1.59, 4.66, PI - 0.088)
  sideTable(-2.604, 4.66)

  sofa(2.42, 3.56, PI / 2, 3)
  sideTable(2.42, 2.2, PI / 2)
  coffeeTable(3.62, 3.48, PI / 2)
  sofa(4.79, 3.42, -PI / 2 - 0.104)

  sofa(3.26, 7.682, PI - 0.069)
  sideTable(4.218, 7.752, 0.068)

  // Turned stainless bottle, enamel body, exposed collar and ribbed screw cap.
  const flask = add(bottleStand, new T.Group(), 0.028, tabletop, -0.056, -0.22)
  footprint(flask, 0, 0, 0, 0.074)
  const enamel = standard(0x295154, 0.39, 0.22)
  function turned(material, profile) {
    mesh(
      flask,
      new T.LatheGeometry(
        profile.map(([x, y]) => new T.Vector2(x, y)),
        28,
      ),
      material,
      0,
      0,
      0,
    )
  }
  turned(enamel, [
    [0, 0],
    [0.035, 0],
    [0.039, 0.002],
    [0.041, 0.007],
    [0.041, 0.186],
    [0.04, 0.191],
    [0.038, 0.195],
    [0.031, 0.202],
    [0.03, 0.206],
    [0, 0.206],
  ])
  turned(nickel, [
    [0.029, 0.204],
    [0.031, 0.204],
    [0.031, 0.214],
    [0.029, 0.215],
    [0.029, 0.217],
  ])
  turned(foot, [
    [0.029, 0.214],
    [0.032, 0.215],
    [0.032, 0.217],
    [0.031, 0.218],
    [0.032, 0.219],
    [0.032, 0.237],
    [0.03, 0.239],
    [0.028, 0.24],
    [0, 0.24],
  ])
  for (let i = 0; i < 42; i++) {
    const a = (2 * PI * i) / 42
    box(flask, foot, 0.0015, 0.013, 0.0014, 0.032 * sin(a), 0.228, 0.032 * cos(a), a)
  }
  const handle = new T.CatmullRomCurve3(
    [
      [0.023, 0.237],
      [0.021, 0.252],
      [0.014, 0.258],
      [-0.014, 0.258],
      [-0.021, 0.252],
      [-0.023, 0.237],
    ].map(([x, y]) => new T.Vector3(x, y, 0)),
  )
  mesh(flask, new T.TubeGeometry(handle, 16, 0.003, 6, false), foot, 0, 0, 0)

  const paper = standard(0xe3dcc9)
  puzzle(games, tabletop, paper)
  studyProps(study, books, tabletop, paper, foot, nickel)
}

// A jigsaw in progress for the game-night cluster. All pieces cut from
// a single continuous illustration, including the ones left in the tray.
function puzzle(table, h, paper) {
  const poster = art(1440, 960, (c) => {
    c.scale(1.5, 1.5)
    const grad = c.createLinearGradient(0, 0, 0, 640)
    grad.addColorStop(0, '#164266')
    grad.addColorStop(0.36, '#75c6ba')
    grad.addColorStop(0.56, '#ffeeb4')
    grad.addColorStop(1, '#ec935d')
    c.fillStyle = grad
    c.fillRect(0, 0, 960, 640)
    c.fillStyle = '#fff3bb'
    c.beginPath()
    c.arc(404, 169, 77, 0, 2 * PI)
    c.fill()
    c.fillStyle = '#fff3bb93'
    for (const [x, y, w] of [
      [12, 132, 186],
      [83, 118, 149],
      [289, 183, 92],
      [708, 101, 144],
      [809, 111, 139],
    ]) {
      c.beginPath()
      c.ellipse(x + w / 2, y, w / 2, 3, 0, 0, 2 * PI)
      c.fill()
    }
    function hills(color, pairs) {
      c.fillStyle = color
      c.beginPath()
      c.moveTo(0, 640)
      for (const [x, y] of pairs) c.lineTo(x, y)
      c.lineTo(960, 640)
      c.fill()
    }
    hills('#905c68', [
      [0, 234],
      [269, 315],
      [395, 254],
      [537, 334],
      [726, 268],
      [960, 324],
    ])
    hills('#ce6240', [
      [0, 249],
      [192, 298],
      [321, 407],
      [406, 370],
      [481, 292],
      [506, 288],
      [519, 207],
      [539, 194],
      [550, 141],
      [676, 135],
      [690, 155],
      [697, 203],
      [767, 218],
      [790, 342],
      [960, 363],
    ])
    hills('#773444', [
      [0, 330],
      [157, 370],
      [395, 420],
      [562, 368],
      [640, 187],
      [662, 137],
      [678, 135],
      [689, 171],
      [697, 203],
      [766, 218],
      [788, 331],
      [960, 367],
    ])
    hills('#ed8b48', [
      [0, 300],
      [280, 420],
      [479, 331],
      [523, 272],
      [534, 215],
      [556, 214],
      [567, 164],
      [617, 160],
      [581, 177],
      [576, 231],
      [545, 239],
      [533, 300],
      [485, 369],
      [800, 440],
      [960, 398],
    ])
    hills('#a4473c', [
      [0, 361],
      [397, 444],
      [521, 378],
      [573, 256],
      [627, 207],
      [587, 268],
      [563, 354],
      [604, 317],
      [687, 285],
      [610, 341],
      [567, 390],
      [960, 415],
    ])
    hills('#fbac53', [
      [0, 236],
      [109, 251],
      [141, 370],
      [493, 421],
      [701, 352],
      [960, 273],
    ])
    hills('#ed7645', [
      [0, 314],
      [132, 356],
      [149, 409],
      [381, 432],
      [869, 341],
      [960, 424],
    ])
    hills('#532c42', [
      [0, 385],
      [356, 469],
      [616, 458],
      [870, 374],
      [899, 277],
      [960, 235],
    ])
    hills('#133049', [
      [0, 431],
      [223, 478],
      [580, 531],
      [899, 423],
      [960, 453],
    ])
    c.strokeStyle = '#153046'
    c.lineCap = 'round'
    c.lineWidth = 21
    c.beginPath()
    c.moveTo(160, 456)
    c.lineTo(160, 220)
    c.moveTo(209, 263)
    c.quadraticCurveTo(218, 350, 160, 341)
    c.moveTo(104, 302)
    c.quadraticCurveTo(99, 397, 160, 386)
    c.stroke()
    for (const [x, y, r] of [
      [56, 465, 44],
      [204, 487, 27],
      [771, 487, 38],
      [887, 471, 66],
    ]) {
      c.fillStyle = '#153046'
      for (let i = -4; i <= 4; i++) {
        c.beginPath()
        c.moveTo(x - 6, y + 3)
        c.lineTo(x + r * sin(i * 0.37), y - r * cos(i * 0.37))
        c.lineTo(x + 6, y + 3)
        c.fill()
      }
    }
    c.strokeStyle = '#ffe59ca0'
    c.lineWidth = 1.8
    c.strokeRect(12, 12, 936, 616)
    c.font = 'bold 66px Georgia'
    c.textAlign = 'center'
    c.fillStyle = '#ffe59c'
    c.fillText('BIG BEND', 480, 582)
    c.font = 'bold 19px sans-serif'
    c.fillText('T E X A S    •    N A T I O N A L    P A R K', 480, 610)

    const rand = randomStream(173)
    const print = c.getImageData(0, 0, c.canvas.width, c.canvas.height)
    for (let i = 0; i < print.data.length; i += 4) {
      const grain = (rand() - 0.5) * 17
      for (let j = 0; j < 3; j++) print.data[i + j] += grain
    }
    c.putImageData(print, 0, 0)
  })
  poster.wrapS = poster.wrapT = T.ClampToEdgeWrapping
  const ink = new T.MeshStandardMaterial({ map: poster, roughness: 0.58 })
  const board = add(table, new T.Group(), -0.085, h, -0.01, 0.053)
  const tray = add(board, new T.Group(), 0.422, 0, -0.045, -0.093)
  const green = standard(0x214654)
  mesh(tray, new RoundedBoxGeometry(0.22, 0.004, 0.29, 2, 0.002), paper, 0, 0.002, 0)

  function rim(path, w, d, r) {
    path.moveTo(-w + r, -d)
    path.lineTo(w - r, -d)
    path.quadraticCurveTo(w, -d, w, -d + r)
    path.lineTo(w, d - r)
    path.quadraticCurveTo(w, d, w - r, d)
    path.lineTo(-w + r, d)
    path.quadraticCurveTo(-w, d, -w, d - r)
    path.lineTo(-w, -d + r)
    path.quadraticCurveTo(-w, -d, -w + r, -d)
    return path
  }
  const lip = rim(new T.Shape(), 0.112, 0.147, 0.008)
  lip.holes.push(rim(new T.Path(), 0.109, 0.144, 0.005))
  const shell = new T.ExtrudeGeometry(lip, {
    depth: 0.041,
    bevelSegments: 2,
    bevelThickness: 0.0006,
    bevelSize: 0.0006,
    curveSegments: 5,
  })
  mesh(tray, shell.rotateX(-PI / 2), green, 0, 0.0006, 0)
  const wrap = art(512, 88, (c) => {
    c.fillStyle = '#163748'
    c.fillRect(0, 0, 512, 88)
    c.fillStyle = '#f5cb84'
    c.fillRect(0, 0, 512, 3)
    c.fillRect(0, 85, 512, 3)
    c.drawImage(poster.image, 0, 90, 1440, 650, 9, 10, 112, 68)
    c.font = 'bold 39px Georgia'
    c.fillText('BIG BEND', 141, 56)
    c.font = 'bold 26px sans-serif'
    c.textAlign = 'center'
    c.fillText('96', 444, 41)
    c.font = 'bold 16px sans-serif'
    c.fillText('P I E C E S', 444, 61)
  })
  const label = new T.MeshStandardMaterial({ map: wrap })
  for (const s of sides) {
    mesh(tray, new T.PlaneGeometry(0.183, 0.031), label, 0, 0.021, s * 0.1478, s > 0 ? 0 : PI)
    mesh(tray, new T.PlaneGeometry(0.183, 0.031), label, s * 0.1128, 0.021, 0, (s * PI) / 2)
  }
  mesh(tray, new T.PlaneGeometry(0.125, 0.0833).rotateX(-PI / 2), ink, 0, 0.0042, 0, -0.087)

  const columns = 12,
    rows = 8,
    step = 0.044
  const loose = new Map()
  function scatter(parent, places) {
    for (const [i, j, x, z, yaw] of places) loose.set(j * columns + i, [parent, x, z, yaw])
  }
  scatter(board, [
    [2, 1, -0.386, -0.22, 0.21],
    [3, 1, -0.307, -0.242, -0.83],
    [3, 2, -0.438, -0.147, -0.63],
    [9, 2, -0.309, -0.041, -0.25],
    [4, 3, -0.385, 0.102, 1.04],
    [4, 4, -0.255, 0.245, 0.25],
    [5, 4, -0.172, 0.288, -0.62],
    [9, 4, -0.118, 0.233, 1.81],
    [1, 5, 0.079, 0.259, -0.93],
    [10, 5, 0.163, 0.231, 0.08],
    [9, 5, 0.191, 0.299, -0.07],
    [1, 0, 0.041, -0.255, -0.67],
    [11, 3, 0.118, -0.246, -0.16],
  ])
  scatter(tray, [
    [6, 1, -0.066, -0.089, 0.24],
    [10, 1, 0.01, -0.103, -1.28],
    [6, 5, 0.067, -0.075, 0.71],
    [6, 3, -0.027, 0.09, -0.65],
    [2, 6, 0.056, 0.073, 0.19],
  ])

  const rand = randomStream(502)
  function cut(a, b, flat) {
    if (flat) return [a, b]
    const mid = 0.42 + 0.16 * rand(),
      width = 0.8 + 0.29 * rand()
    const depth = (0.81 + 0.26 * rand()) * (rand() < 0.5 ? -1 : 1)
    const tilt = (rand() - 0.5) * 0.27
    const p = (x, y) => [mid + width * x + tilt * y, depth * y]
    const path = new T.Path()
    path.moveTo(0, 0)
    path.bezierCurveTo(0.17, rand() * 0.09 - 0.045, ...p(-0.078, -0.068), ...p(-0.078, 0.04))
    path.bezierCurveTo(...p(-0.078, 0.076), ...p(-0.137, 0.09), ...p(-0.137, 0.15))
    path.bezierCurveTo(...p(-0.137, 0.208), ...p(-0.084, 0.25), ...p(0, 0.25))
    path.bezierCurveTo(...p(0.084, 0.25), ...p(0.137, 0.208), ...p(0.137, 0.15))
    path.bezierCurveTo(...p(0.137, 0.09), ...p(0.078, 0.076), ...p(0.078, 0.04))
    path.bezierCurveTo(...p(0.078, -0.068), 0.83, rand() * 0.09 - 0.045, 1, 0)
    const dx = b.x - a.x,
      dz = b.y - a.y
    const points = path.getPoints(3)
    points.splice(3, 0, path.curves[0].getPoint(0.88))
    points.splice(-3, 0, path.curves.at(-1).getPoint(0.12))
    return points.map(({ x, y }) => new T.Vector2(a.x + dx * x - dz * y, a.y + dz * x + dx * y))
  }
  const grid = (w, d, f) =>
    Array.from({ length: d }, (_, j) => Array.from({ length: w }, (_, i) => f(i, j)))
  const corners = grid(
    columns + 1,
    rows + 1,
    (i, j) =>
      new T.Vector2(
        i + (i === 0 || i === columns ? 0 : (rand() - 0.5) * 0.085),
        j + (j === 0 || j === rows ? 0 : (rand() - 0.5) * 0.085),
      ),
  )
  const across = grid(columns, rows + 1, (i, j) => cut(corners[j][i], corners[j][i + 1], !j || j === rows))
  const down = grid(columns + 1, rows, (i, j) => cut(corners[j][i], corners[j + 1][i], !i || i === columns))

  const shadows = new Map([
    [board, new Path2D()],
    [tray, new Path2D()],
  ])
  const chipboard = standard(0x84684e, 0.93)
  ink.userData.keepDetail = chipboard.userData.keepDetail = true
  function piece(i, j) {
    const [parent, x, z, yaw] = loose.get(j * columns + i) || [
      board,
      (i + 0.5 - columns / 2) * step,
      (j + 0.5 - rows / 2) * step,
      0,
    ]
    const path = [
      ...across[j][i].slice(0, -1),
      ...down[j][i + 1].slice(0, -1),
      ...across[j + 1][i].slice(1).reverse(),
      ...down[j][i].slice(1).reverse(),
    ]
    const n = path.length
    const cap = [],
      wall = [],
      uv = [],
      face = [],
      strip = []
    const center = new T.Vector2(i + 0.5, j + 0.5)
    for (let k = 0; k < n; k++) {
      const p = path[k],
        next = (k + 1) % n
      const a = p
        .clone()
        .sub(path[(k + n - 1) % n])
        .normalize()
      const b = path[next].clone().sub(p).normalize()
      const inset = new T.Vector2(-a.y - b.y, a.x + b.x).divideScalar(1 + a.dot(b))
      const base = p.clone().sub(center).multiplyScalar(step)
      const front = base.clone().addScaledVector(inset, 0.00063)
      const edge = base.addScaledVector(inset, 0.00013)
      face.push(front)
      cap.push(front.x, 0.0024, front.y, edge.x, 0.00195, edge.y)
      wall.push(edge.x, 0.00195, edge.y, edge.x, 0, edge.y)
      for (const q of [front, edge])
        uv.push((center.x + q.x / step) / columns, 1 - (center.y + q.y / step) / rows)
      const u = 2 * k,
        v = 2 * next
      strip.push(u, v, u + 1, v, v + 1, u + 1)
    }
    const indices = strip.slice()
    for (const [a, b, c] of T.ShapeUtils.triangulateShape(face, [])) indices.push(2 * a, 2 * c, 2 * b)
    const g = geometry(cap, uv, indices)
    for (let k = 0; k < n; k++) g.attributes.normal.setXYZ(2 * k, 0, 1, 0)
    const shape = new Path2D()
    for (const p of face) shape.lineTo(p.x, p.y)
    shape.closePath()
    shadows.get(parent).addPath(shape, new DOMMatrix().translate(x, z).rotate((-yaw * 180) / PI))
    const y = parent === tray ? 0.004 : 0
    mesh(parent, g, ink, x, y, z, yaw)
    mesh(parent, geometry(wall, new Float32Array(4 * n), strip), chipboard, x, y, z, yaw)
  }
  for (let j = 0; j < rows; j++) for (let i = 0; i < columns; i++) piece(i, j)

  function contacts(parent, w, d, x, y) {
    const map = art(w, d, (c) => {
      c.translate(w / 2 - x * 1000, d / 2)
      c.scale(1000, 1000)
      c.fillStyle = c.shadowColor = '#180c05'
      c.shadowBlur = 3.8
      c.shadowOffsetX = 0.9
      c.shadowOffsetY = 0.8
      c.fill(shadows.get(parent))
      if (parent === board) {
        c.translate(tray.position.x, tray.position.z)
        c.rotate(-tray.rotation.y)
        c.shadowBlur = 9
        c.shadowOffsetX = 2
        c.shadowOffsetY = 2
        c.fillRect(-0.111, -0.146, 0.222, 0.292)
      }
    })
    const shade = new T.MeshStandardMaterial({
      map,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
      roughness: 1,
    })
    const plane = new T.PlaneGeometry(w / 1000, d / 1000).rotateX(-PI / 2)
    mesh(parent, plane, shade, x, y + 0.00011, 0)
  }
  contacts(board, 1100, 700, 0.05, 0)
  contacts(tray, 218, 288, 0, 0.004)
}

function studyProps(study, books, h, paper, black, nickel) {
  const print = art(1536, 640, (c) => {
    const titles = ['Calculus', 'Physics']
    const inks = ['#174757', '#b95434']
    for (let i = 0; i < 2; i++) {
      c.save()
      c.translate(i * 512, 0)
      c.fillStyle = inks[i]
      c.fillRect(0, 0, 512, 640)
      c.fillStyle = '#fff'
      c.font = 'bold 81px Georgia'
      c.fillText(titles[i], 53, 140)
      c.font = 'bold 18px sans-serif'
      c.fillText(i ? 'OPTICS AND WAVES' : 'VOLUME ONE', 56, 181)
      c.strokeStyle = i ? '#fed58a' : '#90d7b2'
      c.lineWidth = 2
      for (let k = 0; k < 32; k++) {
        c.beginPath()
        for (let x = 0; x < 512; x += 2) c.lineTo(x, 406 + 69 * sin(x * 0.016 + k * 0.18) + 3.1 * k)
        c.stroke()
      }
      c.fillStyle = '#14213266'
      c.fillRect(0, 0, 31, 640)
      c.fillRect(36, 0, 6, 640)
      c.restore()
    }
    c.translate(1024, 0)
    c.fillStyle = '#fdfbf1'
    c.fillRect(0, 0, 512, 640)
    c.fillStyle = '#cc8383'
    c.fillRect(49, 0, 2, 640)
    c.fillStyle = '#a9c8dc'
    for (let y = 72; y < 640; y += 22) c.fillRect(0, y, 512, 1)
    c.fillStyle = '#25476d'
    c.font = 'italic 24px Georgia'
    c.fillText('3.2    Wave equation', 66, 62)
    c.font = 'italic 18px Georgia'
    for (const [i, line] of [
      'v = f λ       f = 1/T',
      'y(x,t) = A sin(k x − ω t + φ)',
      'k = 2π / λ     ω = 2π f',
    ].entries())
      c.fillText(line, 69, 115 + 44 * i)
    c.strokeStyle = '#25476d'
    c.lineWidth = 2
    c.beginPath()
    c.moveTo(78, 270)
    c.lineTo(78, 453)
    c.moveTo(71, 357)
    c.lineTo(465, 357)
    for (let x = 78; x < 465; x++) c.lineTo(x, 357 + 71 * sin((x - 78) / 31))
    c.stroke()
  })
  const ink = new T.MeshStandardMaterial({ map: print, roughness: 0.51 })
  const navy = standard(0x163847)
  function volume(parent, i, x, y, z, angle) {
    const group = add(parent, new T.Group(), x, y, z, angle)
    if (y === h) footprint(group, 0, 0, 0, 0.215, 0.274, 0.003)
    const thick = i === 2 ? 0.007 : 0.046
    box(group, paper, 0.21, thick - 0.002, 0.268, 0, thick / 2, 0)
    box(group, navy, 0.215, 0.002, 0.274, 0, 0.001, 0)
    box(group, navy, 0.005, thick, 0.274, -0.105, thick / 2, 0)
    const g = new T.PlaneGeometry(0.215, 0.274)
    g.rotateX(-PI / 2)
    for (let k = 0; k < 4; k++) g.attributes.uv.setX(k, (i + 0.005 + 0.99 * g.attributes.uv.getX(k)) / 3)
    mesh(group, g, ink, 0, thick, 0)
  }
  function pencil(parent, x, z, angle) {
    const holder = add(parent, new T.Group(), x, h + 0.004, z, angle)
    footprint(holder, 0, -0.004, 0.006, 0.008, 0.155, 0.004)
    const segment = (color, r1, r2, y, l) => {
      const bar = mesh(holder, new T.CylinderGeometry(r1, r2, l, 8), color, 0, 0, y)
      bar.rotation.x = PI / 2
    }
    segment(black, 0.004, 0.004, 0, 0.145)
    segment(nickel, 0.0041, 0.0041, -0.067, 0.01)
    segment(nickel, 0.0004, 0.004, 0.079, 0.014)
  }
  volume(study, 2, 0.114, h, -0.051, 0.23)
  volume(study, 1, -0.237, h, -0.043, -0.142)
  pencil(study, 0.281, -0.076, 0.34)
  volume(books, 0, -0.235, h, 0.091, 0.131)
  volume(books, 1, -0.215, h + 0.046, 0.088, -0.11)
  pencil(books, 0.031, 0.08, 1.312)
}
