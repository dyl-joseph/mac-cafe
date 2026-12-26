import * as T from 'three'
import { batchRoom } from '../batch.js'
import { contacts } from '../contact.js'
import { group } from '../kit.js'
import { buildSupport } from '../support.js'
import { bedroom } from './bedroom.js'
import { entry } from './entry.js'
import { bed } from './bed.js'
import { chair, desk, dresser, table } from './furniture.js'
import { study } from './study.js'
import { decor, onRug } from './decor.js'
import { inch, plan } from './plan.js'
import giUrl from './gi.bin?url'
import probeUrl from './probe.bin?url'

export const start = [2.55, 1.56, -0.055, 0.99, 1.03, -2.48]

export function room190() {
  const model = new T.Group()
  model.name = 'McConnell Hall · Room 190'
  const walls = []
  function block(x, z, width, depth, permanent = true) {
    walls.push([x - width / 2, z - depth / 2, x + width / 2, z + depth / 2, permanent])
  }
  bedroom(model, block)
  const mirror = entry(model, block, collider, plan)
  decor(model)

  function add(parent, item, name, x, z, angle = 0) {
    parent.add(item)
    item.name = name
    item.position.set(x * inch, 0, z * inch)
    item.rotation.y = angle
    return item
  }
  function collider(item, permanent) {
    item.updateWorldMatrix(true, true)
    const { min, max } = new T.Box3().setFromObject(item, true)
    walls.push([min.x, min.z, max.x, max.z, permanent])
  }

  function station(name, x, z, angle, side, color, bedding) {
    const unit = group(model, x * inch, 0, z * inch, angle)
    unit.name = name
    const loft = add(unit, bed(58 * inch, color, bedding), 'Twin XL loft', 0, 0)
    const work = side * 14.85
    const workstation = add(unit, desk(), 'Desk with hutch', work, 3)
    const chest = add(unit, dresser(), 'Three-drawer chest', -side * 24.1, 3)
    const seat = add(unit, chair(), 'Desk chair', work - 7.5, 16.5, Math.PI)
    study(workstation, chest, side > 0)
    collider(loft, true)
    collider(seat, false)
  }
  station('Left wall', 20.75, -44.5, Math.PI / 2, 1, 0x547a92)
  station('Window', 48, -145.75, 0, -1, 0x96af9a, { linens: true })
  collider(add(model, table(), 'Worktable', 10.5, -102, Math.PI / 2), false)
  return { model, walls, mirror }
}

export function loadDorm() {
  const { model, walls, mirror } = room190()
  const batch = batchRoom(model)
  return {
    ...batch,
    giUrl,
    probeUrl,
    plan,
    walls,
    mirror: { geometry: mirror.geometry, matrix: mirror.matrixWorld },
    patches: contacts(model),
    support: buildSupport(batch.room, 2),
    navigation: {
      start,
      ceiling: plan.height,
      carpet: onRug,
    },
  }
}
