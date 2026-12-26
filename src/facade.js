import * as T from 'three'
import { canvas, group, mat, mesh, plane, tex } from './kit.js'
import { aged, axis, enamel, front, iron, limestone, trim } from './facadeStone.js'
import { entrance } from './facadeEntrance.js'
import { forecourt } from './facadeGarden.js'

const brickTile = { width: 3.66, height: 2.04 }
const brick = mat(0xffffff, 0.79, 0, {
  map: tex('outside/facade-brick.webp'),
  bumpMap: tex('outside/facade-relief.webp', 1, 1, false),
  bumpScale: 0.0032,
})
brick.userData.albedo = [0.47, 0.15, 0.054]

const shades = canvas(1024, 640, (c, w, h) => {
  for (const [i, drop] of [0.23, 0.69, 0.51, 0.87, 1, 0.08, 0.46, 0.31].entries()) {
    const x = (i % 4) * 256,
      y = Math.floor(i / 4) * 320
    const tint = c.createLinearGradient(x, y, x + 18, y + 320)
    tint.addColorStop(0, '#516276')
    tint.addColorStop(0.62, '#313d50')
    tint.addColorStop(1, '#202732')
    c.fillStyle = tint
    c.fillRect(x, y, 256, 320)
    for (let j = 0; j < drop * 320; j += 5) {
      c.fillStyle = i % 3 ? '#b8b6a8' : '#8e9498'
      c.fillRect(x, j + y, 256, 4)
      c.fillStyle = '#838581'
      c.fillRect(x, j + y + 4, 256, 1)
    }
    for (const u of [25, 231]) {
      c.fillStyle = '#d8d5c5'
      c.fillRect(x + u, y, 2, 320 * drop)
      c.fillStyle = '#0003'
      c.fillRect(x + u + 2, y, 1, 320 * drop)
    }
    const light = c.createLinearGradient(x, y, x + 256, y)
    light.addColorStop(0, '#161c2a8a')
    light.addColorStop(0.21, '#8597ad16')
    light.addColorStop(0.85, '#bfc9d020')
    light.addColorStop(1, '#28303b6a')
    c.fillStyle = light
    c.fillRect(x, y, 256, 320)
  }
})
const sashGlass = mat(0xe5effa, 0.19, 0.16, { map: shades })
sashGlass.userData.albedo = [0.09, 0.12, 0.14]

export function masonry(p, a, b, bottom, top, z) {
  if (b <= a || top <= bottom) return
  const x = (a + b) / 2,
    y = (bottom + top) / 2
  const wall = plane(p, brick, x, y, z, b - a, top - bottom, 0, 0, top < 4 ? 0.128 : 0.21)
  const { position, uv } = wall.geometry.attributes
  for (let i = 0; i < uv.count; i++)
    uv.setXY(i, (x + position.getX(i)) / brickTile.width, (y + position.getY(i)) / brickTile.height)
}

export function sash(p, w, h, seed) {
  const glazing = plane(p, sashGlass, 0, h / 2, -0.125, w, h, 0, 0, 0.19)
  const { uv } = glazing.geometry.attributes
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, ((seed % 4) + 0.02 + 0.96 * uv.getX(i)) / 4, ((seed >> 2) + 0.02 + 0.96 * uv.getY(i)) / 2)
  }
  for (const s of [-1, 1]) {
    trim(p, enamel, (w / 2 - 0.034) * s, h / 2, -0.096, 0.068, h, 0.09)
    trim(p, enamel, 0, h / 2 + (h / 2 - 0.033) * s, -0.095, w - 0.136, 0.066, 0.09)
  }
  for (const i of [-1, 0, 1]) trim(p, enamel, (i * (w - 0.12)) / 4, h / 2, -0.111, 0.014, h - 0.13, 0.016)
  for (const i of [-2, -1, 1, 2])
    trim(p, enamel, 0, h / 2 + (i * (h - 0.12)) / 6, -0.101, w - 0.13, 0.013, 0.011)
  trim(p, enamel, 0, h / 2, -0.084, w - 0.13, 0.064, 0.076)
}

function bay(p, x, y, z, w, h, ground, seed, live) {
  const a = group(p, x, y, z)
  const depth = live ? 0.19 : 0.135
  const frame = ground ? 0.138 : 0.104
  for (const s of [-1, 1]) {
    trim(a, limestone, ((w + frame) * s) / 2, h / 2, 0.02 - depth / 2, frame, h, depth + 0.04)
    trim(a, aged, (w / 2 + frame - 0.013) * s, (h + frame) / 2, 0.049, 0.026, h + frame, 0.023)
    trim(a, enamel, ((w + 0.031) * s) / 2, h / 2, 0.046, 0.031, h, 0.027)
  }
  trim(a, limestone, 0, h + frame / 2, 0.02 - depth / 2, w + 2 * frame, frame, depth + 0.04)
  trim(a, aged, 0, h + frame - 0.012, 0.06, w + 2 * frame, 0.024, 0.031)
  trim(a, enamel, 0, h + 0.017, 0.045, w, 0.034, 0.029)
  trim(a, limestone, 0, -0.049, -0.013, w + frame * 2.3, 0.098, 0.36)
  trim(a, aged, 0, -0.021, 0.162, w + frame * 2.3, 0.037, 0.021)
  if (ground && w > 1.3) {
    const stone = new T.BoxGeometry(0.223, 0.27, 0.132)
    const { position } = stone.attributes
    for (let i = 0; i < position.count; i++)
      position.setX(i, position.getX(i) * (1 + position.getY(i) * 0.91))
    stone.computeVertexNormals()
    mesh(a, stone, limestone, 0, h + 0.113, 0.068)
    trim(a, limestone, 0, -y / 2 - 0.05, 0.01, w + 0.208, y - 0.1, 0.032)
    trim(a, aged, 0, -y / 2 - 0.05, 0.029, w - 0.073, y - 0.266, 0.012)
    trim(a, limestone, 0, -y / 2 - 0.05, 0.04, w - 0.13, y - 0.32, 0.018)
  }
  if (!live) sash(a, w, h, seed)
}

function elevation(p, left, right, z, xs, center) {
  for (const [level, bottom, top] of [
    [0, 0, 3.85],
    [1, 3.85, 7.52],
    [2, 7.52, 10.7],
  ]) {
    let edge = left
    for (const [i, x] of xs.entries()) {
      const main = center && x === axis
      const broad = center && Math.abs(x - axis) < 12
      const [w, y, h] =
        main && level === 0
          ? [1.92, 0, 2.97]
          : main && level === 1
            ? [1.47, 4.38, 2.06]
            : level === 0 && broad
              ? [1.58, 0.68, 2.07]
              : level === 0
                ? [1.04, 0.85, 1.81]
                : level === 1
                  ? [1.08, 4.77, 1.64]
                  : [1.05, 7.79, 1.46]
      masonry(p, edge, x - w / 2, bottom, top, z)
      masonry(p, x - w / 2, x + w / 2, bottom, y, z)
      masonry(p, x - w / 2, x + w / 2, y + h, top, z)
      if (!main || level) bay(p, x, y, z, w, h, !level, (i * 5 + level * 3) % 8, !level && broad && x < axis)
      edge = x + w / 2
    }
    masonry(p, edge, right, bottom, top, z)
  }
  const length = right - left,
    x = (left + right) / 2
  for (const [a, b] of center
    ? [
        [left, axis - 1.24],
        [axis + 1.24, right],
      ]
    : [[left, right]])
    trim(p, aged, (a + b) / 2, 0.067, z + 0.019, b - a, 0.134, 0.049)
  for (const [y, h, d, m] of [
    [7.689, 0.116, 0.078, aged],
    [9.672, 0.046, 0.062, aged],
    [9.79, 0.19, 0.076, limestone],
    [9.909, 0.048, 0.114, limestone],
    [9.989, 0.112, 0.173, limestone],
    [10.06, 0.035, 0.218, aged],
    [10.158, 0.162, 0.179, limestone],
    [10.275, 0.073, 0.28, aged],
    [10.655, 0.093, 0.114, limestone],
  ])
    trim(p, m, x, y, z + d / 2 - 0.012, length, h, d + 0.024, 0.46)
}

export function facade(p, block) {
  const center = [4.55, 7.71, 10.87, 13.32]
  const sides = [16.44, 19.6, 22.76, 25.92, 29.08, 32.24]
  const left = -5.4,
    right = 23.7
  const bays = center
    .map((dx) => axis - dx)
    .reverse()
    .concat(
      axis,
      center.map((dx) => axis + dx),
    )
  elevation(p, left, right, front, bays, true)
  elevation(
    p,
    -34.4,
    left,
    front - 0.26,
    [...sides, 35.4, 38.56, 41.72].map((dx) => axis - dx).reverse(),
    false,
  )
  elevation(
    p,
    right,
    43,
    front - 0.26,
    sides.map((dx) => axis + dx),
    false,
  )
  for (const x of [left, right]) {
    const mid = x + (x === left ? 0.264 : -0.264)
    trim(p, iron, mid, 5.35, front - 0.132, 0.55, 10.7, 0.266)
    for (let i = 0; i < 24; i++)
      trim(p, limestone, mid, 0.2229 + 0.4458 * i, front - 0.126, 0.589, 0.434, 0.352)
  }
  for (const [a, b, z] of [
    [-34.4, left, front - 0.26],
    [left, axis - 0.96, front],
    [axis, right, front],
    [right, 43, front - 0.26],
  ])
    block((a + b) / 2, (z + 34.5) / 2, b - a, z - 34.5, true)
  entrance(p, block)
  forecourt(p, block)
}
