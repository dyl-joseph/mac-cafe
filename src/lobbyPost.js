import * as T from 'three'
import { box, canvas, cylinder, easedBox, group, mat, mesh, tex, wood } from './kit.js'
import { black, steel, white } from './fixtures.js'
import { graphic, paper, quarter } from './lobbyFixtures.js'
import { font } from './font.js'

export function desktop() {
  const dusk = canvas(768, 432, (c, w, h) => {
    const sky = c.createLinearGradient(0, 0, 0, h)
    sky.addColorStop(0, '#091741')
    sky.addColorStop(0.46, '#3b699a')
    sky.addColorStop(0.72, '#e1ad93')
    sky.addColorStop(1, '#224452')
    c.fillStyle = sky
    c.fillRect(0, 0, w, h)
    const rect = (color, x, y, w, h) => {
      c.fillStyle = color
      c.fillRect(x, y, w, h)
    }
    const circle = (color, x, y, r) => {
      c.fillStyle = color
      c.beginPath()
      c.arc(x, y, r, 0, 2 * Math.PI)
      c.fill()
    }
    let seed = 840
    const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
    const roof = '#19233c'
    const facade = '#483e49'
    rect(facade, 128, 250, 585, 114)
    rect(roof, 121, 244, 599, 12)
    for (let x = 134; x < 704; x += 21) {
      rect('#68535a', x, 257, 3, 81)
      for (let y = 264; y < 350; y += 32) {
        const light = random() < 0.4
        rect(light ? '#f2be84' : '#192942', x + 7, y, 10, 22)
        rect(facade, x + 7, y + 9, 10, 2)
        rect(facade, x + 11, y, 1, 21)
      }
    }
    const axis = 426
    const floor = (color, y, width, height) => rect(color, axis - width / 2, y, width, height)
    floor('#342f42', 231, 198, 101)
    floor('#95695c', 239, 183, 79)
    for (let i = -3; i <= 3; i++) rect('#d79863', axis + 26 * i - 4, 244, 8, 70)
    floor(roof, 122, 77, 110)
    floor('#b2795b', 125, 62, 102)
    floor('#60404c', 130, 49, 94)
    for (let i = -1; i <= 1; i++) {
      const x = axis + 15 * i
      circle(roof, x, 153, 5)
      rect(roof, x - 5, 153, 10, 49)
      rect('#ffc677', x - 2, 155, 4, 37)
    }
    floor(roof, 108, 71, 14)
    circle('#224953', axis, 108, 30)
    floor('#142942', 74, 9, 26)
    floor('#182d43', 53, 2, 26)
    circle('#dfb682', axis, 54, 3)
    c.shadowColor = '#ffa34e'
    c.shadowBlur = 15
    circle('#ffedbe', axis, 219, 13)
    c.shadowBlur = 0
    floor(roof, 219, 2, 9)
    rect(roof, axis - 8, 220, 9, 2)
    for (const [tint, bottom, height] of [
      ['#172a34', 339, 125],
      ['#0a1a26', 370, 106],
    ]) {
      for (let i = 0; i < 2400; i++) {
        const x = w * random()
        const level = bottom + 13 * Math.sin(x / 28) - (Math.abs(x - axis) / axis) * height
        circle(tint, x, level + 86 * random(), 3 + 15 * random())
      }
    }
    rect('#0a1a26', 0, 380, w, 52)
    c.fillStyle = '#f6f6fd'
    c.font = font(66)
    c.fillText('6:40', 27, 364)
    c.font = font(21)
    c.fillText('McConnell Hall', 31, 397)
  })
  return mat(0x939aa6, 0.26, 0.09, {
    map: dusk,
    emissiveMap: dusk,
    emissive: 0xffffff,
    emissiveIntensity: 0.59,
  })
}

const navy = mat(0x253858, 0.81)
const ink = mat(0x302e30, 0.83)
const corrugate = mat(0xb98b56, 0.81, 0, { map: tex('weave.jpg', 1.3, 1.5) })
const postal = mat(0xfefcfa, 0.57, 0, {
  bumpMap: tex('paint.jpg', 0.63, 0.87, false),
  bumpScale: 0.00026,
})

function archive(p) {
  mesh(p, easedBox(0.357, 0.251, 0.398, 0.0035), paper, 0, 0.126, 0)
  mesh(p, easedBox(0.358, 0.054, 0.399, 0.0015), navy, 0, 0.027, 0)
  box(p, ink, 0, 0.208, 0.2, 0.104, 0.036, 0.004, 0.002)
  box(p, corrugate, 0, 0.224, 0.202, 0.105, 0.006, 0.004)
  const lid = group(p, -0.001, 0.245, 0, -0.009)
  mesh(lid, easedBox(0.372, 0.061, 0.413, 0.003), paper, 0, 0, 0)
  box(lid, corrugate, 0, -0.029, 0, 0.371, 0.002, 0.412)
  for (const side of [-1, 1]) {
    box(lid, corrugate, side * 0.089, 0, 0.2068, 0.0014, 0.06, 0.001)
    box(p, corrugate, side * 0.161, 0.115, 0.1998, 0.001, 0.113, 0.001)
  }
  graphic(p, 'storage', 0, 0.099, 0.201, 0.32, 0.148, 384, (c, w, h) => {
    c.fillStyle = '#f5f1e6'
    c.fillRect(-4, -4, w + 8, h + 8)
    c.fillStyle = '#37486a'
    for (let i = 0; i < 4; i++) c.fillRect(0, 7 + 37 * i, w, 2)
    c.fillRect(-4, 121, w + 8, h - 117)
    c.fillStyle = '#eee8dc'
    c.font = font(21, 'bold')
    c.textAlign = 'center'
    c.fillText('FILE STORAGE', w / 2, 157)
  })
  const note = box(p, mat(0xf5e05c, 0.93), -0.045, 0.118, 0.204, 0.079, 0.076, 0.001)
  note.rotation.z = 0.084
  note.rotation.x = -0.04
  for (let i = 0; i < 3; i++)
    box(note, ink, -0.006 + i * 0.005, 0.012 - i * 0.009, 0.0007, 0.043 - i * 0.009, 0.001, 0.0003)
}

function mailer(p, x, z, w, h, tilt, turn, finish) {
  const parcel = group(p, x, 0.005, z, turn)
  parcel.rotation.x = -tilt
  parcel.rotation.order = 'YXZ'
  const face = new T.BoxGeometry(w, h, 0.002, 18, 24, 1)
  const { position } = face.attributes
  for (let i = 0; i < position.count; i++) {
    const u = position.getX(i) / w,
      v = position.getY(i) / h
    const puff = Math.max(0, 1 - (u * 2) ** 6) * Math.max(0, 1 - (v * 2) ** 8)
    const creases = (Math.sin(51 * u + 26 * v) + Math.cos(39 * v - 30 * u)) * 0.0014 * (1 - puff)
    const thickness = 0.001 + 0.017 * puff
    position.setXYZ(
      i,
      w * u + 0.002 * Math.sin(15 * v),
      h * (v + 0.5),
      Math.sign(position.getZ(i)) * thickness + creases,
    )
  }
  face.computeVertexNormals()
  mesh(parcel, face, finish, 0, 0, 0)
  for (const y of [0.009, h - 0.009]) box(parcel, finish, 0, y, 0.009, w * 0.96, 0.009, 0.002)
  const label = group(parcel, -0.002, h * 0.55, 0.0186)
  label.rotation.z = turn * 0.37
  graphic(label, 'postage', 0, 0, 0, 0.09, 0.12, 156, (c, width, height) => {
    c.fillStyle = '#f8f8f6'
    c.fillRect(-4, -4, width + 8, height + 8)
    c.fillStyle = '#181918'
    c.font = font(20, 'bold')
    c.fillText('PARCEL', 9, 24)
    c.fillRect(0, 32, width, 4)
    c.fillRect(width - 28, 6, 21, 21)
    for (let i = 0; i < 5; i++) c.fillRect(8, 47 + 10 * i, 48 + ((i * 19) % 66), 4)
    c.fillRect(0, 102, width, 2)
    for (let i = 0; i < 138; i += 5) c.fillRect(8 + i, 118, 1 + ((i * 7) % 3), height - 143)
    c.fillRect(0, height - 14, width, 3)
  })
}

export function parcels(a) {
  const p = group(a, 0, 0.995, 0)
  archive(group(p, -0.497, 0, 0.359, 0.035))
  mailer(p, -0.102, 0.416, 0.19, 0.282, 0.88, -0.08, corrugate)
  mailer(p, 0.146, 0.471, 0.25, 0.347, 0.887, 0.042, postal)
  mailer(p, 0.417, 0.329, 0.17, 0.24, 0.622, -0.012, postal)
  for (const i of [0, 1]) {
    const pen = group(p, -0.222, 0.008, 0.559 - 0.032 * i, 0.179 - 0.49 * i)
    pen.rotation.z = quarter
    cylinder(pen, white, 0, 0, 0, 0.007, 0.139, 10)
    cylinder(pen, i ? navy : mat(0xac2b29), 0, 0.048, 0, 0.008, 0.047, 10)
  }
}

export function gamesRack(p) {
  const rack = group(p, 10.96, 0.781, 20.64, quarter)
  const oak = wood(0xc28a59, 1, 2.1)
  mesh(rack, easedBox(0.531, 0.306, 0.022, 0.003), oak, 0, 0.153, 0)
  const games = [
    'Billiards',
    'Table tennis',
    'Games',
    'Foosball',
    'Paddles',
    'Cues',
    'Chalk',
    'Cards',
    'Chess',
    'Dice',
    'Dominoes',
    'Checkers',
  ]
  for (let row = 0; row < 3; row++) {
    const y = 0.029 + row * 0.095
    mesh(rack, easedBox(0.538, 0.053, 0.035, 0.003), oak, 0, y, 0.027)
    for (let i = 0; i < 4; i++) {
      const x = (i - 1.5) * 0.131
      const n = row * 4 + i
      graphic(rack, 'equipment-' + n, x, y, 0.045, 0.115, 0.034, 138, (c, w, h) => {
        c.fillStyle = '#22201e'
        c.fillRect(-4, -4, w + 8, h + 8)
        c.fillStyle = '#fff6dc'
        c.font = font(19, 'bold')
        c.textAlign = 'center'
        c.fillText(games[n], w / 2, 27, w - 8)
      })
      if ([1, 4, 9].includes(n)) continue
      const tag = group(rack, x - 0.011 + 0.013 * Math.sin(n), y + 0.025, 0.022)
      tag.rotation.z = 0.12 * Math.cos(8 * n)
      tag.rotation.x = -0.132
      box(tag, black, 0, 0.019, 0, 0.052, 0.054, 0.003, 0.001)
      box(tag, paper, 0, 0.021, 0.002, 0.026, 0.003, 0.001)
      box(tag, steel, 0, 0.039, 0.002, 0.007, 0.007, 0.001)
    }
  }
}
