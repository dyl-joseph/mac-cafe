import * as T from 'three'
import { box, cylinder, easedBox, group, mat, mesh, plane, tex } from './kit.js'
import { black, matte, power, rubber, steel, tube } from './fixtures.js'
import { bolster, weave } from './lounge.js'
import { footprint } from './contact.js'

const half = Math.PI / 2
const signs = [-1, 1]

function ottoman(p, fabric, seat) {
  for (const s of signs)
    for (const d of signs) {
      cylinder(p, black, s * 0.168, 0.032, d * 0.168, 0.022, 0.062, 10)
      footprint(p, s * 0.168, 0, d * 0.168, 0.044)
    }
  const shape = (m, section) => {
    const g = new T.LatheGeometry(
      section.map(([x, y]) => new T.Vector2(x, y)),
      40,
    )
    const { position, uv } = g.attributes
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i),
        z = position.getZ(i)
      if (Math.hypot(x, z) < 0.284 && position.getY(i) > 0.4) uv.setXY(i, 0.5 + x, 0.5 + z)
      else uv.setXY(i, 0.03 + uv.getX(i) * 0.94, position.getY(i) * 1.36)
    }
    mesh(p, g, m, 0, 0, 0)
  }
  shape(fabric, [
    [0, 0.052],
    [0.248, 0.052],
    [0.275, 0.056],
    [0.283, 0.068],
    [0.287, 0.107],
    [0.289, 0.328],
    [0.287, 0.348],
    [0.29, 0.352],
    [0.29, 0.355],
    [0.285, 0.358],
    [0.276, 0.367],
    [0, 0.368],
  ])
  shape(seat, [
    [0, 0.365],
    [0.276, 0.365],
    [0.287, 0.377],
    [0.292, 0.399],
    [0.291, 0.431],
    [0.285, 0.445],
    [0.281, 0.448],
    [0.284, 0.451],
    [0.282, 0.453],
    [0.264, 0.46],
    [0.22, 0.464],
    [0.114, 0.467],
    [0, 0.465],
  ])
}

function papasan(p) {
  const pile = tex('paint.jpg', 3.1, 3.1, false)
  const wool = new T.MeshPhysicalMaterial({
    color: 0xffe9d1,
    map: tex('weave.jpg', 1.87, 1.87),
    roughness: 0.87,
    sheen: 0.71,
    sheenRoughness: 0.68,
    sheenColor: 0xe9ded3,
    bumpMap: pile,
    bumpScale: 0.00175,
  })
  const cover = mat(0x342d32, 0.8)
  const profile = []
  for (let i = 0; i <= 56; i++) {
    const r = i * 0.008
    profile.push(new T.Vector2(r, 0.235 * (r / 0.448) ** 2.8))
  }
  profile.push(new T.Vector2(0.457, 0.246), new T.Vector2(0.466, 0.241), new T.Vector2(0.471, 0.224))
  const shell = group(p, 0, 0.405, 0)
  shell.rotation.x = 0.703
  const bowl = new T.LatheGeometry(profile.reverse(), 192)
  const { position: pos } = bowl.attributes
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      z = pos.getZ(i),
      r = Math.hypot(x, z)
    const angle = Math.atan2(x, z)
    const fold = 10 * angle + 0.44 * Math.sin(3 * angle + 2 * r) + r * 0.85
    const pleat = Math.cos(fold) * 0.013 + Math.sin(2 * fold + 0.75) * 0.006
    const dent = 0.043 * Math.exp(-83 * (r - 0.325) ** 2) * Math.pow(Math.max(0, Math.sin(fold)), 7)
    const give = 1 - T.MathUtils.smoothstep(r, 0.384, 0.448)
    const rim = 0.008 * Math.exp(-11500 * (r - 0.416) ** 2)
    const bunch = Math.sin(26 * angle + r * 16) * Math.sin(5 * angle - 22 * r)
    const foldOver = 0.018 * Math.sin(6 * angle + 0.47 * Math.sin(3 * angle))
    pos.setY(i, pos.getY(i) + (pleat * r * 2.8 - dent + 0.007 * bunch * r + foldOver * r * 2) * give - rim)
    const bias = 1 + 0.019 * Math.cos(4 * angle + 1.2) * give
    pos.setX(i, x * bias)
    pos.setZ(i, z * bias)
    bowl.attributes.uv.setXY(i, x + 0.5, z + 0.5)
  }
  bowl.computeVertexNormals()
  mesh(shell, bowl, wool, 0, 0, 0)
  const seam = new T.TorusGeometry(0.449, 0.0019, 6, 144)
  mesh(shell, seam, mat(0xd5bea4, 0.84), 0, 0.237, 0).rotation.x = half
  const edging = new T.TorusGeometry(0.462, 0.005, 7, 84)
  mesh(shell, edging, cover, 0, 0.246, 0).rotation.x = half
  mesh(
    shell,
    new T.LatheGeometry(
      [
        [0, -0.039],
        [0.15, -0.031],
        [0.28, 0.01],
        [0.415, 0.118],
        [0.473, 0.209],
        [0.475, 0.23],
        [0.47, 0.247],
        [0.461, 0.248],
        [0.453, 0.24],
      ].map(([x, y]) => new T.Vector2(x, y)),
      72,
    ),
    cover,
    0,
    0,
    0,
  )
  for (const s of signs) {
    const frame = [
      [-0.308, 0.501 - 0.169 * s, 0.079 + 0.2 * s],
      [-0.334, 0.367 - 0.099 * s, 0.049 + 0.159 * s],
      [-0.323 + 0.013 * s, 0.201, 0.013],
      [-0.316, 0.059, -0.198 * s],
      [-0.303, 0.023, -0.23 * s],
      [-0.272, 0.012, -0.243 * s],
      [-0.182, 0.012, -0.243 * s],
      [0.182, 0.012, -0.243 * s],
      [0.272, 0.012, -0.243 * s],
      [0.303, 0.023, -0.23 * s],
      [0.316, 0.059, -0.198 * s],
      [0.323 - 0.013 * s, 0.201, 0.013],
      [0.334, 0.367 - 0.099 * s, 0.049 + 0.159 * s],
      [0.308, 0.501 - 0.169 * s, 0.079 + 0.2 * s],
    ]
    tube(p, black, frame, 0.011, 10)
    footprint(p, 0, 0, -0.243 * s, 0.535, 0.02, 0.01)
    cylinder(p, steel, 0.323 * s, 0.201, 0.013, 0.019, 0.048, 10).rotation.z = half
  }
}

function tv(p) {
  const at = group(p, 6.9, 1.826, 33.84, -2.173)
  const screen = mat(0x0f1016, 0.116, 0.37, {
    bumpMap: tex('paint.jpg', 0.78, 0.58, false),
    bumpScale: 0.000022,
  })
  mesh(at, easedBox(1.238, 0.734, 0.089, 0.02), black, 0, 0, -0.047)
  mesh(at, easedBox(1.247, 0.733, 0.015, 0.006), matte, 0, 0, -0.011)
  mesh(at, easedBox(1.245, 0.731, 0.018, 0.006), black, 0, 0, 0)
  plane(at, screen, 0, 0.005, 0.011, 1.196, 0.676)
  box(at, steel, 0, -0.35, 0.011, 0.082, 0.008, 0.004)
  box(at, rubber, 0.508, -0.353, 0.014, 0.064, 0.009, 0.008)
  const glow = mat(0xad3025, 0.4, 0, { emissive: 0xf12313, emissiveIntensity: 1.6 })
  box(at, glow, 0.529, -0.353, 0.019, 0.003, 0.003, 0.003)
  box(p, black, 7.331, 1.83, 34.123, 0.091, 0.311, 0.356)
  box(at, rubber, 0, 0, -0.302, 0.072, 0.078, 0.468)
  box(at, black, 0, 0, -0.103, 0.474, 0.276, 0.037)
  power(group(p, 7.37, 0, 33.665, -half), 0, 0.32, 0)
  power(group(p, 7.37, 0, 32.532, -half), 0, 0.32, 0)
  for (const [x, z, points] of [
    [
      7.334,
      33.665,
      [
        [6.95, 1.555, 33.916],
        [7.084, 1.33, 33.852],
        [7.26, 0.824, 33.817],
        [7.295, 0.356, 33.742],
      ],
    ],
    [
      7.334,
      32.532,
      [
        [7.026, 1.566, 33.808],
        [7.159, 1.247, 33.592],
        [7.306, 0.775, 33.158],
        [7.301, 0.233, 32.77],
      ],
    ],
  ]) {
    tube(p, rubber, [...points, [x, 0.338, z]], 0.006, 8)
    box(p, rubber, x, 0.338, z, 0.059, 0.034, 0.032)
  }
}

export function seating(p, block) {
  const fabric = weave('moss', { dye: [116, 134, 122], edge: '#3d5b57', piping: '#738678' })
  fabric.userData.albedo = [0.188, 0.231, 0.194]
  fabric.sheenColor.set(0xb9c3b7)
  const seat = weave('seat', { dye: [133, 127, 122], edge: '#4d4845', piping: '#89827e' })
  seat.userData.albedo = [0.234, 0.222, 0.212]
  seat.sheenColor.set(0xc4bfb6)
  let position = 0
  const row = (x, z, yaw, n) => {
    const g = group(p, x, 0, z, yaw)
    const length = n * 0.737
    const side = Math.abs(Math.sin(yaw)) > 0.5
    block(x, z, side ? 0.789 : length, side ? length : 0.789)
    for (let i = 0; i < n; i++) {
      const a = group(g, (i - (n - 1) / 2) * 0.737, 0, 0)
      for (const s of signs)
        for (const t of signs) {
          const x = 0.299 * s,
            z = 0.315 * t
          box(a, steel, x, 0.064, z, 0.042, 0.111, 0.047, 0.004)
          box(a, rubber, x, 0.009, z, 0.046, 0.018, 0.051, 0.004)
          footprint(a, x, 0, z, 0.043, 0.054, 0.005)
        }
      const phase = position++ * 0.217
      box(a, black, 0, 0.11, 0, 0.717, 0.039, 0.753)
      mesh(a, bolster(0.73, 0.232, 0.785, 0.036, 'support', phase), fabric, 0, 0.228, 0)
      const cushion = mesh(a, bolster(0.716, 0.129, 0.61, 0.049, 'seat', phase), seat, 0, 0.407, 0.08)
      cushion.rotation.y = 0.008 * Math.cos(2 * position)
      const back = mesh(a, bolster(0.717, 0.602, 0.184, 0.069, 'back', phase), fabric, 0, 0.627, -0.264)
      back.scale.set(1, 1, 0.79)
      back.rotation.x = -0.082 + 0.011 * Math.cos(phase * 7)
      back.rotation.y = 0.017 * Math.sin(3.52 * position)
    }
  }
  row(3.216, 32.598, half, 3)
  row(4.804, 33.942, Math.PI, 3)
  row(6.804, 32.956, -half, 2)
  row(4.82, 26.902, 0, 4)
  for (const [x, z] of [
    [4.514, 32.45],
    [5.277, 32.62],
    [4.963, 31.862],
  ]) {
    ottoman(group(p, x, 0, z), fabric, seat)
    block(x, z, 0.56, 0.56)
  }
  papasan(group(p, 3.396, 0, 29.657, 1.009))
  block(3.476, 29.726, 0.896, 0.915)
  tv(p)
  block(6.855, 33.993, 1.132, 0.72, true)
}
