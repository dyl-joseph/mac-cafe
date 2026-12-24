import * as T from 'three'
import { box, cylinder, easedBox, group, mat, mesh, plane, tex } from '../kit.js'
import { dormFixtures } from '../ceiling.js'
import { footprint } from '../contact.js'
import { eased, pairs, right as turn, slab, turn as lathe } from './forms.js'
import { cove, dark, duplex, hinge, pull, rubber, steel, trim, wallPlate } from './hardware.js'
import { plaster } from './surfaces.js'
import { inch, plan } from './plan.js'

function blinds(p, w, h) {
  const rail = h - 0.016
  eased(p, trim, 0, h + 0.01, 0.003, w + 0.107, 0.058, 0.066, 0.004)
  eased(p, trim, 0, h + 0.024, 0.038, w + 0.115, 0.037, 0.008, 0.002)
  const metal = mat(0xe1d6c5, 0.55, 0.09, { side: T.DoubleSide })
  const count = Math.floor((rail - 0.04) / 0.023)
  const profile = new T.PlaneGeometry(w - 0.02, 0.027, 12, 5)
  const pos = profile.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const u = pos.getX(i),
      v = pos.getY(i)
    pos.setXYZ(i, u, 0.0011 * (1 - (v / 0.0135) ** 2) - 0.0008 * Math.cos(5 * u), -v)
  }
  profile.computeVertexNormals()
  for (let i = 0; i < count; i++) {
    const slat = mesh(p, profile, metal, 0, rail - ((i + 0.5) * (rail - 0.04)) / count, -0.016)
    slat.rotation.x = 0.359 + 0.008 * Math.cos(1.7 * i)
  }
  eased(p, trim, 0, 0.034, -0.016, w - 0.018, 0.015, 0.03, 0.004)
  for (const side of [-1, 1]) {
    const x = side * (w / 2 - 0.145)
    for (const z of [-0.03, -0.002]) cylinder(p, trim, x, (rail + 0.03) / 2, z, 0.0012, rail - 0.026, 6)
    for (let i = 0; i < count; i++)
      box(
        p,
        trim,
        x,
        rail - ((i + 0.5) * (rail - 0.04)) / count - 0.0009,
        -0.016,
        0.002,
        0.001,
        0.03,
      ).rotation.x = 0.359
  }
  const wand = group(p, w / 2 - 0.061, rail, 0.013)
  wand.rotation.z = 0.018
  cylinder(wand, steel, 0, -0.43, 0, 0.0037, 0.846, 10)
  cylinder(wand, trim, 0, -0.014, 0, 0.0065, 0.032)
  lathe(
    wand,
    trim,
    0,
    -0.84,
    0,
    pairs([0, -0.077, 0.007, -0.077, 0.008, -0.072, 0.006, -0.019, 0.008, 0, 0, 0]),
    12,
  )
}

function windowWall(p) {
  const { width, height, window: w, reveal, sill, head } = plan
  const wall = plaster()
  const edge = (width - w) / 2
  for (const x of [edge / 2, width - edge / 2])
    slab(p, wall, x, height / 2, -reveal / 2, edge, height, reveal)
  const frame = group(p, width / 2, sill, 0)
  frame.name = 'Window and blinds'
  const h = head - sill
  slab(frame, wall, 0, -sill / 2, -reveal / 2, w, sill, reveal).name = 'Window base'
  slab(frame, wall, 0, h + (height - head) / 2, -reveal / 2, w, height - head, reveal)
  eased(frame, trim, 0, 0.011, -0.047, w + 0.126, 0.024, 0.213, 0.006)
  eased(frame, trim, 0, -0.023, 0.009, w + 0.067, 0.043, 0.016, 0.003)
  eased(frame, trim, 0, -0.009, 0.021, w + 0.081, 0.012, 0.011, 0.003)
  const gasket = mat(0x867e72, 0.6)
  for (const s of [-1, 1]) {
    eased(frame, trim, s * (w / 2 + 0.022), h / 2, 0.008, 0.05, h, 0.021, 0.003)
    eased(frame, trim, s * (w / 2 + 0.038), h / 2, 0.02, 0.014, h, 0.01, 0.002)
    eased(frame, trim, s * (w / 2 - 0.025), h / 2, -0.1, 0.05, h, 0.076, 0.004)
    eased(frame, trim, s * (w / 2 - 0.042), h / 2, -0.063, 0.022, h, 0.012, 0.002)
    box(frame, gasket, s * (w / 2 - 0.052), h / 2, -0.102, 0.008, h, 0.016)
  }
  for (const y of [0.049, h / 2, h - 0.033]) eased(frame, trim, 0, y, -0.1, w - 0.102, 0.051, 0.069, 0.003)
  for (const y of [0.076, h / 2 - 0.027, h / 2 + 0.027, h - 0.06])
    box(frame, gasket, 0, y, -0.102, w - 0.105, 0.005, 0.016)
  eased(frame, trim, 0, h / 2, -0.079, 0.029, h, 0.036, 0.003)
  for (const s of [-1, 1]) {
    const latch = group(frame, s * w * 0.231, h / 2, -0.057)
    eased(latch, steel, 0, 0, -0.004, 0.069, 0.026, 0.012, 0.003)
    cylinder(latch, steel, 0, 0, 0.004, 0.009, 0.016).rotation.x = turn
    eased(latch, steel, s * 0.018, 0, 0.013, 0.048, 0.011, 0.007, 0.003).rotation.z = 0.19 * s
  }
  const pane = mat(0xc3d6dc, 0.18, 0.15, { transparent: true, opacity: 0.081, depthWrite: false })
  plane(frame, pane, 0, h / 2, -0.114, w, h).name = 'Window glass'
  blinds(frame, w, h)
  duplex(p, width / 2, 0.38, 0, 0)
}

function wardrobes(p) {
  const { closet, drawers, height, cabinetDepth: d } = plan
  const paint = mat(0xd7bdae, 0.43, 0, {
    bumpMap: tex('paint.jpg', 0.73, 1.4, false),
    bumpScale: 0.00024,
    userData: { finish: 'veneer' },
  })
  const frame = mat(0xa38b7b, 0.54)
  const w = 2 * closet + drawers
  const split = 72 * inch
  const soffit = 12 * inch
  const kick = 0.094
  const panel = (parent, x, y, width, h) => {
    const g = easedBox(width, h, 0.03, 0.0021, 0.049)
    return mesh(parent, g, paint, x, y, -0.015)
  }
  slab(p, dark, 0, height / 2, -d + 0.012, w, height, 0.024)
  slab(p, plaster(), 0, height - soffit / 2, -d / 2 + 0.036, w, soffit, d + 0.072)
  eased(p, trim, 0, height - soffit + 0.014, 0.074, w, 0.028, 0.012, 0.002)
  slab(p, rubber, 0, kick / 2, -d / 2 - 0.025, w, kick, d - 0.058)
  cove(p, -w / 2, -0.054, w / 2, -0.054)
  footprint(p, 0, 0, -d / 2 - 0.025, w, d - 0.058, 0.002)
  const leaf = (closet - 0.07) / 2
  for (const s of [-1, 1]) {
    const bay = group(p, (s * (drawers + closet)) / 2, 0, 0)
    bay.name = s === 1 ? 'Entry closet' : 'Window closet'
    slab(bay, dark, 0, (split + kick) / 2, -d / 2 - 0.014, closet - 0.018, split - kick, d - 0.039)
    for (const side of [-1, 1]) {
      const post = side * (closet / 2 - 0.014)
      eased(bay, frame, post, split / 2, -d / 2, 0.028, split, d, 0.0018).name = 'Closet side'
      panel(bay, side * (leaf / 2 + 0.003), (split + kick) / 2, leaf, split - kick - 0.008)
      pull(bay, side * 0.05, 1.04, -0.0003)
      for (const y of [0.252, 0.98, split - 0.148]) {
        const pivot = group(bay, side * (closet / 2 - 0.03), y, -0.001)
        pivot.scale.setScalar(0.63)
        hinge(pivot, 0, 0, 0)
      }
    }
  }
  mesh(p, easedBox(drawers, split - 0.9, 0.023, 0.0012, 0.036), paint, 0, (split + 0.9) / 2, -d + 0.033)
  slab(p, dark, 0, 0.49, -d / 2 - 0.033, drawers, 0.804, d - 0.065)
  const counter = mat(0xe6d1ba, 0.31, 0, { bumpMap: tex('paint.jpg', 1, 0.5, false), bumpScale: 0.00017 })
  mesh(p, easedBox(drawers, 0.036, d + 0.038, 0.005, 0.039), counter, 0, 0.918, -d / 2 + 0.019).name =
    'Drawer top'
  eased(p, frame, 0, 0.904, 0.028, drawers, 0.005, 0.021)
  for (const s of [-1, 1]) {
    const x = (s * drawers) / 4
    let bottom = kick
    for (const pitch of [0.158, 0.158, 0.158, 0.126, 0.101, 0.101]) {
      const y = bottom + pitch / 2
      panel(p, x, y, drawers / 2 - 0.007, pitch - 0.005)
      pull(p, x, y, -0.0003, turn)
      bottom += pitch
    }
    duplex(p, s * 0.431, 1.049, -d + 0.045, 0)
  }
  const overhead = height - soffit - split
  for (const [x, bay] of [
    [-(drawers + closet) / 2, closet],
    [0, drawers],
    [(drawers + closet) / 2, closet],
  ]) {
    slab(p, frame, x, split + overhead / 2, -d / 2 - 0.021, bay, overhead, d - 0.045)
    for (const sign of [-1, 1]) {
      panel(p, x + (sign * bay) / 4, split + overhead / 2, bay / 2 - 0.006, overhead - 0.007)
      pull(p, x + sign * 0.049, split + 0.112, -0.0003)
    }
  }
}

export function bedroom(parent, block) {
  const { width, depth, windowZ, height, sinkX, passage, entryDepth, partition, closetX, reveal } = plan
  const base = group(parent, 0, 0, 0)
  base.name = 'C1 bedroom'
  const wall = plaster()
  const floor = mat(0xfff1d5, 0.7, 0, {
    map: tex('floor.jpg'),
    normalMap: tex('floor-n.jpg', 1, 1, false),
    normalScale: new T.Vector2(0.19, 0.19),
    roughnessMap: tex('floor-r.jpg', 1, 1, false),
  })
  floor.userData.finish = 'maple'
  floor.userData.albedo = [0.41, 0.217, 0.095]
  for (const [x, z, w, d] of [
    [0, windowZ, width, depth],
    [sinkX - passage, 0, passage, entryDepth],
  ]) {
    const planks = plane(base, floor, x + w / 2, 0, z + d / 2, w, d, 0, -turn, 0.042)
    planks.name = z === 0 ? 'Entry floor' : 'Bedroom floor'
    const uv = planks.geometry.attributes.uv
    for (let i = 0; i < uv.count; i++)
      uv.setXY(i, (z + d - uv.getY(i) * d) / 4.55, (x + uv.getX(i) * w) / 4.55)
  }
  const ceiling = group(base, 0, 0, 0)
  ceiling.name = 'Bedroom ceiling'
  slab(ceiling, wall, width / 2, height + 0.038, windowZ / 2, width + partition, 0.076, depth + partition)
  function partitionWall(x, z, w, d) {
    slab(base, wall, x, height / 2, z, w, height, d)
    block(x, z, w, d)
  }
  const left = sinkX - passage
  partitionWall(-partition / 2, windowZ / 2, partition, depth)
  partitionWall(left / 2, partition / 2, left, partition)
  partitionWall((sinkX + width) / 2, partition / 2, width - sinkX, partition)
  partitionWall(0.064, windowZ + 0.062, 0.128, 0.124)
  cove(base, 0, 0, 0, windowZ + 0.124)
  cove(base, left, 0, 0, 0)
  cove(base, 0.128, windowZ, closetX, windowZ)
  cove(base, width, 0, sinkX, 0)
  windowWall(group(base, 0, 0, windowZ))
  block(width / 2, windowZ - reveal / 2, width, reveal)
  const bank = group(base, closetX, 0, windowZ / 2, -turn)
  bank.name = 'Closets and drawer bay'
  wardrobes(bank)
  const span = 2 * plan.closet + plan.drawers
  const gap = (depth - span) / 2
  const cabinetX = closetX + plan.cabinetDepth / 2
  block(cabinetX, windowZ / 2, plan.cabinetDepth, span)
  slab(
    base,
    wall,
    closetX + plan.cabinetDepth + partition / 2,
    height / 2,
    windowZ / 2,
    partition,
    height,
    depth,
  )
  for (const z of [-gap / 2, windowZ + gap / 2]) partitionWall(cabinetX, z, plan.cabinetDepth, gap)
  duplex(base, 1.49, 0.37, 0, Math.PI)
  for (const offset of [-0.3, 0.3]) duplex(base, 0, 0.39, windowZ / 2 + offset, turn)
  for (const offset of [-0.1, 0.1]) {
    const plate = wallPlate(base, 0, 0.39, windowZ / 2 + offset, turn)
    for (const sign of [-1, 1]) {
      eased(plate, trim, 0, sign * 0.021, 0.006, 0.022, 0.019, 0.006)
      box(plate, rubber, 0, sign * 0.021, 0.009, 0.013, 0.009, 0.001)
    }
  }
  const joint = mat(0xcec4b3)
  box(base, joint, width / 2, 2.32, windowZ + 0.001, width, 0.004, 0.002)
  box(base, joint, 0.001, 2.32, windowZ / 2, 0.002, 0.004, depth)
  dormFixtures(ceiling, plan)
}
