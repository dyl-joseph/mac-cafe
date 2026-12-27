import { roomParts } from './roomParts.js'
import { openZones } from './floor.js'
import { loadFonts } from './font.js'
import * as T from 'three'
import { MeshoptDecoder } from 'meshoptimizer/decoder'
import { decodeOffThread, fileImage, full, roomMesh } from './kit.js'
import { sceneImage } from './images.js'

function discard() {
  this.array.buffer.transfer?.(0)
  this.array = null
}

function unpackIndices(bytes, count, vertices) {
  const array = vertices <= 65535 ? new Uint16Array(count) : new Uint32Array(count)
  MeshoptDecoder.decodeIndexBuffer(new Uint8Array(array.buffer), count, array.BYTES_PER_ELEMENT, bytes)
  return new T.BufferAttribute(array, 1)
}

async function sourceRoom() {
  const { interior } = await import('./interior.js')
  const model = interior()
  await loadIrradiance(model, '/gi.bin?rev=hall-4')
  return model
}

async function loadBinary(url, message) {
  const prefix = 'data:application/octet-stream;base64,'
  if (Uint8Array.fromBase64 && typeof url === 'string' && url.startsWith(prefix)) {
    try {
      return Uint8Array.fromBase64(url.slice(prefix.length)).buffer
    } catch (error) {
      // Fetch also accepts percent-escaped data URLs.
      if (!(error instanceof SyntaxError)) throw error
    }
  }
  const response = await fetch(url)
  if (!response.ok) throw Error(message)
  return response.arrayBuffer()
}

export async function loadIrradiance(model, path) {
  const key = path.split('?')[0]
  const url = window.macAssets?.[key] || path
  const gi = new Uint8Array(await loadBinary(url, 'Unable to load indirect light for ' + key))
  if (gi.length !== 3 * model.count) throw Error('Rebake lighting for updated mesh')
  for (const o of model.room.children) {
    const start = 3 * o.userData.start
    const rgb = gi.subarray(start, start + 3 * o.geometry.attributes.position.count)
    o.geometry.setAttribute('indirect', new T.BufferAttribute(rgb, 3, true))
  }
}

async function wholeRoom() {
  const url = window.macAssets?.['/room.bin'] || '/room.bin?rev=hall-5'
  const room = await loadBinary(url, 'Unable to load the room')
  return async (start, end) => new Uint8Array(room, start, end - start)
}

export async function loadRoom() {
  const fonts = loadFonts(full).catch((error) => console.warn('Unable to load scene font', error))
  if (full && import.meta.env.MODE !== 'dorm') {
    await fonts
    return sourceRoom()
  }
  const manifest = import.meta.env.ROOM_PARTS
  const read = manifest ? roomParts(manifest) : await wholeRoom()
  const [prefix] = await Promise.all([read(0, 4), MeshoptDecoder.ready])
  if (!openZones.includes('lobby')) await fonts
  let at = 4 + new DataView(prefix.buffer, prefix.byteOffset).getUint32(0, true)
  const { walls, support, patches, textures, imageSizes, meshes } = JSON.parse(
    new TextDecoder().decode(await read(4, at)),
  )
  const shared = decodeOffThread()
  const packed = imageSizes.map((n) => {
    const start = at
    at += n
    return sceneImage(async () => new Blob([await read(start, start + n)], { type: 'image/webp' }))
  })
  const imageOf = new Map()
  const materials = new T.MaterialLoader().setTextures(
    textures.map(({ name, repeat, colorSpace, ...options }) => {
      const image = typeof name === 'number' ? packed[name] : fileImage(name)
      imageOf.set(image.source, image)
      const texture = image.view()
      texture.colorSpace = colorSpace
      texture.repeat.fromArray(repeat)
      return Object.assign(texture, options)
    }),
  )
  const zones = {}
  const room = new T.Group()
  let vertices = 0,
    tri = 0
  for (const { count, material, indices, zone, sizes } of meshes) {
    const mesh = roomMesh(new T.BufferGeometry(), materials.parse(material))
    mesh.userData.zone = zone
    room.add(mesh)
    const { batches, images } = (zones[zone] ??= { batches: [], images: new Set() })
    const size = sizes.reduce((sum, n) => sum + n)
    batches.push({ geometry: mesh.geometry, count, indices, sizes, start: at, size })
    for (const value of Object.values(mesh.material))
      if (value?.isTexture) images.add(imageOf.get(value.source))
    at += size
    vertices += count
    tri += indices / 3
  }
  console.log('interior', vertices, tri, meshes.length)

  async function unpackBatch({ geometry, count, indices, sizes, start, size }) {
    const data = await read(start, start + size)
    let at = 0
    const next = (n) => data.subarray(at, (at += n))
    function unpack(name, Type, stride, size) {
      const bytes = new Uint8Array(count * stride * Type.BYTES_PER_ELEMENT)
      const packed = Type === Float32Array
      MeshoptDecoder.decodeVertexBuffer(
        bytes,
        count,
        stride * Type.BYTES_PER_ELEMENT,
        next(size),
        packed ? 'EXPONENTIAL' : 'NONE',
      )
      geometry.setAttribute(
        name,
        new T.BufferAttribute(new Type(bytes.buffer), stride, !packed).onUpload(discard),
      )
    }
    unpack('position', Float32Array, 3, sizes[0])
    if (sizes[1]) unpack('uv', Float32Array, 2, sizes[1])
    unpack('normal', Int8Array, 4, sizes[2])
    unpack('indirect', Uint8Array, 4, sizes[3])
    geometry.setIndex(unpackIndices(next(sizes[4]), indices, count).onUpload(discard))
    if (!geometry.boundingSphere) geometry.computeBoundingSphere()
  }

  return {
    room,
    count: vertices,
    tri,
    walls,
    support,
    patches,
    zones,
    shared,
    read,
    unpackBatch,
    loaded: new Set(),
  }
}
