import * as T from 'three'
import { compactPath } from './textureSizes.js'
import { sceneImage } from './images.js'
import { sceneFile } from './sceneFile.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

if (window.macAssets) T.DefaultLoadingManager.setURLModifier((url) => window.macAssets?.[url] || url)

const query = new URLSearchParams(location.search)
export const full = window.macAssets ? '/gi.bin' in window.macAssets : query.has('full') || query.has('probe')
const loader = new T.TextureLoader()
const files = new Map(),
  materials = new Map()

const images = new Map()
export function fileImage(name) {
  if (!images.has(name)) {
    const path = '/' + compactPath(name)
    const open = async () => {
      if (import.meta.env.MODE === 'vercel') return sceneFile(path)
      const response = await fetch(window.macAssets?.[path] || path)
      if (!response.ok) throw Error('Unable to load scene texture ' + name)
      return response.blob()
    }
    images.set(name, sceneImage(open))
  }
  return images.get(name)
}

// Exported models need image elements to read pixels from. The packed room only
// draws its images, so it decodes them off the main thread. The returned set
// collects the ones that every room needs.
let shared = null
export function decodeOffThread() {
  return (shared = new Set())
}

function fileView(name) {
  if (shared) {
    const image = fileImage(name)
    shared.add(image)
    return image.view()
  }
  if (!files.has(name)) files.set(name, loader.load('/' + (full ? name : compactPath(name))))
  return files.get(name).clone()
}

export function fileTexture(name, colorSpace = T.SRGBColorSpace) {
  const view = fileView(name)
  view.name = name
  view.colorSpace = colorSpace
  if (colorSpace === T.NoColorSpace) {
    if (['paint.jpg', 'oak.jpg', 'post-base.webp', 'carpet.jpg', 'transmission.png'].includes(name))
      view.format = T.RedFormat
    if (name.endsWith('-surface.webp') || name === 'varnish.jpg' || name === 'floor-r.jpg')
      view.format = T.RGFormat
  }
  return view
}

export function tex(name, rx = 1, ry = 1, color = true) {
  const t = fileTexture(name, color ? T.SRGBColorSpace : T.NoColorSpace)
  t.wrapS = t.wrapT = T.RepeatWrapping
  t.repeat.set(rx, ry)
  t.anisotropy = 8
  return t
}
export function mat(color, roughness = 0.63, metalness = 0, extra = {}) {
  return new T.MeshStandardMaterial({ color, roughness, metalness, ...extra })
}
export const windowGlass = mat(0xc8def0, 0.15, 0.32, {
  transparent: true,
  opacity: 0.135,
  depthWrite: false,
  userData: { finish: 'window' },
})

export function roomMesh(geometry, material) {
  const bump = material.bumpMap
  if (bump?.colorSpace === T.NoColorSpace && bump.format === T.RGBAFormat && !bump.isDataTexture)
    bump.format = T.RedFormat
  const part = new T.Mesh(geometry, material)
  part.castShadow = part.receiveShadow = !material.transparent || material.userData.finish === 'shade'
  return part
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
export function geometry(xyz, uv, indices) {
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(indices)
  g.computeVertexNormals()
  return g
}
export function revolve(points, segments, start, length) {
  const profile = points.map(([r, y]) => new T.Vector2(r, y))
  return new T.LatheGeometry(profile, segments, start, length)
}
export function easedBox(w, h, d, r, step = 0.095) {
  const size = [w, h, d]
  const steps = size.map((side) => Math.ceil(side / step) + 2)
  const g = new T.BoxGeometry(...size, ...steps)
  const { position, normal, uv } = g.attributes
  const corner = new T.Vector3(),
    point = new T.Vector3()
  for (let i = 0; i < position.count; i++) {
    point.fromBufferAttribute(position, i)
    for (let a = 0; a < 3; a++) {
      const n = steps[a]
      const k = Math.round((point.getComponent(a) / size[a] + 0.5) * n)
      corner.setComponent(a, k === 0 ? -1 : k === n ? 1 : 0)
      point.setComponent(a, (T.MathUtils.clamp((k - 1) / (n - 2), 0, 1) - 0.5) * (size[a] - 2 * r))
    }
    corner.normalize()
    point.addScaledVector(corner, r)
    const nx = normal.getX(i),
      ny = normal.getY(i)
    const u = nx ? (-nx * point.z) / d : ((normal.getZ(i) || 1) * point.x) / w
    const v = ny ? (-ny * point.z) / d : point.y / h
    uv.setXY(i, 0.5 + u, 0.5 + v)
    position.setXYZ(i, point.x, point.y, point.z)
    normal.setXYZ(i, corner.x, corner.y, corner.z)
  }
  return g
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
export function randomStream(seed) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
}
export function parkMiller(seed) {
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647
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
