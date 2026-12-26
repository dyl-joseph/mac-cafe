import { launchBrowser } from './browser.mjs'
import { devUrl } from './dev.mjs'
import assert from 'node:assert/strict'
import { statSync } from 'node:fs'
import { floorHeight, isCarpet } from '../src/floor.js'
import { travel, spawn } from '../src/walk.js'
const browser = await launchBrowser()
try {
  const page = await browser.newPage()
  await page.route('**/walk-test', (r) =>
    r.fulfill({ contentType: 'text/html', body: '<title>Test</title>' }),
  )
  await page.goto(devUrl + 'walk-test')
  const { walls, count, tri, floor, packedWalls, lamps, blockedLights } = await page.evaluate(async () => {
    const { interior } = await import('/interior.js')
    const { loadRoom } = await import('/room.js')
    const { Box3, BufferGeometry, Mesh, Raycaster, Sphere, Vector3 } = await import('/@id/three')
    const { walls, count, tri, room, lamps, support, patches } = interior()
    const packed = await loadRoom()
    if (JSON.stringify(patches) !== JSON.stringify(packed.patches))
      throw Error('Contact shadows differ between builds')
    if (JSON.stringify(support) !== JSON.stringify(packed.support))
      throw Error('Landing surfaces differ between builds')
    for (const { geometry } of packed.room.children) {
      const position = geometry.attributes.position
      if (!position.array.every(Number.isFinite)) throw Error('Invalid packed vertex')
      if (geometry.index.array.some((i) => i >= position.count)) throw Error('Missing packed vertex')
    }
    const isGround = (m) => ['pile', 'maple'].includes(m.material.userData.finish)
    const ray = new Raycaster(new Vector3(), new Vector3(0, -1, 0))
    function raycastChunks(meshes) {
      const parts = []
      const point = new Vector3()
      const size = 3 * 256
      for (const mesh of meshes) {
        const { index, attributes } = mesh.geometry
        for (let start = 0; start < index.count; start += size) {
          const end = Math.min(start + size, index.count)
          const box = new Box3()
          for (let i = start; i < end; i++)
            box.expandByPoint(point.fromBufferAttribute(attributes.position, index.getX(i)))
          const part = new BufferGeometry()
          part.setAttribute('position', attributes.position)
          part.setIndex(index)
          part.setDrawRange(start, end - start)
          part.boundingBox = box
          part.boundingSphere = box.getBoundingSphere(new Sphere())
          const section = new Mesh(part, mesh.material)
          section.matrixWorld.copy(mesh.matrixWorld)
          parts.push(section)
        }
      }
      return parts
    }
    const floor = []
    function sample(meshes, mode) {
      const ground = raycastChunks(meshes)
      for (const x of [-5, 0.5, 5.93, 6.21, 6.55, 8.2, 10.3]) {
        for (const z of [-7, -1.2, 3, 5.45, 5.64, 5.9, 8.3]) {
          ray.ray.origin.set(x, 0.5, z)
          const [hit] = ray.intersectObjects(ground, false)
          floor.push({
            mode,
            x,
            z,
            y: hit?.point.y,
            carpet: hit?.object.material.userData.finish === 'pile',
          })
        }
      }
    }
    sample(room.children.filter(isGround), 'source')
    sample(packed.room.children.filter(isGround), 'default')
    const partitions = raycastChunks(room.children.filter((m) => m.material.userData.finish === 'wall'))
    const blockedLights = lamps.filter(([x, y, z, w, d]) => {
      ray.far = Math.hypot(w, d)
      return [-1, 1].some((side) => {
        ray.ray.origin.set(x - w / 2, y, z - (side * d) / 2)
        ray.ray.direction.set(w, 0, side * d).normalize()
        return ray.intersectObjects(partitions, false).length
      })
    })
    return { walls, count, tri, floor, packedWalls: packed.walls, lamps, blockedLights }
  })
  assert.deepEqual(packedWalls, walls, 'packed collisions must match the editable room')
  console.log({ count, tri, colliders: walls.length, lamps: lamps.length })
  assert(lamps.length > 0 && lamps.every((panel) => panel.every(Number.isFinite)))
  assert.deepEqual(blockedLights, [], 'a ceiling lamp straddles a wall')
  assert.equal(statSync('public/gi.bin').size, count * 3, 'lighting must match the current room')
  for (const { mode, x, y, z, carpet } of floor) {
    assert(Math.abs(floorHeight(x, z) - y) < 1e-6, mode + ' floor height at ' + [x, z])
    assert.equal(isCarpet(x, z), carpet, mode + ' footstep material at ' + [x, z])
  }
  const [x, , z, a, , c] = spawn
  const v = { x, z }
  const d = Math.hypot(a - x, c - z)
  const clearance = 0.2219
  const free = ({ x, z }, nearby = walls) =>
    nearby.every(
      ([x0, z0, x1, z1]) => Math.hypot(Math.max(0, x0 - x, x - x1), Math.max(0, z0 - z, z - z1)) >= clearance,
    )
  assert(free(v), 'spawn overlaps furniture')
  for (let i = 0; i < 250; i++) {
    travel(v, walls, (0.02 * (a - x)) / d, (0.02 * (c - z)) / d)
    assert(free(v), 'walking penetrates a wall')
    if ((i + 1) % 50 === 0) console.log('W', i + 1, v)
  }
  assert(Math.hypot(v.x - x, v.z - z) > 2.4, 'first steps must be clear')
  // Flood fill a 10 cm grid and verify access to the principal destinations.
  const rows = new Map()
  for (let k = -105; k <= 105; k++)
    rows.set(
      k,
      walls.filter(([, z0, , z1]) => Math.max(z0 - k / 10, k / 10 - z1) < clearance),
    )
  const queue = [[Math.round(x * 10), Math.round(z * 10)]],
    seen = new Set()
  for (let i = 0; i < queue.length; i++) {
    const [u, w] = queue[i]
    for (const [j, k] of [
      [u - 1, w],
      [u + 1, w],
      [u, w - 1],
      [u, w + 1],
    ]) {
      const id = j + ',' + k
      const row = rows.get(k)
      if (row && j >= -57 && j <= 106 && !seen.has(id) && free({ x: j / 10, z: k / 10 }, row)) {
        queue.push([j, k])
        seen.add(id)
      }
    }
  }
  for (const [name, u, w] of [
    ['window tables', -38, -38],
    ['front', -10, 81],
    ['back', 2, -85],
    ['entrance aisle', 75, 0],
    ['lobby', 91, 104],
    ['side door', 104, 98],
    ['emergency exit', -55, -91],
    ['ice machine mat', 96, -5],
    ['AV booth window', 53, -99],
    ['AV door', 71, -80],
    ['radio room', 99, -73],
    ['rear cross aisle', 61, -66],
    ['side of stage', 61, 66],
    ['piano', -43, 79],
  ]) {
    assert(seen.has(u + ',' + w), name + ' must be reachable on foot')
  }
  for (const [name, x, z] of [
    ['ice machine', 10.47, -0.49],
    ['towel dispenser', 10.67, -2.72],
    ['entrance hardware', 9.15, 10.7],
    ['side door hardware', 10.67, 9.84],
    ['speaker cables', 5.585, -8.411],
    ['booth', 6.0, -9.81],
    ['chair cart', 7.9, -8.1],
    ['lectern', -5.54, 9.52],
  ])
    assert(!free({ x, z }), name + ' must be solid')
  for (const z of [-6.6, -1.9, 1.6, 6.6]) {
    const point = { x: 5.7, z }
    for (let i = 0; i < 65; i++) travel(point, walls, 0.02, 0)
    assert(Math.abs(point.x - 7) < 0.0001, 'clear crossing into the aisle at ' + z)
  }
  console.log(floor.length, 'floor samples match. All destinations and crossings reachable')
} finally {
  await browser.close()
}
