import { cafe, smittyBounds, gameWall, mailBay, entrance } from './floor.js'

function indoor(eye, size, min, max) {
  return { eye, size, walls: { min, max } }
}

function outdoor(eye) {
  return { eye, size: 128, walls: null }
}

export const probes = {
  cafe: indoor([0, 1.5, 0], 256, [cafe.left, 0, cafe.back], [cafe.right, 3.66, cafe.front]),
  lobby: indoor([9.15, 1.54, 23.7], 128, [7.5, 0, 11], [16, 2.98, 34.5]),
  smitty: indoor(
    [2.6, 1.6, 30.5],
    128,
    [smittyBounds.left, 0, gameWall],
    [smittyBounds.right, 2.98, smittyBounds.front],
  ),
  mail: indoor(
    [5.37, 1.41, 15.23],
    128,
    [mailBay.left, 0, mailBay.back],
    [mailBay.right, 2.98, mailBay.front],
  ),
  foyer: indoor([8.23, 2.219, 28.51], 128, [smittyBounds.right, 0, 24.76], [10.8, 2.98, entrance.z]),
  cabinet: indoor([8.52, 1.34, 17.37], 128, [7.5, 0, 16.75], [10.8, 2.98, 20.7]),
  counter: indoor([11.13, 1.25, 22.34], 128, [10.7, 0, 18.4], [15.9, 2.98, 22.82]),
  front: outdoor([9.15, 1.8, 40]),
  park: outdoor([-10, 1.8, -17]),
}
