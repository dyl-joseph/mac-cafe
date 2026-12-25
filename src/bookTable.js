import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { box, canvas, group, plane, tex } from './kit.js'
import { contacts, footprint } from './contact.js'
import { bookTable } from './places.js'
import { font } from './font.js'

function poster() {
  return canvas(1200, 740, (c, w, h) => {
    c.fillStyle = '#f2e6c9'
    c.fillRect(0, 0, w, h)
    c.strokeStyle = '#1d4a3f'
    c.lineWidth = 4
    c.strokeRect(26, 26, w - 52, h - 52)
    c.lineWidth = 2
    c.strokeRect(34, 34, w - 68, h - 68)
    c.fillStyle = '#193d36'
    c.textAlign = 'center'
    c.font = font(30, 'bold')
    c.fillText('T A M S     /     M C C O N N E L L   H A L L', w / 2, 115)
    c.fillRect(122, 146, w - 244, 3)
    c.font = 'bold 111px Georgia, serif'
    c.fillText('Check out your', w / 2, 285)
    c.font = 'italic bold 152px Georgia, serif'
    c.fillText('yearbook!!', w / 2, 428)
    c.fillStyle = '#a55d36'
    c.font = font(32, 'bold')
    c.fillText('CHOOSE YOUR CLASS', w / 2, 526)
    c.strokeStyle = c.fillStyle
    c.lineWidth = 7
    for (const side of [-1, 1]) {
      c.beginPath()
      c.moveTo(600 + 95 * side, 580)
      c.quadraticCurveTo(600 + 42 * side, 558, 600, 581)
      c.lineTo(600, 656)
      c.quadraticCurveTo(600 + 42 * side, 632, 600 + 95 * side, 654)
      c.closePath()
      c.stroke()
      c.fillRect(600 + side * 142, 607, side * 234, 3)
    }
  })
}

export function addYearbooks(model) {
  const { x, z, width, depth } = bookTable
  const desk = group(model.room, x, 0, z, -Math.PI / 2)
  const paint = (color, map = null) => new T.MeshBasicMaterial({ color, map })
  const wood = paint(0xe2a965, tex('oak.jpg', 1.6, 0.7))
  const trim = paint(0x583824)
  const brass = paint(0xc28f4c)
  const binding = [0x193c39, 0x713326, 0x28384f, 0x845521].map((c) => paint(c))
  const paper = paint(0xb6a381)
  box(desk, wood, 0, 0.75, 0, width, 0.055, depth, 0.01)
  box(desk, trim, 0, 0.696, 0, width - 0.1, 0.07, depth - 0.09, 0.004)
  for (const i of [-1, 1])
    for (const j of [-1, 1]) {
      const px = i * 0.66,
        pz = j * 0.23
      box(desk, trim, px, 0.35, pz, 0.065, 0.7, 0.065, 0.004)
      box(desk, brass, px, 0.035, pz, 0.067, 0.07, 0.067)
      footprint(desk, px, 0, pz, 0.076, 0.076, 0.006)
    }
  box(desk, trim, 0, 1.76, -0.366, 1.315, 0.826, 0.052, 0.009)
  plane(desk, paint(0xc6b9a8, poster()), 0, 1.76, -0.338, 1.26, 0.777)

  function book(parent, i) {
    const cloth = binding[i % binding.length]
    for (const side of [-1, 1]) box(parent, cloth, 0, 0.014 * side, 0, 0.235, 0.005, 0.3, 0.002)
    box(parent, paper, 0, 0, 0, 0.227, 0.024, 0.292)
    box(parent, cloth, 0, 0, 0.145, 0.235, 0.033, 0.015, 0.004)
    for (const side of [-1, 1]) box(parent, brass, 0.093 * side, 0, 0.153, 0.006, 0.025, 0.001)
    box(parent, brass, 0, 0, 0.153, 0.063, 0.004, 0.001)
  }
  const cover = canvas(320, 400, (c, w, h) => {
    c.strokeStyle = c.fillStyle = '#ffdb93'
    c.lineWidth = 4
    c.strokeRect(18, 18, w - 36, h - 36)
    c.font = 'bold 63px Georgia, serif'
    c.textAlign = 'center'
    c.fillText('TAMS', 160, 130)
    c.font = font(24, 'bold')
    c.fillText('Y E A R B O O K', 160, 288)
    c.fillRect(106, 203, 108, 3)
  })
  const foil = new T.MeshBasicMaterial({ map: cover, transparent: true })
  for (const [px, pz, n] of [
    [-0.485, -0.046, 6],
    [0.42, 0.063, 4],
    [0.02, 0.07, 1],
  ]) {
    const stack = group(desk, px, 0.778, pz, px * 0.21)
    footprint(stack, 0, 0, 0, 0.235, 0.3, 0.005)
    for (let i = 0; i < n; i++) book(group(stack, 0, 0.0165 + i * 0.033, 0, Math.sin(i * 4.5) * 0.13), i)
    plane(stack.children[n - 1], foil, 0, 0.017, 0, 0.225, 0.292, 0, -Math.PI / 2)
  }
  desk.updateMatrixWorld()
  model.patches.push(...contacts(desk))
  model.walls.push([x - depth / 2, z - width / 2, x + depth / 2, z + width / 2, true])

  const batches = new Map()
  desk.traverse((o) => {
    if (!o.isMesh) return
    if (!batches.has(o.material)) batches.set(o.material, [])
    const geometry = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry
    batches.get(o.material).push(geometry.applyMatrix4(o.matrixWorld))
  })
  model.room.remove(desk)
  for (const [material, shapes] of batches) {
    const mesh = new T.Mesh(mergeGeometries(shapes), material)
    mesh.userData.zone = 'cafe'
    model.room.add(mesh)
  }
}
