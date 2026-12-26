import { bounds, cafe, floorHeight, inStairwell, stairCeiling } from './floor.js'

const scale = 50
const originX = bounds.left - 1
const originZ = bounds.back - 1
const width = (bounds.right - originX + 1) * scale
const depth = (bounds.front - originZ + 1) * scale
export const ceilingHeight = 3.66
export const minHeight = 1.32
const ceiling = Math.round(stairCeiling * 1000)

const entranceStart = cafe.front - 0.28
const cafeTopLimit = 2.15
const hallTopLimit = 2
const tileSide = 64
const tileSize = tileSide * tileSide
const columns = Math.ceil(width / tileSide)
const tileId = (x, z) => (z >> 6) * columns + (x >> 6)
const offset = (x, z) => (z & 63) * tileSide + (x & 63)

const heightBits = 13
const runUnit = 1 << heightBits

function runs(grid) {
  const out = []
  for (let i = 0; i < grid.length; ) {
    const height = grid[i]
    let end = i + 1
    while (grid[end] === height) end++
    out.push((end - i) * runUnit + height)
    i = end
  }
  return out
}

function unpack(runs) {
  const grid = new Uint16Array(tileSize)
  let start = 0
  for (const run of runs) {
    const end = start + (run >>> heightBits)
    grid.fill(run & (runUnit - 1), start, end)
    start = end
  }
  return grid
}

export function buildSupport(room, topLimit) {
  const tiles = new Map()
  function record(x, z, y, up) {
    if (x < 0 || x >= width || z < 0 || z >= depth) return
    const h = Math.round(y * 1000)
    if (up ? h <= 0 : h >= ceiling) return
    const id = tileId(x, z)
    if (!tiles.has(id))
      tiles.set(id, { tops: new Uint16Array(tileSize), roofs: new Uint16Array(tileSize).fill(ceiling) })
    const { tops, roofs } = tiles.get(id)
    const key = offset(x, z)
    if (up) tops[key] = Math.max(tops[key], h)
    else roofs[key] = Math.min(roofs[key], h)
  }
  for (const { geometry, material, userData } of room.children) {
    if (
      material.userData.noSupport ||
      material.userData.ground ||
      ['pile', 'maple'].includes(material.userData.finish)
    )
      continue
    const cafeMesh = userData.zone === 'cafe'
    // A hanging fixture can limit jumps without obstructing the floor beneath it.
    const limit = material.userData.overhead ? 0 : topLimit
    const points = geometry.attributes.position.array
    const indices = geometry.index.array
    for (let i = 0; i < indices.length; i += 3) {
      const a = 3 * indices[i],
        b = 3 * indices[i + 1],
        c = 3 * indices[i + 2]
      const ay = points[a + 1],
        by = points[b + 1],
        cy = points[c + 1]
      const ax = (points[a] - originX) * scale,
        az = (points[a + 2] - originZ) * scale
      const bx = (points[b] - originX) * scale,
        bz = (points[b + 2] - originZ) * scale
      const cx = (points[c] - originX) * scale,
        cz = (points[c + 2] - originZ) * scale
      const ux = bx - ax,
        uz = bz - az,
        vx = cx - ax,
        vz = cz - az
      const area = uz * vx - ux * vz
      if (Math.abs(area) < 1e-7) continue
      const up = area > 0
      const highestTop = limit ?? (cafeMesh && points[a + 2] < entranceStart ? cafeTopLimit : hallTopLimit)
      const high = Math.max(ay, by, cy)
      if (up ? high > highestTop || high < 0.02 : Math.min(ay, by, cy) < highestTop) continue
      record(Math.floor(ax), Math.floor(az), ay, up)
      record(Math.floor(bx), Math.floor(bz), by, up)
      record(Math.floor(cx), Math.floor(cz), cy, up)
      const right = Math.max(ax, bx, cx),
        far = Math.max(az, bz, cz)
      for (let z = Math.floor(Math.min(az, bz, cz)); z < far; z++) {
        for (let x = Math.floor(Math.min(ax, bx, cx)); x < right; x++) {
          const dx = x + 0.5 - ax,
            dz = z + 0.5 - az
          const u = (dz * vx - dx * vz) / area
          const v = (uz * dx - ux * dz) / area
          if (u >= -1e-6 && v >= -1e-6 && u + v <= 1.000001)
            record(x, z, ay + u * (by - ay) + v * (cy - ay), up)
        }
      }
    }
  }
  return Array.from(tiles, ([id, { tops, roofs }]) => {
    const startX = (id % columns) * tileSide
    const startZ = Math.floor(id / columns) * tileSide
    for (let i = 0; i < tileSize; i++) {
      if (!tops[i]) continue
      const x = originX + (startX + (i % tileSide)) / scale
      const z = originZ + (startZ + Math.floor(i / tileSide)) / scale
      if (tops[i] <= 1000 * floorHeight(x - 0.03, z + 0.04) + 20) tops[i] = 0
    }
    return [id, runs(tops), runs(roofs)]
  })
}

const footRadius = 0.082
const bodyRadius = 0.204
const headRadius = 0.165

export function terrain(support) {
  const tiles = []
  for (const [id, tops, roofs] of support) tiles[id] = { tops: unpack(tops), roofs: unpack(roofs) }
  function rise(x, z, feet) {
    const u = (x - originX) * scale,
      v = (z - originZ) * scale
    const reach = 1.4 * scale
    let highest = 0
    for (let j = Math.max(0, Math.floor(v - reach)); j < Math.min(v + reach, depth); j++) {
      const span = Math.sqrt(Math.max(0, reach * reach - (j + 0.5 - v) ** 2))
      for (let i = Math.max(0, Math.floor(u - span)); i < Math.min(u + span, width); i++)
        highest = Math.max(highest, tiles[tileId(i, j)]?.tops[offset(i, j)] ?? 0)
    }
    return highest / 1000 - feet + 0.2
  }

  function contact(x, z, feet, grounded, headY = 0) {
    const u = (x - originX) * scale,
      v = (z - originZ) * scale
    let ground = floorHeight(x, z),
      roof = inStairwell(x, z) ? ceiling : ceilingHeight * 1000,
      push = 0,
      dx = 0,
      dz = 0,
      obstacle
    const step = grounded ? 0.065 : 0
    const clearance = Math.max(feet + minHeight, headY) - 1e-7
    for (let j = Math.floor(v - bodyRadius * scale); j < v + bodyRadius * scale; j++) {
      const b = (v - Math.max(j, Math.min(v, j + 1))) / scale
      for (let i = Math.floor(u - bodyRadius * scale); i < u + bodyRadius * scale; i++) {
        const tile = tiles[tileId(i, j)]
        if (!tile) continue
        const { tops, roofs } = tile
        const id = offset(i, j)
        const a = (u - Math.max(i, Math.min(u, i + 1))) / scale
        const dist = a * a + b * b
        if (dist >= bodyRadius * bodyRadius) continue
        const over = dist < headRadius * headRadius - 1e-10
        const low = over && roofs[id] / 1000 < clearance
        if (over && !low) roof = Math.min(roof, roofs[id])
        if (!low && !tops[id]) continue
        const height = tops[id] / 1000
        const atWall =
          x >= cafe.left &&
          x <= cafe.right &&
          z >= cafe.back &&
          z < entranceStart &&
          (x - a < -5.79 || x - a > 10.67 || z - b < -10.58 || z - b > 10.58)
        const sole = atWall ? bodyRadius : footRadius
        if (!low && height <= feet + step) {
          if (dist < sole * sole) ground = Math.max(ground, height)
          continue
        }
        const radius = low
          ? headRadius
          : sole + (bodyRadius - sole) * Math.max(0, Math.min(1, (height - feet - 0.8) / 0.4))
        if (dist >= radius * radius - 1e-10) continue
        if (dist === 0) return null
        const distance = Math.sqrt(dist)
        if (radius - distance > push) {
          const x0 = originX + i / scale,
            z0 = originZ + j / scale
          obstacle = [x0, z0, x0 + 1 / scale, z0 + 1 / scale, radius]
          push = radius - distance
          dx = (a * push) / distance
          dz = (b * push) / distance
        }
      }
    }
    return { ground, roof: roof / 1000, dx, dz, obstacle }
  }
  return { rise, contact }
}
