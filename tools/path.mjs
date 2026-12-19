import { launchBrowser } from './browser.mjs'
import assert from 'node:assert/strict'
import { travel, spawn } from '../src/walk.js'
const browser = await launchBrowser()
try {
  const page = await browser.newPage()
  await page.route('**/walk-test', (r) =>
    r.fulfill({ contentType: 'text/html', body: '<title>Test</title>' }),
  )
  await page.goto('http://localhost:5174/walk-test')
  const { walls, count, tri } = await page.evaluate(async () => {
    const { interior } = await import('/src/interior.js')
    const { walls, count, tri } = interior()
    return { walls, count, tri }
  })
  console.log({ count, tri, colliders: walls.length })
  const [x, , z, a, , c] = spawn
  const v = { x, z }
  const d = Math.hypot(a - x, c - z)
  const free = ({ x, z }) =>
    walls.every(
      ([x0, z0, x1, z1]) => Math.hypot(Math.max(0, x0 - x, x - x1), Math.max(0, z0 - z, z - z1)) >= 0.2219,
    )
  assert(free(v), 'spawn overlaps furniture')
  for (let i = 0; i < 250; i++) {
    travel(v, walls, (0.02 * (a - x)) / d, (0.02 * (c - z)) / d)
    assert(free(v), 'walking penetrates a wall')
    if ((i + 1) % 50 === 0) console.log('W', i + 1, v)
  }
  assert(Math.hypot(v.x - x, v.z - z) > 2.4, 'first steps must be clear')
  // Flood fill a 10 cm grid and verify access to the principal destinations.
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
      if (j >= -57 && j <= 106 && Math.abs(k) <= 105 && !seen.has(id) && free({ x: j / 10, z: k / 10 })) {
        queue.push([j, k])
        seen.add(id)
      }
    }
  }
  for (const [name, u, w] of [
    ['window tables', -38, -38],
    ['front', -10, 81],
    ['back', 2, -85],
    ['raised gallery', 75, 0],
    ['piano', -43, 79],
  ]) {
    assert(seen.has(u + ',' + w), name + ' must be reachable on foot')
  }
  console.log('All destinations reachable')
} finally {
  await browser.close()
}
