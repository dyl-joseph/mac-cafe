import { font } from './font.js'

export const printMm = { width: 88, height: 107, left: 4.5, top: 6, photo: 79 }
const lines = {
  title: { size: 9.4, y: 92.6, room: 73 },
  note: { size: 4.7, y: 100.8, room: 73 },
}
const tilt = -0.022
const ink = '#25322f'
const hand = (size) => `600 ${size}px Caveat, "Bradley Hand", "Segoe Print", cursive`

const formats = {
  print: { width: 1408, height: 1712, suffix: '', draw: drawPrint },
  social: { width: 1080, height: 1920, suffix: '-social', draw: drawSocial },
}

function surface(width, height) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  return canvas.getContext('2d')
}

export async function pngOf(url) {
  const image = new Image()
  image.src = url
  await image.decode()
  const ctx = surface(image.naturalWidth, image.naturalHeight)
  ctx.drawImage(image, 0, 0)
  return encode(ctx.canvas, undefined, 'image/png')
}

function encode(canvas, quality, type = 'image/jpeg') {
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('The image could not be encoded'))),
      type,
      quality,
    ),
  )
}

function dice(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function speckle(width, height, strength, seed) {
  const ctx = surface(width, height)
  const image = ctx.createImageData(width, height)
  const random = dice(seed)
  for (let i = 0; i < image.data.length; i += 4) {
    const shade = random() * 2 - 1
    image.data.fill(shade > 0 ? 255 : 58, i, i + 3)
    image.data[i + 3] = Math.abs(shade) * strength
  }
  ctx.putImageData(image, 0, 0)
  return ctx.canvas
}

function drawPaper(ctx) {
  const { width, height, left, top, photo } = printMm
  const random = dice(1890)
  const base = ctx.createLinearGradient(0, 0, width, height)
  base.addColorStop(0, '#faf7ee')
  base.addColorStop(0.55, '#f5f0e4')
  base.addColorStop(1, '#ece5d5')
  ctx.fillStyle = base
  ctx.fillRect(0, 0, width, height)
  ctx.imageSmoothingEnabled = true
  ctx.drawImage(speckle(22, 27, 7, 7), 0, 0, width, height)

  ctx.save()
  ctx.scale(0.0625, 0.0625)
  ctx.fillStyle = ctx.createPattern(speckle(320, 320, 21, 11), 'repeat')
  ctx.fillRect(0, 0, width * 16, height * 16)
  ctx.restore()

  ctx.lineCap = 'round'
  for (let i = 0; i < 150; i++) {
    const x = random() * width
    const y = random() * height
    const turn = random() * Math.PI * 2
    const reach = 0.6 + random() * 1.9
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.quadraticCurveTo(
      x + Math.cos(turn) * reach,
      y + Math.sin(turn) * reach,
      x + Math.cos(turn + 0.7) * reach * 1.6,
      y + Math.sin(turn + 0.7) * reach * 1.6,
    )
    ctx.strokeStyle = random() > 0.5 ? '#ffffff55' : '#6b57341c'
    ctx.lineWidth = 0.06 + random() * 0.08
    ctx.stroke()
  }

  for (const [x, y, w, h, color] of [
    [0, 0, width, 0.3, '#ffffffb0'],
    [0, 0, 0.3, height, '#ffffff90'],
    [0, height - 0.35, width, 0.35, '#5d4a2830'],
    [width - 0.3, 0, 0.3, height, '#5d4a2824'],
  ]) {
    ctx.fillStyle = color
    ctx.fillRect(x, y, w, h)
  }

  ctx.fillStyle = '#54431f2e'
  ctx.fillRect(left - 0.3, top - 0.3, photo + 0.6, photo + 0.6)
  ctx.fillStyle = '#ffffffb8'
  ctx.fillRect(left, top, photo + 0.36, photo + 0.36)
  ctx.fillStyle = '#1b211e'
  ctx.fillRect(left, top, photo, photo)
}

const dateOf = (photo, options) => new Date(photo.created).toLocaleDateString('en-US', options)

function wordsOn(photo) {
  const date = dateOf(photo, { month: 'short', day: 'numeric', year: 'numeric' })
  return {
    title: photo.caption || photo.location,
    note: [photo.caption && photo.location, date, photo.year && `Class of ${photo.year}`]
      .filter(Boolean)
      .join('  ·  '),
  }
}

const ruler = surface(1, 1)

export async function lettering(photo) {
  await document.fonts.load(hand(40)).catch(() => {})
  return Object.entries(wordsOn(photo)).map(([name, text]) => {
    const line = lines[name]
    ruler.font = hand(100)
    const size = Math.min(line.size, (line.room * 100) / Math.max(ruler.measureText(text).width, 1))
    return { name, text, size, y: line.y }
  })
}

async function drawPrint(ctx, photo, picture) {
  const { width, left, top, photo: side } = printMm
  drawPaper(ctx)
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(picture, left, top, side, side)
  const gloss = ctx.createLinearGradient(left, top, left + side, top + side)
  gloss.addColorStop(0, '#ffffff1c')
  gloss.addColorStop(0.36, '#ffffff05')
  gloss.addColorStop(0.361, '#ffffff00')
  ctx.fillStyle = gloss
  ctx.fillRect(left, top, side, side)

  const written = await lettering(photo)
  ctx.save()
  ctx.translate(width / 2, 0)
  ctx.textAlign = 'center'
  for (const { name, text, size, y } of written) {
    ctx.save()
    ctx.translate(0, y)
    ctx.rotate(tilt)
    // Lay out at ten times the size. Browsers round small font metrics.
    ctx.scale(0.1, 0.1)
    ctx.font = hand(size * 10)
    ctx.fillStyle = ink
    ctx.globalAlpha = name === 'title' ? 0.94 : 0.72
    const { fontBoundingBoxAscent: up, fontBoundingBoxDescent: down } = ctx.measureText(text)
    ctx.fillText(text, 0, (up - down) / 2)
    ctx.restore()
  }
  ctx.restore()
}

function windowLight() {
  const ctx = surface(108, 192)
  ctx.setTransform(1, -0.24, 0.42, 1, -34, 30)
  ctx.fillStyle = '#ffd58a'
  for (const x of [0, 27, 62, 89])
    for (const y of [0, 34, 68, 116, 150]) {
      ctx.globalAlpha = 0.2 - y / 1400
      ctx.fillRect(x, y, 24, 31)
    }
  const soft = surface(54, 96)
  soft.imageSmoothingQuality = 'high'
  soft.drawImage(ctx.canvas, 0, 0, 54, 96)
  return soft.canvas
}

async function drawSocial(ctx, photo, picture) {
  const { width, height } = formats.social
  const wall = ctx.createLinearGradient(0, 0, width * 0.4, height)
  wall.addColorStop(0, '#1d4a38')
  wall.addColorStop(0.55, '#133529')
  wall.addColorStop(1, '#0a2119')
  ctx.fillStyle = wall
  ctx.fillRect(0, 0, width, height)
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(windowLight(), 0, 0, width, height)
  ctx.fillStyle = ctx.createPattern(speckle(320, 320, 15, 23), 'repeat')
  ctx.fillRect(0, 0, width, height)

  const print = surface(1012, 1230)
  print.scale(11.5, 11.5)
  await drawPrint(print, photo, picture)
  const wide = 880
  const tall = (wide * printMm.height) / printMm.width
  ctx.save()
  ctx.translate(width / 2, 860)
  ctx.rotate(-0.032)
  for (const [blur, drop, color] of [
    [90, 48, '#03110bb0'],
    [14, 6, '#03110b80'],
  ]) {
    ctx.shadowBlur = blur
    ctx.shadowOffsetY = drop
    ctx.shadowColor = color
    ctx.fillStyle = '#ece5d5'
    ctx.fillRect(-wide / 2, -tall / 2, wide, tall)
  }
  ctx.shadowColor = 'transparent'
  ctx.drawImage(print.canvas, -wide / 2, -tall / 2, wide, tall)
  ctx.restore()

  await Promise.all([document.fonts.load(font(60, 500)), document.fonts.load(font(28, 500))]).catch(() => {})
  ctx.textAlign = 'center'
  ctx.fillStyle = '#f7f1e3'
  ctx.font = font(62, 500)
  ctx.fillText(photo.question || 'Remember this spot?', width / 2, 1530, width - 140)
  ctx.globalAlpha = 0.72
  ctx.font = font(28, 500)
  ctx.fillText(photo.location + '  ·  McConnell Hall, UNT', width / 2, 1586)
}

export function crop(canvas) {
  const side = Math.min(canvas.width, canvas.height)
  const ctx = surface(Math.min(side, 1280), Math.min(side, 1280))
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(
    canvas,
    (canvas.width - side) / 2,
    (canvas.height - side) / 2,
    side,
    side,
    0,
    0,
    ctx.canvas.width,
    ctx.canvas.height,
  )
  return ctx.canvas
}

export const expose = (canvas) => encode(canvas, 0.92)

export async function finish(photo, format) {
  const { width, height, suffix, draw } = formats[format]
  const url = URL.createObjectURL(photo.blob)
  try {
    const picture = new Image()
    picture.src = url
    await picture.decode()
    const ctx = surface(width, height)
    if (format === 'print') ctx.scale(width / printMm.width, height / printMm.height)
    await draw(ctx, photo, picture)
    const [month, day, year] = dateOf(photo, { month: '2-digit', day: '2-digit', year: 'numeric' }).split('/')
    const blob = await encode(ctx.canvas, 0.93)
    return new File([blob], `mac-cafe-${year}-${month}-${day}${suffix}.jpg`, { type: 'image/jpeg' })
  } finally {
    URL.revokeObjectURL(url)
  }
}

let stock
export function paper() {
  stock ??= (async () => {
    const ctx = surface(704, 856)
    ctx.scale(8, 8)
    drawPaper(ctx)
    return URL.createObjectURL(await encode(ctx.canvas, 0.9))
  })()
  return stock
}
