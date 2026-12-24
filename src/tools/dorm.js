import * as T from 'three'
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { room190, start } from '../dorm/room190.js'
import { bed } from '../dorm/bed.js'
import { desk, chair, dresser, table } from '../dorm/furniture.js'
import { inch } from '../dorm/plan.js'

function furniture() {
  const kit = new T.Group()
  kit.name = 'McConnell dorm furniture'
  for (const [name, item, x, z] of [
    ['High loft', bed(58 * inch, 0x547a92), -1.02, -1.43],
    ['Mid loft', bed(35 * inch, 0x96af9a, { linens: true }), -1.02, 0],
    ['Standard bed', bed(), -1.02, 1.43],
    ['Desk with hutch', desk(), 0.99, -1.43],
    ['Desk chair', chair(), 0.99, -0.48],
    ['Three-drawer chest', dresser(), 0.99, 0.51],
    ['Worktable', table(), 0.99, 1.5],
  ]) {
    item.name = name
    item.position.set(x, 0, z)
    kit.add(item)
  }
  return kit
}

function checkLofts(kit) {
  const ray = new T.Raycaster(new T.Vector3(), new T.Vector3(0, 1, 0))
  for (const [i, clearance] of [58, 35, 18.5].entries()) {
    const item = kit.children[i]
    const frame = item.children[0]
    const size = new T.Box3().setFromObject(frame, true).getSize(new T.Vector3())
    ray.ray.origin.copy(item.position)
    ray.ray.origin.z += 18 * inch
    const [hit] = ray.intersectObject(frame)
    if (
      !hit ||
      Math.abs(hit.distance - clearance * inch) > 0.001 ||
      Math.abs(size.x - 84 * inch) > 0.001 ||
      Math.abs(size.z - 37.5 * inch) > 0.001
    )
      throw Error('Incorrect bed dimensions in ' + item.name)
  }
  const chest = kit.getObjectByName('Three-drawer_chest')
  const height = new T.Box3().setFromObject(chest, true).max.y
  if (Math.abs(height - 30.38 * inch) > 0.001) throw Error('Incorrect dresser height')
}

function checkPlan(room) {
  const bounds = (name) => new T.Box3().setFromObject(room.getObjectByName(name), true)
  for (const [name, width, depth] of [
    ['Bedroom_floor', 129, 167],
    ['Bath_floor', 65, 65],
    ['Sink_counter', 26, 69],
    ['Entry_floor', 34, 73],
    ['Window_glass', 44],
    ['Window_base', 44, 6],
    ['Closet_side', 24],
    ['Entry_closet', null, 56],
    ['Window_closet', null, 56],
    ['Drawer_top', null, 47],
  ]) {
    const size = bounds(name).getSize(new T.Vector3())
    if (
      (width && Math.abs(size.x - width * inch) > 0.001) ||
      (depth && Math.abs(size.z - depth * inch) > 0.001)
    )
      throw Error('Incorrect dimensions for ' + name)
  }
  const opening = bounds('Bath_threshold')
  const door = bounds('Bath_door')
  const hinge = room.getObjectByName('Bath_door_hinge').getWorldPosition(new T.Vector3())
  if (Math.abs(hinge.z - opening.max.z) > 0.04 || door.max.x > opening.min.x || door.max.z < hinge.z + 0.75)
    throw Error('The bath door must open into the bath from the hall end of the doorway')
  if (door.intersectsBox(bounds('Shower')) || door.intersectsBox(bounds('Toilet')))
    throw Error('The open bath door overlaps a fixture')
}

async function encode(model, check) {
  model.traverse((node) => {
    delete node.userData.feet
    if (!node.isMesh) return
    node.material.bumpMap = null
    node.material.bumpScale = 1
    const { material, geometry } = node
    geometry.normalizeNormals()
    if (material.normalMap) geometry.computeTangents()
    else if (!material.map) geometry.deleteAttribute('uv')
    if (node.material.isMeshBasicMaterial) node.material.color.set(0xffffff)
  })
  const data = await new GLTFExporter().parseAsync(model, { binary: true, maxTextureSize: 1024 })
  const { scene } = await new GLTFLoader().parseAsync(data, '')
  const before = new T.Box3().setFromObject(model, true)
  const after = new T.Box3().setFromObject(scene, true)
  if (!(before.min.distanceTo(after.min) < 1e-5 && before.max.distanceTo(after.max) < 1e-5))
    throw Error('Dimensions changed during export of ' + model.name)
  if (scene.children[0].children.length !== model.children.length)
    throw Error('Missing groups in ' + model.name)
  check?.(scene.children[0])
  return new Uint8Array(data).toBase64()
}

export async function exportDorm() {
  const manager = T.DefaultLoadingManager
  const loaded = new Promise((resolve, reject) => {
    manager.onLoad = resolve
    manager.onError = (url) => reject(Error('Missing texture ' + url))
  })
  manager.itemStart('models')
  const { model } = room190()
  const kit = furniture()
  const view = new T.PerspectiveCamera(66, 1.6, 0.065, 82)
  view.name = 'Room 190 entry'
  view.position.fromArray(start)
  view.lookAt(...start.slice(3))
  model.add(view)
  manager.itemEnd('models')
  await loaded
  const files = {
    'Dorm-Furniture.glb': await encode(kit, checkLofts),
    'Room-190.glb': await encode(model, checkPlan),
  }
  for (const item of kit.children) {
    const piece = item.clone()
    piece.position.set(0, 0, 0)
    const name = item.name.toLowerCase().replaceAll(' ', '-')
    files['furniture/' + name + '.glb'] = await encode(piece)
  }
  return files
}
