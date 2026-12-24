import * as T from 'three'
import { footprint } from '../contact.js'
import { box, canvas, cylinder, group, mat, mesh, plane, tex } from '../kit.js'
import { worktop } from './furniture.js'
import { plan } from './plan.js'

const graphite = mat(0x292b30, 0.32, 0.18)
const paper = mat(0xf2ead7)
const palette = [0x366265, 0xd6a951, 0x345274, 0x9ba599, 0xb76447, 0x344249]
const covers = palette.map((color) => mat(color))

function planner(p) {
  const map = canvas(640, 400, (ctx) => {
    ctx.fillStyle = '#f5f1df'
    ctx.fillRect(0, 0, 640, 400)
    ctx.fillStyle = '#415453'
    ctx.font = 'bold 26px sans-serif'
    ctx.fillText('SEPTEMBER', 24, 43)
    ctx.strokeStyle = '#b9b9b3'
    ctx.lineWidth = 2
    for (let n = 0; n < 35; n++) {
      const x = 26 + (n % 7) * 84,
        y = 71 + Math.floor(n / 7) * 61
      ctx.strokeRect(x, y, 84, 61)
      if (n < 2 || n > 31) continue
      ctx.font = '16px sans-serif'
      ctx.fillStyle = '#60685e'
      ctx.fillText(n - 1, x + 7, y + 21)
      if ([3, 8, 11, 17, 24, 27, 29].includes(n)) {
        ctx.fillStyle = ['#8ab8af', '#e1a474', '#d7c777'][n % 3]
        ctx.fillRect(x + 7, y + 31, 62, 16)
      }
    }
  })
  plane(p, mat(0xffffff, 0.78, 0, { map }), -0.105, 0.264, -0.285, 0.51, 0.319)
  for (const [x, y, i] of [
    [0.265, 0.354, 1],
    [0.372, 0.323, 3],
    [0.27, 0.23, 4],
  ]) {
    box(p, covers[i], x, y, -0.283, 0.086, 0.086, 0.003).rotation.z = (i - 2) * 0.047
  }
}

function readingLamp(p) {
  const lamp = group(p, -0.471, 0, -0.1)
  footprint(lamp, 0, 0, 0, 0.148)
  cylinder(lamp, graphite, 0, 0.012, 0, 0.074, 0.024, 32)
  cylinder(lamp, graphite, 0, 0.169, 0, 0.008, 0.31)
  cylinder(lamp, graphite, 0.078, 0.339, 0, 0.007, 0.183).rotation.z = -1.25
  const head = group(lamp, 0.158, 0.326, 0)
  head.rotation.z = 0.42
  cylinder(head, graphite, 0, 0.05, 0, 0.025, 0.048)
  mesh(head, new T.CylinderGeometry(0.034, 0.082, 0.076, 32), graphite, 0, 0, 0)
  cylinder(head, paper, 0, -0.039, 0, 0.076, 0.003, 32)
}

export function study(desk, chest, left) {
  const p = group(desk, 0, worktop, 0)
  p.name = 'Study supplies'
  planner(p)
  if (left) readingLamp(p)
  const cup = group(p, 0.435, 0, -0.138)
  const ceramic = left ? covers[4] : covers[0]
  cylinder(cup, ceramic, 0, 0.058, 0, 0.043, 0.116, 24)
  cylinder(cup, graphite, 0, 0.116, 0, 0.038, 0.002, 24)
  for (let i = -2; i <= 2; i++) {
    const pen = group(cup, 0.011 * i, 0.115, 0.015 * Math.cos(i * 2))
    pen.rotation.z = -0.136 * i
    cylinder(pen, covers[i + 3], 0, 0.024, 0, 0.0043, 0.088 + 0.012 * Math.sin(i), 8)
  }
  const book = group(p, left ? -0.038 : -0.188, 0, 0.116, left ? -0.08 : 0.14)
  box(book, left ? covers[0] : covers[2], 0, 0.012, 0, 0.21, 0.024, 0.273, 0.005)
  box(book, paper, 0.004, 0.012, 0, 0.206, 0.017, 0.269)
  box(book, covers[1], 0.078, 0.024, 0, 0.005, 0.002, 0.272)
  footprint(book, 0, 0, 0, 0.21, 0.273, 0.005)

  const books = group(chest, left ? 0.208 : -0.2, worktop, -0.127)
  books.name = 'Textbooks'
  for (let i = 0; i < 6; i++) {
    const x = (i - 2.5) * 0.037,
      h = 0.219 + 0.045 * Math.cos(i * 2.6)
    box(books, covers[i], x, h / 2, 0, 0.036, h, 0.168, 0.003)
    box(books, paper, x, h / 2, -0.003, 0.029, h + 0.001, 0.156)
    for (const y of [0.022, h - 0.054, h - 0.046]) box(books, paper, x, y, 0.084, 0.027, 0.003, 0.001)
  }
  footprint(books, 0, 0, 0, 0.222, 0.168, 0.002)
  const bin = group(desk, -0.415, 0, -0.102)
  bin.name = 'Wastebasket'
  mesh(bin, new T.CylinderGeometry(0.117, 0.092, 0.319, 24), graphite, 0, 0.16, 0)
  cylinder(bin, mat(0x111419), 0, 0.32, 0, 0.109, 0.002, 24)
  footprint(bin, 0, 0, 0, 0.184)
}

const rug = { x: 1.96, z: -1.055, width: 1.23, depth: 1.77 }
export function onRug(x, z) {
  return Math.abs(x - rug.x) < rug.width / 2 && Math.abs(z - rug.z) < rug.depth / 2
}

export function decor(parent) {
  const p = group(parent, 0, 0, 0)
  p.name = 'Rug and wall art'
  const woven = mat(0xd7c7a8, 0.98, 0, { map: tex('weave.jpg', 3, 4) })
  box(p, woven, rug.x, 0.004, rug.z, rug.width, 0.008, rug.depth, 0.004)
  for (const s of [-1, 1])
    for (const d of [0.811, 0.834])
      box(p, covers[0], rug.x, 0.008, rug.z + s * d, rug.width - 0.008, 0.001, d === 0.811 ? 0.015 : 0.005)
  const map = canvas(640, 480, (ctx) => {
    ctx.fillStyle = '#f8f1de'
    ctx.fillRect(0, 0, 640, 480)
    for (let i = 0; i < 12; i++) {
      ctx.save()
      ctx.translate(80 + (i % 4) * 160, 80 + Math.floor(i / 4) * 160)
      ctx.fillStyle = '#' + palette[(i * 5 + Math.floor(i / 3)) % 6].toString(16)
      ctx.fillRect(-77, -77, 154, 154)
      ctx.rotate(i * 1.79)
      ctx.fillStyle = i % 2 ? '#ffc57c' : '#f5edda'
      ctx.beginPath()
      ctx.arc(-12, -12, 38 + (i % 3) * 6, 0, Math.PI * 2)
      ctx.fill()
      ctx.strokeStyle = '#f5edda'
      ctx.lineWidth = 4
      ctx.beginPath()
      ctx.ellipse(0, 0, 68, 18, 0, 0, Math.PI * 2)
      ctx.stroke()
      ctx.restore()
    }
  })
  box(p, graphite, 0.585, 2.154, plan.windowZ + 0.009, 0.646, 0.49, 0.018)
  plane(p, mat(0xffffff, 0.93, 0, { map }), 0.585, 2.154, plan.windowZ + 0.019, 0.615, 0.461)
}
