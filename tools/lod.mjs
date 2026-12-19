import { MeshoptSimplifier as S, MeshoptEncoder as E } from 'meshoptimizer'
import fs from 'node:fs'
await Promise.all([S.ready, E.ready])
const bin = fs.readFileSync('tools/input.bin')
const n = bin.readUInt32LE(0),
  m = bin.readUInt32LE(4)
const v = new Float32Array(bin.buffer, 8, n * 9)
const attr = new Float32Array(n * 4)
const gi = fs.readFileSync('public/gi.bin')
for (let i = 0; i < n; i++) {
  for (let j = 0; j < 3; j++) attr[i * 4 + j] = v[i * 9 + 3 + j]
  attr[i * 4 + 3] = gi[3 * i + 1] / 165
}
const indices = new Uint32Array(bin.buffer, 8 + n * 36, m * 3)
let start = 0,
  count = 0
let parts = []
for (const [offset, num, size] of JSON.parse(fs.readFileSync('tools/stats.json'))) {
  const ix = indices.slice(start, start + num).map((i) => i - offset)
  const verts = v.subarray(9 * offset, 9 * (offset + size)),
    a = attr.subarray(4 * offset, 4 * (offset + size))
  const [small, error] =
    num > 1100
      ? S.simplifyWithAttributes(
          ix,
          verts,
          9,
          a,
          4,
          [0.003, 0.003, 0.003, 0.026],
          null,
          3 * Math.floor((0.091 * num) / 3),
          0.0042,
          ['ErrorAbsolute', 'Permissive', 'Prune'],
        )
      : [ix, 0]
  if (num > 25000) console.log(offset, num / 3, small.length / 3, error)
  const out = small.length ? small : ix
  const zipped = E.encodeIndexBuffer(out, out.length, 4)
  start += num
  count += out.length
  parts.push(new Uint8Array(new Uint32Array([out.length, zipped.length]).buffer), zipped)
}
console.log('total', count / 3)
fs.writeFileSync('public/motion.bin', Buffer.concat(parts))
