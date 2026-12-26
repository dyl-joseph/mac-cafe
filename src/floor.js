export const aisleX = 6.1
export const mailBay = {
  left: 3.1,
  right: 7.5,
  back: 13.45,
  front: 16.53,
  door: 14.72,
  radius: 0.575,
  shelfEnd: 5.48,
  shelfWall: 16.896,
}
export const entrance = { x: 9.15, z: 32.05, halfWidth: 0.962, hinge: 0.076 }
export const gardenHinge = { x: mailBay.left - 0.178, z: mailBay.door - 0.531 }
export const kiosk = { wall: 7.5, back: 19.695, front: 20.895, recess: 0.55, soffit: 2.36 }
export const screen = {
  x: kiosk.wall - 0.08,
  y: 0.965,
  z: (kiosk.front + kiosk.back) / 2,
  width: 0.712,
  height: 1.768,
}
export const stairwell = {
  left: 10.8,
  right: 15.86,
  back: 15.14,
  front: 18.28,
  doorway: 17.36,
  width: 1.14,
  first: 11.92,
  count: 10,
  tread: 0.267,
  rise: 0.159,
}
export const stairTurn = stairwell.first + stairwell.count * stairwell.tread
export const stairMid = (stairwell.back + stairwell.front) / 2
export const storey = 2 * stairwell.rise * stairwell.count
export const stairCeiling = storey + 2.98

export function inStairwell(x, z) {
  return x > stairwell.left && x <= stairwell.right && z >= stairwell.back && z <= stairwell.front
}
export const tread = { front: 5.5, end: 6.36, height: 0.135 }
export const stage = { front: 5.82, end: 6.04, height: 0.27 }
export const bounds = { left: -28, right: 34, back: -51, front: 47 }
export const cafe = { left: -6.1, right: 10.98, back: -10.98, front: 10.98 }

export const smittyBounds = { left: -3.75, right: 7.5, back: 26.4, front: 34.5 }
export const smittyPartition = 0.12
export const gameWall = smittyBounds.back + smittyPartition

const passage = { back: 22.7, front: 24.76 }
export const lobbySteps = {
  ...passage,
  start: 17.06,
  end: 21,
  tread: 0.305,
  rise: 0.148,
  count: 3,
}
export const ramp = { ...passage, low: 7.5, high: 2.38, end: 1 }
export const landingHeight = lobbySteps.rise * lobbySteps.count
export const maxStepDown = Math.max(tread.height, lobbySteps.rise, stairwell.rise) + 0.005

function inSmitty(x, z) {
  const { left, right, back, front } = smittyBounds
  return x >= left && x < right && z >= back && z < front
}

function distanceUpStairs(x, z) {
  const { start, end, back, front } = lobbySteps
  return z >= back && z <= front && x >= start && x <= end ? x - start : -1
}

function onRamp(x, z) {
  return x <= ramp.low && x >= ramp.end && z >= ramp.back && z <= ramp.front
}

export function floorHeight(x, z) {
  if (inStairwell(x, z)) {
    const { count, first, rise, tread } = stairwell
    if (x >= stairTurn) return storey / 2
    const step = Math.max(0, Math.floor((x - first) / tread) + 1)
    return rise * (z > stairMid ? step : 2 * count - Math.max(0, step - 1))
  }
  if (onRamp(x, z)) return landingHeight * Math.min(1, (ramp.low - x) / (ramp.low - ramp.high))
  const distance = distanceUpStairs(x, z)
  if (distance >= 0)
    return Math.min(lobbySteps.count, 1 + Math.floor(distance / lobbySteps.tread)) * lobbySteps.rise
  if (z > cafe.front || x < cafe.left) return 0
  if (z >= stage.front && x <= stage.end) return stage.height
  if (z >= tread.front && x <= tread.end) return tread.height
  return 0
}

export function isCarpet(x, z) {
  if (inSmitty(x, z)) return true
  if (onRamp(x, z)) return x <= ramp.high
  if (distanceUpStairs(x, z) >= lobbySteps.count * lobbySteps.tread) return true
  return x >= cafe.left && x < aisleX && z >= cafe.back && z < tread.front
}

export const lobbyBays = [
  [7.5, 10.8, 10.98, 22.7],
  [mailBay.left, mailBay.right, mailBay.back, mailBay.front],
  [mailBay.left, mailBay.shelfEnd, mailBay.front, mailBay.shelfWall],
  [mailBay.left - 0.25, mailBay.left, mailBay.door - mailBay.radius, mailBay.door + mailBay.radius],
  [kiosk.wall - kiosk.recess, kiosk.wall, kiosk.back, kiosk.front],
  [10.8, 15.9, 18.4, 22.7],
  [ramp.end, lobbySteps.end, passage.back, passage.front],
  [smittyBounds.right, 10.8, passage.front, smittyBounds.front],
]

export function zoneAt(x, z) {
  if (z >= smittyBounds.front) return 'front'
  if (z <= -11.24 || (x >= 14.28 && z < -9.82)) return 'park'
  if (z <= 17.94 && (x < cafe.left || (x < mailBay.left - 0.25 && z >= 11.24))) return 'park'
  if (x >= cafe.left && x <= cafe.right && z >= cafe.back && z <= cafe.front) return 'cafe'
  if (inSmitty(x, z)) return 'smitty'
  if (inStairwell(x, z)) return 'lobby'
  for (const [left, right, back, front] of lobbyBays) {
    if (x >= left && x <= right && z >= back && z <= front) return 'lobby'
  }
}

export function locationName(x, z) {
  switch (zoneAt(x, z)) {
    case 'front':
      return 'Front Entrance'
    case 'park':
      return z <= -11.24 || x > cafe.right ? 'Mac Park' : 'Courtyard'
    case 'smitty':
      return 'Smitty'
    case 'cafe':
      return 'Mac Café'
    case 'lobby':
      if (z >= entrance.z) return 'Vestibule'
      if (z >= smittyBounds.back) return 'Foyer'
      if (inStairwell(x, z)) return 'Main Stairs'
      return x < mailBay.right && z <= mailBay.shelfWall ? 'Mail Alcove' : 'Lobby'
  }
}
