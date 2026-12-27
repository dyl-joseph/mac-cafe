import { launchBrowser } from './browser.mjs'
import { devUrl } from './dev.mjs'
import assert from 'node:assert/strict'
import { statSync } from 'node:fs'
import { floorHeight } from '../src/floor.js'
import { travel, spawn } from '../src/walk.js'
const browser = await launchBrowser()
try {
  const page = await browser.newPage()
  await page.route('**/walk-test', (r) =>
    r.fulfill({ contentType: 'text/html', body: '<title>Test</title>' }),
  )
  await page.goto(devUrl + 'walk-test')
  const { walls, count, tri, floor, packedWalls, lamps, blockedLights } = await page.evaluate(async () => {
    const { floorHeight } = await import('/floor.js')
    const { interior } = await import('/interior.js')
    const { loadRoom } = await import('/room.js')
    const { movingDoors } = await import('/motion.js')
    const { Box3, BufferGeometry, Mesh, Raycaster, Sphere, Vector3 } = await import('/@id/three')
    const { walls, count, tri, room, lamps, support, patches } = interior()
    const packed = await loadRoom()
    for (const { batches } of Object.values(packed.zones)) await Promise.all(batches.map(packed.unpackBatch))
    if (JSON.stringify(patches) !== JSON.stringify(packed.patches))
      throw Error('Contact shadows differ between builds')
    if (JSON.stringify(support) !== JSON.stringify(packed.support))
      throw Error('Landing surfaces differ between builds')
    for (const { geometry } of packed.room.children) {
      const position = geometry.attributes.position
      if (!position.array.every(Number.isFinite)) throw Error('Invalid packed vertex')
      if (geometry.index.array.some((i) => i >= position.count)) throw Error('Missing packed vertex')
    }
    const isGround = ({ material: { userData } }) =>
      userData.ground || ['pile', 'maple'].includes(userData.finish)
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
    const destinations = [
      [9.15, 10.96],
      [9.15, 11.01],
      [9.15, 14.9],
      [9.15, 20],
      [10.21, 24.3],
      [3.5, 24.25],
      ...[0.15, 0.45, 0.75, 1.6, 2.4].flatMap((d) => [
        [7.5 - d * 2, 23.73],
        [17.06 + d, 23.73],
      ]),
      [16.4, 24.21],
      [7.23, 15.5],
      [6.15, 15.7],
      [4.1, 14.72],
      [3.12, 14.72],
      [2.94, 14.72],
      [2.7, 14.72],
      [11.31, 17.36],
      [15.25, 17.4],
      [15.25, 15.93],
      [11.31, 15.93],
      ...Array.from({ length: 10 }, (_, i) => 12.054 + i * 0.267).flatMap((x) => [
        [x, 17.42],
        [x, 15.93],
      ]),
      [-8.93, 15.9],
      [9.15, 28.7],
      [7.55, 30.75],
      [7.45, 30.75],
      [4.42, 30.75],
      [0.06, 32.44],
      [-2.37, 30.17],
      [8.66, 32.25],
      [8.66, 34.49],
      [8.66, 34.51],
      [8.66, 37.35],
      [8.68, 46.75],
      [-27.8, 35.7],
      [33, 40],
      [-8, 9.15],
      [-10, 2],
      [-12.25, -8],
      [-10, -13.6],
      [-10, -18.5],
      [-11, -21.4],
      [7.25, -35.4],
      [-22, -43.7],
      [-27.91, -50.72],
      [33.6, -50.44],
      [33.95, -11.38],
      [20.5, -10.65],
      [-27.9, 17.45],
    ]
    function sample(meshes, mode) {
      const ground = raycastChunks(meshes)
      const sites = [...destinations]
      for (const x of [-5, 0.5, 5.93, 6.21, 6.55, 8.2, 10.3])
        for (const z of [-7, -1.2, 3, 5.45, 5.64, 5.9, 8.3]) sites.push([x, z])
      for (const [x, z] of sites) {
        ray.ray.origin.set(x, floorHeight(x, z) + 0.5, z)
        const [hit] = ray.intersectObjects(ground, false)
        floor.push({ mode, x, z, y: hit?.point.y })
      }
    }
    sample(room.children.filter(isGround), 'source')
    sample(packed.room.children.filter(isGround), 'default')
    const closedDoors = [
      ['service', [6.49, 1.56, 9.11], [10.98, 2.133, 10.235]],
      ['radio', [9.86, 1.56, -3.79], [9.86, 2.047, -7.79]],
      ['AV', [7.06, 1.56, -4.55], [7.06, 2.047, -8.55]],
    ]
    const overhead = new Raycaster(new Vector3(10.88, 2.8, 10.91), new Vector3(0, 1, 0), 0, 0.5)
    function testDoors(model) {
      const approach = movingDoors(model)
      const hall = model.children.filter((m) => m.userData.zone === 'lobby')
      const stairDoor = new Raycaster(new Vector3(10.3, 1.3, 17.36), new Vector3(1, 0, 0), 0, 0.55)
      if (!stairDoor.intersectObjects(hall, false).length) throw Error('Main stair door is open')
      for (const z of [25.86, 26.84, 29.31]) {
        const sightline = new Raycaster(new Vector3(8.5, 0.925, z), new Vector3(-1, 0, 0), 0, 1.02)
        const [wall] = sightline.intersectObjects(model.children, false)
        if (!wall || Math.abs(wall.point.x - 7.5) > 0.02) throw Error('Smitty foyer wall at ' + z)
      }
      for (const [name, x, z, dx, dz, automatic] of [
        ['garden', 2.922, 14.72, -1, 0],
        ['west street door', 8.67, 34.632, 0, 1],
        ['east street door', 9.63, 34.632, 0, 1],
        ['west entrance', 8.67, 32.126, 0, 1, true],
        ['east entrance', 9.63, 32.126, 0, 1, true],
      ]) {
        const across = new Raycaster(
          new Vector3(x - 0.46 * dx, 1.02, z - 0.46 * dz),
          new Vector3(dx, 0, dz),
          0,
          0.92,
        )
        for (const offset of [-4, -0.24, 0.34, -4]) {
          approach({ x: x + offset * dx, z: z + offset * dz })
          model.updateMatrixWorld()
          const blocked = across.intersectObjects(model.children, false).length > 0
          if (blocked !== (!automatic || offset === -4))
            throw Error(name + ' door failed at ' + offset + ' m')
        }
      }
    }
    for (const model of [room, packed.room]) {
      testDoors(model)
      const cafe = model.children.filter((m) => m.userData.zone === 'cafe')
      const lobby = model.children.filter((m) => m.userData.zone === 'lobby')
      for (const [name, eye, head] of closedDoors) {
        const origin = new Vector3(...eye)
        const direction = new Vector3(...head).sub(origin)
        const distance = direction.length()
        const seam = new Raycaster(origin, direction.normalize(), distance - 0.1, distance + 0.1)
        if (!seam.intersectObjects(cafe, false).length) throw Error('Daylight above the ' + name + ' door')
      }
      if (overhead.intersectObjects(lobby, false).length) throw Error('Lobby ceiling extends into the café')
    }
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
  assert.equal(statSync('public/gi.bin').size, count * 3, 'lighting must match the current room')
  for (const { mode, x, y, z } of floor) {
    const tolerance = mode === 'source' ? 1e-6 : 2 ** -17
    assert(Math.abs(floorHeight(x, z) - y) < tolerance, mode + ' floor height at ' + [x, z])
  }
  assert.deepEqual(blockedLights, [], 'a ceiling lamp straddles a wall')
  const [x, , z, a, , c] = spawn
  const v = { x, z }
  const d = Math.hypot(a - x, c - z)
  const clearance = 0.2219
  const free = ({ x, z }, nearby = walls) =>
    nearby.every(
      ([x0, z0, x1, z1]) => Math.hypot(Math.max(0, x0 - x, x - x1), Math.max(0, z0 - z, z - z1)) >= clearance,
    )
  assert(free(v), 'spawn overlaps furniture')
  assert(free({ x: 9.15, z: 10.9 }), 'the centre café door must be open')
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
    ['closed café door', 8.19, 10.7],
    ['front wall west end', -26.5, 34.6],
    ['closed street door', 9.54, 34.6],
    ['courtyard wall', -12, 17.9],
    ['east service fence', 31.41, -9.85],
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
