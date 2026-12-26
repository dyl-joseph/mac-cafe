import * as T from 'three'
import { mat, mesh, tex } from './kit.js'

export const axis = 9.15
export const front = 34.85
const stoneMap = tex('outside/facade-stone.webp')
const grain = tex('outside/facade-stone.webp', 1, 1, false)
export const limestone = mat(0xfff8ee, 0.74, 0, { map: stoneMap, bumpMap: grain, bumpScale: 0.00075 })
export const aged = mat(0xbbb6ac, 0.83, 0, { map: stoneMap, bumpMap: grain, bumpScale: 0.0012 })
export const enamel = mat(0xf4eee1, 0.44, 0, { bumpMap: grain, bumpScale: 0.00024 })
export const verdigris = mat(0x2b5849, 0.42, 0.36)
export const iron = mat(0x24262b, 0.48, 0.41)

export function trim(p, m, x, y, z, w, h, d, lightSpacing = 0.37) {
  const g = new T.BoxGeometry(
    w,
    h,
    d,
    Math.max(2, Math.ceil(w / lightSpacing)),
    Math.ceil(h / lightSpacing),
    Math.ceil(d / lightSpacing),
  )
  if (m.bumpMap === grain) {
    const { position, normal, uv } = g.attributes
    for (let i = 0; i < uv.count; i++) {
      const u = normal.getX(i) ? position.getZ(i) + z : position.getX(i) + x
      const v = normal.getY(i) ? position.getZ(i) + z : position.getY(i) + y
      uv.setXY(i, u * 0.73 + z * 0.57, v * 0.73 + x * 0.19)
    }
  }
  return mesh(p, g, m, x, y, z)
}
