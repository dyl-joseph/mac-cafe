import * as T from 'three'

const near = 0.01
const corners = Array.from({ length: 8 }, () => new T.Vector4())
const cut = new T.Vector4()

// Bounds of a box on screen, cut to the part of the screen it can be seen through.
function clip({ min, max }, projection, within) {
  let left = Infinity,
    right = -Infinity,
    bottom = Infinity,
    top = -Infinity
  function cover({ x, y, w }) {
    left = Math.min(left, x / w)
    right = Math.max(right, x / w)
    bottom = Math.min(bottom, y / w)
    top = Math.max(top, y / w)
  }
  for (const [i, corner] of corners.entries()) {
    corner.set(i & 1 ? max.x : min.x, i & 2 ? max.y : min.y, i & 4 ? max.z : min.z, 1)
    corner.applyMatrix4(projection)
    if (corner.w >= near) cover(corner)
  }
  // Edges that pass behind the eye end where they cross the near plane.
  for (const [i, a] of corners.entries())
    for (const bit of [1, 2, 4]) {
      const b = corners[i | bit]
      if (a.w >= near !== b.w >= near) cover(cut.lerpVectors(a, b, (near - a.w) / (b.w - a.w)))
    }
  left = Math.max(left, within.left)
  right = Math.min(right, within.right)
  bottom = Math.max(bottom, within.bottom)
  top = Math.min(top, within.top)
  return left < right && bottom < top ? { left, right, bottom, top } : null
}

const union = (a, b) => ({
  left: Math.min(a.left, b.left),
  right: Math.max(a.right, b.right),
  bottom: Math.min(a.bottom, b.bottom),
  top: Math.max(a.top, b.top),
})

// Follows sight lines from one room to the next. Each opening narrows what is
// visible beyond it, so a door behind a wall no longer reveals the next room.
// Where a room also owns the wall around its door, box covers the wall and gap
// covers the part that can be seen through.
export function sightlines(openings) {
  const projection = new T.Matrix4()
  return {
    aim(camera) {
      projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    },
    clip: (box, area) => clip(box, projection, area),
    // Maps each visible room to its area on screen, given the areas already in view.
    trace(starts) {
      const areas = new Map()
      const path = []
      function enter(zone, area, gap) {
        areas.set(zone, areas.has(zone) ? union(areas.get(zone), area) : area)
        if (gap) area = clip(gap, projection, area)
        if (!area) return
        path.push(zone)
        for (const { zones, box, gap } of openings) {
          if (!zones.includes(zone)) continue
          const next = zones[0] === zone ? zones[1] : zones[0]
          if (path.includes(next)) continue
          const beyond = clip(box, projection, area)
          if (beyond) enter(next, beyond, gap)
        }
        path.pop()
      }
      for (const [zone, area] of starts) enter(zone, area)
      return areas
    },
  }
}
