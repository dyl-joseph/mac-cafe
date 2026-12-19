import { bag } from './bag.js'
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { hall } from './hall.js'
import { tables } from './tables.js'
import { piano } from './piano.js'
import { lounge } from './lounge.js'
import { ceiling } from './ceiling.js'

// Stable traversal order is also the index into the offline diffuse transport cache.
export function interior() {
  const model = new T.Group(),
    walls = []
  function block(x, z, w, d) {
    walls.push([x - w / 2, z - d / 2, x + w / 2, z + d / 2])
  }
  for (let make of [hall, lounge, bag, tables, piano, ceiling]) make(model, block)
  model.updateMatrixWorld()
  const batches = new Map()
  const lamps = []
  model.traverse((o) => {
    if (!o.isMesh) return
    const m = o.material
    let g = o.geometry.clone()
    if (g.type === 'BoxGeometry') {
      const { width: w, height: h, depth: d } = g.parameters
      const div = (a) => Math.max(1, Math.ceil(a / 0.099))
      if (Math.max(w, h, d) > 0.22 && g.index.count === 36) {
        const old = g.attributes.position
        if (Math.abs(old.getX(0) - w / 2) < 0.00001 && Math.abs(old.getY(0) - h / 2) < 0.00001)
          g = new T.BoxGeometry(w, h, d, div(w), div(h), div(d))
      }
    }
    if (!g.attributes.normal) g.computeVertexNormals()
    if (!g.attributes.uv)
      g.setAttribute('uv', new T.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2))
    if (!g.index) g.setIndex(Array.from({ length: g.attributes.position.count }, (_, i) => i))
    g.applyMatrix4(o.matrixWorld)
    if (o.userData.lampArea) {
      g.computeBoundingBox()
      const { min, max } = g.boundingBox
      lamps.push([
        (min.x + max.x) / 2,
        min.y - 0.03,
        (min.z + max.z) / 2,
        max.x - min.x,
        max.z - min.z,
        o.userData.lampArea,
      ])
    }
    if (!batches.has(m)) batches.set(m, [])
    batches.get(m).push(g)
  })
  const room = new T.Group()
  let count = 0,
    tri = 0
  for (const [m, list] of batches) {
    const g = mergeGeometries(list)
    const o = new T.Mesh(g, m)
    o.castShadow = o.receiveShadow = !m.transparent
    o.userData.start = count
    count += g.attributes.position.count
    tri += g.index.count / 3
    room.add(o)
  }
  console.log('interior', count, tri, batches.size)
  return { room, count, tri, walls, lamps }
}
