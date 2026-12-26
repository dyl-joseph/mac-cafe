import { loadFonts } from './font.js'
import * as T from 'three'
import { MeshoptDecoder } from 'meshoptimizer/decoder'
import { fileTexture, full, roomMesh } from './kit.js'

function discard() {
  this.array = null
}

function indices(bytes, count, vertices) {
  const array = vertices <= 65535 ? new Uint16Array(count) : new Uint32Array(count)
  MeshoptDecoder.decodeIndexBuffer(new Uint8Array(array.buffer), count, array.BYTES_PER_ELEMENT, bytes)
  return new T.BufferAttribute(array, 1)
}

async function sourceRoom() {
  const { interior } = await import('./interior.js')
  const model = interior()
  await loadIrradiance(model, '/gi.bin?rev=gallery-paint-1')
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

async function loadRoomParts({ size, parts }) {
  const room = new Uint8Array(size)
  await Promise.all(
    parts.map(async ({ url, integrity, offset }) => {
      const response = await fetch(url, { integrity })
      if (!response.ok) throw Error('Unable to load the room')
      await response.body.pipeThrough(new DecompressionStream('gzip')).pipeTo(
        new WritableStream({
          write(bytes) {
            room.set(bytes, offset)
            offset += bytes.length
          },
        }),
      )
    }),
  )
  return room.buffer
}

export async function loadRoom(canvas) {
  const fonts = loadFonts(full).catch((error) => console.warn('Unable to load scene font', error))
  if (full) {
    await fonts
    return sourceRoom()
  }
  const url = window.macAssets?.['/room.bin'] || '/room.bin?rev=gallery-paint-1'
  const manifest = import.meta.env.ROOM_PARTS
  const [data] = await Promise.all([
    manifest ? loadRoomParts(manifest) : loadBinary(url, 'Unable to load the room'),
    MeshoptDecoder.ready,
    fonts,
  ])
  let at = 4
  function read(n) {
    const bytes = new Uint8Array(data, at, n)
    at += n
    return bytes
  }
  const header = read(new DataView(data).getUint32(0, true))
  const { walls, support, patches, textures, imageSizes, meshes } = JSON.parse(
    new TextDecoder().decode(header),
  )
  const loader = new T.TextureLoader()
  const images = imageSizes.map((n) => {
    const url = URL.createObjectURL(new Blob([read(n)], { type: 'image/webp' }))
    const done = () => URL.revokeObjectURL(url)
    return loader.load(url, done, undefined, done)
  })
  const materials = new T.MaterialLoader().setTextures(
    textures.map(({ name, repeat, colorSpace, ...options }) => {
      const texture = typeof name === 'number' ? images[name].clone() : fileTexture(name, colorSpace)
      texture.colorSpace = colorSpace
      texture.repeat.fromArray(repeat)
      return Object.assign(texture, options)
    }),
  )
  const room = new T.Group()
  let vertices = 0,
    tri = 0
  for (const { count, material, indices } of meshes) {
    room.add(roomMesh(new T.BufferGeometry(), materials.parse(material)))
    vertices += count
    tri += indices / 3
  }

  const start = at
  function populate() {
    at = start
    for (const [i, { count, indices: detail, sizes }] of meshes.entries()) {
      const g = room.children[i].geometry
      function unpack(name, Type, stride, slot) {
        const bytes = new Uint8Array(count * stride * Type.BYTES_PER_ELEMENT)
        const packed = Type === Float32Array
        MeshoptDecoder.decodeVertexBuffer(
          bytes,
          count,
          stride * Type.BYTES_PER_ELEMENT,
          read(sizes[slot]),
          packed ? 'EXPONENTIAL' : 'NONE',
        )
        g.setAttribute(
          name,
          new T.BufferAttribute(new Type(bytes.buffer), stride, !packed).onUpload(discard),
        )
      }
      unpack('position', Float32Array, 3, 0)
      if (sizes[1]) unpack('uv', Float32Array, 2, 1)
      unpack('normal', Int8Array, 4, 2)
      unpack('indirect', Uint8Array, 4, 3)
      g.setIndex(indices(read(sizes[4]), detail, count).onUpload(discard))
      if (!g.boundingSphere) g.computeBoundingSphere()
    }
  }
  populate()
  canvas?.addEventListener('webglcontextrestored', populate)
  console.log('interior', vertices, tri, meshes.length)
  return { room, count: vertices, tri, walls, support, patches }
}
