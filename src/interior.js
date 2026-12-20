import { buildSupport } from './support.js'
import { contacts } from './contact.js'
import { bag } from './bag.js'
import { roomMesh } from './kit.js'
import * as T from 'three'
import { hall } from './hall.js'
import { tables } from './tables.js'
import { piano } from './piano.js'
import { lounge } from './lounge.js'
import { ceiling } from './ceiling.js'

// Stable traversal order is also the index into the offline diffuse transport cache.
export function interior() {
  const model = new T.Group(),
    walls = []
  function block(x, z, w, d, permanent = false) {
    walls.push([x - w / 2, z - d / 2, x + w / 2, z + d / 2, permanent])
  }
  for (let make of [hall, lounge, bag, tables, piano, ceiling]) make(model, block)
  model.updateMatrixWorld()
  const batches = new Map()
  model.traverse((o) => {
    if (!o.isMesh) return
    const m = o.material
    if (o.geometry.type === 'BoxGeometry' && o.geometry.index.count === 36) {
      const { width: w, height: h, depth: d } = o.geometry.parameters
      const old = o.geometry.attributes.position
      const div = (a) => Math.max(1, Math.ceil(a / 0.099))
      if (
        Math.max(w, h, d) > 0.22 &&
        Math.abs(old.getX(0) - w / 2) < 0.00001 &&
        Math.abs(old.getY(0) - h / 2) < 0.00001
      )
        o.geometry = new T.BoxGeometry(w, h, d, div(w), div(h), div(d))
    }
    const source = o.geometry
    const n = source.attributes.position.count
    if (!source.attributes.normal) source.computeVertexNormals()
    if (!source.attributes.uv) source.setAttribute('uv', new T.BufferAttribute(new Float32Array(n * 2), 2))
    if (!batches.has(m)) batches.set(m, { vertices: 0, indices: 0, layout: source.attributes })
    const batch = batches.get(m)
    batch.vertices += n
    batch.indices += source.index?.count ?? n
  })
  const room = new T.Group()
  let count = 0,
    tri = 0
  for (const [m, batch] of batches) {
    const { vertices, indices } = batch
    const g = new T.BufferGeometry()
    const Index = vertices > 65535 ? T.Uint32BufferAttribute : T.Uint16BufferAttribute
    g.setIndex(new Index(indices, 1))
    for (const [name, { itemSize }] of Object.entries(batch.layout))
      g.setAttribute(name, new T.BufferAttribute(new Float32Array(vertices * itemSize), itemSize))
    batch.geometry = g
    batch.vertexOffset = batch.indexOffset = 0
    const o = roomMesh(g, m)
    o.userData.start = count
    count += vertices
    tri += indices / 3
    room.add(o)
  }
  const lamps = []
  const point = new T.Vector3(),
    normalMatrix = new T.Matrix3()
  model.traverse((o) => {
    if (!o.isMesh) return
    const batch = batches.get(o.material)
    const { geometry: g, vertexOffset, indexOffset } = batch
    const source = o.geometry
    const { position, normal, uv } = source.attributes
    const n = position.count
    const positions = g.attributes.position.array,
      normals = g.attributes.normal.array
    normalMatrix.getNormalMatrix(o.matrixWorld)
    for (let i = 0; i < n; i++) {
      const dst = 3 * (vertexOffset + i)
      point.fromBufferAttribute(position, i).applyMatrix4(o.matrixWorld).toArray(positions, dst)
      point.fromBufferAttribute(normal, i).applyNormalMatrix(normalMatrix).toArray(normals, dst)
    }
    g.attributes.uv.array.set(uv.array, 2 * vertexOffset)
    const index = source.index?.array
    const length = index?.length ?? n
    for (let i = 0; i < length; i++) g.index.array[indexOffset + i] = vertexOffset + (index ? index[i] : i)
    batch.indexOffset += length
    batch.vertexOffset += n
    if (o.userData.lampArea) {
      const { min, max } = new T.Box3().setFromArray(
        positions.subarray(3 * vertexOffset, 3 * batch.vertexOffset),
      )
      lamps.push([
        (min.x + max.x) / 2,
        min.y - 0.03,
        (min.z + max.z) / 2,
        max.x - min.x,
        max.z - min.z,
        o.userData.lampArea,
      ])
    }
  })
  console.log('interior', count, tri, batches.size)
  return { room, count, tri, walls, lamps, support: buildSupport(room), patches: contacts(model) }
}
