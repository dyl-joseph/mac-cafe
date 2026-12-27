const { PI, sin, cos } = Math

export const bookTable = {
  x: 10.47,
  z: 8.5,
  width: 1.68,
  depth: 0.8,
  height: 0.75,
  signHeight: 1.76,
  signZ: -0.477,
  stacks: [
    { x: -0.49, z: 0.014, yaw: Math.PI / 2, years: [1997, 2004, 2012, 1993] },
    { x: 0.49, z: 0.063, yaw: -0.09, years: [2015, 2020, 2023] },
  ],
}

export function loungeLayout(loungeChair, rand = () => 0.5) {
  // Two banks with a north-south aisle and two full-width cross aisles.
  // Individual modules abut but don't form a perfectly regular grid.
  function sofa(x, z, a, count = 2) {
    for (let i = 0; i < count; i++) {
      const u = (i - (count - 1) / 2) * 0.758
      const v = (rand() - 0.5) * 0.031
      loungeChair(x + u * cos(a) + v * sin(a), z - u * sin(a) + v * cos(a), a + (rand() - 0.5) * 0.027)
    }
  }
  const sideTable = (x, z, a = 0) => loungeChair(x, z, a, 0.352, 0.755)
  const coffeeTable = (x, z, a = 0, w = 1.19) => loungeChair(x, z, a, w, 0.742)

  sofa(-1.98, -7.42, 0)
  sideTable(-0.999, -7.42)
  sofa(-1.98, -5.01, PI + 0.036)
  sideTable(-0.999, -5.01)
  sofa(-3.32, -6.23, PI / 2 + 0.042)
  const games = coffeeTable(-1.89, -6.19, -0.037)

  sofa(3.26, -7.06, 0, 3)
  sideTable(1.91, -7.06)
  coffeeTable(3.28, -5.89, 0.008, 1.41)
  loungeChair(4.62, -5.4, -2.58)

  sofa(-3.09, -1.53, PI / 2)
  sideTable(-3.09, -0.565, PI / 2)
  sofa(-0.659, -1.47, -PI / 2 - 0.052)
  const study = coffeeTable(-1.91, -1.52, PI / 2 - 0.035)
  loungeChair(-1.84, -2.88, 0.12)

  sofa(3.32, -2.77, 0)
  sideTable(4.29, -2.77)
  loungeChair(2.17, -0.64, 2.5)
  coffeeTable(3.3, -1.59, -0.08, 0.854)
  loungeChair(4.49, -1.48, -1.63)
  loungeChair(3.47, -0.34, PI - 0.04)

  sofa(-1.952, 2.21, 0, 3)
  const bottleStand = sideTable(-0.593, 2.21)
  const books = coffeeTable(-1.93, 3.38, 0.017, 1.423)
  loungeChair(-3.39, 3.98, 0.65 * PI)
  sofa(-1.59, 4.66, PI - 0.088)
  sideTable(-2.604, 4.66)

  sofa(2.42, 3.56, PI / 2, 3)
  sideTable(2.42, 2.2, PI / 2)
  coffeeTable(3.62, 3.48, PI / 2)
  sofa(4.79, 3.42, -PI / 2 - 0.104)

  sofa(3.26, 7.682, PI - 0.069)
  sideTable(4.218, 7.752, 0.068)

  return { games, study, books, bottleStand }
}

const layouts = [
  // x, z, yaw, per-chair distance from desktop center and splay
  [-4.852, -5.49, Math.PI / 2, [0.51, -0.05, 0.55, 0.03, 0.5, 0.06, 0.61, -0.2]],
  [-4.86, -1.83, Math.PI / 2, [0.56, 0.05, 0.49, -0.08, 0.63, 0.38, 0.47, -0.03]],
  [-4.87, 1.83, Math.PI / 2, [0.51, -0.09, 0.54, 0.05, 0.66, 0.22, 0.5, 0.02]],
  [-4.85, 4.31, Math.PI / 2, [0.52, 0.14, 0.53, 0.01, 0.465, -0.09, 0.65, -0.37]],
  [8.42, -4.86, -Math.PI / 2, [0.49, -0.05, 0.58, 0.13, 0.54, -0.01, 0.53, 0.04]],
  [8.32, 3.64, -Math.PI / 2, [0.62, -0.18, 0.53, 0.05, 0.52, -0.1, 0.5, 0.04]],
  [-2.69, -10.46, 0, [0.5, 0.02, 0.61, -0.15]],
]

export const desks = layouts.map(([x, z, yaw, locations], id) => {
  const tall = yaw === 0
  const chairs = []
  for (let i = 0; i < locations.length; i += 2) {
    const side = i >= 4 || tall ? 1 : -1
    const sx = (i % 4 ? 1 : -1) * (0.397 + 0.021 * Math.sin(i + id))
    const sz = side * locations[i]
    const a = locations[i + 1] + (side > 0 ? 0 : Math.PI)

    chairs.push([sx, sz, a])
  }
  return { x, z, yaw, tall, chairs }
})

export const sectionalRows = [
  ['s1', 3.216, 32.598, PI / 2, 3],
  ['s2', 4.804, 33.942, PI, 3],
  ['s3', 6.804, 32.956, -PI / 2, 2],
  ['s4', 4.82, 26.902, 0, 4],
]
export const ottomans = [
  ['o1', 4.514, 32.45],
  ['o2', 5.277, 32.62],
  ['o3', 4.963, 31.862],
]

export function hallSeats(seat) {
  const half = PI / 2
  function row(key, x, z, yaw, count, width, style) {
    for (let i = 0; i < count; i++) {
      const step = (i - (count - 1) / 2) * width
      seat(key + i, x + step * cos(yaw), z - step * sin(yaw), yaw + PI, { width, ...style })
    }
  }
  const couch = { height: 0.47, depth: 0.789, back: 0.175 }
  for (const [key, x, z, yaw, count] of sectionalRows) row(key, x, z, yaw, count, 0.737, couch)
  for (const [id, x, z] of ottomans)
    seat(id, x, z, Math.atan2(x - 6.855, z - 33.993), {
      height: 0.43,
      width: 0.56,
      depth: 0.56,
      back: 0,
      question: 'Who had the next turn?',
    })
  seat('papasan', 3.396, 29.657, 1.009 + PI, { width: 0.8, height: 0.4 })
  seat('upright', -2.776, 29.222, half + 0.062, {
    width: 0.47,
    height: 0.47,
    depth: 0.45,
    back: 0.06,
    question: 'What did you play here?',
  })
  row('lobby', 10.491, 29.865, -half, 3, 0.663, {
    height: 0.47,
    depth: 0.52,
    back: 0,
    question: 'Who were you waiting for?',
  })
  const bench = { height: 0.43, depth: 0.66, back: 0.11 }
  row('court', -6.978, 9.15, -half, 3, 0.63, bench)
  row('west', 6.78, 37.455, half, 3, 0.63, bench)
  row('east', 11.52, 37.455, -half, 3, 0.63, bench)
}
