export const courtTrees = [
  [-12.88, -6.53, 1.08],
  [-12.06, 2.62, 0.92],
  [-12.34, 12.05, 1.21],
]
export const parkTrees = [
  [-21, 9, 1.47],
  [-25, -3, 1.31],
  [-18.4, -10.28, 1.4],
  [-26.1, -26.8, 1.87],
  [-22.58, -45.22, 1.85],
  [-6.3, -50.8, 1.48],
  [13.67, -49.7, 1.87],
  [31, -43, 1.97],
  [30.85, -28, 1.38],
  [-18.8, 16.24, 1.08],
  [32, -22.96, 1.49],
  [-29.36, -49.04, 1.39],
  [6.7, -50.8, 1.51],
  [-37.75, -24.67, 1.56],
  [-34.25, -38.67, 1.82],
  [40, -27.8, 1.54],
  [41.8, -41.5, 1.62],
]
export const frontTrees = [
  [-30.5, 37.98, 1.61],
  [-18.44, 37.67, 1.82],
  [-5.54, 38.15, 1.22],
  [23.3, 38.14, 1.39],
  [31.2, 37.7, 1.47],
  [-12, 56.23, 2.1],
  [26, 56.23, 1.89],
  [-36.41, 37.55, 1.5],
  [39, 37.7, 1.4],
  [-43.59, 30.71, 1.86],
  [49.64, 29.7, 1.75],
]
export const picnicSites = [
  [-18.52, -43.29, -0.15],
  [18.32, -46.45, 0.17],
]
export const gardenShrubs = [
  [-7.5, 10.93, 0.61, 0.96],
  [-7.69, 12.12, 0.75, 1.31],
  [-7.21, 13.41, 0.85, 1.54],
  [-5.95, 13.87, 0.82, 1.34],
  [-4.61, 13.47, 0.69, 1.43],
  [-7.89, 17.43, 0.45, 0.47],
  [-7.07, 17.42, 0.49, 0.51],
  [-6.14, 17.46, 0.47, 0.43],
  [-5.26, 17.44, 0.51, 0.59],
  [-4.45, 17.52, 0.4, 0.48],
]

// Each Catmull-Rom span is cubic. Lagrange interpolation through four
// equally spaced points preserves the bark UVs without rebuilding the
// spline coefficients at every step of the length calculation.
export function barkLength(spline) {
  const spans = spline.points.length - 1
  const divisions = spline.arcLengthDivisions
  const samples = spline.getPoints(3 * spans)
  const previous = samples[0].clone()
  const point = previous.clone()
  let length = 0
  for (let i = 1; i <= divisions; i++) {
    const u = (i * spans) / divisions
    const span = Math.min(Math.floor(u), spans - 1)
    const k = 3 * span
    const t = 3 * (u - span)
    point
      .copy(samples[k])
      .multiplyScalar(((1 - t) * (2 - t) * (3 - t)) / 6)
      .addScaledVector(samples[k + 1], (t * (2 - t) * (3 - t)) / 2)
      .addScaledVector(samples[k + 2], (t * (t - 1) * (3 - t)) / 2)
      .addScaledVector(samples[k + 3], (t * (t - 1) * (t - 2)) / 6)
    length += point.distanceTo(previous)
    previous.copy(point)
  }
  return length
}
