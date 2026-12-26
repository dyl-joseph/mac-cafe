import { cylinder, group, mat, tex } from './kit.js'
import { aged, enamel, iron, trim } from './facadeStone.js'
import { steel, stud, tube, rubber } from './fixtures.js'
import { footprint } from './contact.js'
import { serviceVan } from './serviceVan.js'

const half = Math.PI / 2
const galvanized = mat(0xabb0ab, 0.49, 0.37, { bumpMap: tex('paint.jpg', 2, 1, false), bumpScale: 0.00045 })
const green = mat(0x345149, 0.61, 0.28, { bumpMap: galvanized.bumpMap, bumpScale: 0.0006 })
const blue = mat(0x355a9f, 0.6, 0.29, { bumpMap: galvanized.bumpMap, bumpScale: 0.0006 })
const reflector = mat(0xd7aa46, 0.38, 0.19)

function bin(p, block, x, z, paint) {
  const a = group(p, x, 0, z, Math.PI)
  block(x, z, 2.077, 1.375)
  trim(a, paint, 0, 0.72, 0, 1.821, 1.231, 1.268, 0.16)
  for (const s of [-1, 1]) {
    for (const t of [-1, 1]) {
      trim(a, paint, 0.919 * s, 0.714, 0.606 * t, 0.093, 1.343, 0.093)
      trim(a, iron, 0.81 * s, 0.067, 0.54 * t, 0.19, 0.124, 0.201)
      footprint(a, 0.81 * s, 0, 0.54 * t, 0.19, 0.201, 0.008)
      trim(a, paint, 0.63 * s, 0.723, 0.637 * t, 0.044, 1.117, 0.025)
    }
    trim(a, paint, 0.995 * s, 0.878, 0, 0.153, 0.283, 1.374)
    trim(a, rubber, 0.998 * s, 0.878, 0.69, 0.117, 0.22, 0.009)
    trim(a, paint, 0.934 * s, 1.329, 0, 0.088, 0.148, 1.382)
    trim(a, reflector, 0.817 * s, 1.158, 0.64, 0.063, 0.111, 0.013)
    const lid = group(a, 0.461 * s, 1.418, 0, 0.0)
    lid.rotation.x = 0.082
    trim(lid, rubber, 0, 0, 0, 0.914, 0.065, 1.396)
    for (let j = -3; j <= 3; j++) trim(lid, iron, j * 0.119, 0.034, 0, 0.054, 0.049, 1.276)
    tube(
      lid,
      rubber,
      [
        [-0.125, -0.01, 0.62],
        [-0.124, 0.033, 0.691],
        [-0.102, 0.047, 0.723],
        [0.102, 0.047, 0.723],
        [0.124, 0.033, 0.691],
        [0.125, -0.01, 0.62],
      ],
      0.014,
    )
    cylinder(a, galvanized, 0.467 * s, 1.482, -0.648, 0.032, 0.985, 10).rotation.z = half
  }
  for (const y of [0.157, 1.312]) trim(a, paint, 0, y, 0, 1.961, 0.069, 1.357)
  trim(a, enamel, -0.183, 0.788, 0.641, 0.364, 0.22, 0.01)
  for (let i = 0; i < 3; i++)
    trim(a, iron, -0.183, 0.829 - i * 0.046, 0.65, i === 2 ? 0.154 : 0.291, 0.017, 0.005)
}

function fan(p, x, y) {
  const a = group(p, x, y, 0.224)
  trim(a, galvanized, 0, 0, 0, 1.039, 0.818, 0.449)
  stud(a, iron, -0.096, 0, 0.235, 0.347, 0.037, 28)
  for (let j = -7; j <= 7; j++) {
    const z = j * 0.041
    trim(a, galvanized, -0.096, z, 0.26, 2 * Math.sqrt(0.337 ** 2 - z ** 2), 0.012, 0.009)
  }
  stud(a, galvanized, -0.096, 0, 0.268, 0.076, 0.018, 16)
  for (let j = 0; j < 3; j++)
    trim(a, galvanized, -0.096, 0, 0.263, 0.015, 0.689, 0.01).rotation.z = (Math.PI * j) / 3
  for (let j = 0; j < 5; j++) trim(a, iron, 0.374, 0.18 - j * 0.042, 0.226, 0.104, 0.012, 0.01)
  for (const s of [-1, 1]) {
    trim(a, galvanized, s * 0.372, -0.435, 0, 0.071, 0.072, 0.524)
    tube(
      a,
      iron,
      [
        [s * 0.372, -0.457, 0.2],
        [s * 0.372, -0.838, -0.225],
      ],
      0.018,
    )
  }
}

function canopy(p, block) {
  const a = group(p, 12.725, 0, -11.355, Math.PI)
  trim(a, galvanized, 0, 3.32, 0.391, 7.069, 0.144, 2.842, 0.38)
  trim(a, galvanized, 0, 3.258, 1.811, 7.11, 0.294, 0.064, 0.31)
  for (let j = -13; j <= 13; j++) trim(a, steel, j * 0.252, 3.217, 0.364, 0.047, 0.069, 2.786)
  for (const s of [-1, 1]) {
    trim(a, galvanized, 3.396 * s, 1.625, 1.561, 0.121, 3.25, 0.121)
    trim(a, aged, 3.396 * s, 0.159, 1.561, 0.29, 0.318, 0.29)
    trim(a, galvanized, 3.517 * s, 3.258, 0.39, 0.092, 0.281, 2.865)
    block(12.725 - s * 3.396, -12.916, 0.31, 0.31, true)
    tube(
      a,
      galvanized,
      [
        [3.396 * s, 2.74, 1.561],
        [s * 2.933, 3.191, 1.561],
      ],
      0.038,
    )
    trim(a, enamel, s * 1.82, 3.168, 0.886, 1.23, 0.062, 0.236)
  }
  trim(a, iron, 0.527, 1.14, 0.018, 1.139, 2.28, 0.062)
  trim(a, enamel, 0.527, 1.11, 0.059, 1.035, 2.221, 0.048)
  trim(a, galvanized, 0.527, 0.153, 0.086, 1.027, 0.274, 0.018)
  stud(a, steel, 0.108, 1.029, 0.094, 0.035, 0.055, 14)
  stud(a, steel, 0.108, 1.029, 0.139, 0.024, 0.053, 14)
  for (const y of [0.22, 1.14, 2.02]) cylinder(a, galvanized, 1.029, y, 0.083, 0.012, 0.116, 10)
  fan(a, -0.797, 2.14)
  for (const x of [-1.445, -1.364, -1.267]) {
    tube(
      a,
      galvanized,
      [
        [x, 0.014, 0.067],
        [x, 1.31, 0.067],
        [x, 1.702, 0.085],
        [x + 0.256, 1.85, 0.081],
      ],
      0.022,
    )
    trim(a, iron, x, 1.27, 0.061, 0.068, 0.034, 0.073)
  }
  const roof = group(p, 5, 4.025, -9.33)
  for (const x of [-3.683, 2.87, 5.07]) {
    cylinder(roof, iron, x, 0.134, -0.174, 0.309, 0.268, 16)
    cylinder(roof, galvanized, x, 0.284, -0.174, 0.4, 0.109, 20)
    cylinder(roof, galvanized, x, 0.376, -0.174, 0.37, 0.087, 20)
    cylinder(roof, steel, x, 0.424, -0.174, 0.307, 0.035, 20)
  }
}

function utilityFence(p, block) {
  const a = group(p, 31.65, 0, -9.82, Math.PI)
  trim(a, green, 0, 1.104, 0, 10.112, 2.209, 0.062)
  for (let i = -5; i <= 5; i++) trim(a, galvanized, i, 1.121, 0.073, 0.084, 2.242, 0.083)
  for (const y of [0.094, 1.922, 2.219]) trim(a, green, 0, y, 0.056, 10.17, 0.087, 0.109)
  for (let i = -36; i <= 36; i++) trim(a, green, i * 0.138, 1.075, 0.056, 0.046, 2.151, 0.076)
  for (const x of [-3, 0, 3]) trim(a, galvanized, x, 1, 0.132, 0.063, 3.49, 0.043).rotation.z = 1.029
  for (const x of [-1, 1]) {
    trim(a, iron, x * 0.25, 1.05, 0.16, 0.51, 0.082, 0.084)
    stud(a, steel, x * 0.154, 1.056, 0.211, 0.019, 0.024, 8)
  }
  for (const x of [27.36, 33.82]) {
    cylinder(p, aged, x, 0.423, -10.59, 0.108, 0.846, 16)
    cylinder(p, reflector, x, 0.724, -10.59, 0.11, 0.088, 16)
    cylinder(p, galvanized, x, 0.847, -10.59, 0.112, 0.033, 16)
    block(x, -10.59, 0.219, 0.219, true)
  }
}

export function serviceYard(p, block) {
  canopy(p, block)
  bin(p, block, 18.49, -12.97, green)
  bin(p, block, 20.86, -13.12, blue)
  serviceVan(p, block)
  utilityFence(p, block)
  for (const x of [-21.46, -7.68, 15.7, 30.71]) {
    trim(p, iron, x, 0.005, -15.461, 0.829, 0.01, 0.426)
    for (let i = -8; i <= 8; i++) trim(p, galvanized, x + i * 0.045, 0.012, -15.461, 0.017, 0.009, 0.38)
    for (const s of [-1, 1]) trim(p, iron, x, 0.013, -15.461 + 0.135 * s, 0.829, 0.012, 0.019)
  }
}
