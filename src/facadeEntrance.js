import * as T from 'three'
import { font } from './font.js'
import { box, canvas, cylinder, group, mat, mesh, plane } from './kit.js'
import { bronze, steel, stud, tube } from './fixtures.js'
import { doorGlass, ochre as top, slate as bottom, stripe as rail, plinth as cove } from './lobbyFixtures.js'
import { footprint } from './contact.js'
import { aged, axis, enamel, front, iron, limestone, trim, verdigris } from './facadeStone.js'

const glass = doorGlass('foyer')

function lettering() {
  const stone = canvas(2048, 232, (c, w, h) => {
    const tone = c.createLinearGradient(0, 0, 0, h)
    tone.addColorStop(0, '#b0aaa0')
    tone.addColorStop(0.2, '#dfd9d0')
    tone.addColorStop(0.77, '#e1dbd0')
    tone.addColorStop(1, '#d2cfc4')
    c.fillStyle = tone
    c.fillRect(0, 0, w, h)
    const title = 'McCONNELL HALL'
    c.font = '161px Georgia, serif'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    let x = 0
    const glyphs = Array.from(title, (ch) => {
      const size = ch === 'c' ? 102 : 161
      c.font = size + 'px Georgia, serif'
      const width = c.measureText(ch.toUpperCase()).width
      const glyph = { ch: ch.toUpperCase(), x: x + width / 2, size }
      x += width + 19
      return glyph
    })
    c.save()
    c.translate(w / 2, 0)
    c.scale(1780 / (x - 19), 1)
    for (const g of glyphs) {
      c.font = g.size + 'px Georgia, serif'
      for (const [offset, shade] of [
        [3, '#f6f0e4'],
        [-2, '#665e54'],
        [0, '#9a9185'],
      ]) {
        c.fillStyle = shade
        c.fillText(g.ch, g.x - (x - 19) / 2, 122 + offset + (161 - g.size) * 0.33)
      }
    }
    c.restore()
    const grime = c.getImageData(0, 0, w, h)
    const data = grime.data
    let seed = 408
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    for (let j = 0; j < h; j++)
      for (let i = 0; i < w; i++) {
        const k = 4 * (j * w + i)
        const corner = Math.exp(-0.002 * (w - i) - 0.023 * j) * (1 + Math.sin(i * 0.04) * 0.2)
        const d = random() * 12 - 6 - corner * 63 + 2 * Math.sin(i * 0.02 + j * 0.01)
        for (let q = 0; q < 3; q++) data[k + q] += d
      }
    c.putImageData(grime, 0, 0)
  })
  const relief = stone.clone()
  relief.colorSpace = T.NoColorSpace
  return mat(0xffffff, 0.77, 0, {
    map: stone,
    bumpMap: relief,
    bumpScale: 0.005,
    userData: { albedo: [0.7, 0.67, 0.6] },
  })
}

function fanlight(p) {
  plane(p, glass, 0, 2.665, -0.227, 1.88, 0.56)
  for (const x of [-0.592, 0, 0.592]) {
    const a = group(p, x, 2.666, -0.203)
    mesh(a, new T.TorusGeometry(0.285, 0.0078, 6, 42), enamel, 0, 0, 0)
    for (const u of [-1, 1])
      for (const v of [-1, 1]) {
        const arc = new T.TorusGeometry(0.285, 0.0075, 6, 12, Math.PI / 2)
        const q = mesh(a, arc, enamel, u * 0.285, v * 0.285, 0)
        q.rotation.z = Math.atan2(-v, -u) - Math.PI / 4
      }
  }
  for (const i of [-3, -1, 1, 3]) {
    const x = i * 0.296
    stud(p, limestone, x, 2.666, -0.2, 0.047, 0.021, 18)
    stud(p, enamel, x, 2.666, -0.181, 0.024, 0.016, 18)
  }
  for (const y of [2.37, 2.96]) trim(p, enamel, 0, y, -0.212, 1.96, 0.049, 0.105)
}

function doorLeaf(p, side) {
  const hinge = group(p, side * 0.96, 0, -0.218, side < 0 ? -Math.PI / 2 : 0)
  const leaf = group(hinge, -side * 0.48, 0, 0)
  const pull = -side * 0.39
  const w = 0.595
  for (const s of [-1, 1]) {
    trim(leaf, enamel, s * 0.388, 1.174, 0, 0.18, 2.326, 0.059, 0.13)
    trim(leaf, bronze, s * 0.477, 1.174, 0, 0.007, 2.326, 0.063)
  }
  for (const [y, h] of [
    [0.121, 0.22],
    [0.969, 0.204],
    [2.236, 0.202],
  ])
    trim(leaf, enamel, 0, y, 0, w, h, 0.059, 0.15)
  for (const [y, h] of [
    [0.549, 0.636],
    [1.603, 1.064],
  ]) {
    plane(leaf, glass, 0, y, 0, w, h)
    for (const s of [-1, 1]) {
      trim(leaf, bronze, s * (w / 2 - 0.004), y, 0, 0.012, h, 0.036)
      trim(leaf, bronze, 0, y + s * (h / 2 - 0.004), 0, w, 0.012, 0.036)
      for (const direction of [-1, 1]) {
        trim(leaf, enamel, s * (w / 2 + 0.007), y, direction * 0.031, 0.026, h + 0.04, 0.011)
        trim(leaf, enamel, 0, y + s * (h / 2 + 0.007), direction * 0.031, w - 0.011, 0.026, 0.011)
      }
    }
  }
  for (const y of [0.86, 1.115]) stud(leaf, steel, pull, y, 0.033, 0.026, 0.016, 18)
  tube(
    leaf,
    steel,
    [
      [pull, 0.86, 0.032],
      [pull, 0.86, 0.084],
      [pull, 0.889, 0.108],
      [pull, 1.086, 0.108],
      [pull, 1.115, 0.084],
      [pull, 1.115, 0.032],
    ],
    0.012,
    12,
  )
  box(leaf, iron, 0, 0.976, -0.049, 0.852, 0.113, 0.055, 0.01)
  box(leaf, steel, side * 0.032, 0.976, -0.087, 0.713, 0.076, 0.038, 0.012)
  box(leaf, bronze, side * 0.223, 2.26, -0.063, 0.366, 0.092, 0.074, 0.008)
  for (const y of [0.24, 1.12, 2.075]) {
    cylinder(leaf, steel, side * 0.476, y, 0.036, 0.011, 0.121, 10)
    box(leaf, steel, side * 0.449, y, 0.03, 0.048, 0.116, 0.006)
  }
  for (const i of [-1, 1]) {
    stud(leaf, steel, i * 0.385, 0.975, -0.085, 0.014, 0.007, 10)
    stud(leaf, iron, i * 0.385, 0.975, -0.089, 0.004, 0.002, 8)
  }
  if (side === 1) {
    const sticker = canvas(192, 192, (c) => {
      c.fillStyle = '#d9c065'
      c.fillRect(0, 0, 192, 192)
      c.strokeStyle = '#5a4f27'
      c.lineWidth = 3
      c.beginPath()
      c.arc(96, 96, 85, 0, Math.PI * 2)
      c.stroke()
      c.font = font(31, 'bold')
      c.fillStyle = '#282722'
      c.textAlign = 'center'
      c.fillText('PULL', 96, 107)
    })
    mesh(
      leaf,
      new T.CircleGeometry(0.062, 28),
      mat(0xffffff, 0.51, 0, { map: sticker }),
      -0.152,
      1.331,
      0.005,
    )
  }
}

export function foyerEnd(parent) {
  const p = group(parent, axis, 0, front)
  for (const s of [-1, 1]) {
    const x = s * 1.305
    plane(p, bottom, x, 0.565, -0.35, 0.69, 1.13, Math.PI)
    plane(p, top, x, 2.055, -0.35, 0.69, 1.85, Math.PI)
    trim(p, rail, x, 1.13, -0.365, 0.69, 0.048, 0.029)
    trim(p, cove, x, 0.049, -0.365, 0.69, 0.098, 0.029)
    trim(p, bronze, s * 0.999, 1.486, -0.384, 0.078, 2.972, 0.071)
    trim(p, enamel, s * 1.01, 1.486, -0.248, 0.099, 2.972, 0.212)
    trim(p, enamel, s * 0.957, 1.486, -0.197, 0.023, 2.972, 0.08)
  }
  trim(p, bronze, 0, 2.957, -0.275, 1.922, 0.046, 0.21)
  trim(p, iron, 0, 1.17, -0.207, 0.018, 2.34, 0.087)
  trim(p, steel, 0, 0.007, -0.195, 1.92, 0.014, 0.318)
}

function surround(p) {
  for (const s of [-1, 1]) {
    const pillar = group(p, s * 1.483, 0, 0)
    for (const [y, w, h, d, m] of [
      [0.077, 0.494, 0.154, 0.259, limestone],
      [1.641, 0.407, 2.978, 0.2, limestone],
      [3.129, 0.443, 0.064, 0.228, aged],
      [3.205, 0.432, 0.095, 0.226, limestone],
      [3.29, 0.501, 0.074, 0.265, limestone],
      [3.365, 0.571, 0.076, 0.304, limestone],
    ])
      trim(pillar, m, 0, y, d / 2 - 0.006, w, h, d, 0.15)
    trim(p, limestone, s * 1.146, 1.522, -0.023, 0.368, 3.042, 0.378, 0.14)
    for (const [x, w, z, d, m] of [
      [1.257, 0.046, 0.168, 0.041, limestone],
      [1.21, 0.051, 0.167, 0.023, aged],
      [1.171, 0.042, 0.185, 0.037, limestone],
      [1.128, 0.052, 0.17, 0.061, limestone],
      [1.079, 0.053, 0.147, 0.057, limestone],
      [1.019, 0.069, 0.159, 0.041, enamel],
    ]) {
      trim(p, m, s * x, 1.55, z, w, 3.1, d, 0.19)
      if (s === 1) trim(p, m, 0, 3.1 + x - 1.257, z, 2 * x + w, w, d, 0.19)
    }
    for (let i = 0; i < 4; i++) {
      const y = 0.415 + i * 0.71
      trim(p, aged, s * 0.958, y, -0.012, 0.012, 0.572, 0.289)
      trim(p, enamel, s * 0.954, y, -0.012, 0.014, 0.523, 0.248)
      for (const j of [-1, 1]) trim(p, limestone, s * 0.946, y + j * 0.268, -0.012, 0.024, 0.024, 0.269)
    }
    for (const y of [0.284, 1.079, 2.047, 3.03]) trim(p, aged, s * 1.136, y, 0.196, 0.307, 0.004, 0.008)
  }
  trim(p, limestone, 0, 3.16, -0.049, 2.582, 0.368, 0.474, 0.133)
  trim(p, enamel, 0, 2.989, -0.04, 1.907, 0.04, 0.342)
  trim(p, iron, 0, 2.97, -0.023, 0.32, 0.046, 0.224)
  cylinder(p, iron, 0, 2.92, -0.023, 0.218, 0.073, 36)
  const lamp = mat(0xfff9df, 0.52, 0, { emissive: 0xffedcf, emissiveIntensity: 2.6 })
  cylinder(p, lamp, 0, 2.88, -0.023, 0.165, 0.014, 36).userData.lampArea = 0.065
  for (const s of [-1, 1]) {
    const plate = group(p, s * 1.971, 1.29, 0.022)
    box(plate, iron, 0, 0, 0, 0.166, 0.216, 0.047, 0.01)
    if (s < 0) {
      stud(plate, steel, 0, 0, 0.03, 0.061, 0.021, 22)
      stud(plate, iron, 0, 0, 0.043, 0.048, 0.009, 22)
    } else {
      box(plate, steel, 0, 0, 0.025, 0.102, 0.154, 0.021)
      box(plate, iron, 0, 0, 0.041, 0.091, 0.143, 0.021, 0.007)
      box(plate, verdigris, 0, 0.043, 0.053, 0.034, 0.008, 0.004)
    }
  }
}

function column(p, x) {
  const col = group(p, x, 0, 1.043)
  const foot = [
    [0, 0],
    [0.279, 0],
    [0.279, 0.051],
    [0.267, 0.068],
    [0.23, 0.068],
    [0.251, 0.083],
    [0.257, 0.102],
    [0.252, 0.124],
    [0.24, 0.136],
    [0.211, 0.139],
    [0.208, 0.15],
    [0.201, 0.162],
  ]
  for (let j = 0; j <= 29; j++) foot.push([0.198 - 0.025 * (j / 29) ** 1.43, 0.168 + j * 0.102])
  foot.push(
    [0.179, 3.13],
    [0.188, 3.14],
    [0.19, 3.15],
    [0.189, 3.165],
    [0.168, 3.168],
    [0.172, 3.254],
    [0.195, 3.266],
    [0.222, 3.281],
    [0.24, 3.308],
    [0.249, 3.339],
    [0, 3.339],
  )
  const shaft = new T.LatheGeometry(
    foot.map(([r, y]) => new T.Vector2(r, y)),
    44,
  )
  const { uv } = shaft.attributes
  for (let i = 0; i < uv.count; i++) uv.setY(i, shaft.attributes.position.getY(i) * 0.785)
  mesh(col, shaft, limestone, 0, 0, 0)
  trim(col, limestone, 0, 3.371, 0, 0.564, 0.072, 0.566, 0.092)
  trim(col, aged, 0, 3.412, 0, 0.582, 0.013, 0.581)
  footprint(col, 0, 0, 0, 0.558)
}

function pediment(p, x, y, z, w, h, depth) {
  const a = group(p, x, y, z)
  const g = new T.Shape()
    .moveTo(-w / 2, 0)
    .lineTo(w / 2, 0)
    .lineTo(0, h)
    .closePath()
  mesh(a, new T.ExtrudeGeometry(g, { depth, bevelEnabled: false }), limestone, 0, 0, -depth)
  trim(a, limestone, 0, 0, 0, w + 0.074, 0.059, 0.123)
  for (const s of [-1, 1]) {
    const angle = Math.atan2(2 * h, w)
    for (const [along, delta, d, m] of [
      [0.7, -0.015, 0.042, aged],
      [0.84, 0.003, 0.069, limestone],
      [1.015, 0.036, 0.118, aged],
      [1.04, 0.091, 0.178, aged],
    ]) {
      const run = (w * along) / 2
      const slope = trim(
        a,
        m,
        (s * run) / 2,
        (h * along) / 2 + delta,
        d / 2 - 0.012,
        run / Math.cos(angle) + 0.025,
        0.057,
        d,
        0.178,
      )
      slope.rotation.z = -s * angle
    }
  }
}

function railing(p) {
  const base = 4.365,
    top = 5.143
  const bend = (x) => 0.708 + 0.585 * Math.sqrt(Math.max(0, 1 - (x / 1.061) ** 2))
  const at = (x, y) => [x, y, bend(x)]
  for (const y of [base + 0.06, top - 0.095, top]) {
    const arc = []
    for (let i = -18; i <= 18; i++) arc.push(at((i * 1.045) / 18, y))
    tube(p, verdigris, arc, y === top ? 0.021 : 0.013, 8)
  }
  for (const center of [-0.727, 0, 0.727]) {
    for (const s of [-1, 1]) {
      const x = center + 0.291 * s
      cylinder(p, verdigris, x, (base + top) / 2, bend(x), 0.014, top - base, 9)
      for (const half of [-1, 1]) {
        const points = []
        for (let i = 0; i <= 6; i++) {
          const a = ((Math.PI / 2) * i) / 6
          points.push(
            at(
              center + s * 0.291 * (1 - Math.cos(a)),
              (base + top) / 2 - 0.018 + half * 0.313 * (1 - Math.sin(a)),
            ),
          )
        }
        tube(p, verdigris, points, 0.009, 6)
      }
    }
    const outer = []
    for (let i = 0; i <= 28; i++)
      outer.push(
        at(
          center + Math.cos((i * Math.PI) / 14) * 0.29,
          (base + top) / 2 - 0.018 + Math.sin((i * Math.PI) / 14) * 0.314,
        ),
      )
    tube(p, verdigris, outer, 0.0095, 7)
  }
  for (const s of [-1, 1]) {
    cylinder(p, verdigris, s * 0.362, (base + top) / 2, bend(0.362), 0.019, top - base, 9)
    for (const y of [4.729, 5.093])
      for (const x of [0.33, 0.397])
        mesh(p, new T.TorusGeometry(0.033, 0.007, 5, 16), verdigris, x * s, y, bend(x))
  }
}

function portico(p) {
  for (const x of [-1.483, 1.483]) column(p, x)
  for (const [y, h, w, d, m] of [
    [3.455, 0.089, 3.346, 1.247, limestone],
    [3.574, 0.151, 3.413, 1.273, limestone],
    [3.67, 0.043, 3.477, 1.293, limestone],
    [3.857, 0.332, 3.341, 1.269, limestone],
    [4.056, 0.068, 3.423, 1.297, limestone],
    [4.121, 0.062, 3.496, 1.36, limestone],
    [4.173, 0.044, 3.565, 1.388, aged],
    [4.229, 0.068, 3.601, 1.41, limestone],
    [4.299, 0.071, 3.681, 1.461, aged],
    [4.35, 0.034, 3.736, 1.47, limestone],
  ])
    trim(p, m, 0, y, d / 2 - 0.02, w, h, d + 0.04, 0.148)
  for (const s of [-1, 1]) {
    trim(p, limestone, s * 1.483, 3.716, 1.053, 0.449, 0.595, 0.535, 0.12)
    trim(p, limestone, s * 1.483, 3.655, 1.053, 0.499, 0.039, 0.603)
    trim(p, limestone, s * 1.483, 3.483, 1.053, 0.488, 0.079, 0.579)
    pediment(p, s * 1.426, 4.387, 1.368, 1.022, 0.518, 1.384)
  }
  plane(p, lettering(), 0, 3.856, 1.273, 2.521, 0.333, 0, 0, 0.068)
  railing(p)
  trim(p, limestone, 0, 6.735, 0.058, 1.739, 0.389, 0.137)
  trim(p, limestone, 0, 6.585, 0.137, 1.807, 0.047, 0.069)
  trim(p, aged, 0, 6.927, 0.115, 1.991, 0.071, 0.112)
  pediment(p, 0, 6.978, 0.104, 2.055, 0.476, 0.12)
}

export function entrance(parent, block) {
  const p = group(parent, axis, 0, front)
  surround(p)
  doorLeaf(p, -1)
  doorLeaf(p, 1)
  fanlight(p)
  portico(p)
  for (const s of [-1, 1]) {
    block(axis + s * 1.483, front + 1.043, 0.437, 0.437, true)
    block(axis + s * 1.347, front + 0.123, 0.798, 0.246, true)
  }
  block(axis - 0.958, front + 0.263, 0.093, 0.964, true)
}
