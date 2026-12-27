import * as T from 'three'
import { box, canvas, group, mat, mesh, plane } from './kit.js'
import { footprint } from './contact.js'
import { font } from './font.js'
import { bookTable } from './furniture.js'
import { bookOf } from './yearbookPages.js'

const half = Math.PI / 2
const featured = 2025
const years = [...bookTable.stacks.flatMap((s) => s.years), featured]
const cloth = ['#414940', '#562d2a', '#283e53', '#6d3221', '#39303a', '#1a2932', '#6a412a', '#173e36']

function poster() {
  const map = canvas(2048, 1264, (c, w, h) => {
    const mid = w / 2
    c.fillStyle = '#ece6d5'
    c.fillRect(0, 0, w, h)
    c.textAlign = 'center'
    c.fillStyle = c.strokeStyle = '#0c4437'
    c.lineWidth = 5
    c.strokeRect(48, 48, w - 96, h - 96)
    c.font = font(50, '600')
    c.fillText('T A M S    /    M C C O N N E L L   H A L L', mid, 202)
    c.font = font(184, '600')
    c.fillText('Check out your', mid, 485)
    c.font = font(264, '700')
    c.fillText('yearbook!!', mid, 748)
    c.fillStyle = c.strokeStyle = '#8a4329'
    c.font = font(60, '600')
    c.fillText('Choose your class', mid, 1070)
    c.lineWidth = 9
    for (const side of [-1, 1]) {
      c.beginPath()
      c.moveTo(mid, 900)
      c.quadraticCurveTo(mid + side * 37, 878, mid + side * 83, 887)
      c.lineTo(mid + side * 83, 967)
      c.quadraticCurveTo(mid + side * 37, 958, mid, 980)
      c.closePath()
      c.stroke()
      c.fillRect(mid + side * 133, 928, side * 242, 4)
    }
  })
  map.userData.keepResolution = true
  return map
}

function sign(desk, walnut) {
  const frame = group(desk, 0, bookTable.signHeight - bookTable.height, bookTable.signZ)
  const stock = mat(0xffffff, 0.77, 0, { map: poster() })
  stock.userData.albedo = [0.62, 0.57, 0.44]
  const inner = mat(0x856037, 0.46, 0.5)
  box(frame, walnut, 0, 0, -0.017, 1.32, 0.84, 0.025, 0.004)
  for (const side of [-1, 1]) {
    box(frame, walnut, side * 0.644, 0, 0, 0.032, 0.84, 0.036, 0.004)
    box(frame, walnut, 0, side * 0.404, 0, 1.256, 0.032, 0.036, 0.004)
    box(frame, inner, side * 0.626, 0, 0.004, 0.006, 0.778, 0.009, 0.001)
    box(frame, inner, 0, side * 0.386, 0.004, 1.25, 0.006, 0.009, 0.001)
  }
  plane(frame, stock, 0, 0, -0.001, 1.25, 0.772, 0, 0, 0.034)
}

function foil(year, colour) {
  const map = canvas(748, 968, (c, w, h) => {
    c.fillStyle = colour
    c.fillRect(0, 0, w, h)
    c.strokeStyle = c.fillStyle = '#e2c681'
    c.lineWidth = 3
    c.strokeRect(29, 28, w - 58, h - 56)
    c.textAlign = 'center'
    c.font = font(48, '600')
    c.fillText('T A M S', w / 2, 166)
    c.font = font(157, '600')
    c.fillText(year, w / 2, 527)
    c.fillRect(w / 2 - 58, 577, 116, 3)
    c.font = font(32, '500')
    c.fillText('McConnell Hall', w / 2, 833)
  })
  const cover = mat(0xffffff, 0.53, 0, { map })
  cover.userData.yearbook = year
  cover.userData.albedo = [0.15, 0.13, 0.11]
  return cover
}

function bindings() {
  const row = 144
  const map = canvas(1120, row * years.length, (c, w) => {
    c.textBaseline = 'middle'
    years.forEach((year, i) => {
      c.fillStyle = cloth[i]
      c.fillRect(0, 0, w, row)
      c.fillStyle = '#e4c88d'
      for (const x of [53, 65, w - 66, w - 54]) c.fillRect(x, 12, 4, row - 24)
      c.font = font(53, '700')
      c.fillText('TAMS', 107, row / 2)
      c.font = font(38, '500')
      c.fillText('M c C O N N E L L    H A L L', 343, row / 2)
      c.font = font(56, '700')
      c.fillText(year, w - 244, row / 2)
      c.translate(0, row)
    })
  })
  map.userData.keepResolution = true
  map.anisotropy = 8
  const binding = mat(0xffffff, 0.61, 0, { map })
  binding.userData.albedo = [0.12, 0.08, 0.06]
  return binding
}

function spine(i, length, thickness) {
  const geo = new T.PlaneGeometry(length, thickness, 6, 18)
  const { position, uv } = geo.attributes
  for (let j = 0; j < position.count; j++) {
    const a = (uv.getY(j) - 0.5) * Math.PI
    position.setXYZ(j, -0.004 * Math.cos(a), -position.getX(j), (thickness * Math.sin(a)) / 2)
    uv.setY(j, 1 - (i + 0.98 - 0.96 * uv.getY(j)) / years.length)
  }
  geo.computeVertexNormals()
  return geo
}

function paperEdges() {
  const map = canvas(640, 112, (c, w, h) => {
    c.fillStyle = '#e0d6ba'
    c.fillRect(0, 0, w, h)
    for (let y = 0; y < h; y += 2) {
      c.fillStyle = y % 10 === 0 ? '#4a361e40' : '#73533921'
      c.fillRect(0, y, w, 1)
    }
  })
  return mat(0xffffff, 0.91, 0, { map })
}

export function arrangeYearbooks(desk, materials) {
  sign(desk, materials.walnut)
  const clothBack = bindings()
  const paper = paperEdges()
  const length = 0.292
  const width = 0.226
  const thickness = 0.027
  function volume(parent, year, top) {
    const i = years.indexOf(year)
    const boards = mat(cloth[i], 0.61)
    const book = group(parent, 0, 0, 0)
    for (const side of [1, -1]) box(book, boards, 0, 0, side * 0.012, width, length, 0.003, 0.0013)
    const pages = mesh(book, new T.BoxGeometry(width - 0.006, length - 0.007, 0.021, 3, 3), paper, 0, 0, 0)
    const { uv, position } = pages.geometry.attributes
    for (let j = 0; j < position.count; j++)
      uv.setXY(j, (position.getY(j) + position.getX(j)) / 0.56 + 0.5, position.getZ(j) / 0.021 + 0.5)
    mesh(book, spine(i, length, thickness), clothBack, -width / 2 + 0.001, 0, 0)
    if (top)
      plane(
        book,
        foil(year, cloth[i]),
        0,
        0,
        thickness / 2 + 0.00015,
        width - 0.003,
        length - 0.003,
        0,
        0,
        0.02,
      )
    return book
  }

  for (const stack of bookTable.stacks) {
    const pile = group(desk, stack.x, 0, stack.z, stack.yaw)
    footprint(pile, 0, 0, 0, width, length, 0.003)
    stack.years.forEach((year, i) => {
      const book = volume(pile, year, year === stack.years.at(-1))
      book.position.set([0, -0.006, 0.003, -0.009][i], (i + 0.5) * thickness, i % 2 ? 0.007 : 0)
      book.rotation.set(-half, [0, 0.052, -0.09, 0.026][i], 0, 'YXZ')
    })
  }

  const brass = mat(0xb4925e, 0.34, 0.72)
  const stand = group(desk, 0, 0.016, 0.1)
  stand.rotation.x = -0.29
  volume(stand, featured, true).position.y = length / 2
  box(desk, materials.iron, 0, 0.003, 0, 0.181, 0.006, 0.222, 0.002)
  footprint(desk, 0, 0, 0, 0.181, 0.222, 0.003)
  box(stand, brass, 0, -0.004, 0, 0.184, 0.006, 0.052, 0.002)
  box(stand, brass, 0, 0.009, 0.023, 0.184, 0.029, 0.006, 0.002)
  for (const x of [-0.067, 0.067]) {
    box(stand, materials.iron, x, 0.091, -0.018, 0.016, 0.194, 0.009, 0.002)
    const top = new T.Vector3(x, 0.164, -0.021).applyEuler(stand.rotation).add(stand.position)
    const foot = new T.Vector3(x, 0.005, -0.099)
    const mid = top.clone().lerp(foot, 0.5)
    const brace = box(desk, brass, x, mid.y, mid.z, 0.012, top.distanceTo(foot), 0.007, 0.002)
    brace.rotation.x = Math.atan2(top.z - foot.z, top.y - foot.y)
  }
}

export function nearbyCovers(room, redraw) {
  const covers = room.children.map((o) => o.material).filter((m) => m.userData.yearbook)
  async function load(material, roomReady) {
    const image = new Image()
    image.fetchPriority = 'low'
    image.src = bookOf(material.userData.yearbook).cover
    if (roomReady) await roomReady
    let timer
    const ready = await new Promise((resolve) => {
      if (roomReady) timer = setTimeout(resolve, 500)
      image.decode().then(
        () => resolve(true),
        () => resolve(false),
      )
    })
    clearTimeout(timer)
    if (!ready) {
      image.removeAttribute('src')
      return
    }
    const map = new T.Texture(image)
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 8
    map.needsUpdate = true
    material.map.dispose()
    material.map = map
    if (!roomReady) redraw()
  }
  return (position, roomReady) => {
    if (!covers.length || Math.hypot(position.x - bookTable.x, position.z - bookTable.z) > 3) return
    return Promise.all(covers.splice(0).map((material) => load(material, roomReady)))
  }
}
