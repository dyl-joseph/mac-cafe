import { serviceYard } from './service.js'
import { picnic } from './park.js'
import { buildSupport } from './support.js'
import { contacts } from './contact.js'
import { bag } from './bag.js'
import { batchRoom } from './batch.js'
import * as T from 'three'
import { hall } from './hall.js'
import { tables } from './tables.js'
import { piano } from './piano.js'
import { lounge } from './lounge.js'
import { rear } from './courtyard.js'
import { courtyard, street } from './landscape.js'
import { foyerEnd } from './facadeEntrance.js'
import { facade } from './facade.js'
import { lobby } from './lobby.js'
import { smitty } from './smitty.js'
import { ceiling } from './ceiling.js'

// Stable traversal order is also the index into the offline diffuse transport cache.
export function interior() {
  const room = new T.Group()
  const walls = [],
    lamps = [],
    patches = []
  let count = 0,
    tri = 0
  function block(x, z, w, d, permanent = false) {
    walls.push([x - w / 2, z - d / 2, x + w / 2, z + d / 2, permanent])
  }
  function section(zone, ...builders) {
    const model = new T.Group()
    for (const make of builders) make(model, block)
    const batch = batchRoom(model)
    patches.push(...contacts(model))
    lamps.push(...batch.lamps)
    for (const mesh of [...batch.room.children]) {
      mesh.material = mesh.material.clone()
      mesh.userData.zone = zone
      mesh.userData.start += count
      room.add(mesh)
    }
    count += batch.count
    tri += batch.tri
  }
  section('cafe', hall, lounge, bag, tables, piano, ceiling)
  section('lobby', lobby, foyerEnd)
  section('smitty', smitty)
  section('front', facade, street)
  section('park', courtyard, rear, picnic, serviceYard)
  console.log('interior', count, tri, room.children.length)
  return { room, count, tri, walls, lamps, support: buildSupport(room), patches }
}
