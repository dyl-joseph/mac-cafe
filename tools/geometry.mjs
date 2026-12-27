import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { MeshoptDecoder } from 'meshoptimizer/decoder'
import { BackSide, DoubleSide, Ray, Vector3 } from 'three'
import { cafe, floorHeight, lobbySteps, smittyBounds, stairCeiling, zoneAt } from '../src/floor.js'

const room = readFileSync('public/room.bin')
const offset = 4 + room.readUInt32LE(0)
const { walls, patches, imageSizes, meshes } = JSON.parse(room.toString('utf8', 4, offset))
await MeshoptDecoder.ready
const cell = 0.02
const startOfMeshes = imageSizes.reduce((bytes, n) => bytes + n, offset)
function checkWarnings(faces) {
  for (const center of [-9.64, -8.66]) {
    const corners = [-0.08, 0.08].flatMap((dy) => [
      [dy, -0.1],
      [dy, 0.1],
    ])
    for (const [dy, dz] of [[0, 0], ...corners]) {
      const ray = new Ray(new Vector3(cafe.left, 1.53 + dy, center + dz), new Vector3(-1, 0, 0))
      const hit = new Vector3()
      let label = -Infinity,
        pane = -Infinity
      for (const { glass, vertices, cull } of faces) {
        if (!ray.intersectTriangle(...vertices, cull, hit)) continue
        if (glass) pane = Math.max(pane, hit.x)
        else label = Math.max(label, hit.x)
      }
      const gap = (label - pane) * 1000
      assert(Number.isFinite(gap), 'missing exit warning or glass at z=' + center)
      assert(gap > 0.25 && gap < 2, `exit warning at z=${center} is ${gap.toFixed(2)} mm off glass`)
    }
  }
}

function checkVolume(zones, x0, x1, z0, z1, height) {
  assert(x0 < x1 && z0 < z1 && height > 0, 'Invalid mesh inspection bounds')
  const [left, bottom, back] = [x0, 0, z0].map((n) => n - cell / 2)
  const [columns, levels, rows] = [x1 - x0, height, z1 - z0].map((length) => Math.round(length / cell) + 1)
  const up = rows + 2
  const across = up * (levels + 2)
  const grid = new Uint8Array(across * (columns + 2))
  const attached = []
  function markSurface(x, y, z) {
    const i = Math.floor((x - left) / cell)
    const j = Math.floor((y - bottom) / cell)
    const k = Math.floor((z - back) / cell)
    if (i < 0 || j < 0 || k < 0 || i >= columns || j >= levels || k >= rows) return
    const id = (i + 1) * across + (j + 1) * up + k + 1
    if (grid[id]) return
    const shell = !i || !j || !k || i === columns - 1 || j === levels - 1 || k === rows - 1
    grid[id] = shell ? 2 : 1
    if (shell) attached.push(id)
  }
  const indoors = (x, z) => zones.includes(zoneAt(x, z))
  const feet = patches
    .filter(([x, , z]) => indoors(x, z))
    .map(([x, y, z, cos, sin, w, d]) => ({
      x,
      y,
      z,
      cos,
      sin,
      w,
      d,
      radius: Math.hypot(w + 0.002, d + 0.002),
      under: -Infinity,
      sole: Infinity,
    }))
  assert(feet.length, 'no indoor contact shadows')
  const highestFoot = Math.max(...feet.map(({ y }) => y))
  const exitFaces = []
  let end = startOfMeshes
  for (const { count, indices, sizes, zone, material } of meshes) {
    const start = end
    end += sizes.reduce((bytes, n) => bytes + n, 0)
    if (!zones.includes(zone)) continue
    const glass = material.userData?.finish === 'window'
    const checkExit = zone === 'cafe' && (glass || (material.map && !material.transparent))
    const p = new Float32Array(3 * count)
    const index = new Uint32Array(indices)
    const vertices = room.subarray(start, start + sizes[0])
    MeshoptDecoder.decodeVertexBuffer(new Uint8Array(p.buffer), count, 12, vertices, 'EXPONENTIAL')
    const order = room.subarray(end - sizes[4], end)
    MeshoptDecoder.decodeIndexBuffer(new Uint8Array(index.buffer), indices, 4, order)
    for (let i = 0; i < indices; i += 3) {
      const a = 3 * index[i],
        b = 3 * index[i + 1],
        c = 3 * index[i + 2]
      if (checkExit && Math.min(p[a], p[b], p[c]) < cafe.left && Math.min(p[a + 2], p[b + 2], p[c + 2]) < -8) {
        const vertices = [a, b, c].map((i) => new Vector3().fromArray(p, i))
        if (material.side === BackSide) vertices.reverse()
        exitFaces.push({ glass, vertices, cull: material.side !== DoubleSide })
      }
      const ax = p[a],
        ay = p[a + 1],
        az = p[a + 2]
      const ux = p[b] - ax,
        uy = p[b + 1] - ay,
        uz = p[b + 2] - az
      const vx = p[c] - ax,
        vy = p[c + 1] - ay,
        vz = p[c + 2] - az
      const longest = Math.sqrt(
        Math.max(
          ux * ux + uy * uy + uz * uz,
          vx * vx + vy * vy + vz * vz,
          (ux - vx) ** 2 + (uy - vy) ** 2 + (uz - vz) ** 2,
        ),
      )
      const n = Math.ceil(longest / cell) || 1
      for (let j = 0; j <= n; j++)
        for (let k = 0; k <= n - j; k++)
          markSurface(ax + (j * ux + k * vx) / n, ay + (j * uy + k * vy) / n, az + (j * uz + k * vz) / n)

      const area = uz * vx - ux * vz
      if (Math.abs(area) < 1e-10 || ay + Math.min(0, uy, vy) > highestFoot + 0.01) continue
      const leftX = ax + Math.min(0, ux, vx)
      const rightX = ax + Math.max(0, ux, vx)
      const frontZ = az + Math.min(0, uz, vz)
      const backZ = az + Math.max(0, uz, vz)
      for (const foot of feet) {
        if (
          foot.x + foot.radius < leftX ||
          foot.x - foot.radius > rightX ||
          foot.z + foot.radius < frontZ ||
          foot.z - foot.radius > backZ
        )
          continue
        const { x, y, z, cos, sin, w, d } = foot
        if (area > 0) {
          const s = ((z - az) * vx - (x - ax) * vz) / area
          const t = (uz * (x - ax) - ux * (z - az)) / area
          const height = ay + s * uy + t * vy
          if (s >= 0 && t >= 0 && s + t <= 1 && height < y + 0.001) foot.under = Math.max(foot.under, height)
        } else {
          for (const v of [a, b, c]) {
            const dx = p[v] - x,
              dz = p[v + 2] - z
            const within =
              Math.abs(cos * dx - sin * dz) < w + 0.002 && Math.abs(sin * dx + cos * dz) < d + 0.002
            if (within && p[v + 1] > y - 0.001) foot.sole = Math.min(foot.sole, p[v + 1])
          }
        }
      }
    }
  }

  if (zones.includes('cafe')) checkWarnings(exitFaces)
  for (const { x, y, z, under, sole } of feet) {
    const place = [x, y, z].map((v) => v.toFixed(2)).join(', ')
    assert(y - under < 0.003, 'floating or sunk object at ' + place)
    assert(sole - y < 0.003, 'object hovers over its contact shadow at ' + place)
  }

  function markConnected(queue) {
    while (queue.length) {
      const id = queue.pop()
      for (let i = -across; i <= across; i += across)
        for (let j = -up; j <= up; j += up)
          for (let k = -1; k <= 1; k++) {
            const next = id + i + j + k
            if (grid[next] !== 1) continue
            grid[next] = 2
            queue.push(next)
          }
    }
  }
  markConnected(attached)
  const floating = []
  for (let id = grid.indexOf(1); id !== -1; id = grid.indexOf(1, id + 1)) {
    grid[id] = 2
    markConnected([id])
    const x = left + cell * (Math.floor(id / across) - 0.5)
    const y = bottom + cell * (Math.floor((id % across) / up) - 0.5)
    const z = back + cell * ((id % up) - 0.5)
    floating.push([x, y, z].map((v) => v.toFixed(2)).join(', '))
  }
  assert.deepEqual(floating, [], 'these parts of the room touch nothing')

  let furniture = 0
  for (const [x0, z0, x1, z1, permanent] of walls) {
    const x = (x0 + x1) / 2,
      z = (z0 + z1) / 2
    if (permanent || !indoors(x, z)) continue
    furniture++
    const floor = floorHeight(x, z)
    const nearest = [Infinity, Infinity, Infinity, Infinity]
    for (let u = x0; u < x1; u += cell)
      for (let v = z0; v < z1; v += cell)
        for (let h = floor + 0.06; h < floor + 1.3; h += cell) {
          const i = Math.floor((u - left) / cell) + 1
          const j = Math.floor((h - bottom) / cell) + 1
          const k = Math.floor((v - back) / cell) + 1
          if (!grid[i * across + j * up + k]) continue
          const gaps = [u - x0, v - z0, x1 - u, z1 - v]
          for (const [side, gap] of gaps.entries()) nearest[side] = Math.min(nearest[side], gap)
          break
        }
    assert(Math.max(...nearest) < 0.08, 'invisible obstacle around ' + x.toFixed(2) + ', ' + z.toFixed(2))
  }
  assert(furniture, 'no indoor furniture colliders')
  console.log(
    zones.join(' + '),
    feet.length,
    'contacts meet their supports.',
    furniture,
    'colliders fit visible furniture',
  )
}
checkVolume(['cafe'], cafe.left, cafe.right, cafe.back, cafe.front, 3.66)
checkVolume(
  ['lobby', 'smitty'],
  smittyBounds.left,
  lobbySteps.end,
  cafe.front,
  smittyBounds.front,
  stairCeiling,
)
