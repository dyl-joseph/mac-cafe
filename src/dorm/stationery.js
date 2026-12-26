import * as T from 'three'
import { canvas } from '../kit.js'
import { font, loadFonts } from '../font.js'
const { PI, cos, exp, floor, max, min, sin } = Math
export function sequence(seed) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
}

const strokes = {
  a: '46371705133345 4743',
  b: '0a03 06173745331304',
  c: '46371705133344',
  d: '46371705133345 4a43',
  e: '054546371705133344',
  f: '4a2a1813 0737',
  g: '46371705133345 4741301001',
  h: '0a03 0617374643',
  i: '0703 0909',
  j: '27211001 2929',
  k: '0a03 37050543',
  l: '0a03',
  m: '0703 0617273633 3647576663',
  n: '0703 0617374643',
  o: '270703434727',
  p: '0700 06173745331304',
  q: '46371705133345 4740',
  r: '0703 05172737',
  s: '4637070545431304',
  t: '19132333 0737',
  u: '0704133344 4743',
  v: '07232347',
  w: '0713133636535367',
  x: '0743 4703',
  y: '0723 4710',
  z: '074747030343',
  0: '290903434929',
  1: '08191913',
  2: '08193947030343',
  3: '0949461616464303',
  4: '39050545 3933',
  5: '490909060627464303',
  6: '390803434605',
  7: '09494913',
  8: '29090745430305474929',
  9: '460609494633',
  μ: '0700 0704133344 4743',
  θ: '290903434929 0646',
  '-': '0535',
  '+': '0545 2723',
  '=': '0646 0444',
  '/': '0349',
  '.': '0303',
  ',': '1302',
  ':': '0303 0606',
  '(': '19070513',
  ')': '09171503',
}

function decodeStroke(path) {
  const baseline = 3
  return path.match(/../g).map(([x, y]) => [parseInt(x, 36), parseInt(y, 36) - baseline])
}

export function write(ctx, text, x, y, unit, ink = '#34435c', slant = 0.12, seed = 7) {
  const random = sequence(seed + text.length * 977)
  ctx.save()
  ctx.strokeStyle = ink
  ctx.lineWidth = unit * 0.72
  ctx.lineCap = ctx.lineJoin = 'round'
  let pen = x,
    scale = unit,
    raise = 0
  for (const letter of text) {
    if (letter === '^') {
      scale = unit * 0.66
      raise = unit * 3.6
      continue
    }
    const drift = (random() - 0.5) * unit * 0.7
    let width = letter === ' ' ? 1.6 : 0
    ctx.beginPath()
    for (const path of strokes[letter]?.split(' ') ?? []) {
      const points = decodeStroke(path).map(([across, up]) => {
        width = max(width, across)
        return [pen + (across + slant * up) * scale, y - raise - drift - up * scale]
      })
      ctx.moveTo(...points[0])
      for (let i = 1; i < points.length - 1; i++) {
        const [a, b] = points[i],
          [c, d] = points[i + 1]
        ctx.quadraticCurveTo(a, b, (a + c) / 2, (b + d) / 2)
      }
      ctx.lineTo(points.at(-1)[0] + 0.05, points.at(-1)[1])
    }
    ctx.stroke()
    pen += (width + 1.5 + random() * 0.35) * scale
    scale = unit
    raise = 0
  }
  ctx.restore()
}

const colors = {
  paper: '#efe8d8',
  black: '#1d1f22',
  charcoal: '#3c4043',
  wood: '#d6ac74',
  lead: '#3a3b3e',
  yellow: '#d2a13d',
  rubber: '#c98b80',
  brick: '#a0684f',
  teal: '#49625f',
  navy: '#2a405f',
  sage: '#83957f',
  stem: '#66794c',
  petal: '#f6f2e6',
  pollen: '#d9b04b',
  white: '#f1eee4',
  tape: '#dfd0a4',
  tan: '#b47c46',
  linen: '#cbbd9f',
}

export const titles = {
  physics: {
    thickness: 0.046,
    height: 0.262,
    depth: 0.205,
    cover: '#37465a',
    ink: '#e4d3a4',
    title: 'PHYSICS',
    subtitle: 'Mechanics · Waves · Heat',
    device: 'wave',
  },
  calculus: {
    thickness: 0.042,
    height: 0.255,
    depth: 0.206,
    cover: '#67806f',
    ink: '#f0ead8',
    title: 'CALCULUS',
    subtitle: 'Functions of Several Variables',
    device: 'axes',
  },
  chemistry: {
    thickness: 0.038,
    height: 0.268,
    depth: 0.208,
    cover: '#3d5656',
    ink: '#e6dcc0',
    title: 'CHEMISTRY',
    subtitle: 'Structure and Reactions',
    device: 'ring',
  },
  algebra: {
    thickness: 0.023,
    height: 0.241,
    depth: 0.168,
    cover: '#b48f50',
    ink: '#2e2b26',
    title: 'LINEAR ALGEBRA',
    subtitle: '',
    device: 'grid',
  },
  discrete: {
    thickness: 0.021,
    height: 0.233,
    depth: 0.158,
    cover: '#98614e',
    ink: '#f3e6cd',
    title: 'DISCRETE MATHEMATICS',
    subtitle: '',
    device: 'graph',
  },
  biology: {
    thickness: 0.043,
    height: 0.27,
    depth: 0.208,
    cover: '#3c5843',
    ink: '#e9dfc2',
    title: 'CELL BIOLOGY',
    subtitle: 'Form and Function',
    device: 'ring',
  },
  genetics: {
    thickness: 0.033,
    height: 0.259,
    depth: 0.196,
    cover: '#5b6f82',
    ink: '#f2ecdd',
    title: 'GENETICS',
    subtitle: 'Principles and Problems',
    device: 'helix',
  },
  statistics: {
    thickness: 0.027,
    height: 0.244,
    depth: 0.174,
    cover: '#6d3d42',
    ink: '#ead8ae',
    title: 'STATISTICS',
    subtitle: '',
    device: 'bell',
  },
  literature: {
    thickness: 0.035,
    height: 0.226,
    depth: 0.152,
    cover: '#d5c9ae',
    ink: '#4b3a2d',
    title: 'WORLD LITERATURE',
    subtitle: 'Poems, Plays and Essays',
    device: 'leaf',
  },
  prairie: {
    thickness: 0.021,
    height: 0.204,
    depth: 0.138,
    cover: '#7c8a5e',
    ink: '#f4ecd6',
    title: 'PLANTS OF THE PRAIRIE',
    subtitle: '',
    device: 'leaf',
  },
  history: {
    thickness: 0.028,
    height: 0.228,
    depth: 0.15,
    cover: '#2f3d4d',
    ink: '#d8b46d',
    title: 'A HISTORY OF SCIENCE',
    subtitle: '',
    device: 'axes',
  },
}

const devices = {
  wave: (x) => 0.55 * sin(x * 6.3),
  bell: (x) => 0.7 - 1.35 * exp(-7 * x * x),
}
function device(ctx, kind, r) {
  ctx.beginPath()
  const line = (...p) => p.forEach(([x, y], i) => ctx[i ? 'lineTo' : 'moveTo'](x * r, y * r))
  const ring = (x, y, s) => {
    ctx.moveTo((x + s) * r, y * r)
    ctx.arc(x * r, y * r, s * r, 0, 2 * PI)
  }
  if (devices[kind]) line(...Array.from({ length: 33 }, (_, i) => [i / 16 - 1, devices[kind](i / 16 - 1)]))
  if (kind === 'axes') {
    line([-0.8, -0.9], [-0.8, 0.8], [0.9, 0.8])
    line(...Array.from({ length: 17 }, (_, i) => [-0.8 + i * 0.09, 0.7 - 0.0055 * i * i]))
  }
  if (kind === 'ring') {
    line(...Array.from({ length: 7 }, (_, i) => [sin((i * PI) / 3), cos((i * PI) / 3)]))
    ring(0, 0, 0.5)
  }
  if (kind === 'grid')
    for (const s of [-0.8, 0, 0.8]) {
      line([s, -0.8], [s, 0.8])
      line([-0.8, s], [0.8, s])
    }
  if (kind === 'graph') {
    const dots = [
      [-0.8, 0.5],
      [-0.3, -0.7],
      [0.8, -0.4],
      [0.4, 0.8],
    ]
    line(...dots, dots[0], dots[2])
    for (const [x, y] of dots) ring(x, y, 0.13)
  }
  if (kind === 'helix')
    for (const s of [-1, 1])
      line(...Array.from({ length: 25 }, (_, i) => [i / 12 - 1, s * 0.6 * sin(i * 0.39)]))
  if (kind === 'leaf') {
    ctx.moveTo(-r, 0)
    ctx.quadraticCurveTo(0, -0.95 * r, r, 0)
    ctx.quadraticCurveTo(0, 0.95 * r, -r, 0)
    line([-1.2, 0], [0.8, 0])
    for (const x of [-0.5, -0.05, 0.4])
      for (const s of [-1, 1]) line([x - 0.18, 0], [x + 0.12, s * 0.36 * (1 - x * x * 0.6)])
  }
  ctx.stroke()
}

let fibers
export function grain(ctx, w, h, strength) {
  fibers ??= canvas(128, 128, (c) => {
    const random = sequence(8191)
    for (let i = 0; i < 5200; i++) {
      c.fillStyle = `rgba(${random() < 0.5 ? '0,0,0' : '255,255,255'},${0.05 + random() * 0.24})`
      if (random() < 0.5) c.fillRect(floor(random() * 128), floor(random() * 128), 3 + random() * 7, 1)
      else c.fillRect(floor(random() * 128), floor(random() * 128), 1, 3 + random() * 7)
    }
  }).image
  ctx.save()
  ctx.globalAlpha = strength
  ctx.fillStyle = ctx.createPattern(fibers, 'repeat')
  ctx.fillRect(0, 0, w, h)
  ctx.restore()
}

function fitted(ctx, text, style, size, width) {
  ctx.font = font(size, style)
  const actual = ctx.measureText(text).width
  if (actual > width) ctx.font = font((size * width) / actual, style)
}

function jacket(spec) {
  const { thickness, height, cover, ink, title, subtitle: note, device: kind } = spec
  return (ctx, w, h) => {
    const spine = (thickness * w) / height
    ctx.fillStyle = cover
    ctx.fillRect(0, 0, w, h)
    grain(ctx, w, h, 0.42)
    for (const y of [h / 2 - spine / 2, h / 2 + spine / 2]) {
      const crease = ctx.createLinearGradient(0, y - 8, 0, y + 8)
      crease.addColorStop(0, 'rgba(0,0,0,0)')
      crease.addColorStop(0.5, 'rgba(0,0,0,.34)')
      crease.addColorStop(1, 'rgba(0,0,0,0)')
      ctx.fillStyle = crease
      ctx.fillRect(0, y - 8, w, 16)
    }
    ctx.translate(0, h / 2)
    ctx.fillStyle = ctx.strokeStyle = ink
    ctx.globalAlpha = 0.9
    for (const x of [26, 33, w - 34, w - 27]) ctx.fillRect(x, -spine / 2 + 1, 2, spine - 2)
    ctx.textBaseline = 'middle'
    const size = min(46, spine * (note ? 0.42 : 0.56))
    fitted(ctx, title, '650', size, w * 0.68)
    ctx.fillText(title, 62, note ? -spine * 0.13 : 1)
    if (note) {
      fitted(ctx, note, '500', size * 0.44, w * 0.62)
      ctx.fillText(note, 63, spine * 0.26)
    }
    ctx.translate(w - 76, 0)
    ctx.lineWidth = 2.4
    device(ctx, kind, min(23, spine * 0.3))
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.globalAlpha = 1
  }
}

const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
function month(ctx, x, y, w, h, notes, unit, ink, numeral) {
  const cw = w / 7,
    ch = h / 5
  ctx.textAlign = 'left'
  for (const [i, day] of days.entries()) {
    ctx.fillStyle = '#6f746f'
    ctx.font = font(numeral * 0.72, '600')
    ctx.fillText(day, x + i * cw + 5, y - numeral * 0.4)
  }
  for (let n = 0; n < 35; n++) {
    const left = x + (n % 7) * cw,
      upper = y + floor(n / 7) * ch,
      date = n - 1
    if (n % 7 === 0 || n % 7 === 6) {
      ctx.fillStyle = 'rgba(92,112,104,.07)'
      ctx.fillRect(left, upper, cw, ch)
    }
    ctx.strokeStyle = '#aeb0a8'
    ctx.lineWidth = 1.5
    ctx.strokeRect(left, upper, cw, ch)
    if (date < 1 || date > 30) continue
    ctx.fillStyle = '#4b5350'
    ctx.font = font(numeral, '600')
    ctx.fillText(date, left + 6, upper + numeral)
    const lines = notes[date]?.split('\n') ?? []
    lines.forEach((text, i) =>
      write(ctx, text, left + 7, upper + numeral + unit * (10.5 + 11.5 * i), unit, ink, 0.12, date),
    )
  }
}

function oak(ctx, w, h) {
  const random = sequence(2609)
  const sky = ctx.createLinearGradient(0, 0, 0, h)
  sky.addColorStop(0, '#8fb0ae')
  sky.addColorStop(0.55, '#e8d3a2')
  sky.addColorStop(1, '#e3a868')
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, w, h)
  ctx.fillStyle = '#f7e6bd'
  ctx.beginPath()
  ctx.arc(w * 0.69, h * 0.58, h * 0.13, 0, 2 * PI)
  ctx.fill()
  for (const [level, color, swell] of [
    [0.7, '#8fa08a', 0.04],
    [0.78, '#6c8168', 0.05],
    [0.86, '#435b4a', 0.03],
  ]) {
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.moveTo(0, h)
    for (let i = 0; i <= 40; i++)
      ctx.lineTo(
        (i * w) / 40,
        h * (level + swell * sin(i * 0.16 + level * 31) + 0.006 * sin(i * 1.7 + level * 9)),
      )
    ctx.lineTo(w, h)
    ctx.fill()
  }
  ctx.strokeStyle = ctx.fillStyle = '#2d4037'
  ctx.lineCap = 'round'
  const tips = []
  function limb(x, y, angle, length, width) {
    const a = x + sin(angle) * length,
      b = y - cos(angle) * length
    ctx.lineWidth = width
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.quadraticCurveTo(x + sin(angle - 0.3) * length * 0.5, y - cos(angle - 0.3) * length * 0.5, a, b)
    ctx.stroke()
    if (width < h * 0.008) tips.push([a, b])
    if (width < h * 0.0035) return
    const spread = 0.38 + random() * 0.32
    for (const side of [-1, 1])
      limb(a, b, angle + side * spread + 0.09 * side, length * (0.73 + random() * 0.14), width * 0.64)
  }
  limb(w * 0.36, h * 0.88, 0.04, h * 0.17, h * 0.044)
  for (const [x, y] of tips)
    for (let i = 0; i < 7; i++) {
      ctx.globalAlpha = 0.42 + random() * 0.45
      ctx.beginPath()
      ctx.ellipse(
        x + (random() - 0.5) * h * 0.07,
        y + (random() - 0.5) * h * 0.05,
        h * 0.016,
        h * 0.01,
        random() * 3,
        0,
        2 * PI,
      )
      ctx.fill()
    }
  ctx.globalAlpha = 1
}

function sticky(color, ...lines) {
  return (ctx, w, h) => {
    const shade = ctx.createLinearGradient(0, 0, 0, h)
    shade.addColorStop(0, 'rgba(70,45,20,.13)')
    shade.addColorStop(0.24, 'rgba(70,45,20,0)')
    shade.addColorStop(1, 'rgba(255,255,255,.13)')
    ctx.fillStyle = color
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = shade
    ctx.fillRect(0, 0, w, h)
    lines.forEach((text, i) => write(ctx, text, 20, 74 + i * 45, 3.1, '#3b3a3c', 0.14, i + 3))
  }
}

function graphPaper(ctx, w, h) {
  ctx.fillStyle = '#f2ecdc'
  ctx.fillRect(0, 0, w, h)
  ctx.fillStyle = 'rgba(92,130,140,.2)'
  for (let x = 10; x < w; x += 13.7) ctx.fillRect(x, 0, 1, h)
  for (let y = 9; y < h; y += 13.7) ctx.fillRect(0, y, w, 1)
}

function homework(ctx, w, h) {
  graphPaper(ctx, w, h)
  const ink = '#33415a',
    pencil = '#55565a'
  const line = (...points) => {
    ctx.beginPath()
    points.forEach(([x, y], i) => ctx[i ? 'lineTo' : 'moveTo'](x, y))
    ctx.stroke()
  }
  const arrow = (x, y, a, b) => {
    const angle = Math.atan2(b - y, a - x)
    line([x, y], [a, b])
    for (const s of [-0.5, 0.5]) line([a, b], [a - 13 * cos(angle + s), b - 13 * sin(angle + s)])
  }
  write(ctx, 'block on an incline', 48, 62, 3, ink)
  ctx.strokeStyle = pencil
  ctx.lineWidth = 2.6
  ctx.lineCap = 'round'
  line([68, 290], [385, 290], [385, 107], [68, 290])
  ctx.save()
  ctx.translate(236, 193)
  ctx.rotate(-PI / 6)
  ctx.strokeRect(-36, -53, 72, 50)
  arrow(0, -28, 0, -118)
  arrow(38, -14, 101, -14)
  ctx.restore()
  arrow(222, 169, 222, 266)
  write(ctx, 'n', 160, 78, 2.6, pencil)
  write(ctx, 'f', 330, 110, 2.6, pencil)
  write(ctx, 'mg', 233, 260, 2.6, pencil)
  write(ctx, 'θ', 128, 281, 2.4, pencil)
  write(ctx, 'mg sin θ - μ mg cos θ = ma', 48, 360, 2.65, ink)
  write(ctx, 'a = g (sin θ - μ cos θ)', 48, 415, 2.65, ink)
  write(ctx, 'θ = 30    μ = 0.20', 48, 470, 2.65, ink)
  write(ctx, 'a = 3.2 m/s^2', 48, 532, 3.1, ink)
  ctx.strokeStyle = '#a5543e'
  ctx.strokeRect(38, 496, 254, 54)
  const x0 = w / 2 + 52
  write(ctx, 'from rest:', x0, 62, 2.8, ink)
  write(ctx, 'x = 1/2 a t^2', x0 + 172, 62, 2.8, ink)
  ctx.strokeStyle = pencil
  ctx.lineWidth = 2.6
  arrow(x0 + 14, 330, x0 + 14, 98)
  arrow(x0 + 14, 330, x0 + 385, 330)
  line(...Array.from({ length: 24 }, (_, i) => [x0 + 14 + i * 14.5, 330 - 0.385 * i * i]))
  for (let i = 0; i < 24; i += 5) {
    ctx.beginPath()
    ctx.arc(x0 + 14 + i * 14.5, 330 - 0.385 * i * i, 4, 0, 2 * PI)
    ctx.stroke()
  }
  write(ctx, 'x (m)', x0 + 30, 122, 2.2, pencil)
  write(ctx, 't (s)', x0 + 330, 362, 2.2, pencil)
  ;[
    ['t', 'x', 'v'],
    ['0.5', '0.40', '1.6'],
    ['1.0', '1.60', '3.2'],
    ['1.5', '3.60', '4.8'],
  ].forEach((row, i) =>
    row.forEach((text, j) => write(ctx, text, x0 + 16 + j * 100, 412 + i * 44, 2.4, ink, 0.12, i + j)),
  )
  line([x0, 424], [x0 + 300, 424])
  write(ctx, 'check with lab 2', x0, 610, 2.6, '#a5543e')
  const gutter = ctx.createLinearGradient(w / 2 - 70, 0, w / 2 + 70, 0)
  gutter.addColorStop(0, 'rgba(66,48,30,0)')
  gutter.addColorStop(0.5, 'rgba(66,48,30,.34)')
  gutter.addColorStop(1, 'rgba(66,48,30,0)')
  ctx.fillStyle = gutter
  ctx.fillRect(w / 2 - 70, 0, 140, h)
}

export const keys = []
for (let row = 0; row < 3; row++)
  for (let i = 0; i < 6; i++)
    keys.push([
      0.07 + i * 0.146,
      0.35 + row * 0.066,
      0.118,
      0.044,
      [
        'SHIFT',
        'MODE',
        'x²',
        '√',
        'xʸ',
        'ln',
        'sin',
        'cos',
        'tan',
        'log',
        'eˣ',
        'π',
        '(',
        ')',
        'nCr',
        'x!',
        '1/x',
        'EE',
      ][row * 6 + i],
      row || i ? '#3f464c' : '#b98a3e',
    ])
for (const [i, label] of '7 8 9 DEL AC 4 5 6 × ÷ 1 2 3 + − 0 . (−) Ans ='.split(' ').entries())
  keys.push([
    0.07 + (i % 5) * 0.176,
    0.56 + floor(i / 5) * 0.104,
    0.148,
    0.074,
    label,
    i === 3 || i === 4 ? '#a8583e' : '#d9d5c8',
  ])

function calculatorFace(ctx, w, h) {
  ctx.fillStyle = '#24292e'
  ctx.fillRect(0, 0, w, h)
  ctx.fillStyle = '#14181c'
  ctx.fillRect(w * 0.06, h * 0.075, w * 0.88, h * 0.235)
  ctx.fillStyle = '#a3b09a'
  ctx.fillRect(w * 0.1, h * 0.1, w * 0.8, h * 0.185)
  ctx.fillStyle = '#263029'
  ctx.textBaseline = 'alphabetic'
  ctx.textAlign = 'left'
  ctx.font = font(22, '500')
  ctx.fillText('½ × 3.2 × 1.5²', w * 0.13, h * 0.153)
  ctx.textAlign = 'right'
  ctx.font = font(46, '500')
  ctx.fillText('3.6', w * 0.87, h * 0.262)
  ctx.fillStyle = '#4b3836'
  for (let i = 0; i < 4; i++) ctx.fillRect(w * (0.56 + i * 0.095), h * 0.022, w * 0.09, h * 0.036)
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  for (const [x, y, a, b, label, color] of keys) {
    ctx.fillStyle = color
    ctx.fillRect(x * w - 2, y * h - 2, a * w + 4, b * h + 4)
    ctx.fillStyle = color === '#d9d5c8' ? '#25282b' : '#f0ebdd'
    ctx.font = font(b > 0.05 ? (label.length > 2 ? 19 : 28) : label.length > 3 ? 10 : 16, '600')
    ctx.fillText(label, (x + a / 2) * w, (y + b / 2) * h + 1)
  }
}

function journal(ctx, w, h) {
  ctx.fillStyle = '#404d5f'
  ctx.fillRect(0, 0, w, h)
  grain(ctx, w, h, 0.36)
  ctx.fillStyle = 'rgba(12,20,33,.42)'
  ctx.fillRect(0, 383, w, 6)
  ctx.transform(0, -1, 1, 0, 0, 385)
  ctx.fillStyle = '#eee3c8'
  ctx.fillRect(105, 118, 200, 92)
  ctx.strokeStyle = '#5b6b7d'
  ctx.lineWidth = 2
  ctx.strokeRect(112, 125, 186, 78)
  write(ctx, 'field notes', 128, 164, 2.7, '#2c3546', 0.26)
  write(ctx, 'fall 2026', 150, 192, 1.9, '#2c3546', 0.26)
}

function wallCalendar(ctx, w, h) {
  ctx.fillStyle = '#f4eedf'
  ctx.fillRect(0, 0, w, h)
  ctx.save()
  ctx.beginPath()
  ctx.rect(20, 20, w - 40, h * 0.45 - 48)
  ctx.clip()
  ctx.translate(20, 20)
  oak(ctx, w - 40, h * 0.45 - 48)
  ctx.restore()
  ctx.fillStyle = '#3e5147'
  ctx.textAlign = 'left'
  ctx.textBaseline = 'alphabetic'
  ctx.font = font(35, '600')
  ctx.fillText('September', 22, h * 0.45 + 59)
  ctx.textAlign = 'right'
  ctx.font = font(25, '500')
  ctx.fillText('2026', w - 22, h * 0.45 + 59)
  month(
    ctx,
    22,
    h * 0.45 + 92,
    w - 44,
    h * 0.55 - 113,
    {
      2: 'stat hw',
      7: 'no class',
      10: 'bio quiz',
      15: 'hall\nmtg 8',
      18: 'essay\ndraft',
      22: 'call\nhome',
      24: 'bio\nexam',
      28: 'essay\ndue',
    },
    1.38,
    '#7a3f4b',
    16,
  )
}

export const art = {}
const jackets = Object.entries(titles)
jackets.forEach(([name, spec], i) => {
  art[name] = [(i % 3) * 683, 1408 + floor(i / 3) * 160, 681, 158, jacket(spec)]
})
Object.assign(art, {
  month: [
    0,
    0,
    1008,
    650,
    (ctx, w, h) => {
      ctx.fillStyle = '#f5f0e2'
      ctx.fillRect(0, 0, w, h)
      ctx.fillStyle = '#2f5555'
      ctx.textAlign = 'left'
      ctx.textBaseline = 'alphabetic'
      ctx.font = font(46, '650')
      ctx.fillText('September', 62, 64)
      ctx.textAlign = 'right'
      ctx.font = font(30, '500')
      ctx.fillText('2026', w - 62, 63)
      for (const [date, color, span] of [
        [9, 'rgba(217,176,75,.44)', 1],
        [21, 'rgba(119,160,147,.4)', 3],
        [23, 'rgba(192,104,75,.33)', 1],
      ]) {
        ctx.fillStyle = color
        const n = date + 1
        ctx.fillRect(31 + (n % 7) * 135.4, 139 + floor(n / 7) * 105, 135.4 * span - 6, 32)
      }
      month(
        ctx,
        28,
        108,
        948,
        525,
        {
          3: 'lab 1',
          7: 'no class',
          9: 'calc quiz',
          11: 'problem\nset 2',
          15: 'hall mtg\n8 pm',
          17: 'lab 2',
          21: 'study group',
          23: 'calc exam',
          25: 'problem\nset 3',
          29: 'physics\nexam',
        },
        2.05,
        '#354967',
        22,
      )
      ctx.strokeStyle = 'rgba(66,72,82,.6)'
      ctx.lineWidth = 2.6
      const random = sequence(43)
      for (let n = 2; n < 16; n++) {
        const x = 28 + (n % 7) * 135.4 + 108,
          y = 108 + floor(n / 7) * 105 + 15
        for (const s of [-1, 1]) {
          ctx.beginPath()
          ctx.moveTo(x - 9 + random() * 4, y - 8 * s)
          ctx.quadraticCurveTo(x, y + random() * 4, x + 10 + random() * 4, y + 9 * s)
          ctx.stroke()
        }
      }
    },
  ],
  homework: [1012, 0, 1034, 690, homework],
  wall: [0, 654, 484, 750, wallCalendar],
  journal: [488, 694, 522, 454, journal],
  calculator: [1040, 694, 302, 634, calculatorFace],
  timetable: [
    1346,
    694,
    430,
    300,
    (ctx, w, h) => {
      ctx.fillStyle = '#f3eee0'
      ctx.fillRect(0, 0, w, h)
      ctx.font = font(17, '600')
      ctx.textAlign = 'center'
      ctx.textBaseline = 'alphabetic'
      ctx.fillStyle = '#59625d'
      for (const [i, day] of days.slice(1, 6).entries()) ctx.fillText(day, 82 + i * 77, 28)
      ;['9', '10', '11', '1', '2'].forEach((hour, i) => ctx.fillText(hour, 22, 68 + i * 50))
      ctx.fillStyle = '#c9c8bc'
      for (let i = 0; i < 6; i++) ctx.fillRect(40, 38 + i * 50, w - 52, 1.5)
      for (const [day, slot, length, color, text] of [
        [0, 0, 1, '#a9bda0', 'bio'],
        [2, 0, 1, '#a9bda0', 'bio'],
        [4, 0, 1, '#a9bda0', 'bio'],
        [1, 1, 1, '#d5b36b', 'stat'],
        [3, 1, 1, '#d5b36b', 'stat'],
        [0, 2, 1, '#c18f7c', 'lit'],
        [2, 2, 1, '#c18f7c', 'lit'],
        [3, 3, 2, '#91a9b4', 'bio lab'],
        [1, 3, 1, '#c7bca3', 'choir'],
      ]) {
        ctx.fillStyle = color
        ctx.fillRect(45 + day * 77, 41 + slot * 50, 72, 50 * length - 5)
        write(ctx, text, 51 + day * 77, 74 + slot * 50, text.length > 5 ? 1.5 : 1.9, '#33383a', 0.26)
      }
    },
  ],
  leaf: [
    1780,
    694,
    266,
    372,
    (ctx, w, h) => {
      ctx.fillStyle = '#eee5cd'
      ctx.fillRect(0, 0, w, h)
      grain(ctx, w, h, 0.12)
      ctx.strokeStyle = '#596b43'
      ctx.lineCap = 'round'
      ctx.lineWidth = 3
      ctx.beginPath()
      ctx.moveTo(122, 324)
      ctx.quadraticCurveTo(146, 180, 135, 48)
      ctx.stroke()
      for (let i = 0; i < 11; i++) {
        const t = i / 10,
          side = i % 2 ? 1 : -1
        ctx.save()
        ctx.translate(126 + 13 * sin(t * 2.6), 288 - t * 236)
        ctx.rotate(-PI / 2 + side * (1.08 - 0.75 * t))
        const r = 41 - 19 * t
        ctx.fillStyle = i % 3 ? '#7f9060' : '#93a070'
        ctx.beginPath()
        ctx.moveTo(0, 0)
        ctx.bezierCurveTo(r * 0.7, -r * 0.62, r * 1.6, -r * 0.42, r * 2.1, 0)
        ctx.bezierCurveTo(r * 1.6, r * 0.42, r * 0.7, r * 0.62, 0, 0)
        ctx.fill()
        ctx.lineWidth = 1.3
        ctx.beginPath()
        ctx.moveTo(0, 0)
        ctx.lineTo(r * 1.9, 0)
        ctx.stroke()
        ctx.restore()
      }
      write(ctx, 'cedar elm', 142, 342, 2.1, '#5c5040', 0.3)
    },
  ],
  lab: [1346, 998, 212, 212, sticky('#d9b557', 'lab 2', 'bring', 'goggles')],
  office: [1562, 998, 212, 212, sticky('#9db1ae', 'office hrs', 'thu 3:30')],
  laundry: [1780, 1070, 212, 212, sticky('#cf9179', 'laundry', 'before', 'sunday')],
  library: [1346, 1214, 190, 190, sticky('#b9c19a', 'library', 'books', 'by 9/18')],
  card: [
    1540,
    1214,
    232,
    150,
    (ctx, w, h) => {
      ctx.fillStyle = '#f5f0e4'
      ctx.fillRect(0, 0, w, h)
      ctx.fillStyle = '#c6786b'
      ctx.fillRect(0, 34, w, 2)
      ctx.fillStyle = '#aebfc4'
      for (let y = 56; y < h; y += 21) ctx.fillRect(0, y, w, 1.4)
      write(ctx, 'mitosis', 16, 29, 2.3, '#7a3f4b', 0.26)
      write(ctx, 'prophase', 16, 53, 1.7, '#3f4653', 0.26)
      write(ctx, 'metaphase', 16, 74, 1.7, '#3f4653', 0.26)
      write(ctx, 'anaphase', 16, 95, 1.7, '#3f4653', 0.26)
      write(ctx, 'telophase', 16, 116, 1.7, '#3f4653', 0.26)
    },
  ],
  pages: [
    488,
    1152,
    256,
    128,
    (ctx, w, h) => {
      const random = sequence(377)
      ctx.fillStyle = '#e9dfc8'
      ctx.fillRect(0, 0, w, h)
      for (let y = 0; y < h; y += 2) {
        ctx.fillStyle = `rgba(100,78,50,${random() * 0.3})`
        ctx.fillRect(0, y, w, 1)
      }
    },
  ],
})
Object.entries(colors).forEach(([name, color], i) => {
  art[name] = [
    488 + (i % 10) * 26,
    1284 + floor(i / 10) * 26,
    24,
    24,
    (ctx, w, h) => {
      ctx.fillStyle = color
      ctx.fillRect(0, 0, w, h)
    },
  ]
})

export const sheet = 2048
export function region(name) {
  const [x, y, w, h] = art[name]
  return (u, v) => [(x + 1 + u * (w - 2)) / sheet, 1 - (y + 1 + (1 - v) * (h - 2)) / sheet]
}

export function printed(width, height, draw) {
  const map = canvas(width, height, draw)
  if (!document.fonts.check(font(16, '600'))) {
    const manager = T.DefaultLoadingManager
    manager.itemStart('lettering')
    loadFonts()
      .then(() => {
        const ctx = map.image.getContext('2d')
        ctx.clearRect(0, 0, width, height)
        draw(ctx, width, height)
        map.needsUpdate = true
      })
      .catch((error) => console.warn('Unable to load scene font', error))
      .finally(() => manager.itemEnd('lettering'))
  }
  return map
}
