export const aisleX = 6.1
export const tread = { front: 5.5, end: 6.36, height: 0.135 }
export const stage = { front: 5.82, end: 6.04, height: 0.27 }

export function floorHeight(x, z) {
  if (z >= stage.front && x <= stage.end) return stage.height
  if (z >= tread.front && x <= tread.end) return tread.height
  return 0
}

export function isCarpet(x, z) {
  return x < aisleX && z < tread.front
}
