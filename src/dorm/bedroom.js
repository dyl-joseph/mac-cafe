import * as T from 'three'
import { box, cylinder, group, mat, plane, tex } from '../kit.js'
import { footprint } from '../contact.js'
import { inch, plan } from './plan.js'

const trim = mat(0xefebdf, 0.47)
const rubber = mat(0x403632)
const shadow = mat(0x3c3028)
const nickel = mat(0xc1b9a9, 0.34, 0.55)
const diffuser = new T.MeshBasicMaterial({ color: new T.Color(2.1, 2.05, 1.91) })
const turn = Math.PI / 2

function outlet(parent, x, y, z, angle) {
  const p = group(parent, x, y, z, angle)
  box(p, trim, 0, 0, 0.004, 0.074, 0.118, 0.008, 0.003)
  for (const side of [-1, 1]) {
    const dy = side * 0.025
    cylinder(p, trim, 0, dy, 0.009, 0.021, 0.005).rotation.x = turn
    for (const dx of [-0.007, 0.007]) box(p, rubber, dx, dy + 0.004, 0.012, 0.0025, 0.009, 0.002)
    cylinder(p, rubber, 0, dy - 0.009, 0.012, 0.003, 0.002, 8).rotation.x = turn
  }
}

function windowWall(p, wall) {
  const { width, height, window: w, reveal } = plan
  const sill = 0.8,
    head = 2.12
  const edge = (width - w) / 2
  for (const x of [edge / 2, width - edge / 2]) box(p, wall, x, height / 2, -reveal / 2, edge, height, reveal)
  const frame = group(p, width / 2, sill, 0)
  const h = head - sill
  box(frame, wall, 0, -sill / 2, -reveal / 2, w, sill, reveal).name = 'Window base'
  box(frame, wall, 0, h + (height - head) / 2, -reveal / 2, w, height - head, reveal)
  box(frame, trim, 0, 0.011, -0.047, w + 0.126, 0.024, 0.213, 0.006)
  box(frame, trim, 0, -0.023, 0.009, w + 0.067, 0.043, 0.016)
  for (const s of [-1, 1]) {
    box(frame, trim, s * (w / 2 + 0.022), h / 2, 0.008, 0.05, h, 0.021)
    box(frame, trim, s * (w / 2 - 0.025), h / 2, -0.1, 0.05, h, 0.076)
  }
  for (const y of [0.047, h / 2, h - 0.03]) box(frame, trim, 0, y, -0.1, w - 0.099, 0.052, 0.069)
  box(frame, trim, 0, h / 2, -0.063, 0.028, h, 0.039)
  const pane = mat(0xbdd2d7, 0.18, 0.15, { transparent: true, opacity: 0.09, depthWrite: false })
  plane(frame, pane, 0, h / 2, -0.114, w, h).name = 'Window glass'
  box(frame, trim, 0, h + 0.012, 0.004, w + 0.109, 0.066, 0.067, 0.006)
  const slats = mat(0xd9cabb, 0.58)
  const rows = Math.round(h / 0.023)
  for (let i = 0; i < rows; i++)
    box(frame, slats, 0, h - ((i + 0.5) * h) / rows, -0.016, w - 0.019, 0.0018, 0.029).rotation.x = 0.34
  box(frame, trim, 0, 0.026, -0.016, w - 0.016, 0.016, 0.03)
  for (const x of [-0.395, 0.395]) box(frame, trim, x, h / 2, -0.001, 0.006, h, 0.002)
  cylinder(frame, nickel, 0.492, h - 0.445, 0.033, 0.004, 0.832)
  box(frame, trim, 0.492, h - 0.859, 0.033, 0.015, 0.083, 0.015, 0.006)
  outlet(p, width / 2, 0.38, 0, 0)
}

function handle(parent, x, y, angle = 0) {
  const p = group(parent, x, y, 0)
  p.rotation.z = angle
  cylinder(p, nickel, 0, 0, 0.029, 0.005, 0.115)
  for (const end of [-0.053, 0.053]) cylinder(p, nickel, 0, end, 0.013, 0.005, 0.032).rotation.x = turn
}

function wardrobes(p) {
  const { closet, drawers, height, cabinetDepth: d } = plan
  const veneer = mat(0xcbb7a6, 0.46)
  const frame = mat(0x927e70, 0.52)
  const w = 2 * closet + drawers
  box(p, shadow, 0, height / 2, -d + 0.012, w, height, 0.024)
  const split = 72 * inch
  const soffit = 12 * inch
  box(p, trim, 0, height - soffit / 2, -d / 2 + 0.036, w, soffit, d + 0.072)
  box(p, rubber, 0, 0.047, -d / 2 - 0.025, w, 0.094, d - 0.058)
  footprint(p, 0, 0, -d / 2 - 0.025, w, d - 0.058, 0.002)
  for (const s of [-1, 1]) {
    const bay = group(p, (s * (drawers + closet)) / 2, 0, 0)
    bay.name = s === 1 ? 'Entry closet' : 'Window closet'
    box(bay, shadow, 0, (split + 0.094) / 2, -d / 2 - 0.014, closet - 0.018, split - 0.094, d - 0.039)
    for (const side of [-1, 1]) {
      const panel = box(bay, frame, side * (closet / 2 - 0.014), height / 2, -d / 2, 0.028, height, d)
      panel.name = 'Closet side'
      const leaf = (closet - 0.07) / 2
      box(
        bay,
        veneer,
        side * (leaf / 2 + 0.003),
        (split + 0.094) / 2,
        -0.017,
        leaf,
        split - 0.102,
        0.03,
        0.003,
      )
      const x = side * 0.057
      handle(bay, x, 1.04)
    }
  }
  box(p, veneer, 0, (split + 0.9) / 2, -d + 0.033, drawers, split - 0.9, 0.023)
  box(p, frame, 0, 0.49, -d / 2 - 0.033, drawers, 0.804, d - 0.065)
  box(p, veneer, 0, 0.918, -d / 2 + 0.019, drawers, 0.036, d + 0.038, 0.006).name = 'Drawer top'
  for (const s of [-1, 1]) {
    const x = (s * drawers) / 4
    let bottom = 0.094
    for (const pitch of [0.158, 0.158, 0.158, 0.126, 0.101, 0.101]) {
      const y = bottom + pitch / 2
      box(p, veneer, x, y, -0.016, drawers / 2 - 0.009, pitch - 0.006, 0.034, 0.004)
      handle(p, x, y, turn)
      bottom += pitch
    }
    outlet(p, s * 0.431, 1.049, -d + 0.045, 0)
  }
  const overhead = height - soffit - split
  for (const [x, bay] of [
    [-(drawers + closet) / 2, closet],
    [0, drawers],
    [(drawers + closet) / 2, closet],
  ]) {
    box(p, frame, x, split + overhead / 2, -d / 2 - 0.021, bay, overhead, d - 0.045)
    for (const sign of [-1, 1]) {
      box(
        p,
        veneer,
        x + (sign * bay) / 4,
        split + overhead / 2,
        -0.017,
        bay / 2 - 0.006,
        overhead,
        0.03,
        0.003,
      )
      handle(p, x + sign * 0.049, split + 0.112)
    }
  }
}

export function bedroom(parent, block) {
  const { width, depth, windowZ, height, sinkX, passage, entryDepth, partition, closetX, reveal } = plan
  const base = group(parent, 0, 0, 0)
  base.name = 'C1 bedroom'
  const wall = mat(0xece6d7, 0.92, 0, {
    bumpMap: tex('paint.jpg', 3, 2, false),
    bumpScale: 0.00058,
    shadowSide: T.DoubleSide,
  })
  const floor = mat(0xe5d9c9, 0.58, 0, { map: tex('floor.jpg', 1, 1) })
  for (const [x, z, w, d] of [
    [0, windowZ, width, depth],
    [sinkX - passage, 0, passage, entryDepth],
  ]) {
    const planks = plane(base, floor, x + w / 2, 0, z + d / 2, w, d, 0, -turn)
    planks.name = z === 0 ? 'Entry floor' : 'Bedroom floor'
    const uv = planks.geometry.attributes.uv
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (z + d - uv.getY(i) * d) / 3.3, (x + uv.getX(i) * w) / 3.3)
  }
  const ceiling = group(base, 0, 0, 0)
  ceiling.name = 'Bedroom ceiling'
  box(ceiling, wall, width / 2, height + 0.038, windowZ / 2, width + partition, 0.076, depth + partition)
  function partitionWall(x, z, w, d) {
    box(base, wall, x, height / 2, z, w, height, d)
    block(x, z, w, d)
  }
  const left = sinkX - passage
  partitionWall(-partition / 2, windowZ / 2, partition, depth)
  partitionWall(left / 2, partition / 2, left, partition)
  partitionWall((sinkX + width) / 2, partition / 2, width - sinkX, partition)
  partitionWall(0.064, windowZ + 0.062, 0.128, 0.124)
  box(base, rubber, 0.007, 0.047, windowZ / 2, 0.014, 0.094, depth)
  box(base, rubber, left / 2, 0.047, -0.007, left, 0.094, 0.014)
  box(base, rubber, width / 2, 0.047, windowZ + 0.007, width, 0.094, 0.014)
  windowWall(group(base, 0, 0, windowZ), wall)
  block(width / 2, windowZ - reveal / 2, width, reveal)
  const bank = group(base, closetX, 0, windowZ / 2, -turn)
  bank.name = 'Closets and drawer bay'
  wardrobes(bank)
  const span = 2 * plan.closet + plan.drawers
  const gap = (depth - span) / 2
  const cabinetX = closetX + plan.cabinetDepth / 2
  block(cabinetX, windowZ / 2, plan.cabinetDepth, span)
  box(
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
  outlet(base, 1.49, 0.37, 0, Math.PI)
  for (const offset of [-0.3, 0.3]) outlet(base, 0, 0.39, windowZ / 2 + offset, turn)
  for (const offset of [-0.1, 0.1]) {
    box(base, trim, 0.005, 0.39, windowZ / 2 + offset, 0.01, 0.117, 0.074, 0.004)
    box(base, rubber, 0.011, 0.39, windowZ / 2 + offset, 0.006, 0.017, 0.019)
  }
  const joint = mat(0xcec4b3)
  box(base, joint, width / 2, 2.32, windowZ + 0.001, width, 0.004, 0.002)
  box(base, joint, 0.001, 2.32, windowZ / 2, 0.002, 0.004, depth)
  const cx = width / 2,
    cz = windowZ / 2
  box(ceiling, trim, cx, height - 0.031, cz, 0.447, 0.062, 1.258, 0.012)
  box(ceiling, diffuser, cx, height - 0.067, cz, 0.396, 0.026, 1.204, 0.011)
  cylinder(ceiling, trim, cx, height - 0.024, -0.46, 0.09, 0.048, 28)
  cylinder(ceiling, shadow, cx, height - 0.047, -0.46, 0.074, 0.008, 28)
  cylinder(ceiling, trim, cx, height - 0.057, -0.46, 0.067, 0.012, 28)
  box(ceiling, trim, 2.29, height - 0.017, -0.58, 0.45, 0.034, 0.247, 0.005)
  for (let i = -6; i <= 6; i++)
    box(ceiling, rubber, 2.29, height - 0.035, -0.58 + i * 0.014, 0.394, 0.003, 0.006)
}
