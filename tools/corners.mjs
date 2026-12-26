// Verify sky leaks on the upper edges of the solid walls. The exposed side
// of a wall is tested independently of the hidden faces behind the plaster.
import assert from 'node:assert/strict'
import { smittyBounds, gameWall } from '../src/floor.js'
import { withBinary } from './binary.mjs'
const surfaces = [[], [], []]
const joints = [
  ['Smitty window corner', 0, smittyBounds.left, smittyBounds.front, 1],
  ['Smitty piano corner', 2, gameWall, smittyBounds.left, 1],
  ['Vestibule', 0, 10.8, smittyBounds.front, -1],
].map(([name, axis, wall, end, sign]) => ({ name, axis, wall, end, sign, corner: [], adjacent: [] }))

function sample(data, lighting, cafeCount) {
  for (let i = 0; i < lighting.length / 3; i++) {
    const p = 9 * i
    const x = data[p],
      y = data[p + 1],
      z = data[p + 2]
    if (i >= cafeCount) {
      if (y < 0.26 || y > 2.47) continue
      for (const { axis, wall, end, sign, corner, adjacent } of joints) {
        if (Math.abs(data[p + axis] - wall) > 0.0001 || sign * data[p + 3 + axis] < 0.999) continue
        const d = Math.abs(data[p + 2 - axis] - end)
        if (d < 0.0001) corner.push(lighting[3 * i])
        else if (d < 0.12) adjacent.push(lighting[3 * i])
      }
      continue
    }
    if (y < 3.649) continue
    const blue = lighting[i * 3 + 2]
    if (z < -10.7 && data[p + 5] > 0.99 && x > -5.92 && x < 5.2) surfaces[0].push(blue)
    if (z > 10.7 && data[p + 5] < -0.99 && x > -5.92 && x < 5.2) surfaces[1].push(blue)
    if (x > 10.7 && data[p + 3] < -0.99 && Math.abs(z) < 10.6) surfaces[2].push(blue)
  }
}

withBinary(process.argv[2] || 'tools/input.bin', (readGeometry, length) => {
  const tail = readGeometry(Buffer.alloc(8), length - 8)
  const cafeEnd = tail.readUInt32LE()
  const indoorEnd = tail.readUInt32LE(4)
  const n = readGeometry(Buffer.alloc(8)).readUInt32LE()
  assert(cafeEnd > 0 && indoorEnd > cafeEnd && indoorEnd <= n)
  withBinary(process.argv[3] || 'public/gi.bin', (readLighting, size) => {
    assert.equal(n * 3, size)
    const block = 16384
    const data = new Float32Array(block * 9)
    const lighting = Buffer.alloc(block * 3)
    for (let start = 0; start < indoorEnd; start += block) {
      const count = Math.min(block, indoorEnd - start)
      sample(
        readGeometry(data.subarray(0, count * 9)),
        readLighting(lighting.subarray(0, count * 3)),
        cafeEnd - start,
      )
    }
  })
})
const medians = surfaces.map((samples) => samples.sort((a, b) => a - b)[samples.length >> 1])
console.log('Median sky channel at display wall, stage wall and entrance wall', medians)
assert(
  medians.every((m) => m > 10 && m < 75),
  'Inspect the ceiling joints for daylight leaks',
)

for (const { name, corner, adjacent } of joints) {
  assert(corner.length > 12 && adjacent.length > 12, name + ' missing wall samples')
  const mean = (values) => values.reduce((a, b) => a + b, 0) / values.length
  console.log(
    name,
    'red channel at joint and next column',
    [corner, adjacent].map((a) => Math.round(mean(a))),
  )
  assert(mean(corner) <= mean(adjacent) + 6, name + ' light leak')
}
