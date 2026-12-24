export const inch = 0.0254
const depth = 167 * inch
const partition = 4 * inch
const counterLength = 69 * inch

export const plan = {
  width: 129 * inch,
  depth,
  windowZ: -depth,
  height: 102 * inch,
  window: 44 * inch,
  sill: 0.8,
  head: 92 * inch,
  courtyardYaw: (-80 * Math.PI) / 180,
  reveal: 6 * inch,
  closet: 56 * inch,
  drawers: 47 * inch,
  cabinetDepth: 24 * inch,
  closetX: 113 * inch,
  bath: 65 * inch,
  partition,
  passage: 34 * inch,
  counter: 26 * inch,
  counterLength,
  entryDepth: partition + counterLength,
  sinkX: 111 * inch,
}
