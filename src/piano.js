import * as THREE from 'three'
import { stage } from './floor.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

// The score is a single texture on a curved spread, including the shadow at the binding.
function music() {
  const paper = document.createElement('canvas')
  paper.width = 1536
  paper.height = 1024
  const c = paper.getContext('2d')
  const fold = c.createLinearGradient(0, 0, paper.width, 0)
  for (const [p, color] of [
    [0, '#f1ebdd'],
    [0.39, '#fffdf5'],
    [0.48, '#ede7d6'],
    [0.5, '#a49d8e'],
    [0.517, '#eee7d8'],
    [0.59, '#fffcf3'],
    [1, '#f6eedf'],
  ]) {
    fold.addColorStop(p, color)
  }
  c.fillStyle = fold
  c.fillRect(0, 0, paper.width, paper.height)
  c.fillStyle = c.strokeStyle = '#231e1a'
  c.font = '38px Georgia, serif'
  c.textAlign = 'center'
  c.fillText('Nocturne', 384, 65)
  c.font = 'italic 18px Georgia, serif'
  c.fillText('Andante con moto', 126, 123)
  c.fillText('2', 1152, 60)

  function dot(x, y, radius = 4) {
    c.beginPath()
    c.ellipse(x, y, radius, 0.73 * radius, -0.3, 0, 2 * Math.PI)
    c.fill()
  }
  const chord = [0, 4, 7, 2, 5, 0, 3, 4]
  const phrase = [1, 3, 4, 6, 7, 3, 2, 1, 1, 6, 4, 0, 3, 0, 2, 1]
  for (let i = 0; i < 10; i++) {
    const x = 56 + Math.floor(i / 5) * 768
    const y = i < 5 ? 149 + i * 171 : 101 + (i - 5) * 181
    c.fillRect(x - 1, y, 2, 113)
    for (let m = 1; m <= 4; m++) c.fillRect(x + 64 + 148 * m, y, 1.7, 113)
    for (const line of [y, y + 80]) {
      for (let k = 0; k < 5; k++) c.fillRect(x, line + k * 8, 656, 1.1)
    }
    c.save()
    c.translate(x, y)
    c.lineWidth = 2.5
    c.stroke(
      new Path2D(
        'M15 43 C27 50 26 35 17 1 C12 -20 29 -16 20 0 C13 11 1 22 12 30 C23 38 34 22 23 18 C16 15 11 23 17 26',
      ),
    )
    c.stroke(new Path2D('M9 89 C10 72 40 81 12 109 C31 82 13 80 9 89'))
    dot(14, 42, 3)
    dot(12, 89, 4)
    dot(30, 84, 2)
    dot(30, 93, 2)
    c.font = 'bold italic 21px Georgia, serif'
    c.fillText(['p', 'mf', 'f', 'pp'][i % 4], 60, 66)
    c.restore()
    for (let j = 0; j < 32; j++) {
      const px = x + 81 + j * 18.5
      const bass = y + 118 - (chord[(4 * i + (j >> 3)) % 8] + [0, 4, 7, 4][j % 4]) * 4
      dot(px, bass, 5)
      c.fillRect(px + 4, bass, 1.6, y + 51 - bass)
      if (j % 4 === 0) c.fillRect(px + 4, y + 51, 57, 5)
      if (j % 8 === 0) {
        c.beginPath()
        c.moveTo(px, y - 15)
        c.quadraticCurveTo(px + 55, y - 42, px + 112, y - 15)
        c.stroke()
      }
      if ((i + j) % 4 === 3 && j % 2 === 1) continue
      const py = y + 28 - phrase[(j + i * 3) % 16] * 4
      dot(px, py, 5.2)
      c.fillRect(px - 4.7, py, 1.7, y + 52 - py)
      if (j % 4 === 0) dot(px, py - 12, 5.2)
      if (j % 2 === 0 && (i + j + 1) % 4 !== 3) c.fillRect(px - 4, y + 48, 19, 4)
    }
  }
  const texture = new THREE.CanvasTexture(paper)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 4
  return texture
}

export function piano(scene, block) {
  // Local Z points toward the player. The back of the cabinet clears the baseboard.
  const group = new THREE.Group()
  group.name = 'Mac Café upright'
  group.position.set(-5.98, stage.height, 8)
  group.rotation.y = Math.PI / 2
  scene.add(group)
  const mat = (color, roughness, metalness = 0) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness })
  const black = mat(0x161619, 0.19, 0.18)
  const satin = mat(0x101013, 0.38)
  const ivory = mat(0xf4f0e5, 0.27)
  const ebony = mat(0x101014, 0.24)
  const brass = mat(0xc9a25a, 0.28, 0.8)
  const hide = mat(0x241f1e, 0.53)
  const felt = mat(0x97272c, 0.92)
  const mesh = (shape, material, x, y, z) => {
    const part = new THREE.Mesh(shape, material)
    part.position.set(x, y, z)
    group.add(part)
    return part
  }
  const box = (material, x, y, z, w, h, d, bevel = 0) =>
    mesh(
      bevel ? new RoundedBoxGeometry(w, h, d, 1, bevel) : new THREE.BoxGeometry(w, h, d),
      material,
      x,
      y,
      z,
    )
  const rod = (material, x, y, z, radius, length) =>
    mesh(new THREE.CylinderGeometry(radius, radius, length, 12), material, x, y, z)

  // Cabinet, inset panels, hinged top and keybed.
  box(satin, 0, 0.633, 0.147, 1.416, 1.17, 0.278)
  box(black, 0, 0.368, 0.297, 1.404, 0.511, 0.025, 0.004)
  box(black, 0, 0.078, 0.179, 1.456, 0.072, 0.31, 0.006)
  box(black, 0, 1.027, 0.302, 1.405, 0.375, 0.026, 0.004)
  box(black, 0, 1.231, 0.17, 1.502, 0.026, 0.34, 0.006)
  box(black, 0, 0.656, 0.343, 1.484, 0.062, 0.56, 0.007)
  box(satin, 0, 0.705, 0.499, 1.236, 0.042, 0.221)
  box(black, 0, 0.704, 0.62, 1.287, 0.034, 0.021, 0.005)
  box(black, 0, 0.79, 0.371, 1.411, 0.093, 0.129, 0.01)
  box(black, 0, 0.853, 0.362, 1.42, 0.033, 0.122, 0.008)
  box(felt, 0, 0.751, 0.443, 1.24, 0.012, 0.014)
  box(brass, 0, 0.832, 0.435, 1.392, 0.003, 0.003)
  for (const side of [-1, 1]) {
    box(black, side * 0.725, 0.634, 0.164, 0.044, 1.166, 0.315, 0.005)
    box(black, side * 0.681, 0.726, 0.46, 0.13, 0.082, 0.315, 0.009)
    box(black, side * 0.716, 0.079, 0.404, 0.065, 0.062, 0.438, 0.008)
    box(black, side * 0.716, 0.371, 0.56, 0.045, 0.533, 0.05, 0.006)
    box(black, side * 0.716, 0.587, 0.55, 0.062, 0.093, 0.083, 0.008)
    box(black, side * 0.716, 0.137, 0.56, 0.058, 0.064, 0.065, 0.004)
    // Swept cheek over the ends of the keyboard.
    const cheek = new THREE.Shape()
    cheek.moveTo(0.3, 0.746)
    cheek.lineTo(0.3, 1.02)
    cheek.bezierCurveTo(0.32, 0.966, 0.372, 0.819, 0.589, 0.79)
    cheek.lineTo(0.611, 0.746)
    const g = new THREE.ExtrudeGeometry(cheek, {
      depth: 0.039,
      curveSegments: 22,
      bevelThickness: 0.002,
      bevelSize: 0.003,
      bevelSegments: 2,
    })
    mesh(g, black, side * 0.725 + 0.0195, 0, 0).rotation.y = -Math.PI / 2
    for (const z of [0.077, 0.565]) {
      rod(brass, side * 0.712, 0.047, z, 0.024, 0.017)
      rod(brass, side * 0.712, 0.023, z, 0.023, 0.029).rotation.z = Math.PI / 2
    }
    box(brass, side * 0.611, 1.232, 0.183, 0.105, 0.027, 0.009, 0.002)
  }
  for (const x of [-0.061, 0, 0.061]) {
    box(satin, x, 0.078, 0.336, 0.044, 0.041, 0.01, 0.005)
    box(brass, x, 0.064, 0.39, 0.02, 0.013, 0.124, 0.005).rotation.x = 0.19
    const pedal = mesh(new THREE.SphereGeometry(1, 14, 8), brass, x, 0.054, 0.455)
    pedal.scale.set(0.021, 0.01, 0.046)
    pedal.rotation.x = -0.1
  }

  // A0 to C8. Each group of two or three sharps is staggered for finger clearance.
  const pitch = 1.222 / 52
  const natural = new RoundedBoxGeometry(pitch - 0.0011, 0.024, 0.165, 1, 0.0009)
  const sharp = new RoundedBoxGeometry(0.012, 0.016, 0.098, 1, 0.0017)
  for (let i = 0; i < 52; i++) {
    const x = (i - 25.5) * pitch
    const note = (i + 5) % 7
    mesh(natural, ivory, x, 0.735, 0.531)
    if (note === 2 || note === 6 || i === 51) continue
    const offset = [0.42, 0.58, 0, 0.38, 0.5, 0.62][note]
    mesh(sharp, ebony, x + offset * pitch, 0.754, 0.497)
  }

  // Tilted rack, brass page stops and a thin, open music book.
  box(black, 0, 0.878, 0.421, 0.61, 0.02, 0.104, 0.005)
  box(black, 0, 1.023, 0.376, 0.576, 0.31, 0.017, 0.005).rotation.x = -0.285
  box(satin, 0, 1.025, 0.391, 0.452, 0.293, 0.012, 0.004).rotation.x = -0.285
  const paper = new THREE.PlaneGeometry(0.431, 0.28, 24, 1)
  const verts = paper.attributes.position
  for (let i = 0; i < verts.count; i++) {
    const t = Math.abs(verts.getX(i)) / 0.2155
    verts.setZ(i, 0.004 + 0.012 * Math.sin(Math.PI * t) + 0.003 * t)
  }
  paper.computeVertexNormals()
  const page = new THREE.MeshStandardMaterial({ map: music(), roughness: 0.85 })
  mesh(paper, page, 0, 1.026, 0.397).rotation.x = -0.285
  for (const side of [-1, 1]) {
    box(brass, 0.18 * side, 0.901, 0.444, 0.007, 0.045, 0.005, 0.002).rotation.x = -0.17
  }

  // Upholstered piano bench. Puckering around each button catches glancing light.
  const seatZ = 0.91
  box(black, 0, 0.396, seatZ, 0.762, 0.08, 0.332, 0.007)
  box(black, 0, 0.436, seatZ, 0.788, 0.02, 0.353, 0.007)
  // Start with a grid to retain the flat underside while shaping the seat and piping.
  const cushion = new THREE.BoxGeometry(0.786, 0.059, 0.354, 32, 3, 16)
  const position = cushion.attributes.position
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i),
      y = position.getY(i),
      z = position.getZ(i)
    const u = x / 0.393,
      v = z / 0.177
    const edge = Math.abs(u * v) ** 8
    const round = Math.abs(y) > 0.025 ? 0.013 : 0
    let bulge = 0
    if (y > 0.025) {
      const dx = Math.abs(x) - (Math.abs(x) > 0.098 ? 0.1965 : 0)
      const dz = Math.abs(z) - 0.0664
      bulge = 0.017 * (1 - u ** 6) * (1 - v ** 6) - 0.017 * Math.exp(-1300 * (dx * dx + dz * dz))
    }
    position.setXYZ(i, x - u * (round + 0.012 * edge), y + bulge, z - v * (round + 0.012 * edge))
  }
  cushion.computeVertexNormals()
  mesh(cushion, hide, 0, 0.466, seatZ)
  for (const x of [-0.19, 0, 0.19]) {
    for (const z of [-0.062, 0.062]) {
      const button = mesh(new THREE.SphereGeometry(1, 10, 6), hide, x, 0.496, seatZ + z)
      button.scale.set(0.011, 0.0042, 0.011)
    }
  }
  for (const side of [-1, 1]) {
    for (const delta of [-0.126, 0.126]) {
      const x = side * 0.337
      box(black, x, 0.188, seatZ + delta, 0.05, 0.361, 0.05, 0.006)
      box(brass, x, 0.011, seatZ + delta, 0.048, 0.02, 0.048, 0.004)
    }
    box(brass, side * 0.233, 0.426, seatZ - 0.167, 0.064, 0.017, 0.008, 0.003)
  }
  block(-5.666, 8, 0.63, 1.5)
  block(-5.98 + seatZ, 8, 0.358, 0.79)
}
