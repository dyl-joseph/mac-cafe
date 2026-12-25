import { gunzipSync } from 'node:zlib'
import { floorHeight, isCarpet } from '../src/floor.js'
import { terrain } from '../src/support.js'
import { compactPath, widths } from '../src/textureSizes.js'
import { travel } from '../src/walk.js'
import assert from 'node:assert/strict'
import { readFileSync, statSync } from 'node:fs'
import { withBinary } from './binary.mjs'
const state = { x: 0, z: 0 }
const chair = [[1, -1, 1.8, 1]]
for (let i = 0; i < 500; i++) travel(state, chair, 0.02, 0)
assert(Math.abs(state.x - 0.778) < 1e-5, 'solid chair')
for (let i = 0; i < 100; i++) travel(state, chair, 0.01, 0.02)
assert(state.z > 1.8, 'wall slide')
for (let i = 0; i < 1500; i++) travel(state, chair, 0.02, 0.02)
assert(state.x === 10.67 && state.z === 10.58, 'positive bounds')
for (let i = 0; i < 2000; i++) travel(state, chair, -0.02, -0.02)
assert(state.x === -5.79 && state.z === -10.58, 'negative bounds')
for (const [x, z] of [
  [-5, 4],
  [6, 3],
  [8, 4],
  [9, 8],
  [7, -7],
])
  assert.equal(floorHeight(x, z), 0)
assert.equal(isCarpet(-5, 1), true)
assert.equal(isCarpet(7, 1), false)
assert.equal(isCarpet(0, 6), false)
for (const path of [
  [
    [0, 5.45],
    [0, 5.64],
    [0, 6],
  ],
  [
    [7, 8],
    [6.21, 8],
    [5.9, 8],
  ],
]) {
  assert.deepEqual(
    path.map(([x, z]) => floorHeight(x, z)),
    [0, 0.135, 0.27],
  )
}
const probe = gunzipSync(readFileSync('public/probe.bin'))
assert.equal(probe.length, 768 * 1024 * 4)
let highlights = 0
for (let i = 0; i < probe.length; i += 4) {
  const rgb = probe.readUInt32LE(i)
  const exponent = Math.max((rgb >>> 6) & 31, (rgb >>> 17) & 31, rgb >>> 27)
  assert(exponent < 31, 'non-finite room reflection')
  if (exponent > 15) highlights++
}
assert(highlights, 'room reflections lost their HDR highlights')
const { sourceVertices, imageSizes, textures, support } = withBinary('public/room.bin', (read, size) => {
  const length = read(Buffer.alloc(4)).readUInt32LE()
  assert(length <= size - 4, 'truncated room header')
  const header = JSON.parse(read(Buffer.alloc(length)).toString('utf8'))
  const sizes = header.imageSizes.concat(header.meshes.flatMap((m) => m.sizes))
  assert.equal(
    sizes.reduce((bytes, n) => bytes + n, 4 + length),
    size,
    'packed room size',
  )
  return header
})
const surfaces = terrain(support)
for (const [name, x, z, height] of [
  ['carpet', 0.35, 1.12, 0],
  ['chair', -4.3, 1.35, 0.445],
  ['desk', -4.91, 1.35, 0.75],
  ['backpack', -0.685, -2.481, 0.487],
  ['ice machine', 10.48, -0.49, 2.1],
]) {
  const { ground, roof } = surfaces.contact(x, z, height, true)
  assert(Math.abs(ground - height) < 0.01, name + ' landing')
  assert(roof - ground >= 1.32, name + ' clearance')
}
assert.equal(statSync('public/gi.bin').size, sourceVertices * 3)
for (const { name } of textures) {
  if (typeof name === 'number') assert(imageSizes[name] > 0, 'missing embedded texture')
  else assert(statSync('public/' + compactPath(name)).size > 0)
}
for (const name of Object.keys(widths)) assert(statSync('public/' + compactPath(name)).size > 0)
console.log('Collisions, boundaries, steps, surfaces, lighting and packed assets passed')
