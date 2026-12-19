import { floorHeight, isCarpet } from '../src/floor.js'
import { compactPath, widths } from '../src/textureSizes.js'
import { travel } from '../src/walk.js'
import assert from 'node:assert/strict'
import { readFileSync, statSync } from 'node:fs'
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
assert.equal(statSync('public/gi.bin').size, 1716777 * 3)
assert.equal(statSync('public/probe.bin').size, 1024 * 512 * 4)
const room = readFileSync('public/room.bin')
const offset = 4 + room.readUInt32LE(0)
const { imageSizes, meshes, textures } = JSON.parse(room.toString('utf8', 4, offset))
const sizes = imageSizes.concat(meshes.flatMap((m) => m.sizes))
assert.equal(
  sizes.reduce((bytes, n) => bytes + n, offset),
  room.length,
  'packed room size',
)
for (const { name } of textures) {
  if (typeof name === 'number') assert(imageSizes[name] > 0, 'missing embedded texture')
  else assert(statSync('public/' + compactPath(name)).size > 0)
}
for (const name of Object.keys(widths)) assert(statSync('public/' + compactPath(name)).size > 0)
console.log('Collisions, boundaries, steps, surfaces, lighting and packed assets passed')
