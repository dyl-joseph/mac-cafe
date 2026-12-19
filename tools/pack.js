import { MeshoptEncoder as encoder, MeshoptSimplifier as simplifier } from 'meshoptimizer'
import { interior } from '../src/interior.js'

async function chart(image) {
  const canvas = document.createElement('canvas')
  const scale = Math.min(1, Math.sqrt(768000 / (image.width * image.height)))
  canvas.width = Math.round(image.width * scale)
  canvas.height = Math.round(image.height * scale)
  const ctx = canvas.getContext('2d')
  ctx.imageSmoothingQuality = 'high'
  if (image.data) {
    const source = document.createElement('canvas')
    source.width = image.width
    source.height = image.height
    const pixels = new ImageData(new Uint8ClampedArray(image.data.buffer), image.width, image.height)
    source.getContext('2d').putImageData(pixels, 0, 0)
    image = source
  }
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height)
  const blob = await new Promise((r) => canvas.toBlob(r, 'image/webp', 0.96))
  return new Uint8Array(await blob.arrayBuffer())
}

function palette(room) {
  const meta = { textures: {}, images: {} }
  const sources = new Map(),
    images = [],
    textures = []
  const materials = room.children.map(({ material }) => {
    for (const t of Object.values(material)) {
      if (!t?.isTexture || meta.textures[t.uuid]) continue
      if (!sources.has(t.source)) {
        sources.set(t.source, t.name || images.length)
        if (!t.name) images.push(chart(t.image))
      }
      const { wrapS, wrapT, repeat, flipY, colorSpace, anisotropy } = t
      meta.textures[t.uuid] = { uuid: String(textures.length) }
      textures.push({
        name: sources.get(t.source),
        wrapS,
        wrapT,
        repeat: repeat.toArray(),
        flipY,
        colorSpace,
        anisotropy,
      })
    }
    const { metadata, uuid, ...json } = material.toJSON(meta)
    return json
  })
  return { materials, textures, images }
}

function simplify({ geometry, material, userData }, gi) {
  const { position, normal, uv } = geometry.attributes
  const indices = Uint32Array.from(geometry.index.array)
  const fixed = material.userData.keepDetail || material.transparent || indices.length < 6000
  const ground = ['pile', 'maple'].includes(material.userData.finish)
  const wall = material.userData.finish === 'wall'
  const attributes = new Float32Array(position.count * 6)
  const offset = 3 * userData.start
  for (let i = 0; i < position.count; i++) {
    attributes.set(normal.array.subarray(3 * i, 3 * i + 3), 6 * i)
    attributes.set(uv.array.subarray(2 * i, 2 * i + 2), 6 * i + 3)
    attributes[6 * i + 5] = gi[offset + 3 * i + 1] / 165
  }

  function reduce(source, ratio, error, flags) {
    const target = 3 * Math.floor((indices.length * ratio) / 3)
    if (fixed || source.length <= target) return source
    const [out] = simplifier.simplifyWithAttributes(
      source,
      position.array,
      3,
      attributes,
      6,
      [0.011, 0.011, 0.011, 0.009, 0.009, 0.095],
      null,
      target,
      error,
      flags,
    )
    return out.length ? out : source
  }
  const high = reduce(indices, ground || wall ? 0.4 : 0.66, 0.00058, ['ErrorAbsolute'])
  const low = wall ? high : reduce(high, ground ? 0.2 : 0.28, 0.00215, ['ErrorAbsolute', 'Permissive'])
  const [remap, count] = encoder.reorderMesh(high, true, true)
  const positions = new Float32Array(count * 3),
    coords = new Float32Array(count * 2)
  const normals = new Int8Array(count * 4),
    bounce = new Uint8Array(count * 4)
  for (let i = 0; i < remap.length; i++) {
    const dst = remap[i]
    if (dst === 0xffffffff) continue
    positions.set(position.array.subarray(3 * i, 3 * i + 3), 3 * dst)
    coords.set(uv.array.subarray(2 * i, 2 * i + 2), 2 * dst)
    for (let c = 0; c < 3; c++) {
      normals[4 * dst + c] = Math.round(normal.array[3 * i + c] * 127)
      bounce[4 * dst + c] = gi[offset + 3 * i + c]
    }
  }
  const streams = [
    encoder.encodeVertexBuffer(
      encoder.encodeFilterExp(positions, count, 12, 20, 'SharedComponent'),
      count,
      12,
    ),
    encoder.encodeVertexBuffer(encoder.encodeFilterExp(coords, count, 8, 16, 'SharedComponent'), count, 8),
    encoder.encodeVertexBuffer(new Uint8Array(normals.buffer), count, 4),
    encoder.encodeVertexBuffer(bounce, count, 4),
    encoder.encodeIndexBuffer(high, high.length, 4),
  ]
  const moving = low.length < high.length * 0.86 ? low.length : 0
  if (moving)
    streams.push(
      encoder.encodeIndexBuffer(
        low.map((i) => remap[i]),
        moving,
        4,
      ),
    )
  return { streams, count, indices: high.length, moving }
}

const [response] = await Promise.all([fetch('/gi.bin'), encoder.ready, simplifier.ready])
const gi = new Uint8Array(await response.arrayBuffer())
const { room, count, walls } = interior()
if (gi.length !== count * 3) throw Error('Rebake lighting before packing the room')
const { materials, textures, images } = palette(room)
const parts = await Promise.all(images)
const imageSizes = parts.map((bytes) => bytes.length)
const meshes = room.children.map((o, i) => {
  const { streams, ...header } = simplify(o, gi)
  parts.push(...streams)
  return { ...header, material: materials[i], sizes: streams.map((bytes) => bytes.length) }
})
const header = new TextEncoder().encode(JSON.stringify({ walls, textures, imageSizes, meshes }))
const length = new DataView(new ArrayBuffer(4))
length.setUint32(0, header.length, true)
const bytes = new Uint8Array(await new Blob([length, header, ...parts]).arrayBuffer())
await window.append(bytes.toBase64())
console.log('Packed', meshes.length, 'batches into', bytes.length, 'bytes')
window.done = true
