import * as T from 'three'
import { picnicSites } from './planting.js'
import { bookTable, desks, hallSeats, loungeLayout } from './furniture.js'
import { floorHeight, isOpen } from './floor.js'

const half = Math.PI / 2

function box(x, y, z, width, height, depth) {
  return new T.Box3().setFromCenterAndSize(new T.Vector3(x, y, z), new T.Vector3(width, height, depth))
}

export function places(walls) {
  const seats = new Map()
  const targets = []
  function target(value, x, y, z, yaw, boxes) {
    const inverse = new T.Matrix4().makeRotationY(yaw).setPosition(x, y, z).invert()
    targets.push({ value, inverse, boxes })
  }
  function seat(
    id,
    x,
    z,
    yaw,
    { height = 0.45, width = 0.74, depth = 0.78, back = 0.21, question = 'Who sat next to you?' } = {},
  ) {
    if (!isOpen(x, z)) return
    const base = floorHeight(x, z)
    const value = { id, x, z, yaw, eye: base + height + 0.735, question }
    seats.set(id, value)
    const boxes = [box(0, height / 2, 0, width, height + 0.05, depth)]
    if (back) boxes.push(box(0, height + 0.2, (depth - back) / 2, width, 0.46, back))
    target(value, x, base, z, yaw, boxes)
  }
  let n = 0
  loungeLayout((x, z, yaw, w, d) => {
    if (w) target(null, x, floorHeight(x, z), z, yaw, [box(0, 0.215, 0, w, 0.43, d)])
    else seat('c' + n++, x, z, yaw + Math.PI)
  })
  desks.forEach(({ x, z, yaw, tall, chairs }, i) => {
    const height = tall ? 1.05 : 0.75
    target(null, x, 0, z, yaw, [box(0, height - 0.025, 0, 1.68, 0.05, 0.8)])
    chairs.forEach(([u, v, a], j) =>
      seat(
        'd' + i + j,
        x + u * Math.cos(yaw) + v * Math.sin(yaw),
        z - u * Math.sin(yaw) + v * Math.cos(yaw),
        yaw + a,
        {
          height: height - 0.305,
          width: 0.47,
          depth: 0.54,
          back: 0.1,
          question: 'Who got you through finals?',
        },
      ),
    )
  })
  seat('piano', -5.07, 8, half, {
    height: 0.5,
    width: 0.79,
    depth: 0.36,
    back: 0,
    question: 'What did you play here?',
  })
  hallSeats(seat)
  picnicSites.forEach(([x, z, angle], index) => {
    target(null, x, 0, z, angle, [box(0, 0.75, 0, 1.12, 0.05, 1.12)])
    for (let i = 0; i < 4; i++) {
      const yaw = angle + i * half
      seat('park' + index + i, x + 0.855 * Math.sin(yaw), z + 0.855 * Math.cos(yaw), yaw, {
        width: 0.85,
        height: 0.45,
        depth: 0.42,
        back: 0.065,
        question: 'Who joined you for lunch?',
      })
    }
  })
  const { x, z, width, depth, height, signHeight, stacks } = bookTable
  const signTarget = box(0, signHeight, -depth / 2, 1.32, 0.84, 0.05)
  target('books', x, 0, z, -half, [
    box(0, height, 0, width, 0.12, depth),
    signTarget,
    box(0, height + 0.15, 0.05, 0.27, 0.32, 0.23),
    ...stacks.map((s) => box(s.x, height + 0.055, s.z, 0.33, 0.12, 0.33)),
  ])
  const blockers = walls
    .filter((w) => w[4])
    .map(([a, b, c, d]) => box((a + c) / 2, 1.8, (b + d) / 2, c - a, 3.6, d - b))
  const ray = new T.Raycaster()
  const local = new T.Ray()
  const hit = new T.Vector3()
  function pick(camera, u, v) {
    ray.setFromCamera({ x: u, y: v }, camera)
    let closest = 7,
      choice = null
    for (const { value, inverse, boxes } of targets) {
      local.copy(ray.ray).applyMatrix4(inverse)
      for (const bounds of boxes) {
        if (!local.intersectBox(bounds, hit)) continue
        const distance = local.origin.distanceTo(hit)
        if (distance >= closest) continue
        closest = distance
        choice = value
      }
    }
    if (choice)
      for (const wall of blockers)
        if (ray.ray.intersectBox(wall, hit) && ray.ray.origin.distanceTo(hit) < closest) return null
    return choice
  }
  return { seats, pick }
}

export function exitSeat(seat, clear) {
  for (let r = 0.55; r < 2.5; r += 0.14) {
    for (let i = 0; i < 24; i++) {
      const a = seat.yaw + ((i % 2 ? -1 : 1) * Math.ceil(i / 2) * Math.PI) / 12
      const x = seat.x - r * Math.sin(a),
        z = seat.z - r * Math.cos(a)
      const feet = floorHeight(x, z)
      if (clear(x, z, feet)) return { x, z, feet }
    }
  }
}
