// Verify sky leaks on the upper edges of the solid walls. The exposed side
// of a wall is tested independently of the hidden faces behind the plaster.
import assert from 'node:assert/strict'
import { smittyBounds, gameWall } from '../src/floor.js'
import { withBinary } from './binary.mjs'

const walls = { display: new Map(), stage: new Map(), entrance: new Map() }

function samplePlane(planes, depth, blue) {
  if (!planes.has(depth)) planes.set(depth, [])
  planes.get(depth).push(blue)
}

const joints = [
  ['Smitty window corner', 0, smittyBounds.left, smittyBounds.front, 1],
  ['Smitty piano corner', 2, gameWall, smittyBounds.left, 1],
  ['Vestibule', 0, 10.8, smittyBounds.front, -1],
].map(([name, axis, wall, end, sign]) => ({ name, axis, wall, end, sign, columns: [[], [], []] }))

function sample(data, lighting, cafeCount) {
  for (let i = 0; i < lighting.length / 3; i++) {
    const p = 9 * i
    const x = data[p],
      y = data[p + 1],
      z = data[p + 2]
    if (i >= cafeCount) {
      if (y < 0.26 || y > 2.47) continue
      for (const { axis, wall, end, sign, columns } of joints) {
        if (Math.abs(data[p + axis] - wall) > 0.0001 || sign * data[p + 3 + axis] < 0.999) continue
        const d = Math.abs(data[p + 2 - axis] - end)
        if (d < 0.0001) columns[0].push(lighting[3 * i])
        else if (d < 0.12) columns[1].push(lighting[3 * i])
        else if (d < 0.2) columns[2].push(lighting[3 * i])
      }
      continue
    }
    if (y < 3.649) continue
    const blue = lighting[i * 3 + 2]
    if (z < -10.7 && data[p + 5] > 0.99 && x > -5.92 && x < 5.2) samplePlane(walls.display, z, blue)
    if (z > 10.7 && data[p + 5] < -0.99 && x > -5.92 && x < 5.2) samplePlane(walls.stage, z, blue)
    if (x > 10.7 && data[p + 3] < -0.99 && Math.abs(z) < 10.6) samplePlane(walls.entrance, x, blue)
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

for (const [name, planes] of Object.entries(walls)) {
  assert(planes.size >= 2, name + ' missing ceiling trim or wall')
  for (const [depth, samples] of planes) {
    const median = samples.sort((a, b) => a - b)[samples.length >> 1]
    console.log(name, depth.toFixed(4), 'median sky channel', median)
    assert(median > 10 && median < 75, name + ' ceiling light leak')
  }
}

for (const { name, columns } of joints) {
  assert(
    columns.every((values) => values.length > 12),
    name + ' missing wall samples',
  )
  const means = columns.map((values) => values.reduce((a, b) => a + b, 0) / values.length)
  console.log(name, 'red channel at joint and next two columns', means.map(Math.round))
  const [joint, next, farther] = means
  assert(joint <= next + 6 && Math.max(joint, next) <= farther + 6, name + ' light leak')
}
