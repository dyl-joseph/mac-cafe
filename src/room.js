import * as T from 'three'
import { MeshoptDecoder } from 'meshoptimizer/decoder'
import { fileTexture, full, roomMesh } from './kit.js'

function indices(bytes, count, vertices) {
  const array = vertices <= 65535 ? new Uint16Array(count) : new Uint32Array(count)
  MeshoptDecoder.decodeIndexBuffer(new Uint8Array(array.buffer), count, array.BYTES_PER_ELEMENT, bytes)
  return new T.BufferAttribute(array, 1)
}

async function sourceRoom(bake) {
  const { interior } = await import('./interior.js')
  const model = interior()
  const gi = new Uint8Array(
    await (await fetch(window.macAssets?.['/gi.bin'] || '/gi.bin?rev=6')).arrayBuffer(),
  )
  if (gi.length !== 3 * model.count) throw Error('Rebake lighting for updated mesh')
  for (const o of model.room.children) {
    const start = 3 * o.userData.start
    const rgb = gi.subarray(start, start + 3 * o.geometry.attributes.position.count)
    o.geometry.setAttribute('indirect', new T.BufferAttribute(rgb, 3, true))
  }
  if (bake) return model
  const bytes = await (await fetch(window.macAssets?.['/motion.bin'] || '/motion.bin?rev=6')).arrayBuffer()
  const data = new DataView(bytes)
  let start = 0
  for (const o of model.room.children) {
    const count = data.getUint32(start, true),
      size = data.getUint32(start + 4, true)
    const { geometry: g, material: m } = o
    if (!m.transparent && !m.userData.keepDetail && m.userData.finish !== 'wall' && count < g.index.count) {
      o.userData.moving = indices(
        new Uint8Array(bytes, start + 8, size),
        count,
        g.attributes.position.count,
      )
    }
    start += 8 + size
  }
  return model
}

export async function loadRoom(bake) {
  await MeshoptDecoder.ready
  if (full) return sourceRoom(bake)
  const response = await fetch(window.macAssets?.['/room.bin'] || '/room.bin')
  if (!response.ok) throw Error('Unable to load the room')
  const data = await response.arrayBuffer()
  let at = 4
  function read(n) {
    const bytes = new Uint8Array(data, at, n)
    at += n
    return bytes
  }
  const header = read(new DataView(data).getUint32(0, true))
  const { walls, textures, imageSizes, meshes } = JSON.parse(new TextDecoder().decode(header))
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
  for (const { count, material, indices: detail, moving, sizes } of meshes) {
    const g = new T.BufferGeometry()
    function unpack(name, Type, stride, i) {
      const bytes = new Uint8Array(count * stride * Type.BYTES_PER_ELEMENT)
      const packed = Type === Float32Array
      MeshoptDecoder.decodeVertexBuffer(
        bytes,
        count,
        stride * Type.BYTES_PER_ELEMENT,
        read(sizes[i]),
        packed ? 'EXPONENTIAL' : 'NONE',
      )
      g.setAttribute(name, new T.BufferAttribute(new Type(bytes.buffer), stride, !packed))
    }
    unpack('position', Float32Array, 3, 0)
    unpack('uv', Float32Array, 2, 1)
    unpack('normal', Int8Array, 4, 2)
    unpack('indirect', Uint8Array, 4, 3)
    g.setIndex(indices(read(sizes[4]), detail, count))
    const o = roomMesh(g, materials.parse(material))
    if (moving) o.userData.moving = indices(read(sizes[5]), moving, count)
    vertices += count
    tri += detail / 3
    room.add(o)
  }
  console.log('interior', vertices, tri, meshes.length)
  return { room, count: vertices, tri, walls }
}
