import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { floorHeight, locationName, maxStepDown } from '../src/floor.js'
import { terrain } from '../src/support.js'
import { travel, spawn } from '../src/walk.js'

const file = readFileSync(new URL('../public/room.bin', import.meta.url))
const { walls, support } = JSON.parse(file.toString('utf8', 4, 4 + file.readUInt32LE(0)))
const field = terrain(support)
const underMirror = field.contact(7.79, 28.77, 0, true, 1.72)
assert(
  underMirror && !underMirror.obstacle && underMirror.roof > 1.72 && underMirror.roof < 2.14,
  'The lower foyer mirror must leave the floor clear but limit jumps underneath it',
)

function walkPath(name, points) {
  const [x, z] = points[0]
  const state = { x, z, feet: floorHeight(x, z), vy: null }
  for (const [tx, tz] of points.slice(1)) {
    const steps = Math.ceil(Math.hypot(tx - state.x, tz - state.z) / 0.025)
    const dx = (tx - state.x) / steps,
      dz = (tz - state.z) / steps
    for (let i = 0; i < steps; i++) {
      const before = floorHeight(state.x, state.z)
      const hit = travel(state, walls, dx, dz, field, state.feet + 1.72)
      assert(hit && hit.roof - hit.ground >= 1.72, name + ' clearance at ' + [state.x, state.z])
      const change = floorHeight(state.x, state.z) - before
      assert(Math.abs(change) < maxStepDown, name + ' skipped a step')
      assert(
        Math.abs(hit.ground - state.feet - change) <= 0.065,
        name + ' unexpected step at ' + [state.x, state.z],
      )
      assert(locationName(state.x, state.z), name + ' missing location at ' + [state.x, state.z])
      state.feet = hit.ground
    }
    assert(
      Math.hypot(tx - state.x, tz - state.z) < 0.05,
      name + ' blocked at ' + [state.x, state.z] + ' en route to ' + [tx, tz],
    )
  }
}
const foyer = [
  [9.15, 24.6],
  [9.15, 30.75],
]
const landingPath = [
  [1.63, 23.73],
  [4.94, 23.73],
  [9.15, 23.73],
  [11.24, 23.73],
  [17.01, 23.73],
  [20.37, 23.73],
]
const games = [...foyer, [5.9, 30.75], [4.42, 30.75], [4.42, 28.4]]
const garden = [
  [9.15, 15.04],
  [6, 14.72],
  [3.45, 14.72],
]
const fieldPath = [
  [-10, 15.9],
  [-10, -19],
  [-10, -32],
  [6, -32],
]
const front = [...foyer, [9.15, 31.6], [8.66, 33.5], [8.66, 34.16]]
for (const [name, points] of [
  [
    'Starting view to café doors',
    [
      [spawn[0], spawn[2]],
      [0.35, 1.58],
      [6.99, 1.58],
      [6.99, 6.95],
      [9.15, 6.95],
      [9.15, 8],
    ],
  ],
  [
    'Café to lobby',
    [
      [9.15, 8],
      [9.15, 12.5],
      [9.15, 15.9],
      [9.15, 24.6],
    ],
  ],
  [
    'Front desk',
    [
      [9.15, 17.43],
      [10.2, 19.38],
      [10.19, 22.73],
      [10.58, 23.49],
      [13.33, 23.45],
    ],
  ],
  [
    'Cross hall',
    [
      [4.67, 24.12],
      [16.74, 24.12],
    ],
  ],
  [
    'Trophy case',
    [
      [9.15, 17.12],
      [8.83, 18.22],
      [8.73, 21.9],
    ],
  ],
  ['Ramp and east landing', landingPath],
  [
    'Main stair door approach',
    [
      [9.15, 17.36],
      [10.4, 17.36],
    ],
  ],
  [
    'Smitty foyer wall',
    [
      [7.79, 25.14],
      [7.79, 29.65],
    ],
  ],
  [
    'Restroom doors and information display',
    [
      [8.27, 18.6],
      [8.27, 20.27],
      [8.27, 21.78],
    ],
  ],
  ['Smitty seats', [...foyer, [5.9, 30.75], [2.44, 30.75], [2.44, 33.24], [0.06, 33.24], [0.06, 29.53]]],
  ['Cue rack', [...games, [0.98, 28.4], [0.98, 27.08]]],
  ['Pool table aisle', [...foyer, [5.9, 30.75], [2.44, 30.75], [2.44, 29.57], [0.06, 29.57]]],
  ['Piano', [...games, [-1.54, 28.4], [-2.1, 29.35]]],
  ['Vending machines', [...games, [0, 28.4], [0, 33.46], [-2.37, 33.46], [-2.37, 30.17]]],
  ['Vestibule', front],
  [
    'Front sidewalk',
    [
      [30, 39.51],
      [8.66, 39.51],
      [-27.44, 39.51],
    ],
  ],
  [
    'Mailboxes',
    [
      [9.15, 15.04],
      [6.13, 15.05],
      [5.64, 14.38],
      [4.22, 14.38],
    ],
  ],
  [
    'Drinking fountains',
    [
      [6.21, 15.02],
      [5.52, 15.74],
    ],
  ],
  ['Garden door', garden],
  [
    'Window bench',
    [
      [-10, 15.9],
      [-10, 9.15],
      [-7.93, 9.15],
    ],
  ],
  ['Mac Park', fieldPath],
  [
    'West picnic table',
    [
      [-10, -32],
      [-15, -45.58],
      [-19.17, -45.58],
    ],
  ],
  [
    'East picnic table',
    [
      [6, -32],
      [17.5, -43.91],
    ],
  ],
  [
    'Around the parked van',
    [
      [23.6, -17],
      [29, -17],
      [33.19, -16.13],
      [33.19, -11.48],
      [26.63, -11.48],
      [26.63, -15.6],
      [23.6, -17],
    ],
  ],
  [
    'Service lane',
    [
      [-10, -17],
      [20.6, -17],
      [23.6, -17],
      [23.6, -10.57],
      [23.6, -11.4],
      [30.3, -11.4],
      [30.3, -10.57],
    ],
  ],
]) {
  walkPath(name, points)
  walkPath(name + ' return', points.toReversed())
  console.log(name, 'passed in both directions')
}

for (const [name, x, z, dx, dz, jump = 1.2, limit = 0.68] of [
  ['West end of front wall', -26.5, 35, 0, -0.025],
  ['West street door from vestibule', 8.66, 34, 0, 0.025],
  ['East street door from vestibule', 9.61, 34, 0, 0.025],
  ['Garden door from mail alcove', 3.59, 14.72, -0.025, 0],
  ['Closed front door', 9.61, 35.2, 0, -0.025],
  ['Rear wall', -12, 17.4, 0, 0.025],
  ['Closed main stair door', 10.21, 17.36, 0.025, 0],
  ['Upper landing door', 11.4, 15.93, -0.025, 0],
  ['Left restroom door', 8.02, 21.78, -0.025, 0],
  ['Right restroom door', 8.02, 18.6, -0.025, 0],
  ['Foyer wall', 8.02, 25.86, -0.025, 0],
  ['Information display', 8.23, 20.27, -0.025, 0],
  ['West landing door', 1.55, 23.73, -0.025, 0, 0.5, 0.24],
  ['East landing door', 20.45, 23.73, 0.025, 0, 0.5, 0.24],
  ['Closed double doors', 15.35, 24.22, 0, 0.025],
  ['Van side', 29.55, -15.09, 0, 0.025],
  ['Van nose', 26.67, -13.58, 0.025, 0],
  ['Utility enclosure', 31.48, -10.45, 0, 0.025],
  ['Staff door', 10.29, 12.05, 0.025, 0],
  ['Café emergency door', -5.46, -9.15, -0.025, 0],
]) {
  for (const feet of [0, jump]) {
    function distance(direction) {
      const s = { x, z, feet: feet + floorHeight(x, z), vy: feet ? 1 : null }
      for (let i = 0; i < 75; i++) travel(s, walls, dx * direction, dz * direction, field, s.feet + 1.72)
      return Math.hypot(s.x - x, s.z - z)
    }
    assert(distance(-1) > limit, `Cannot move away from ${name} at +${feet} m`)
    assert(distance(1) < limit, `${name} must stop the player at +${feet} m`)
  }
}
console.log('Closed doors, the van and outer walls stop walking and jumping')
