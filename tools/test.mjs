import { travel } from '../src/walk.js'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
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
assert.equal(readFileSync('public/gi.bin').length, 1583812 * 3)
assert.equal(readFileSync('public/probe.bin').length, 1024 * 512 * 4)
console.log('Collision, sliding, room boundaries and lighting data passed')
