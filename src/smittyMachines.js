import * as T from 'three'
import { box, canvas, cylinder, easedBox, group, mat, mesh, plane, tex } from './kit.js'
import { black, bronze, matte, rubber, steel, stud, tube, white } from './fixtures.js'
import { footprint } from './contact.js'
import { bottledDrink, sodaCan } from './drinks.js'
import { font } from './font.js'
import { graphic } from './lobbyFixtures.js'

const half = Math.PI / 2
const signs = [-1, 1]
const shell = mat(0x282a37, 0.42, 0.22, { bumpMap: tex('paint.jpg', 1, 2, false), bumpScale: 0.00014 })
const tinted = mat(0x344253, 0.08, 0.012, {
  transparent: true,
  opacity: 0.107,
  depthWrite: false,
  userData: { finish: 'glazing' },
})
const shine = mat(0x989899, 0.31, 0.08, { emissive: 0xfff4df, emissiveIntensity: 0.27 })
const liner = mat(0x636670, 0.29, 0.59)
const led = mat(0xf5ffac, 0.37, 0, { emissive: 0xb6e750, emissiveIntensity: 1.6 })
const pop = mat(0xbb1522, 0.28, 0.06)

function packaging() {
  const map = canvas(1536, 576, (c) => {
    c.scale(1.5, 1.5)
    const colors = ['#7b3126', '#e0a327', '#b32f20', '#245296']
    for (const [i, color] of colors.entries()) {
      c.save()
      c.translate(i * 256, 0)
      c.beginPath()
      c.rect(0, 0, 256, 384)
      c.clip()
      const grad = c.createLinearGradient(0, 0, 0, 384)
      grad.addColorStop(0, '#1a1821')
      grad.addColorStop(0.24, color)
      grad.addColorStop(0.79, color)
      grad.addColorStop(1, '#201821')
      c.fillStyle = grad
      c.fillRect(0, 0, 256, 384)
      for (let j = 0; j < 26; j++) {
        c.beginPath()
        c.moveTo(128, 181)
        c.arc(128, 181, 300, j * 0.244, (j + 0.43) * 0.244)
        c.fillStyle = '#ffffe618'
        c.fill()
      }
      for (const y of [0, 364]) {
        c.fillStyle = '#211f2766'
        c.fillRect(0, y, 256, 20)
        c.fillStyle = '#fff8dd52'
        for (let x = 0; x < 256; x += 3) c.fillRect(x, y, 1, 19)
      }
      c.textAlign = 'center'
      c.fillStyle = '#ffedd8'
      c.font = font(15, 'bold')
      c.fillText('CAMPUS   •   KITCHEN', 128, 49)
      c.save()
      c.translate(128, 141)
      c.rotate((i - 1.5) * 0.084)
      c.fillStyle = i === 1 ? '#3a1e1a' : '#e0a52d'
      c.beginPath()
      c.ellipse(0, 0, 94, 78, 0, 0, Math.PI * 2)
      c.fill()
      c.fillStyle = i === 1 ? '#a14722' : '#86291b'
      c.beginPath()
      c.moveTo(-123, -33)
      c.quadraticCurveTo(-30, -58, 122, -32)
      c.lineTo(101, 38)
      c.quadraticCurveTo(0, 24, -112, 43)
      c.fill()
      c.font = font(60, 'bold italic')
      c.shadowColor = '#220d07'
      c.shadowBlur = 2
      c.shadowOffsetY = 4
      c.fillStyle = '#fff8da'
      c.fillText(['BITES', 'CORN', 'CHIPS', 'CRISP'][i], 0, 19, 190)
      c.restore()
      c.fillStyle = '#fff4df'
      c.font = font(17, 'bold')
      c.fillText(['BBQ', 'TORTILLA', 'CHILI LIME', 'SEA SALT'][i], 128, 230)
      for (let j = 0; j < 4; j++) {
        c.save()
        c.translate(58 + 41 * j, 287 + 12 * Math.sin(19 * j))
        c.rotate(0.6 * Math.sin(i + 6 * j))
        const tint = c.createLinearGradient(-35, -20, 30, 19)
        tint.addColorStop(0, '#d98e32')
        tint.addColorStop(0.41, '#ffec91')
        tint.addColorStop(1, '#b75515')
        c.fillStyle = tint
        c.beginPath()
        if (i === 1 || i === 2) {
          c.moveTo(-35, 24)
          c.lineTo(-12, -42)
          c.lineTo(40, 19)
          c.closePath()
        } else c.ellipse(0, 0, 38, 26, 0, 0, Math.PI * 2)
        c.shadowColor = '#471a11'
        c.shadowBlur = 6
        c.fill()
        c.clip()
        c.fillStyle = '#a3511888'
        for (let k = 0; k < 83; k++) c.fillRect(((k * 11) % 73) - 36, ((k * 17) % 61) - 30, 2, 2)
        c.restore()
      }
      c.fillStyle = '#fff9ea'
      c.font = font(13, 'bold')
      c.fillText('NET WT 1 OZ (28 g)', 128, 350)
      c.restore()
    }
  })
  return mat(0xffffff, 0.314, 0.079, { map, emissive: 0xfff5ed, emissiveMap: map, emissiveIntensity: 0.027 })
}

function snackBag(number, seed) {
  const g = new T.BoxGeometry(0.119, 0.186, 0.062, 16, 19, 2)
  const { uv, position } = g.attributes
  for (let i = 0; i < position.count; i++) {
    const u = position.getX(i) / 0.0595
    const v = position.getY(i) / 0.093
    const seal = T.MathUtils.smoothstep(Math.abs(v), 0.645, 0.893)
    const arc = Math.sqrt(Math.max(0, 1 - u * u))
    const fold = Math.sin(17 * u + 4 * v + seed) + 0.6 * Math.sin(29 * u - 8 * v + 2.8)
    const pleat = Math.cos(31 * u + seed)
    const z = position.getZ(i) * (0.023 + (0.161 + 0.809 * arc) * (1 - 0.41 * v * v) * (1 - seal))
    const x = position.getX(i) * (0.87 + 0.115 * seal + 0.06 * Math.cos(5 * v + seed))
    const y = position.getY(i) * (1 - 0.018 * Math.cos(11 * u + seed)) + 0.001 * pleat
    position.setXYZ(i, x, y, z + 0.0017 * fold + 0.0023 * seal * pleat + 0.005 * u * v)
    uv.setX(i, (uv.getX(i) * 0.988 + 0.006 + number) / 4)
    uv.setY(i, uv.getY(i) * 0.988 + 0.006)
  }
  g.computeVertexNormals()
  return g
}

function vendLabels() {
  const map = canvas(1024, 640, (c, w, h) => {
    c.fillStyle = '#f2efe0'
    c.fillRect(0, 0, w, h)
    c.textBaseline = 'middle'
    c.textAlign = 'center'
    c.font = font(78, 'bold')
    c.fillStyle = '#1b1923'
    for (const [i, glyph] of [...'123456789*0#'].entries())
      c.fillText(glyph, ((i % 6) + 0.5) * 128, (Math.floor(i / 6) + 0.54) * 128)
    c.fillStyle = '#c3d997'
    c.fillRect(768, 0, 256, 128)
    c.fillStyle = '#1f3414'
    c.font = font(39, 'bold')
    c.fillText('READY', 896, 44)
    c.font = font(29)
    c.fillText('INSERT BILL', 896, 88)
    c.fillStyle = '#9e2028'
    c.fillRect(768, 128, 256, 96)
    c.fillStyle = '#fff4de'
    c.font = font(59, 'bold')
    c.fillText('PUSH', 896, 176)
    for (let j = 0; j < 6; j++)
      for (let i = 0; i < 8; i++) {
        const x = (i + 0.5) * 128,
          y = 288 + j * 64
        c.fillStyle = '#22212a'
        c.font = font(38, 'bold')
        c.fillText(10 * (j + 1) + i, x - 29, y + 1)
        c.fillStyle = '#735943'
        c.font = font(21, 'bold')
        c.fillText(['1.75', '1.50', '1.25'][j % 3], x + 26, y + 2)
      }
  })
  const ink = mat(0xffffff, 0.44, 0, { map, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.16 })
  return (p, x, y, z, w, h, left, top, sw, sh) => {
    const { uv } = plane(p, ink, x, y, z, w, h).geometry.attributes
    for (let i = 0; i < uv.count; i++)
      uv.setXY(
        i,
        (left + 2 + (sw - 4) * uv.getX(i)) / 1024,
        1 - (top + 2 + (sh - 4) * (1 - uv.getY(i))) / 640,
      )
  }
}

function dispenser(p) {
  const map = canvas(1024, 2016, (c) => {
    c.scale(2, 2)
    const w = 512,
      h = 1008
    const color = c.createLinearGradient(0, 0, w, h)
    color.addColorStop(0, '#681211')
    color.addColorStop(0.45, '#e5171e')
    color.addColorStop(1, '#98070b')
    c.fillStyle = color
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#fff6e5'
    c.save()
    c.translate(206, 749)
    c.rotate(-1.12)
    c.font = 'italic bold 343px Georgia,serif'
    c.fillText('Cola', -54, 57, 1100)
    c.restore()
    c.beginPath()
    c.moveTo(-38, 940)
    c.bezierCurveTo(152, 664, 345, 932, 540, 545)
    c.bezierCurveTo(398, 1032, 194, 661, -38, 1022)
    c.fill()
    let seed = 138
    const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
    for (let i = 0; i < 500; i++) {
      const x = rand() * 512,
        y = rand() * 1008,
        r = rand() ** 3 * 6 + 0.6
      c.beginPath()
      c.arc(x, y, r, 0, Math.PI * 2)
      c.strokeStyle = '#6c202a66'
      c.lineWidth = 2
      c.stroke()
      c.beginPath()
      c.arc(x, y, r * 0.83, 0.17, 1.77)
      c.strokeStyle = '#fff6edcc'
      c.lineWidth = 1.6
      c.stroke()
    }
  })
  map.userData.keepResolution = true
  const art = mat(0xffffff, 0.26, 0.13, {
    map,
    emissive: 0xffffff,
    emissiveMap: map,
    emissiveIntensity: 0.331,
  })
  mesh(p, easedBox(0.724, 1.517, 0.041, 0.018), rubber, -0.102, 1.013, 0.006)
  const panel = plane(p, art, -0.102, 1.013, 0.027, 0.704, 1.49, 0, 0, 0.046)
  const { position } = panel.geometry.attributes
  for (let i = 0; i < position.count; i++) {
    const u = position.getX(i) / 0.352
    position.setZ(i, 0.013 * (1 - u * u))
  }
  panel.geometry.computeVertexNormals()
  for (const side of signs) {
    const edge = group(p, side * 0.487, 0.902, -0.412, side * half)
    plane(edge, art, 0, 0, 0.002, 0.815, 1.735)
  }
  function keyFace(w, h, d, r) {
    const contour = new T.Shape()
    const y = (h - w) * 0.5
    contour.absarc(0, -y, w / 2, Math.PI, Math.PI * 2)
    contour.absarc(0, y, w / 2, 0, Math.PI)
    contour.closePath()
    return new T.ExtrudeGeometry(contour, {
      depth: d,
      bevelSize: r,
      bevelThickness: r,
      bevelSegments: 3,
      curveSegments: 12,
    })
  }
  const rim = keyFace(0.133, 0.266, 0.018, 0.006)
  const chrome = keyFace(0.129, 0.262, 0.003, 0.003)
  const diffuser = keyFace(0.115, 0.246, 0.006, 0.005)
  const light = canvas(256, 512, (ctx, w, h) => {
    const border = ctx.createLinearGradient(0, 0, w, 0)
    for (const [t, color] of [
      [0, '#8d7459'],
      [0.11, '#fffbf3'],
      [0.5, '#faeed7'],
      [0.89, '#fffbf3'],
      [1, '#8d7459'],
    ])
      border.addColorStop(t, color)
    ctx.fillStyle = border
    ctx.fillRect(0, 0, w, h)
    ctx.shadowOffsetX = w
    ctx.shadowBlur = 36
    ctx.shadowColor = '#534038b2'
    ctx.fillStyle = '#000'
    ctx.beginPath()
    ctx.roundRect(48 - w, 131, 160, 304, 44)
    ctx.fill()
    ctx.shadowBlur = 14
    ctx.shadowColor = '#1a1410dc'
    ctx.fillRect(63 - w, 404, 130, 22)
  })
  const backlit = shine.clone()
  backlit.map = backlit.emissiveMap = light
  const { position: face, uv } = diffuser.attributes
  for (let i = 0; i < face.count; i++) uv.setXY(i, 0.5 + face.getX(i) / 0.125, 0.5 + face.getY(i) / 0.256)
  const dome = new T.LatheGeometry(
    [
      [0, -0.119],
      [0.02, -0.116],
      [0.035, -0.108],
      [0.046, -0.096],
      [0.054, -0.08],
      [0.056, -0.062],
      [0.056, 0.062],
      [0.054, 0.08],
      [0.046, 0.096],
      [0.035, 0.108],
      [0.02, 0.116],
      [0, 0.119],
    ].map(([r, h]) => new T.Vector2(r, h)),
    36,
    -half,
    Math.PI,
  )
  const cover = mat(0xa4cfe1, 0.084, 0.021, {
    transparent: true,
    opacity: 0.075,
    depthWrite: false,
    userData: { finish: 'keycap' },
  })
  const order = [0, 4, 1, 3, 5, 2]
  for (const [i, flavor] of order.entries()) {
    const x = ((i % 3) - 1) * 0.179 - 0.103,
      y = 1.29 - Math.floor(i / 3) * 0.307
    const key = group(p, x, y, 0.036)
    mesh(key, rim, black, 0, 0, 0)
    mesh(key, chrome, liner, 0, 0, 0.022)
    mesh(key, diffuser, backlit, 0, 0, 0.025)
    const cradle = group(key, 0, -0.077, 0.076)
    cylinder(cradle, liner, 0, 0, 0, 0.039, 0.006, 36)
    mesh(cradle, new T.TorusGeometry(0.036, 0.0039, 7, 36), liner, 0, 0.001, 0).rotation.x = half
    cylinder(cradle, black, 0, 0.002, 0, 0.034, 0.002, 36)
    box(cradle, liner, 0, -0.002, -0.03, 0.058, 0.011, 0.046, 0.004)
    sodaCan(key, 0, -0.074, 0.076, flavor, 0.112 * Math.sin(83 * i), 1.19)
    mesh(key, dome, cover, 0, 0, 0.036).scale.z = 1.66
    mesh(key, easedBox(0.041, 0.009, 0.004, 0.0016), black, 0, -0.098, 0.038)
    mesh(key, easedBox(0.028, 0.0038, 0.002, 0.0008), led, 0, -0.098, 0.04)
  }
}

function bottles(p, tag) {
  const rows = [
    [0, 4, 0, -1, 1, -1, 1, 1],
    [1, 1, -1, 2, 2, -1, 0, -1],
    [3, 3, 2, -1, 0, 4, 5, 5],
    [1, 1, -1, 3, -1, 0, -1, 4],
    [1, 1, 1, -1, 1, 1, 1, 1],
  ]
  for (const [j, row] of rows.entries()) {
    const y = 1.485 - j * 0.239
    for (const [k, flavor] of row.entries()) {
      const x = -0.398 + k * 0.084
      if (flavor >= 0) {
        const yaw = 0.44 * Math.sin(k * 16 + j * 51) + (k === 4 && j === 0 ? 1.77 : 0)
        const place = j === 2 || (j === 3 && flavor !== 1) ? sodaCan : bottledDrink
        place(p, x, y, -0.109 + 0.008 * Math.cos(27 * k + j), flavor, yaw)
      }
      box(p, matte, x, y + 0.012, -0.058, 0.08, 0.032, 0.016, 0.002)
      tag(p, x, y + 0.012, -0.049, 0.053, 0.018, k * 128, 256 + j * 64, 128, 64)
      box(p, liner, x + 0.041, y + 0.015, -0.172, 0.002, 0.047, 0.218)
    }
    box(p, shell, -0.107, y - 0.01, -0.176, 0.698, 0.02, 0.247)
    box(p, liner, -0.107, y - 0.013, -0.055, 0.694, 0.0032, 0.014)
    box(p, white, -0.107, y - 0.019, -0.069, 0.684, 0.006, 0.015)
  }
}

function snacks(p, labels, tag) {
  for (let j = 0; j < 5; j++) {
    const y = 1.489 - j * 0.237
    for (let k = 0; k < 5; k++) {
      const x = -0.38 + k * 0.137
      const bag = group(p, x, y + 0.109, -0.135, 0.135 * Math.cos(j * 22 + k * 38))
      bag.rotation.x = -0.128
      if ((j + 5 * k) % 4 !== 0 && (j !== 0 || k === 3)) {
        const seed = j * 17 + k * 73
        bag.rotation.z = 0.116 * Math.sin(seed)
        const packet = mesh(bag, snackBag((j * 3 + k) % 4, seed), labels, 0, 0, 0)
        packet.scale.y = 0.935 + 0.067 * Math.cos(seed)
      }
      const path = []
      for (let i = 0; i <= 51; i++) {
        const a = i * 0.34 - 1.76
        path.push(new T.Vector3(0.051 * Math.cos(a), 0.052 + 0.051 * Math.sin(a), -0.067 - i * 0.0038))
      }
      mesh(p, new T.TubeGeometry(new T.CatmullRomCurve3(path), 58, 0.00225, 6), steel, x, y, 0)
      box(p, black, x, y, -0.066, 0.133, 0.032, 0.015)
      box(p, white, x, y, -0.056, 0.071, 0.018, 0.003)
      tag(p, x, y, -0.053, 0.053, 0.017, k * 128, 256 + j * 64, 128, 64)
    }
    box(p, rubber, -0.107, y - 0.01, -0.18, 0.7, 0.02, 0.244)
  }
}

function controls(p, tag) {
  const g = group(p, 0.372, 0, 0.001)
  mesh(g, easedBox(0.181, 1.125, 0.042, 0.015), matte, 0, 1.194, 0.003)
  mesh(g, easedBox(0.166, 1.113, 0.032, 0.011), black, 0, 1.194, 0.004)
  box(g, steel, 0, 1.65, 0.024, 0.106, 0.134, 0.013)
  for (let j = 0; j < 8; j++)
    box(g, black, 0, 1.606 + j * 0.012, 0.031, j % 3 === 1 ? 0.052 : 0.079, 0.004, 0.004, 0.0015)
  box(g, black, 0, 1.423, 0.038, 0.103, 0.182, 0.059, 0.008)
  box(g, led, 0, 1.452, 0.07, 0.079, 0.048, 0.005)
  tag(g, 0, 1.452, 0.073, 0.078, 0.047, 768, 0, 256, 128)
  mesh(g, easedBox(0.121, 0.043, 0.074, 0.008), rubber, 0, 1.367, 0.052)
  box(g, black, 0, 1.371, 0.091, 0.086, 0.007, 0.008)
  for (const side of signs) box(g, led, side * 0.05, 1.37, 0.09, 0.005, 0.017, 0.003)
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 4; j++) {
      box(g, steel, (i - 1) * 0.036, 1.229 - 0.037 * j, 0.025, 0.028, 0.028, 0.017, 0.003)
      tag(
        g,
        (i - 1) * 0.036,
        1.229 - 0.037 * j,
        0.0345,
        0.022,
        0.022,
        (i + (j % 2) * 3) * 128,
        Math.floor(j / 2) * 128,
        128,
        128,
      )
    }
  box(g, steel, 0, 1.023, 0.023, 0.119, 0.045, 0.013, 0.004)
  box(g, rubber, 0, 1.019, 0.033, 0.104, 0.014, 0.013, 0.003)
  stud(g, matte, 0.034, 0.925, 0.028, 0.027, 0.016, 16)
  box(g, black, 0.034, 0.925, 0.035, 0.006, 0.034, 0.005)
  box(g, rubber, 0, 0.764, 0.035, 0.121, 0.113, 0.045, 0.008)
  box(g, matte, 0, 0.789, 0.061, 0.089, 0.058, 0.016)
  box(g, black, 0, 0.741, 0.061, 0.09, 0.027, 0.015)
}

function bank(p) {
  const labels = packaging(),
    tag = vendLabels()
  for (const i of [-1, 0, 1]) {
    const a = group(p, i * 1.006, 0, 0.899)
    const body = i === -1 ? liner : shell
    box(a, black, 0, 0.052, -0.42, 0.856, 0.104, 0.715)
    footprint(a, 0, 0, -0.42, 0.848, 0.711, 0.02)
    mesh(a, easedBox(0.974, 1.753, 0.517, 0.015), body, 0, 0.93, -0.561)
    for (const s of signs) box(a, body, s * 0.464, 0.936, -0.159, 0.046, 1.721, 0.319)
    box(a, body, 0.366, 0.932, -0.156, 0.241, 1.742, 0.316)
    box(a, body, 0, 1.76, -0.149, 0.968, 0.091, 0.314)
    box(a, body, 0, 0.267, -0.146, 0.972, 0.432, 0.308)
    box(a, rubber, -0.108, 1.1, -0.304, 0.696, 1.291, 0.014)
    const chute = group(a, 0, 0, i === 0 ? 0.038 : 0)
    mesh(chute, easedBox(0.565, 0.213, 0.026, 0.011), black, -0.1, 0.327, 0.01)
    mesh(chute, easedBox(0.527, 0.175, 0.012, 0.004), matte, -0.1, 0.335, 0.024)
    mesh(chute, easedBox(0.516, 0.154, 0.011, 0.005), shell, -0.1, 0.337, 0.034).rotation.x = 0.053
    box(chute, liner, -0.1, 0.411, 0.04, 0.523, 0.006, 0.008)
    for (const side of signs) {
      cylinder(a, black, 0.363 * side, 0.037, -0.165, 0.03, 0.074)
      stud(a, steel, 0.439 * side, 0.142, 0.009, 0.005, 0.004, 12)
    }
    for (const y of [0.088, 1.788]) box(a, liner, 0, y, 0.012, 0.959, 0.007, 0.01)
    tag(chute, -0.1, 0.336, 0.044, 0.109, 0.029, 768, 128, 256, 96)
    for (let j = 0; j < 7; j++) box(a, black, -0.102, 0.103 + j * 0.015, 0.012, 0.57, 0.008, 0.008)
    if (i === 0) dispenser(a)
    else {
      if (i === 1) bottles(a, tag)
      else snacks(a, labels, tag)
      plane(a, tinted, -0.099, 1.095, -0.036, 0.69, 1.237)
      for (const side of signs) {
        for (const [width, height] of [
          [0.346, 0.626],
          [0.354, 0.634],
        ]) {
          box(a, rubber, -0.099 + side * width, 1.095, -0.018, 0.009, height * 2, 0.053, 0.003)
          box(a, rubber, -0.099, 1.095 + side * height, -0.018, width * 2, 0.009, 0.053, 0.003)
        }
        box(a, liner, -0.099 + side * 0.363, 1.095, 0.006, 0.006, 1.291, 0.011)
        box(a, liner, -0.099, 1.095 + side * 0.644, 0.006, 0.726, 0.006, 0.011)
      }
      for (const y of [0.548, 1.64]) cylinder(a, steel, -0.471, y, 0.009, 0.009, 0.128, 12)
      box(a, white, -0.094, 1.719, -0.059, 0.685, 0.014, 0.063)
      box(a, i === 1 ? shine : white, -0.443, 1.101, -0.053, 0.013, 1.227, 0.021)
    }
    controls(a, tag)
  }
}

function recycle(p) {
  const plastic = mat(0x696968, 0.33, 0.37, { bumpMap: tex('paint.jpg', 2, 2, false), bumpScale: 0.00012 })
  const ribs = new T.LatheGeometry(
    [
      [0, 0.022],
      [0.182, 0.022],
      [0.212, 0.024],
      [0.231, 0.038],
      [0.237, 0.054],
      [0.241, 0.073],
      [0.241, 0.089],
      [0.238, 0.096],
      [0.234, 0.107],
      [0.234, 0.133],
      [0.239, 0.141],
      [0.239, 0.236],
      [0.239, 0.697],
      [0.241, 0.755],
      [0.235, 0.767],
      [0.235, 0.826],
      ...Array.from({ length: 27 }, (_, i) => [0.235, 0.833 + 0.01 * i]),
      [0.235, 1.099],
      [0.232, 1.127],
      [0.228, 1.151],
      [0.213, 1.184],
      [0.175, 1.227],
      [0.126, 1.261],
      [0.106, 1.273],
      [0.101, 1.285],
      [0.101, 1.359],
      [0.099, 1.38],
      [0.087, 1.386],
      [0.083, 1.38],
      [0.081, 1.305],
      [0, 1.305],
    ].map(([r, y]) => new T.Vector2(r, y)),
    92,
    -Math.PI,
  )
  const { position } = ribs.attributes
  const wall = []
  for (let i = 0; i < ribs.index.count; i += 3) {
    const a = ribs.index.getX(i),
      b = ribs.index.getX(i + 1),
      c = ribs.index.getX(i + 2)
    const x = (position.getX(a) + position.getX(b) + position.getX(c)) / 3
    const y = (position.getY(a) + position.getY(b) + position.getY(c)) / 3
    if (position.getZ(a) > 0.18 && Math.hypot(x, y - 0.963) < 0.119) continue
    wall.push(a, b, c)
  }
  ribs.setIndex(wall)
  mesh(p, ribs, plastic, 0, 0, 0)
  cylinder(p, rubber, 0, 0.023, 0, 0.202, 0.046, 36)
  cylinder(p, black, 0, 1.318, 0, 0.082, 0.009, 32)
  for (const y of [1.296, 1.323, 1.35])
    mesh(p, new T.TorusGeometry(0.103, 0.007, 8, 36), plastic, 0, y, 0).rotation.x = half
  const ring = mat(0xaaa8a0, 0.26, 0.64)
  const throat = new T.LatheGeometry(
    [
      [0.102, -0.149],
      [0.105, -0.039],
      [0.105, -0.002],
      [0.11, 0.007],
      [0.12, 0.009],
      [0.131, 0.002],
      [0.137, -0.016],
      [0.137, -0.067],
    ].map(([r, z]) => new T.Vector2(r, -z)),
    44,
  )
  mesh(p, throat, ring, 0, 0.963, 0.244).rotation.x = -half
  stud(p, black, 0, 0.963, 0.098, 0.113, 0.008, 40)
  const map = canvas(1024, 704, (c, w, h) => {
    c.fillStyle = '#1b1f24'
    c.fillRect(0, 0, w, h)
    c.translate(w / 2, h / 2)
    for (const sign of signs) {
      for (const [i, color] of ['#8f242e', '#b5b9b4', '#202429'].entries()) {
        c.fillStyle = color
        c.beginPath()
        c.moveTo(-318 + i * 59, sign * 390)
        c.lineTo(-207 + i * 59, sign * 390)
        c.lineTo(139 + i * 35, sign * 95)
        c.lineTo(-24 + i * 35, sign * 95)
        c.fill()
      }
      for (const y of [92, 102, 337, 343]) {
        c.fillStyle = '#d7dbd3'
        c.fillRect(-w / 2, y * sign, w, 3)
      }
    }
    c.fillStyle = '#f7f6f0'
    c.font = font(134, 'bold')
    c.textAlign = 'center'
    c.fillText('RECYCLE', 0, 51, 720)
  })
  map.wrapS = T.RepeatWrapping
  map.repeat.x = 2
  mesh(
    p,
    new T.CylinderGeometry(0.242, 0.242, 0.587, 52, 1, true),
    mat(0xffffff, 0.342, 0.14, { map }),
    0,
    0.453,
    0,
  ).rotation.y = half
  footprint(p, 0, 0, 0, 0.451)
}

function upright(p) {
  const keys = mat(0xfff9eb, 0.265)
  const ebony = mat(0x24222a, 0.213, 0.076, {
    bumpMap: tex('varnish.jpg', 1.3, 1, false),
    bumpScale: 0.000055,
    userData: { finish: 'ebony' },
  })
  const brass = mat(0xb69955, 0.33, 0.73)
  mesh(p, easedBox(1.408, 1.07, 0.276, 0.007), ebony, 0, 0.605, 0.158)
  for (const [y, h, d, z] of [
    [0.086, 0.106, 0.294, 0.158],
    [0.655, 0.065, 0.569, 0.316],
    [0.832, 0.051, 0.398, 0.207],
    [1.148, 0.02, 0.355, 0.163],
  ]) {
    mesh(p, easedBox(1.47, h, d, 0.005), ebony, 0, y, z)
  }
  mesh(p, easedBox(1.304, 0.447, 0.021, 0.004), ebony, 0, 0.365, 0.303)
  for (const y of [0.142, 0.589, 0.856, 1.102]) {
    mesh(p, easedBox(1.388, 0.014, 0.018, 0.004), ebony, 0, y, 0.323)
    box(p, black, 0, y - 0.011, 0.318, 1.364, 0.005, 0.011)
  }
  for (const x of [-0.433, 0.433]) {
    cylinder(p, brass, x, 1.141, 0.342, 0.0047, 0.145, 16).rotation.z = half
    box(p, brass, x, 1.131, 0.339, 0.145, 0.021, 0.002)
    for (const s of signs) stud(p, bronze, x + 0.055 * s, 1.13, 0.34, 0.003, 0.002)
  }
  mesh(p, easedBox(1.364, 0.026, 0.027, 0.004), ebony, 0, 1.115, 0.322)
  mesh(p, easedBox(1.356, 0.231, 0.029, 0.005), ebony, 0, 0.979, 0.317)
  mesh(p, easedBox(1.229, 0.022, 0.095, 0.006), ebony, 0, 0.844, 0.369)
  mesh(p, easedBox(1.226, 0.021, 0.014, 0.006), ebony, 0, 0.858, 0.411)
  for (const x of [-0.422, 0.422]) box(p, brass, x, 0.857, 0.397, 0.054, 0.0027, 0.011)
  mesh(p, easedBox(1.33, 0.078, 0.041, 0.009), ebony, 0, 0.781, 0.381)
  box(p, brass, 0, 0.811, 0.401, 1.234, 0.0017, 0.002)
  mesh(p, easedBox(1.316, 0.024, 0.039, 0.006), ebony, 0, 0.692, 0.583)
  for (const s of signs) {
    box(p, ebony, 0.696 * s, 0.613, 0.158, 0.051, 1.071, 0.318)
    box(p, ebony, 0.674 * s, 0.725, 0.475, 0.119, 0.081, 0.275, 0.01)
    const post = easedBox(0.056, 0.582, 0.056, 0.006)
    const pos = post.attributes.position
    for (let k = 0; k < pos.count; k++) {
      const t = pos.getY(k) + 0.29
      const w = 0.823 + 0.565 * t + 0.24 * t * t
      pos.setX(k, pos.getX(k) * w)
      pos.setZ(k, pos.getZ(k) * w)
    }
    post.computeVertexNormals()
    mesh(p, post, ebony, 0.689 * s, 0.354, 0.546)
    for (const y of [0.112, 0.605, 0.631]) box(p, ebony, 0.689 * s, y, 0.546, 0.078, 0.018, 0.081, 0.005)
    mesh(p, easedBox(0.082, 0.063, 0.361, 0.008), ebony, 0.689 * s, 0.083, 0.419)
    mesh(p, easedBox(0.035, 0.296, 0.044, 0.006), ebony, 0.665 * s, 0.958, 0.323)
    for (const z of [0.145, 0.543]) {
      cylinder(p, brass, 0.677 * s, 0.029, z, 0.026, 0.056, 12)
      footprint(p, 0.677 * s, 0, z, 0.052)
    }
  }
  box(p, rubber, 0, 0.708, 0.49, 1.246, 0.02, 0.187)
  box(p, pop, 0, 0.747, 0.404, 1.223, 0.014, 0.005)
  const natural = easedBox(0.0226, 0.023, 0.183, 0.00061)
  const accidental = easedBox(0.0122, 0.023, 0.096, 0.0013)
  const positions = accidental.attributes.position
  for (let k = 0; k < positions.count; k++) {
    const y = positions.getY(k)
    positions.setX(k, positions.getX(k) * (1 - 4 * y))
    if (positions.getZ(k) > 0) positions.setZ(k, positions.getZ(k) - 0.4 * y)
  }
  accidental.computeVertexNormals()
  for (let i = 0; i < 52; i++) {
    const x = (i - 25.5) * 0.02349
    const k = (i + 5) % 7
    mesh(p, natural, keys, x, 0.731, 0.499)
    box(p, keys, x, 0.74, 0.592, 0.0226, 0.006, 0.007, 0.0012)
    if (k !== 2 && k !== 6 && i !== 51) mesh(p, accidental, ebony, x + 0.01173, 0.753, 0.454)
  }
  for (let i = -1; i <= 1; i++) {
    box(p, black, 0.071 * i, 0.067, 0.308, 0.049, 0.045, 0.013, 0.006)
    box(p, brass, 0.071 * i, 0.068, 0.344, 0.026, 0.016, 0.085, 0.004).rotation.x = 0.164
    const pedal = mesh(p, new T.SphereGeometry(1, 24, 12), brass, 0.071 * i, 0.057, 0.379)
    pedal.scale.set(0.025, 0.009, 0.085)
    pedal.rotation.x = 0.213
  }
  stud(p, brass, 0, 0.785, 0.402, 0.009, 0.004, 24)
  box(p, black, 0, 0.785, 0.405, 0.002, 0.008, 0.001)
  graphic(p, 'piano-card', -0.484, 1.033, 0.333, 0.207, 0.063, 392, (c, w, h) => {
    c.fillStyle = '#f0ebe0'
    c.fillRect(-4, -4, w + 8, h + 8)
    c.fillStyle = '#222124'
    c.textAlign = 'center'
    c.font = font(32, 'bold')
    c.fillText('PLEASE KEEP', w / 2, 45, w - 30)
    c.font = font(25, 'bold')
    c.fillText('DRINKS OFF THE PIANO', w / 2, 84, w - 30)
  })
  const chair = group(p, -0.003, 0, 0.889, 0.062)
  const pad = mat(0x574e49, 0.73, 0, { bumpMap: tex('paint.jpg', 0.85, 0.8, false), bumpScale: 0.00038 })
  mesh(chair, easedBox(0.47, 0.072, 0.447, 0.029), pad, 0, 0.433, 0)
  const back = easedBox(0.449, 0.245, 0.049, 0.022, 0.039)
  const coords = back.attributes.position
  for (let i = 0; i < coords.count; i++) {
    const x = coords.getX(i)
    coords.setZ(i, coords.getZ(i) - 0.845 * x * x)
    coords.setY(i, coords.getY(i) - 0.26 * x * x)
  }
  back.computeVertexNormals()
  mesh(chair, back, pad, 0, 0.705, 0.221).rotation.x = 0.125
  for (const s of signs) {
    tube(
      chair,
      steel,
      [
        [0.207 * s, 0.023, -0.19],
        [0.214 * s, 0.318, -0.178],
        [0.215 * s, 0.388, -0.156],
        [0.214 * s, 0.392, 0.156],
        [0.203 * s, 0.329, 0.177],
        [0.2 * s, 0.022, 0.192],
      ],
      0.012,
      9,
    )
    tube(
      chair,
      matte,
      [
        [0.169 * s, 0.372, 0.097],
        [0.169 * s, 0.416, 0.156],
        [0.169 * s, 0.604, 0.222],
        [0.169 * s, 0.709, 0.224],
      ],
      0.013,
      9,
    )
    for (const y of [0.621, 0.702]) {
      stud(chair, matte, 0.169 * s, y, 0.223, 0.0136, 0.03, 20)
      stud(chair, steel, 0.169 * s, y, 0.239, 0.0065, 0.003)
    }
    for (const j of signs) {
      cylinder(chair, rubber, 0.205 * s, 0.015, 0.19 * j, 0.016, 0.028, 10)
      footprint(chair, 0.205 * s, 0, 0.19 * j, 0.034)
    }
  }
}

export function machines(p, block) {
  const vending = group(p, -3.75, 0, 32.129, half)
  bank(vending)
  block(-3.255, 32.129, 0.942, 3.002, true)
  upright(group(p, -3.665, 0, 29.219, half))
  block(-3.35, 29.219, 0.634, 1.465)
  block(-2.778, 29.219, 0.489, 0.494)
  recycle(group(p, -3.369, 0, 28.004, half - 0.15))
  block(-3.369, 28.004, 0.439, 0.439)
}
