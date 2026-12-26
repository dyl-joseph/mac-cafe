import { buildSupport } from './support.js'
import { contacts } from './contact.js'
import { bag } from './bag.js'
import { batchRoom } from './batch.js'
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
  const batched = batchRoom(model)
  return { ...batched, walls, support: buildSupport(batched.room), patches: contacts(model) }
}
