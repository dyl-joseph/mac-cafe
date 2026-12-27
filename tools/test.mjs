import { Box3, CatmullRomCurve3, NoColorSpace, PerspectiveCamera, RedFormat, RGBAFormat, Vector3 } from 'three'
import { sightlines } from '../src/sight.js'
import { probes } from '../src/probes.js'
import { createHash } from 'node:crypto'
import { mock } from 'node:test'
import { gzipSync, gunzipSync } from 'node:zlib'
import { build } from 'vite'
import { roomParts } from '../src/roomParts.js'
import { sceneDownloads, sceneFile } from '../src/sceneFile.js'
import { floorHeight } from '../src/floor.js'
import { terrain } from '../src/support.js'
import { plan } from '../src/dorm/plan.js'
import { barkLength } from '../src/planting.js'
import { sunDirection } from '../src/sun.js'
import { compactPath, widths } from '../src/textureSizes.js'
import { travel } from '../src/walk.js'
import { library, classes, bookOf, spreadsOf } from '../src/yearbookPages.js'
import assert from 'node:assert/strict'
import { readFileSync, statSync } from 'node:fs'
import { withBinary } from './binary.mjs'

// Compare the UV distance along a trunk, a root and a twig at the precision of the vertex buffer.
for (const [radius, ...points] of [
  [0.195, [-21, -0.11, 9], [-21.12, 0.83, 9.04], [-20.95, 2.02, 8.92], [-20.8, 3.33, 8.65]],
  [0.073, [0, 0.38, 0], [0.23, 0.128, 0], [0.63, 0, 0]],
  [0.016, [-2, 3, 1], [-1.97, 3.08, 0.96], [-1.4, 2.96, 1.5]],
]) {
  const curve = new CatmullRomCurve3(points.map((point) => new Vector3(...point)))
  const scale = 9.2 * radius
  assert.equal(Math.fround(barkLength(curve) / scale), Math.fround(curve.getLength() / scale))
}

const state = { x: 0, z: 0 }
const chair = [[1, -1, 1.8, 1]]
for (let i = 0; i < 500; i++) travel(state, chair, 0.02, 0)
assert(Math.abs(state.x - 0.778) < 1e-5, 'solid chair')
for (let i = 0; i < 100; i++) travel(state, chair, 0.01, 0.02)
assert(state.z > 1.8, 'wall slide')
for (let i = 0; i < 3200; i++) travel(state, chair, 0.02, 0.02)
assert(state.x === 34 && state.z === 47, 'positive bounds')
for (let i = 0; i < 6000; i++) travel(state, chair, -0.02, -0.02)
assert(state.x === -28 && state.z === -51, 'negative bounds')
for (const [x, z] of [
  [-5, 4],
  [-10, 9],
  [0, 16],
  [5, 31],
  [6, 3],
  [8, 4],
  [9, 8],
  [7, -7],
])
  assert.equal(floorHeight(x, z), 0)
const east = [-0.1, 0.1525, 0.4575, 0.7625, 1.88]
assert.deepEqual(
  east.map((d) => Math.round(floorHeight(17.06 + d, 23.73) * 1000)),
  [0, 148, 296, 444, 444],
)
assert.equal(floorHeight(18.8, 26.2), 0)
const west = [7.5, 6.22, 4.94, 3.66, 2.38, 1.45]
assert.deepEqual(
  west.map((x) => Math.round(floorHeight(x, 23.73) * 1000)),
  [0, 111, 222, 333, 444, 444],
)
const stair = [
  [11.43, 17.4],
  [12.06, 17.4],
  [13.14, 17.4],
  [15.21, 17.4],
  [15.21, 15.93],
  [14.46, 15.93],
  [11.43, 15.93],
]
assert.deepEqual(
  stair.map(([x, z]) => Math.round(floorHeight(x, z) * 1000)),
  [0, 159, 795, 1590, 1590, 1749, 3180],
)
for (const path of [
  [
    [0, 5.45],
    [0, 5.64],
    [0, 6],
  ],
  [
    [7, 8],
    [6.21, 8],
    [5.9, 8],
  ],
]) {
  assert.deepEqual(
    path.map(([x, z]) => floorHeight(x, z)),
    [0, 0.135, 0.27],
  )
}
function checkProbes(file, sizes) {
  const data = gunzipSync(readFileSync(file))
  let start = 0
  for (const size of sizes) {
    const bytes = 12 * size * size * 4
    let highlights = 0
    for (let i = start; i < start + bytes; i += 4) {
      const rgb = data.readUInt32LE(i)
      const exponent = Math.max((rgb >>> 6) & 31, (rgb >>> 17) & 31, rgb >>> 27)
      assert(exponent < 31, 'non-finite room reflection in ' + file)
      if (exponent > 15) highlights++
    }
    assert(highlights, 'room reflections lost their HDR highlights in ' + file)
    start += bytes
  }
  assert.equal(start, data.length, file)
}
checkProbes(
  'public/probe.bin',
  Object.values(probes).map((probe) => probe.size),
)
checkProbes('src/dorm/probe.bin', [256, 256])
const sun = sunDirection(plan)
assert(Math.abs(sun.y - sunDirection().y) < 1e-6, 'the dorm and café should have the same sun elevation')
assert(sun.z < 0 && sun.y > 0, 'the sun must shine into the bedroom through the window')
const { sourceVertices, imageSizes, textures, support } = withBinary('public/room.bin', (read, size) => {
  const length = read(Buffer.alloc(4)).readUInt32LE()
  assert(length <= size - 4, 'truncated room header')
  const header = JSON.parse(read(Buffer.alloc(length)).toString('utf8'))
  const singleChannel = new Set()
  for (const { material } of header.meshes) {
    const bump = header.textures[material.bumpMap]
    if (bump?.colorSpace === NoColorSpace && [RGBAFormat, RedFormat].includes(bump.format))
      singleChannel.add(material.bumpMap)
  }
  for (const { material } of header.meshes)
    for (const [slot, id] of Object.entries(material))
      if (slot !== 'bumpMap') assert(!singleChannel.has(id), slot + ' shares a red-only bump texture')
  const covers = header.meshes.map(({ material }) => material.userData?.yearbook).filter(Boolean)
  assert.deepEqual(covers.sort(), [1993, 2023, 2025], 'yearbook covers on the packed study table')
  const sizes = header.imageSizes.concat(header.meshes.flatMap((m) => m.sizes))
  assert.equal(
    sizes.reduce((bytes, n) => bytes + n, 4 + length),
    size,
    'packed room size',
  )
  return header
})
const surfaces = terrain(support)
for (const [name, x, z, height] of [
  ['carpet', 0.35, 1.12, 0],
  ['chair', -4.3, 1.35, 0.445],
  ['desk', -4.91, 1.35, 0.75],
  ['backpack', -0.685, -2.481, 0.487],
  ['ice machine', 10.48, -0.49, 2.1],
  ['yearbook display', 10.15, 8.5, 0.75],
  ['lobby bench', 10.491, 29.865, 0.472],
  ['Smitty sectional', 3.216, 32.59, 0.469],
  ['Smitty ottoman', 4.514, 32.45, 0.467],
  ['pool table', 1.08, 31.32, 0.764],
  ['courtyard bench', -6.978, 9.15, 0.428],
  ['entrance bench', 6.78, 37.455, 0.428],
  ['park table', -18.52, -43.29, 0.775],
]) {
  const { ground, roof } = surfaces.contact(x, z, height, true)
  assert(Math.abs(ground - height) < 0.01, name + ' landing')
  assert(roof - ground >= 1.32, name + ' clearance')
}
assert.equal(statSync('public/gi.bin').size, sourceVertices * 3)
for (const { name } of textures) {
  if (typeof name === 'number') assert(imageSizes[name] > 0, 'missing embedded texture')
  else assert(statSync('public/' + compactPath(name)).size > 0)
}
for (const name of Object.keys(widths)) assert(statSync('public/' + compactPath(name)).size > 0)
console.log('Collisions, boundaries, steps, surfaces, lighting and packed assets passed')

assert.equal(new Set(classes.map(({ year }) => year)).size, classes.length, 'duplicate class')
for (const { year, book, scan } of classes) {
  assert(scan >= 1 && scan <= book.pages, 'missing opening scan for the class of ' + year)
}
for (const book of library) {
  const { year, attribution, sections, printed, joined, pages } = book
  for (const path of [book.cover, book.thumbnail]) {
    assert(path && statSync('public' + path).size > 0, 'missing local cover for ' + year)
  }
  assert(attribution && printed.length === pages, 'scan index for ' + year)
  const sequence = sections.map(([, at]) => at)
  assert.equal(sequence[0], 1)
  assert.equal(sequence.at(-1), pages)
  assert(
    sequence.every((at, i) => Number.isInteger(at) && (!i || at > sequence[i - 1])),
    'contents order for ' + year,
  )
  const spreads = spreadsOf(book)
  assert.deepEqual(
    spreads.flat().filter(Boolean),
    Array.from({ length: pages }, (_, i) => i + 1),
    'missing or repeated scan in ' + year,
  )
  assert.deepEqual(spreads.filter((pair) => pair.length === 1).flat(), joined, 'joined scans for ' + year)
}
assert.equal(bookOf(1993).printed[51], 48, 'Mac Café page')
assert(
  spreadsOf(bookOf(2000)).some(([left, right]) => left === null && right === 156),
  'gap at page 154',
)
console.log('Verified class links, contents and page turns across', library.length, 'yearbooks')

// An integrity failure can leave a corrupt response in the HTTP cache.
const manifest = {
  size: 4,
  parts: [
    { url: '/first', offset: 0, integrity: 'first digest' },
    { url: '/last', offset: 2, integrity: 'last digest' },
  ],
}
const requests = []
const download = mock.method(globalThis, 'fetch', async (url, { integrity, cache }) => {
  requests.push([url, integrity, cache])
  if (url === '/first' && cache !== 'reload') throw new TypeError('Integrity mismatch')
  return new Response(gzipSync(url === '/first' ? 'ab' : 'cd'))
})
try {
  assert.equal(Buffer.from(await roomParts(manifest)(0, 4)).toString(), 'abcd')
  assert.deepEqual(requests, [
    ['/first', 'first digest', undefined],
    ['/last', 'last digest', undefined],
    ['/first', 'first digest', 'reload'],
  ])
  requests.length = 0
  assert.equal(Buffer.from(await roomParts(manifest)(2, 4)).toString(), 'cd')
  assert.deepEqual(requests, [['/last', 'last digest', undefined]], 'only the part holding the range')
  download.mock.mockImplementation(async () => {
    throw new TypeError('Still unavailable')
  })
  await assert.rejects(
    roomParts({ ...manifest, parts: manifest.parts.slice(0, 1) })(0, 4),
    /Still unavailable/,
  )
  assert.equal(download.mock.callCount(), 6, 'one retry per failed part')

  for (const fault of ['503', 'reset']) {
    let attempts = 0
    download.mock.mockImplementation(async () => {
      if (++attempts > 1) return new Response('stone')
      if (fault === '503') return new Response(null, { status: 503 })
      throw new TypeError('Connection reset')
    })
    const texture = await sceneFile('/outside/facade-stone.webp')
    assert.equal(await texture.text(), 'stone')
    assert.equal(attempts, 2)
  }

  mock.timers.enable({ apis: ['setTimeout'] })
  const attempts = []
  download.mock.mockImplementation(async (_, { credentials, signal }) => {
    attempts.push(credentials)
    if (attempts.length === 1) return new Response(null, { status: 503 })
    if (credentials === 'omit') return new Response('stone')
    return new Promise((_, reject) => signal.addEventListener('abort', () => reject(signal.reason)))
  })
  const retry = sceneDownloads()('/outside/facade-stone.webp')
  await new Promise(setImmediate)
  mock.timers.tick(2000)
  await new Promise(setImmediate)
  assert.deepEqual(attempts, ['same-origin', 'same-origin', 'omit'], 'recover a stalled retry')
  assert.equal(await (await retry).text(), 'stone')

  const stalled = []
  const rescue = Promise.withResolvers()
  requests.length = 0
  download.mock.mockImplementation(async (url, { credentials, integrity, signal }) => {
    assert.equal(integrity, url === '/first' ? 'first digest' : 'last digest')
    requests.push(url)
    if (credentials === 'omit') {
      await rescue.promise
      return new Response(gzipSync(url === '/first' ? 'ab' : 'cd'))
    }
    stalled.push(signal)
    return new Response(
      new ReadableStream({
        start(stream) {
          stream.enqueue(Uint8Array.of(31, 139))
          signal?.addEventListener('abort', () => stream.error(signal.reason))
        },
      }),
    )
  })
  const room = roomParts(manifest)(0, 4)
  await new Promise(setImmediate)
  mock.timers.tick(2000)
  await new Promise(setImmediate)
  assert.equal(requests.length, 3, 'try only one stalled file until the new connection works')
  rescue.resolve()
  assert.equal(Buffer.from(await room).toString(), 'abcd')
  assert(
    stalled.every((signal) => signal.aborted),
    'cancel both unfinished downloads',
  )
  assert.equal(Buffer.from(await roomParts(manifest)(2, 4)).toString(), 'cd')
  assert.equal(stalled.length, 2, 'later reads use the working connection')
  assert.equal(requests.length, 5)
} finally {
  mock.timers.reset()
  download.mock.restore()
}

const { output } = await build({ mode: 'vercel', build: { write: false }, logLevel: 'error' })
function downloaded(kind) {
  const parts = output.filter(
    (file) => file.type === 'asset' && file.fileName.startsWith('assets/' + kind + '-'),
  )
  assert(parts.length > 1, 'expected separate downloads for ' + kind)
  const app = output.find((file) => file.type === 'chunk' && file.code.includes('/' + parts[0].fileName))
  const position = (file) => app.code.indexOf('/' + file.fileName)
  parts.sort((a, b) => position(a) - position(b))
  return parts.map((part) => {
    assert(position(part) >= 0, 'missing part ' + part.fileName)
    const digest = createHash('sha256').update(part.source).digest('base64')
    assert(app.code.includes('sha256-' + digest), 'wrong integrity for ' + part.fileName)
    return gunzipSync(part.source)
  })
}
assert(
  Buffer.concat(downloaded('room')).equals(readFileSync('public/room.bin')),
  'room download changed geometry or textures',
)
const maps = downloaded('probe')
assert.deepEqual(
  maps.map((map) => map.length),
  Object.values(probes).map(({ size }) => 3 * size * (4 * size) * Uint32Array.BYTES_PER_ELEMENT),
  'expected one download per reflection map',
)
assert(
  Buffer.concat(maps).equals(gunzipSync(readFileSync('public/probe.bin'))),
  'reflection downloads changed the bake',
)

assert(
  output.some((file) => file.fileName === 'yearbooks.html'),
  'missing standalone yearbooks',
)
for (const file of output) {
  const sources = file.type === 'chunk' ? file.moduleIds : file.originalFileNames
  for (const source of sources) assert.doesNotMatch(source, /\/dorm\//, 'private room in ' + file.fileName)
  const contents = file.type === 'chunk' ? file.code : file.source
  if (typeof contents === 'string') assert.doesNotMatch(contents, /room[ =]?190/i, file.fileName)
}
console.log('Verified the public build includes the reader and excludes the development room')

const standalone = await build({ mode: 'dorm', build: { write: false }, logLevel: 'error' })
for (const file of standalone.output) {
  if (file.type !== 'chunk') continue
  assert(!file.moduleIds.some((id) => id.endsWith('/src/interior.js')), 'hall model in the standalone room')
}
console.log('Verified the standalone room excludes the hall model')

{
  // A hall runs away from the eye. Its left door opens on a den, whose far window
  // is only visible through that door.
  const box = (...n) => new Box3(new Vector3(...n.slice(0, 3)), new Vector3(...n.slice(3)))
  const door = box(-2.1, 0, -10, -1.9, 2.2, -9)
  const sight = sightlines([
    { zones: ['hall', 'den'], box: door },
    { zones: ['den', 'yard'], box: box(-30, 0, -4, -29, 2.2, -3) },
    {
      zones: ['hall', 'shop'],
      box: box(1.9, 0, -20, 2.1, 3, -1),
      gap: box(1.9, 0, -20, 2.1, 3, -19),
    },
    { zones: ['shop', 'street'], box: box(9, 0, -20, 9.1, 3, -16) },
  ])
  const camera = new PerspectiveCamera(90, 1.6, 0.05, 100)
  const screen = { left: -1, right: 1, bottom: -1, top: 1 }
  function rooms(x, z, yaw) {
    camera.position.set(x, 1.6, z)
    camera.rotation.set(0, yaw, 0)
    camera.updateMatrixWorld()
    sight.aim(camera)
    return [...sight.trace([['hall', screen]]).keys()].sort().join()
  }
  assert.equal(rooms(0, 0, 0), 'den,hall,shop', 'windows beyond a door stay hidden behind its wall')
  assert.equal(rooms(0, 0, Math.PI), 'hall', 'doors behind the eye reveal nothing')
  assert.equal(rooms(-1, -9.5, Math.PI / 2), 'den,hall,yard', 'a window lined up with the door is visible')
  assert.equal(rooms(1.95, -19.5, -Math.PI / 2), 'hall,shop,street', 'standing in a doorway sees through it')
}
