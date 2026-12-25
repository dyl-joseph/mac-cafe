// Verify sky leaks on the upper edges of the solid walls. The exposed side
// of a wall is tested independently of the hidden faces behind the plaster.
import assert from 'node:assert/strict'
import { withBinary } from './binary.mjs'
const surfaces = [[], [], []]
function sample(data, lighting) {
  for (let i = 0; i < lighting.length / 3; i++) {
    const p = 9 * i
    const x = data[p],
      y = data[p + 1],
      z = data[p + 2]
    if (y < 3.649) continue
    const blue = lighting[i * 3 + 2]
    if (z < -10.7 && data[p + 5] > 0.99 && x > -5.92 && x < 5.2) surfaces[0].push(blue)
    if (z > 10.7 && data[p + 5] < -0.99 && x > -5.92 && x < 5.2) surfaces[1].push(blue)
    if (x > 10.7 && data[p + 3] < -0.99 && Math.abs(z) < 10.6) surfaces[2].push(blue)
  }
}

withBinary(process.argv[2] || 'tools/input.bin', (readGeometry) => {
  const n = readGeometry(Buffer.alloc(8)).readUInt32LE()
  withBinary(process.argv[3] || 'public/gi.bin', (readLighting, size) => {
    assert.equal(n * 3, size)
    const block = 16384
    const data = new Float32Array(block * 9)
    const lighting = Buffer.alloc(block * 3)
    for (let start = 0; start < n; start += block) {
      const count = Math.min(block, n - start)
      sample(readGeometry(data.subarray(0, count * 9)), readLighting(lighting.subarray(0, count * 3)))
    }
  })
})
const medians = surfaces.map((samples) => samples.sort((a, b) => a - b)[samples.length >> 1])
console.log('Median sky channel at display wall, stage wall and entrance wall', medians)
assert(
  medians.every((m) => m > 10 && m < 75),
  'Inspect the ceiling joints for daylight leaks',
)
