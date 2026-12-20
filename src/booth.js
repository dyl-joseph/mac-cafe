import { font } from './font.js'
import * as T from 'three'
import { box, canvas, cylinder, group, mat, mesh, plane, tex } from './kit.js'
import {
  alarm,
  black,
  bronze,
  butter,
  ivory,
  matte,
  oak,
  porcelain,
  power,
  plaster,
  rubber,
  steel,
  stud,
  tawny,
  tube,
  wainscot,
  white,
} from './fixtures.js'

const trim = mat(0x876849, 0.49, 0.26)
const tape = mat(0xf4c74c, 0.61)
const metal = mat(0x87847d, 0.38, 0.42)
export const radioFace = -7.79

function windowWall(p) {
  plaster(p, butter, -1.04, 1.125, [[-0.413, 1.307, 0.413, 1.903]])
  wainscot(p, 0.0425, 0, 2.165)
  for (let s of [-1, 1]) {
    box(p, trim, 0.424 * s, 1.605, -0.075, 0.043, 0.664, 0.183)
    box(p, trim, 0, 1.605 + 0.312 * s, -0.075, 0.806, 0.04, 0.183)
    box(p, steel, 0.392 * s, 1.605, -0.104, 0.024, 0.583, 0.061)
    box(p, steel, 0, 1.605 + 0.283 * s, -0.102, 0.763, 0.02, 0.08)
    box(p, black, 0, 1.605 + 0.272 * s, -0.111, 0.763, 0.003, 0.046)
  }
  box(p, white, -0.175, 1.605, -0.105, 0.409, 0.541, 0.016)
  box(p, steel, 0.029, 1.605, -0.104, 0.019, 0.546, 0.033)
  box(p, metal, -0.341, 1.48, -0.086, 0.024, 0.071, 0.023, 0.003)
  box(p, rubber, -0.341, 1.48, -0.074, 0.012, 0.056, 0.002)
  box(p, black, 0, 1.59, -0.617, 1.15, 1.43, 0.09)
  for (let s of [-1, 1]) {
    box(p, rubber, 0.443 * s, 1.604, -0.37, 0.048, 0.838, 0.44)
    box(p, rubber, 0, 1.604 + 0.342 * s, -0.37, 0.877, 0.035, 0.44)
  }
  for (let y of [1.415, 1.52, 1.69]) {
    box(p, black, 0.315, y, -0.442, 0.448, 0.087, 0.216)
    stud(p, metal, 0.131, y, -0.329, 0.012, 0.017)
    box(p, rubber, 0.281, y, -0.334, 0.208, 0.028, 0.008)
  }
  tube(
    p,
    mat(0x246e67),
    [
      [0.015, 1.83, -0.215],
      [0.053, 1.61, -0.2],
      [0.165, 1.255, -0.216],
    ],
    0.006,
  )

  for (let x of [0.517, 0.695, 0.87]) {
    cylinder(p, ivory, x, 1.723, 0.074, 0.014, 2.974)
    for (let y of [0.44, 1.44, 2.611]) {
      cylinder(p, porcelain, x, y, 0.074, 0.016, 0.017)
      box(p, porcelain, x, y, 0.032, 0.022, 0.017, 0.061)
    }
    box(p, porcelain, x, 0.195, 0.067, 0.081, 0.122, 0.059)
    if (x !== 0.517) power(p, x, 0.195, 0.097)
  }
  box(p, metal, 0.87, 1.306, 0.069, 0.1, 0.109, 0.068, 0.004)
  for (let s of [-1, 1]) {
    box(p, porcelain, 1.017 + s * 0.067, 1.51, 0.019, 0.067, 0.111, 0.038)
    box(p, s > 0 ? rubber : white, 1.017 + s * 0.067, 1.515, 0.044, 0.021, 0.03, 0.012)
    stud(p, matte, 0.87 + s * 0.037, 1.267, 0.104, 0.003, 0.002, 8)
    box(p, white, 0.87 + s * 0.022, 1.31, 0.107, 0.015, 0.024, 0.019).rotation.x = -0.32
  }
}

function speakerCables(p) {
  for (let y of [1.387, 1.554]) {
    box(p, metal, -0.121, y, 0.037, 0.085, 0.108, 0.074)
    box(p, steel, -0.121, y, 0.076, 0.081, 0.103, 0.006)
    for (let i of [-1, 1]) {
      const h = y + 0.021 * i
      stud(p, matte, -0.121, h, 0.083, 0.013, 0.012)
      stud(p, rubber, -0.121, h, 0.089, 0.008, 0.004)
    }
  }
  box(p, metal, 0.043, 1.55, 0.028, 0.123, 0.108, 0.056)
  cylinder(p, metal, 0.093, 2.394, 0.018, 0.012, 1.59)
  for (let i of [-1, 1]) {
    const x = 0.087 + 0.025 * i,
      plug = 0.047 + 0.045 * i
    const end = 1.44 - i * 0.02
    stud(p, metal, plug, 1.55, 0.072, 0.019, 0.04)
    const cord = new T.CatmullRomCurve3(
      [
        [plug, 1.55, 0.086],
        [plug, 1.55, 0.123],
        [0.069 + i * 0.08, end, 0.132],
        [0.072 + i * 0.124, end + 0.017, 0.097],
        [0.08 + i * 0.12, 1.624, 0.079],
        [x, 1.869, 0.074],
        [x, 2.132, 0.05],
        [x * 0.9, 2.419, 0.019],
        [0.096, 2.65, 0.1],
      ].map((pt) => new T.Vector3(...pt)),
    )
    mesh(p, new T.TubeGeometry(cord, 92, 0.0095, 8), black, 0, 0, 0)
    for (const [a, y, slope] of [
      [x, 1.962 + 0.037 * i, 0],
      [0.084 + i * 0.086, 1.741, -i * 0.46],
    ]) {
      const c = group(p, a, y, slope ? 0.077 : 0.068)
      c.rotation.z = -slope
      cylinder(c, rubber, 0, 0, 0, 0.018, 0.115)
      cylinder(c, tape, 0, 0.006, 0, 0.019, 0.044)
      cylinder(c, metal, 0, -0.05, 0, 0.019, 0.009)
    }
  }
}

function door(p, radio) {
  for (const s of [-1, 1]) {
    box(p, trim, s * 0.484, 1.027, 0.003, 0.054, 2.054, 0.106)
    box(p, bronze, s * 0.451, 1.026, -0.013, 0.018, 2.052, 0.064)
  }
  box(p, trim, 0, 2.082, 0.003, 1.022, 0.056, 0.106)
  box(p, bronze, 0, 1.027, -0.076, 0.914, 2.054, 0.028)
  box(p, steel, 0, 0.005, 0.003, 0.921, 0.01, 0.139)
  const board = (x, y, w, h) => {
    const g = new T.BoxGeometry(w, h, 0.048, Math.ceil(w / 0.077), Math.ceil(h / 0.077), 1)
    const { position, uv } = g.attributes
    for (let i = 0; i < uv.count; i++)
      uv.setXY(i, (position.getY(i) + y) * 0.53, (position.getX(i) + x) * 0.61 + (radio ? 0.41 : 0))
    mesh(p, g, oak, x, y, -0.031)
  }
  for (const s of [-1, 1]) {
    board(s * 0.336, 1.029, 0.228, 2.022)
    box(p, tawny, s * 0.229, 1.078, 0.002, 0.021, 1.468, 0.019)
    box(p, tawny, 0, 1.078 + s * 0.724, 0.002, 0.437, 0.02, 0.019)
  }
  board(0, 0.187, 0.444, 0.338)
  board(0, 1.92, 0.444, 0.24)
  const map = canvas(512, 1664, (c, w, h) => {
    const tint = c.createLinearGradient(0, 0, w, h)
    tint.addColorStop(0, '#393630')
    tint.addColorStop(0.57, '#1c1d1f')
    tint.addColorStop(1, '#262222')
    c.fillStyle = tint
    c.fillRect(0, 0, w, h)
    for (let y of radio ? [1092, 1121] : [617, 947, 1275]) {
      c.fillStyle = '#3a3634'
      c.fillRect(24, y, 488, 11)
      c.fillStyle = '#121319'
      c.fillRect(24, y + 11, 488, 34)
    }
    if (!radio) return
    c.fillStyle = '#eeeedd'
    c.textAlign = 'center'
    c.font = font(79, 'bold')
    c.fillText('Amateur Radio', 256, 331, 457)
    c.font = font(45, 'bold')
    c.fillText('STATION', 256, 390)
    c.font = font(196, 'italic bold')
    c.fillText('W5UNT', 256, 564, 459)
  })
  const glass = mat(0xffffff, 0.16, 0.27, { map, roughnessMap: tex('varnish.jpg', 0.24, 0.79, false) })
  glass.userData.albedo = [0.015, 0.014, 0.016]
  plane(p, glass, 0, 1.078, -0.022, 0.445, 1.432)
  for (const y of [0.274, 1.019, 1.81]) cylinder(p, bronze, -0.447, y, 0.012, 0.01, 0.104)
  stud(p, steel, 0.37, 1.016, 0.001, 0.037, 0.016, 24)
  stud(p, matte, 0.37, 1.016, 0.023, 0.014, 0.038)
  mesh(p, new T.SphereGeometry(0.03, 20, 12), steel, 0.37, 1.016, 0.058)
  stud(p, bronze, 0.37, 1.016, 0.087, 0.009, 0.005)
  box(p, rubber, 0.37, 1.016, 0.09, 0.0025, 0.009, 0.001)
  box(p, matte, 0.375, 2.001, 0, 0.113, 0.05, 0.018)
}

function cart(p, loaded) {
  box(p, black, 0, 0.134, 0, 0.576, 0.066, 0.745)
  for (const z of [-0.32, 0.268]) {
    cylinder(p, black, 0, 1.865, z, 0.013, 0.36, 10).rotation.z = Math.PI / 2
    for (const s of [-1, 1]) {
      const x = 0.258 * s
      stud(p, rubber, x, 0.045, z, 0.045, 0.031, 16)
      stud(p, metal, x, 0.045, z, 0.026, 0.037)
      box(p, metal, x + 0.02, 0.078, z, 0.008, 0.066, 0.044)
      cylinder(p, black, x, 0.972, z, 0.013, 1.63, 10)
      const bend = new T.TorusGeometry(0.078, 0.013, 8, 9, Math.PI / 2)
      mesh(p, bend, black, 0.18 * s, 1.787, z).rotation.z = s < 0 ? Math.PI / 2 : 0
    }
  }
  for (const s of [-1, 1]) stud(p, black, 0.258 * s, 1.107, -0.026, 0.012, 0.588)
  if (!loaded) return
  box(p, rubber, 0, 0.903, 0.028, 0.448, 1.472, 0.69)
  for (let i = 0; i < 32; i++) {
    const y = 0.167 + i * 0.046,
      z = 0.028 + 0.005 * Math.sin(i * 2.7)
    cylinder(p, black, 0, y + 0.023, z + 0.346, 0.017, 0.465, 8).rotation.z = Math.PI / 2
    for (const s of [-1, 1]) stud(p, black, 0.223 * s, y + 0.023, z, 0.017, 0.699, 8)
  }
}

function extinguisher(p) {
  box(p, metal, 0, 0.987, 0.027, 0.079, 0.232, 0.054)
  cylinder(p, alarm, 0, 0.964, 0.115, 0.071, 0.286, 32)
  mesh(p, new T.SphereGeometry(0.071, 24, 16), alarm, 0, 1.104, 0.115).scale.y = 0.636
  cylinder(p, black, 0, 0.821, 0.115, 0.072, 0.022, 32)
  cylinder(p, matte, 0, 1.154, 0.115, 0.026, 0.04)
  box(p, black, 0.045, 1.191, 0.115, 0.141, 0.016, 0.034, 0.005).rotation.z = 0.09
  box(p, metal, 0.052, 1.169, 0.115, 0.118, 0.01, 0.028).rotation.z = -0.2
  stud(p, matte, 0, 1.158, 0.152, 0.022, 0.033, 24)
  stud(p, white, 0, 1.158, 0.169, 0.018, 0.002, 24)
  box(p, rubber, 0.002, 1.165, 0.171, 0.002, 0.017, 0.002).rotation.z = -0.28
  tube(
    p,
    rubber,
    [
      [0, 1.162, 0.112],
      [-0.058, 1.159, 0.112],
      [-0.103, 1.095, 0.118],
      [-0.092, 0.911, 0.116],
    ],
    0.01,
  )
  cylinder(p, black, -0.093, 0.902, 0.116, 0.016, 0.091)
  const tag = group(p, -0.041, 1.102, 0.186)
  tag.rotation.z = -0.4
  box(tag, mat(0xabc477), 0, 0, 0, 0.056, 0.116, 0.001)
  for (let i = 0; i < 6; i++) box(tag, matte, 0, 0.024 - 0.01 * i, 0.0007, 0.044, 0.001, 0.001)
  const map = canvas(256, 384, (c) => {
    c.fillStyle = '#f9ecce'
    c.fillRect(0, 0, 256, 384)
    c.fillStyle = '#b24028'
    c.fillRect(0, 0, 256, 53)
    c.fillStyle = '#fff'
    c.font = font(22, 'bold')
    c.fillText('DRY CHEMICAL', 18, 35)
    c.fillStyle = '#231f1d'
    c.font = font(25, 'bold')
    c.fillText('A  B  C', 74, 90)
    for (let i = 0; i < 4; i++) {
      c.fillRect(17, 116 + i * 59, 39, 39)
      for (let j = 0; j < 4; j++) c.fillRect(69, 117 + i * 59 + j * 11, j === 3 ? 82 : 161, 5)
    }
  })
  mesh(
    p,
    new T.CylinderGeometry(0.072, 0.072, 0.149, 16, 1, true, -0.73, 1.46),
    mat(0xffffff, 0.44, 0, { map }),
    0,
    0.986,
    0.115,
  )
  const marker = canvas(192, 550, (c) => {
    c.fillStyle = '#ae1c15'
    c.fillRect(0, 0, 192, 550)
    c.fillStyle = '#fdf5e1'
    c.textAlign = 'center'
    c.font = font(61, 'bold')
    c.fillText('FIRE', 96, 69)
    c.font = font(19, 'bold')
    c.fillText('EXTINGUISHER', 96, 104)
    c.fillRect(64, 129, 64, 282)
    c.beginPath()
    c.moveTo(18, 407)
    c.lineTo(174, 407)
    c.lineTo(96, 525)
    c.fill()
  })
  plane(p, mat(0xffffff, 0.58, 0, { map: marker }), 0, 1.804, 0.007, 0.115, 0.331)
}

function boothWall(p, left, right, center, radio) {
  const start = center - 0.457,
    end = center + 0.457
  plaster(p, butter, left, right, [[start, 0, end, 2.054]])
  for (const [a, b] of [
    [left, start],
    [end, right],
  ]) {
    box(p, rubber, (a + b) / 2, 0.052, 0.006, b - a, 0.104, 0.012)
  }
  door(group(p, center, 0, 0), radio)
}

export function booth(p, block) {
  const z = -8.55
  windowWall(group(p, 5.835, 0, -9.94, -Math.PI / 2))
  speakerCables(group(p, 5.835, 0, z, -Math.PI / 2))
  block(5.76, z, 0.15, 0.42, true)
  const wall = group(p, 0, 0, z)
  const corner = 8.91,
    projection = radioFace - z
  const radio = group(p, 0, 0, radioFace)
  const side = group(p, corner, 0, z, -Math.PI / 2)
  boothWall(wall, 6.1, corner, 7.06, false)
  plaster(side, butter, 0, projection, [])
  box(side, rubber, projection / 2 + 0.006, 0.052, 0.006, projection + 0.012, 0.104, 0.012)
  boothWall(radio, corner, 10.98, 9.86, true)
  extinguisher(group(radio, 9.211, 0, 0))
  block(8.38, -9.75, 5.2, 2.46, true)
  block((corner + 10.98) / 2, (z + radioFace) / 2, 10.98 - corner, projection + 0.06, true)
  block(9.211, radioFace + 0.099, 0.221, 0.198)
  for (const [x, loaded] of [
    [7.9, false],
    [8.518, true],
  ]) {
    const depth = loaded ? 0.42 : 0.413
    cart(group(wall, x, 0, depth, loaded ? -0.019 : 0.049), loaded)
    block(x, z + depth, 0.6, 0.795)
  }
}
