import * as T from 'three'
import { box, mesh, group, plane, mat as material } from './kit.js'

const H = 3.66
const UP = new T.Vector3(0, 1, 0)
const vec = (x, y, z) => new T.Vector3(x, y, z)
// A repeating eight-foot sample of 12" mineral-fibre tiles. The pores are
// clustered in short, irregular fissures, with a raised rim on the bright side.
function acousticTile() {
  const size = 1024,
    pitch = size / 8
  let seed = 497
  const random = () => ((seed = Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const data = new Uint8Array(size * size * 4)
  const tiles = Array.from({ length: 64 }, () => ({
    tone: random() * 13 - 7,
    age: random() ** 4 * 9,
    shift: random() * 0.54 - 0.27,
    slope: random() * 7 - 3.5,
  }))
  const joint = [73, 27, -7, -2]
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = (x + y * size) * 4
      const tile = tiles[(x >> 7) + 8 * (y >> 7)]
      const u = x % pitch,
        v = y % pitch
      const seam = Math.min(u, v)
      const weather = 2.7 * Math.sin(((x + y) * Math.PI) / 128) * Math.cos(((x - y) * Math.PI) / 256)
      const value =
        239 +
        tile.tone +
        tile.slope * ((u + v) / pitch - 1) +
        weather +
        13 * (random() - 0.5) -
        (joint[seam] || 0) * (1 + tile.shift)
      data[i] = Math.min(255, value)
      data[i + 1] = Math.min(255, value - tile.age * 0.49)
      data[i + 2] = Math.min(255, value - tile.age)
      data[i + 3] = 255
    }
  }
  for (let i = 0; i < 17800; i++) {
    let x = random() * size,
      y = random() * size
    const dx = random() * 2 - 1,
      dy = random() * 2 - 1
    const contrast = 21 + 90 * random()
    for (let j = 0, n = random() ** 2 * 7; j < n; j++) {
      const p = (((x | 0) & 1023) + ((y | 0) & 1023) * size) * 4
      for (let c = p; c < p + 3; c++) {
        data[c] = Math.max(data[c] - contrast, 110)
        data[c + 4] = Math.min(data[c + 4] + 10, 255)
      }
      x += dx + 0.75 * (random() - 0.5)
      y += dy + 0.75 * (random() - 0.5)
    }
  }
  const tex = texture(data, size, size)
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.repeat.set(7, 9)
  return material(0xe7e4dc, 0.91, 0, { map: tex, bumpMap: tex, bumpScale: 0.001 })
}

function texture(data, w, h) {
  const tex = new T.DataTexture(data, w, h)
  tex.colorSpace = T.SRGBColorSpace
  tex.generateMipmaps = true
  tex.magFilter = T.LinearFilter
  tex.minFilter = T.LinearMipmapLinearFilter
  tex.anisotropy = 8
  tex.needsUpdate = true
  return tex
}

function drum(parent, mat, x, y, z, radius, height, segments = 16, base = radius) {
  return mesh(parent, new T.CylinderGeometry(radius, base, height, segments), mat, x, y, z)
}
function rod(parent, mat, a, b, r, segments = 8) {
  const A = vec(...a),
    B = vec(...b)
  const center = A.clone().lerp(B, 0.5)
  const obj = drum(parent, mat, center.x, center.y, center.z, r, A.distanceTo(B), segments)
  obj.quaternion.setFromUnitVectors(UP, B.sub(A).normalize())
  return obj
}
function cable(parent, mat, points, r = 0.006) {
  const path = new T.CatmullRomCurve3(points.map((p) => vec(...p)))
  return mesh(parent, new T.TubeGeometry(path, points.length * 3, r, 6, false), mat, 0, 0, 0)
}

// A prismatic lens in front of parallel fluorescent tubes. Falloff at both
// tube caps, different lamp ages and the tiny refracting diamonds all show
// through the frosted plastic without adding dozens of local light sources.
function diffuser(strip) {
  const w = strip ? 1024 : 512,
    h = strip ? 256 : 512
  const data = new Uint8Array(w * h * 4)
  const lamps = strip ? [1, 0.89] : [0.93, 1, 0.92, 0.98]
  const edges = (f) => 1 - Math.exp(-Math.min(f, 1 - f) * 34)
  for (let y = 0; y < h; y++) {
    const v = (y + 0.5) / h
    const row = v * lamps.length
    const spill = lamps.reduce((s, b, n) => s + b * Math.exp(-6.7 * (row - n - 0.5) ** 2), 0)
    for (let x = 0; x < w; x++) {
      const u = (x + 0.5) / w
      const p = 4 * (x + y * w)
      const bevel = edges(v) * edges(u)
      const diamond = Math.abs(((x + y) % 7) - 3) + Math.abs(((x - y + w * 7) % 7) - 3)
      const age = 1 - 0.12 * Math.exp(-14 * u) - 0.05 * Math.exp(-20 * (1 - u))
      const val = (119 + 75 * spill + 8 * diamond) * (0.48 + 0.52 * bevel) * age
      const tint = Math.cos(row * Math.PI)
      data[p] = Math.min(255, val + 3 * tint)
      data[p + 1] = Math.min(255, val)
      data[p + 2] = Math.min(255, val - 5 * tint - 7 * (1 - bevel))
      data[p + 3] = 255
    }
  }
  const lens = texture(data, w, h)
  return material(0xbabac1, 0.42, 0, {
    emissive: 0xfff3dd,
    emissiveIntensity: 1.36,
    emissiveMap: lens,
    map: lens,
    bumpMap: lens,
    bumpScale: 0.00061,
  })
}

// A pressed-steel perimeter section with softly rolled corners. Each ring
// follows the fixture outline and the joints stay below the prismatic face.
function housing(parent, mat, w, d, profile) {
  const vertices = [],
    uv = [],
    faces = []
  const perRing = 16
  for (let layer = 0; layer < profile.length; layer++) {
    const [inset, drop] = profile[layer]
    const r = 0.008
    for (let q = 0; q < 4; q++) {
      for (let j = 0; j <= 3; j++) {
        const theta = (q + j / 3) * Math.PI * 0.5
        const x = (q === 0 || q === 3 ? 1 : -1) * (w * 0.5 - inset - r) + Math.cos(theta) * r
        const z = (q < 2 ? 1 : -1) * (d * 0.5 - inset - r) + Math.sin(theta) * r
        vertices.push(x, -drop, z)
        uv.push(x / w + 0.5, z / d + 0.5)
        if (layer > 0) {
          const a = (layer - 1) * perRing + q * 4 + j
          const b = (layer - 1) * perRing + ((q * 4 + j + 1) % perRing)
          faces.push(a, b, b + perRing, a, b + perRing, a + perRing)
        }
      }
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(faces)
  geo.computeVertexNormals()
  mesh(parent, geo, mat, 0, 0, 0)
}

function panel(parent, palette, x, z, w, d) {
  const { enamel, rubber, milk, strip, trim, nickel } = palette
  const g = group(parent, x, H, z)
  box(g, enamel, 0, -0.024, 0, w - 0.024, 0.048, d - 0.024)
  box(g, rubber, 0, -0.048, 0, w - 0.019, 0.004, d - 0.019)
  housing(g, enamel, w, d, [
    [0.017, 0.05],
    [0.004, 0.05],
    [0.001, 0.053],
    [0, 0.056],
    [0, 0.089],
    [0.002, 0.096],
    [0.005, 0.101],
    [0.008, 0.104],
    [0.016, 0.105],
    [0.02, 0.102],
    [0.021, 0.096],
  ])
  box(g, rubber, 0, -0.091, 0, w - 0.029, 0.013, d - 0.029)
  plane(g, w > 0.8 ? strip : milk, 0, -0.098, 0, w - 0.036, d - 0.036, 0, Math.PI / 2, 0.15)
  for (const sign of [-1, 1]) {
    for (const q of [-1, 1]) {
      box(g, trim, q * w * 0.36, -0.056, (sign * d) / 2, 0.028, 0.045, 0.004)
      box(g, nickel, q * w * 0.36, -0.074, sign * (d / 2 + 0.002), 0.026, 0.009, 0.008)
      rod(
        g,
        rubber,
        [q * w * 0.36, -0.061, sign * (d / 2 + 0.001)],
        [q * w * 0.36, -0.061, sign * (d / 2 + 0.004)],
        0.004,
        6,
      )
    }
  }
}

function fan(parent, palette, x, z, azimuth) {
  const { nickel, rubber, blade, trim } = palette
  const g = group(parent, x, H, z)
  drum(g, nickel, 0, -0.028, 0, 0.071, 0.056, 20, 0.048)
  drum(g, rubber, 0, -0.066, 0, 0.03, 0.036)
  const profile = [
    [0.022, -0.184],
    [0.065, -0.184],
    [0.092, -0.17],
    [0.104, -0.162],
    [0.115, -0.15],
    [0.122, -0.145],
    [0.122, -0.14],
    [0.119, -0.137],
    [0.119, -0.105],
    [0.122, -0.101],
    [0.122, -0.097],
    [0.108, -0.084],
    [0.062, -0.074],
    [0.019, -0.074],
  ].map((p) => new T.Vector2(...p))
  mesh(g, new T.LatheGeometry(profile, 24), nickel, 0, 0, 0)
  drum(g, rubber, 0, -0.19, 0, 0.068, 0.016, 20)
  drum(g, nickel, 0, -0.217, 0, 0.045, 0.052, 20, 0.039)
  drum(g, trim, 0, -0.243, 0, 0.04, 0.007)
  drum(g, nickel, 0, -0.251, 0, 0.018, 0.011, 16, 0.013)
  drum(g, trim, 0, -0.259, 0, 0.013, 0.005, 10, 0.007)
  for (const y of [-0.103, -0.136]) drum(g, trim, 0, y, 0, 0.12, 0.002, 28)
  for (let i = 0; i < 3; i++) {
    const a = (i * 2 * Math.PI) / 3
    drum(g, rubber, 0.029 * Math.sin(a), -0.248, 0.029 * Math.cos(a), 0.003, 0.003, 6)
  }
  rod(g, trim, [0.031, -0.238, 0], [0.032, -0.373, 0], 0.0017, 5)
  drum(g, nickel, 0.032, -0.383, 0, 0.007, 0.022, 10, 0.011)
  drum(g, trim, 0.032, -0.396, 0, 0.011, 0.005, 10, 0.007)
  for (let i = 0; i < 12; i++) drum(g, nickel, 0.032, -0.254 - 0.01 * i, 0, 0.0026, 0.003, 5)
  for (let i = 0; i < 5; i++) {
    const arm = group(g, 0, -0.19, 0)
    arm.rotation.y = azimuth + i * Math.PI * 0.4
    box(arm, nickel, 0.108, 0, 0, 0.124, 0.011, 0.024)
    box(arm, nickel, 0.14, 0.005, 0, 0.069, 0.01, 0.041).rotation.z = 0.13
    const wing = group(arm, 0.163, 0.009, 0)
    wing.rotation.x = 0.18
    const shape = new T.Shape()
    shape.moveTo(0, -0.048)
    shape.lineTo(0.487, -0.066)
    shape.quadraticCurveTo(0.505, -0.066, 0.505, -0.047)
    shape.lineTo(0.505, 0.047)
    shape.quadraticCurveTo(0.505, 0.066, 0.487, 0.066)
    shape.lineTo(0, 0.048)
    shape.closePath()
    mesh(
      wing,
      new T.ExtrudeGeometry(shape, {
        depth: 0.006,
        curveSegments: 3,
        bevelThickness: 0.001,
        bevelSize: 0.001,
        bevelSegments: 1,
      }),
      blade,
      0,
      0,
      0,
    ).rotation.x = -Math.PI / 2
    drum(wing, nickel, 0.026, -0.004, 0, 0.036, 0.009, 12)
    for (const sign of [-1, 1]) drum(wing, rubber, 0.034, -0.01, 0.018 * sign, 0.004, 0.004, 6)
    for (let j = 0; j < 4; j++) {
      const slot = group(arm, 0, 0, 0)
      slot.rotation.y = j * Math.PI * 0.1
      box(slot, rubber, 0.102, 0.027, 0, 0.017, 0.004, 0.009).rotation.z = 0.62
    }
  }
}

function vent(parent, palette, x, z) {
  const { enamel, rubber } = palette
  const g = group(parent, x, H, z)
  box(g, enamel, 0, -0.006, 0, 0.54, 0.012, 0.54)
  box(g, rubber, 0, -0.013, 0, 0.455, 0.006, 0.455)
  for (let i = 0; i < 4; i++) {
    const side = 0.46 - 0.086 * i
    for (let j = 0; j < 4; j++) {
      const louvre = group(g, 0, 0, 0)
      louvre.rotation.y = j * Math.PI * 0.5
      const vane = box(louvre, enamel, side / 2 - 0.014, -0.03, 0, 0.044, 0.006, side - 0.02)
      vane.rotation.z = 0.61
    }
  }
  box(g, enamel, 0, -0.04, 0, 0.121, 0.016, 0.121)
}

function sensor(parent, palette, x, z) {
  const { enamel, rubber, trim } = palette
  const g = group(parent, x, H, z)
  drum(g, enamel, 0, -0.01, 0, 0.079, 0.02, 18)
  drum(g, trim, 0, -0.029, 0, 0.069, 0.018, 18)
  drum(g, enamel, 0, -0.044, 0, 0.068, 0.014, 18, 0.052)
  drum(g, trim, 0, -0.052, 0, 0.027, 0.003)
  drum(g, enamel, 0, -0.055, 0, 0.025, 0.005, 18, 0.021)
  drum(g, palette.indicator, 0.016, -0.058, 0, 0.003, 0.002, 8)
  for (let j = 0; j < 16; j++) {
    const a = (j * Math.PI) / 8
    box(g, enamel, 0.068 * Math.sin(a), -0.028, 0.068 * Math.cos(a), 0.008, 0.019, 0.005).rotation.y = a
  }
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6
    box(g, rubber, 0.041 * Math.sin(a), -0.051, 0.041 * Math.cos(a), 0.009, 0.002, 0.011).rotation.y = a
  }
}

function sprinkler(parent, { enamel, trim, nickel }, x, z) {
  const g = group(parent, x, H, z)
  drum(g, enamel, 0, -0.004, 0, 0.044, 0.008, 12, 0.036)
  drum(g, trim, 0, -0.013, 0, 0.022, 0.011, 8, 0.013)
  drum(g, nickel, 0, -0.029, 0, 0.004, 0.024, 6)
  for (const sign of [-1, 1]) {
    rod(g, trim, [sign * 0.014, -0.014, 0], [sign * 0.009, -0.045, 0], 0.0027, 5)
  }
  drum(g, nickel, 0, -0.046, 0, 0.019, 0.004, 10)
}

function projector(parent, palette) {
  const { enamel, rubber, nickel, optics, trim } = palette
  const g = group(parent, 0, H, -4.575)
  box(g, enamel, 0, -0.016, 0, 0.24, 0.032, 0.15)
  drum(g, nickel, 0, -0.19, 0, 0.024, 0.335)
  drum(g, rubber, 0, -0.35, 0, 0.036, 0.029)
  box(g, trim, 0, -0.39, 0, 0.26, 0.047, 0.16)
  cable(g, rubber, [
    [0.092, -0.021, 0],
    [0.023, -0.19, 0.033],
    [0.045, -0.34, 0.073],
    [0.062, -0.42, 0.209],
    [0.073, -0.49, 0.235],
    [0.073, -0.51, 0.166],
  ])
  cable(
    g,
    trim,
    [
      [-0.091, -0.019, 0],
      [-0.026, -0.146, 0.018],
      [-0.031, -0.347, 0.045],
      [-0.089, -0.41, 0.172],
      [-0.084, -0.517, 0.209],
      [-0.043, -0.493, 0.169],
    ],
    0.004,
  )
  box(g, rubber, 0, -0.477, 0.17, 0.27, 0.066, 0.009, 0.004)
  for (let i = 0; i < 6; i++) box(g, trim, -0.098 + i * 0.039, -0.475, 0.176, 0.031, 0.021, 0.009)
  box(g, enamel, 0, -0.467, 0, 0.46, 0.111, 0.34, 0.019)
  box(g, trim, 0, -0.527, 0, 0.453, 0.009, 0.333)
  box(g, enamel, 0, -0.54, 0, 0.447, 0.018, 0.326, 0.008)
  drum(g, rubber, -0.112, -0.475, -0.178, 0.057, 0.043, 24).rotation.x = Math.PI / 2
  drum(g, nickel, -0.112, -0.475, -0.195, 0.053, 0.009, 24).rotation.x = Math.PI / 2
  drum(g, optics, -0.112, -0.475, -0.201, 0.045, 0.004, 24).rotation.x = Math.PI / 2
  for (let j = 0; j < 28; j++) box(g, rubber, 0.23, -0.471, j * 0.009 - 0.114, 0.003, 0.079, 0.004)
  for (let j = 0; j < 8; j++) box(g, trim, 0.103, -0.506 + j * 0.009, -0.17, 0.177, 0.004, 0.003)
  box(g, rubber, 0.203, -0.464, -0.17, 0.011, 0.024, 0.003)
}

// Two short pipe battens assembled from the details in TAMS's stage photos.
function batten(parent, palette, x) {
  const { rubber, black, trim, nickel, optics } = palette
  const g = group(parent, x, H, 3.89)
  box(g, trim, 0, -0.022, -0.29, 2.66, 0.044, 0.08)
  rod(g, black, [-1.435, -0.338, 0], [1.435, -0.338, 0], 0.021, 14)
  for (const sign of [-1, 1]) {
    const s = sign * 1.15
    box(g, trim, s, -0.013, 0, 0.11, 0.026, 0.11)
    rod(g, nickel, [s, -0.01, 0], [s, -0.335, 0], 0.006)
    rod(g, rubber, [s, -0.018, -0.27], [s, -0.33, 0], 0.007)
    box(g, black, s, -0.339, 0, 0.043, 0.067, 0.056)
  }
  for (let i = -2; i <= 2; i++) {
    const b = i * 0.495
    const lamp = group(g, b, -0.339, 0)
    lamp.rotation.y = -0.083 * x - i * 0.17
    const pitch = 0.33 + 0.052 * (i + 2)
    box(lamp, black, 0, 0, 0, 0.046, 0.065, 0.062)
    box(lamp, black, 0, -0.05, 0, 0.234, 0.021, 0.026)
    for (const s of [-1, 1]) {
      box(lamp, black, 0.111 * s, -0.133, 0, 0.011, 0.18, 0.029)
      rod(lamp, trim, [s * 0.084, -0.21, 0], [s * 0.126, -0.21, 0], 0.019)
      rod(lamp, black, [s * 0.121, -0.21, 0], [s * 0.137, -0.21, 0], 0.029)
    }
    const head = group(lamp, 0, -0.21, 0)
    head.rotation.x = pitch
    drum(head, black, 0, 0, 0, 0.094, 0.31, 18).rotation.x = Math.PI / 2
    drum(head, black, 0, 0, -0.175, 0.093, 0.053, 18, 0.057).rotation.x = Math.PI / 2
    for (const at of [-0.139, -0.111, 0.111, 0.15]) {
      drum(head, rubber, 0, 0, at, 0.098, 0.013, 18).rotation.x = Math.PI / 2
    }
    box(head, black, 0, 0, 0.161, 0.203, 0.203, 0.01)
    drum(head, rubber, 0, 0, 0.169, 0.091, 0.014, 18).rotation.x = Math.PI / 2
    drum(head, optics, 0, 0, 0.177, 0.084, 0.006, 18).rotation.x = Math.PI / 2
    box(head, nickel, 0.044, 0.022, -0.199, 0.026, 0.035, 0.006)
    const path = [
      [b, -0.032, -0.29],
      [b - 0.051, -0.335, -0.073],
      [b - 0.17, -0.368, 0.025],
      [b - 0.179, -0.49, -0.12],
      [b - 0.12, -0.657 - 0.052 * (i % 2), -0.263],
      [b, -0.521, -0.144],
    ]
    cable(g, rubber, path, 0.007)
    box(g, black, b, -0.054, -0.29, 0.073, 0.038, 0.057)
    // An independent steel safety tether loops back over each pipe clamp.
    cable(
      g,
      trim,
      [
        [b + 0.031, -0.319, 0],
        [b + 0.073, -0.331, 0.03],
        [b + 0.114, -0.526, 0.054],
        [b + 0.083, -0.649, 0.034],
        [b - 0.051, -0.556, 0],
      ],
      0.0027,
    )
  }
}

export function ceiling(scene) {
  const palette = {
    enamel: material(0xdeddd5, 0.51, 0.075),
    indicator: material(0xd63021, 0.25, 0.08),
    milk: diffuser(false),
    strip: diffuser(true),
    trim: material(0x8b8a84, 0.56, 0.32),
    nickel: material(0xbebbb4, 0.29, 0.76),
    blade: material(0x888683, 0.41, 0.39),
    black: material(0x303237, 0.46, 0.42),
    rubber: material(0x151518, 0.72, 0.04),
    optics: material(0x272e39, 0.105, 0.47),
  }
  plane(scene, acousticTile(), 2.44, H, 0, 17.08, 21.96, 0, Math.PI / 2, 0.09)
  for (const x of [-4.575, -1.525, 1.525, 4.575]) {
    for (let i = -3; i <= 3; i++) panel(scene, palette, x, 3.05 * i, 0.61, 0.61)
  }
  for (const x of [7.32, 9.76]) {
    for (const z of [-8.54, -5.185, -1.83, 1.83, 5.185, 8.54]) {
      panel(scene, palette, x, z, 1.22, 0.3)
    }
  }
  for (const x of [-3.355, 3.355]) {
    for (const z of [-7.625, -1.525, 1.525, 7.625]) fan(scene, palette, x, z, x + z * 0.27)
  }
  for (const x of [-5.185, 5.185, 8.54]) {
    for (const z of [-7.625, -1.525, 4.88, 7.625]) vent(scene, palette, x, z)
  }
  for (const z of [-7.625, 0, 7.625]) {
    sensor(scene, palette, 0, z)
    sensor(scene, palette, 8.54, z + 1.22)
  }
  for (const x of [-2.745, 2.745]) batten(scene, palette, x)
  for (const x of [-3.965, 0, 3.965, 8.54]) {
    for (const z of [-9.76, -6.1, -2.44, 1.22, 4.88, 8.54]) {
      if (x === 0 || x > 6) sprinkler(scene, palette, x, z - 0.61)
      else sprinkler(scene, palette, x, z + 0.61)
    }
  }
  projector(scene, palette)
}
