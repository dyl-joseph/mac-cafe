import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { canvas, mat, roomMesh } from './kit.js'
import { font } from './font.js'

// A yellow sign across the only way out of the café, for while the rest of the
// building is closed. It joins the room when the scene loads, so opening up again
// needs no new lighting bake.
const sign = { x: 9.15, z: 10.56, width: 1.34, height: 0.8, y: 1.17 }
const post = { x: 0.5, height: 1.62, size: 0.036, foot: 0.42 }
const half = sign.width / 2 + 0.02

export const closureWall = [sign.x - half, sign.z - post.foot / 2, sign.x + half, 11.2, true]

function notice() {
  return canvas(1340, 800, (c, w, h) => {
    c.fillStyle = '#ffc60a'
    c.fillRect(0, 0, w, h)
    c.strokeStyle = c.fillStyle = '#191714'
    c.lineWidth = 16
    c.strokeRect(36, 36, w - 72, h - 72)
    c.textAlign = 'center'
    c.font = font(184, '700')
    c.fillText('in the works!', w / 2, 362)
    c.font = font(142, '600')
    c.fillText('come back later', w / 2, 596)
  })
}

// Light bounced around the café, which the bake stores for every other surface.
function lit(geometry) {
  const { count } = geometry.attributes.position
  geometry.setAttribute('indirect', new T.BufferAttribute(new Float32Array(3 * count).fill(0.255), 3))
  return geometry
}

const block = (w, h, d, x, y, z) => new T.BoxGeometry(w, h, d).translate(sign.x + x, y, sign.z + z)

export function closeHall({ room, patches }) {
  const { width, height, y } = sign
  const stand = [block(width, height, 0.02, 0, y, 0)]
  for (const side of [-post.x, post.x]) {
    stand.push(block(post.size, post.height, post.size, side, post.height / 2, 0.028))
    stand.push(block(post.size, 0.03, post.foot, side, 0.015, 0))
    patches.push([sign.x + side, 0, sign.z, 1, 0, post.size / 2, post.foot / 2, 0.004])
  }
  const face = new T.PlaneGeometry(width - 0.012, height - 0.012)
    .rotateY(Math.PI)
    .translate(sign.x, y, sign.z - 0.0105)
  for (const [geometry, material] of [
    [mergeGeometries(stand), mat(0x24221f, 0.5)],
    [face, mat(0xffffff, 0.6, 0, { map: notice() })],
  ]) {
    const part = roomMesh(lit(geometry), material)
    part.userData.zone = 'cafe'
    room.add(part)
  }
}
