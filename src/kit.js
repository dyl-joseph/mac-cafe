import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
if (window.macAssets) T.DefaultLoadingManager.setURLModifier((url) => window.macAssets[url] || url)
const files = new Map(),
  materials = new Map()
export function tex(name, rx = 1, ry = 1, color = true) {
  const key = [name, rx, ry, color].join(':')
  if (files.has(key)) return files.get(key)
  const t = new T.TextureLoader().load('/' + name)
  if (color) t.colorSpace = T.SRGBColorSpace
  t.wrapS = t.wrapT = T.RepeatWrapping
  t.repeat.set(rx, ry)
  t.anisotropy = 8
  files.set(key, t)
  return t
}
export function mat(color, roughness = 0.63, metalness = 0, extra = {}) {
  return new T.MeshStandardMaterial({ color, roughness, metalness, ...extra })
}
export function wood(color = 0xf6b77a, rx = 1, ry = 1) {
  const key = [color, rx, ry].join(':')
  if (!materials.has(key))
    materials.set(
      key,
      mat(color, 0.41, 0, {
        map: tex('oak.jpg', rx, ry),
        bumpMap: tex('oak.jpg', rx, ry, false),
        bumpScale: 0.00048,
      }),
    )
  return materials.get(key)
}
export function mesh(p, g, m, x, y, z) {
  const a = new T.Mesh(g, m)
  p.add(a)
  a.position.set(x, y, z)
  return a
}
export function box(p, m, x, y, z, w, h, d, r = 0) {
  return mesh(p, r ? new RoundedBoxGeometry(w, h, d, 2, r) : new T.BoxGeometry(w, h, d), m, x, y, z)
}
export function cylinder(p, m, x, y, z, r, h, n = 16) {
  return mesh(p, new T.CylinderGeometry(r, r, h, n), m, x, y, z)
}
export function group(p, x, y, z, yaw = 0) {
  const a = new T.Group()
  p.add(a)
  a.position.set(x, y, z)
  a.rotation.y = yaw
  return a
}
export function plane(p, m, x, y, z, w, h, ry = 0, rx = 0, step = 0.1) {
  const a = mesh(p, new T.PlaneGeometry(w, h, Math.ceil(w / step), Math.ceil(h / step)), m, x, y, z)
  a.rotation.set(rx, ry, 0, 'YXZ')
  return a
}
export function canvas(w, h, draw) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  draw(c.getContext('2d'), w, h)
  const t = new T.CanvasTexture(c)
  t.anisotropy = 4
  t.colorSpace = T.SRGBColorSpace
  return t
}
