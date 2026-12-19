import * as T from 'three'
import { tex, mat, wood, box, mesh, cylinder, group, plane, canvas } from './kit.js'
const PI = Math.PI
const paint = (c) => mat(c, 0.8, 0, { bumpMap: tex('paint.jpg', 4, 2, false), bumpScale: 0.00072 })
const blue = paint(0x527d92),
  butter = paint(0xf3d7a4),
  sand = paint(0xd3b582),
  ivory = paint(0xf5ebd2)
const edge = wood(0xbe7a42),
  oak = wood(0xe4a768),
  tawny = wood(0xa16439),
  white = mat(0xebe5d6, 0.35)
const bronze = mat(0x55402e, 0.38, 0.45),
  rubber = mat(0x2e2928),
  steel = mat(0xbdbeb8, 0.29, 0.72),
  black = mat(0x1e1d20, 0.48, 0.25)
const alarm = mat(0xc52d19),
  porcelain = mat(0xe8dbbf)
function label(p, x, y, z, w, h, bg, fg, lines, size = 90) {
  const map = canvas(768, Math.round((768 * h) / w), (c, W, H) => {
    c.fillStyle = bg
    c.fillRect(0, 0, W, H)
    c.fillStyle = fg
    c.font = 'bold ' + size + 'px Arial'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    lines.forEach((s, i) =>
      c.fillText(s, W / 2, H / 2 + (i - (lines.length - 1) / 2) * size * 1.27, W * 0.94),
    )
  })
  return plane(p, mat(0xffffff, 0.6, 0, { map }), x, y, z, w, h)
}
function power(p, x, y, z) {
  box(p, porcelain, x, y, z, 0.078, 0.119, 0.009, 0.003)
  for (let i of [-1, 1]) {
    cylinder(p, white, x, y + i * 0.026, z + 0.005, 0.021, 0.006).rotation.x = PI / 2
    for (let j of [-1, 1])
      box(p, rubber, x + j * 0.007, y + i * 0.026 + 0.004, z + 0.009, 0.003, 0.009, 0.002)
    cylinder(p, rubber, x, y + i * 0.026 - 0.009, z + 0.009, 0.003, 0.002, 6).rotation.x = PI / 2
  }
}
function wainscot(p, x, z, w, y = 0, h = 1.24) {
  box(p, sand, x, y + h / 2, z + 0.017, w, h, 0.038)
  box(p, edge, x, y + h, z + 0.037, w, 0.047, 0.047)
  box(p, oak, x, y + h + 0.027, z + 0.032, w, 0.015, 0.059)
  box(p, tawny, x, y + h - 0.032, z + 0.035, w, 0.013, 0.035)
  box(p, rubber, x, y + 0.052, z + 0.04, w, 0.104, 0.014)
  box(p, bronze, x, y + 0.006, z + 0.049, w, 0.012, 0.012)
}
function reveal(p, x, z, w, h, m) {
  for (let i of [-1, 1]) box(p, m, x + i * (w / 2 + 0.038), h / 2, z, 0.076, h, 0.068)
  box(p, m, x, h + 0.038, z, w + 0.152, 0.076, 0.068)
}
const matte = mat(0x726957, 0.4, 0.45)
function stud(p, m, x, y, z, r, h, n = 12) {
  const stud = cylinder(p, m, x, y, z, r, h, n)
  stud.rotation.x = PI / 2
  return stud
}
function tube(p, m, points, r) {
  const curve = new T.CatmullRomCurve3(points.map((pt) => new T.Vector3(...pt)))
  mesh(p, new T.TubeGeometry(curve, points.length * 3, r, 8), m, 0, 0, 0)
}
function wiredGlass() {
  const map = canvas(256, 256, (c) => {
    const g = c.createLinearGradient(25, 0, 92, 255)
    g.addColorStop(0, '#504d40')
    g.addColorStop(0.56, '#676658')
    g.addColorStop(1, '#484542')
    c.fillStyle = g
    c.fillRect(0, 0, 256, 256)
    c.fillStyle = '#211e1b8a'
    for (let i = 0; i < 256; i += 16) {
      c.fillRect(i, 0, 0.82, 256)
      c.fillRect(0, i, 256, 0.82)
    }
  })
  return mat(0xffffff, 0.115, 0.42, { map })
}
function doors(p, x, glass) {
  reveal(p, x, 0.055, 2.03, 2.55, edge)
  box(p, rubber, x, 1.28, 0.013, 2.03, 2.55, 0.024)
  box(p, steel, x, 0.007, 0.067, 2.02, 0.014, 0.127)
  box(p, bronze, x, 2.207, 0.063, 2.04, 0.052, 0.075)
  box(p, bronze, x, 2.385, 0.051, 0.042, 0.35, 0.07)
  for (const j of [-1, 1]) {
    const a = x + j * 0.508
    box(p, oak, a, 1.096, 0.06, 1.004, 2.171, 0.065)
    box(p, steel, a, 0.133, 0.095, 0.924, 0.196, 0.006)
    box(p, glass, a, 2.384, 0.042, 0.972, 0.296, 0.03)
    // Recess the wire glass inside the paired hardwood stops.
    box(p, tawny, a, 1.613, 0.095, 0.548, 0.674, 0.018)
    box(p, rubber, a, 1.613, 0.105, 0.521, 0.647, 0.003)
    box(p, glass, a, 1.613, 0.107, 0.506, 0.632, 0.002)
    for (const side of [-1, 1]) {
      box(p, edge, a + side * 0.273, 1.613, 0.113, 0.031, 0.705, 0.028)
      box(p, edge, a, 1.613 + side * 0.337, 0.113, 0.518, 0.031, 0.028)
      for (const y of [0.057, 0.209]) stud(p, matte, a + side * 0.434, y, 0.099, 0.005, 0.003, 6)
    }
    // Heavy duty door closer, hinge pins, plate, pull and keyway.
    for (const y of [0.26, 1.13, 2.019]) {
      box(p, matte, a + 0.489 * j, y, 0.095, 0.048, 0.123, 0.008)
      cylinder(p, steel, a + 0.504 * j, y, 0.105, 0.008, 0.129, 10)
    }
    box(p, steel, a + 0.291 * j, 2.112, 0.134, 0.301, 0.077, 0.084, 0.008)
    box(p, matte, a + 0.115 * j, 2.169, 0.157, 0.28, 0.014, 0.022).rotation.y = -j * 0.36
    box(p, matte, a + 0.023 * j, 2.186, 0.131, 0.16, 0.014, 0.018).rotation.y = j * 0.66
    const hx = x + j * 0.114
    box(p, steel, hx, 1.066, 0.097, 0.117, 0.42, 0.008)
    for (const y of [0.894, 1.241]) stud(p, matte, hx, y, 0.106, 0.026, 0.013)
    tube(
      p,
      steel,
      [
        [hx, 0.894, 0.111],
        [hx, 0.894, 0.158],
        [hx, 0.924, 0.181],
        [hx, 1.211, 0.181],
        [hx, 1.241, 0.158],
        [hx, 1.241, 0.111],
      ],
      0.0135,
    )
    stud(p, steel, hx, 1.333, 0.101, 0.024, 0.018)
    box(p, black, hx, 1.333, 0.111, 0.004, 0.019, 0.002)
  }
  box(p, porcelain, x, 2.75, 0.049, 0.363, 0.184, 0.099, 0.009)
  const sign = label(p, x, 2.75, 0.099, 0.334, 0.158, '#fff8df', '#c41405', ['E X I T'], 219)
  sign.material.emissiveMap = sign.material.map
  sign.material.emissive.set(0xffffff)
  sign.material.emissiveIntensity = 1.7
  const fx = x - Math.sign(x) * 1.367
  box(p, alarm, fx, 1.293, 0.025, 0.104, 0.134, 0.054, 0.006)
  box(p, steel, fx, 1.283, 0.061, 0.08, 0.023, 0.022)
  label(p, fx, 1.332, 0.053, 0.09, 0.025, '#ae221a', '#fff', ['FIRE'], 159)
  cylinder(p, ivory, fx, 2.278, 0.016, 0.01, 1.854, 8)
  for (const y of [1.479, 2.892]) box(p, steel, fx, y, 0.02, 0.037, 0.026, 0.021)
}
const events = [
  [
    '#0c5342',
    '#fffbef',
    '#9ce7b4',
    'TAMS',
    'STUDENT LIFE',
    'McCONNELL HALL',
    'Our stories, told in the yearbook.',
  ],
  [
    '#fff8db',
    '#363533',
    '#c6a15a',
    'Chess',
    'FRIDAY   •   7 PM',
    'MAC CAFÉ',
    'Learn an opening. Play a game.',
  ],
  [
    '#f5f1eb',
    '#233965',
    '#d76943',
    'Research',
    'SYMPOSIUM',
    'STUDENT POSTERS',
    'Texas Academy of Mathematics and Science',
  ],
  [
    '#a93a32',
    '#fff3ce',
    '#ec8a57',
    'Open Mic',
    'MUSIC   /   POETRY',
    'THURSDAY  7:30',
    'Bring a song to Mac Café.',
  ],
  [
    '#f5e6bd',
    '#702c28',
    '#d3866d',
    'Study night',
    'MATH   /   PHYSICS',
    'TUESDAYS   6:30',
    'Join a study group in Mac Café.',
  ],
  ['#4c366a', '#ffe6ca', '#dd8c6c', 'Art Club', 'OPEN STUDIO', 'WEDNESDAYS', 'Bring your sketchbook!'],
  ['#f9faed', '#1d6541', '#96ba63', 'UNT', 'MEAN GREEN', 'DENTON, TEXAS', 'University of North Texas'],
  [
    '#184963',
    '#f4e7d8',
    '#66b5c9',
    'MATH',
    'TEAM PRACTICE',
    'MONDAY   •   6 PM',
    'Texas Academy of Mathematics and Science',
  ],
  [
    '#c1d893',
    '#1e5132',
    '#7cb97f',
    'Recycle',
    'GO GREEN',
    'McCONNELL HALL',
    'Paper   /   Plastic   /   Cans',
  ],
  [
    '#f6bc41',
    '#1f2f34',
    '#ce592e',
    'H.O.P.E.',
    'SERVICE SHOWCASE',
    'MAC CAFÉ',
    'Find your next volunteer project.',
  ],
  [
    '#eee9e4',
    '#282649',
    '#a9a8d5',
    'JETS',
    'STEMPEDE',
    'FALL ORIENTATION',
    'Engineering challenges and team games',
  ],
  [
    '#222837',
    '#ffe6a3',
    '#d5aa71',
    'FACES',
    'WORLDFEST',
    'Mac Café   •   7 PM',
    'A celebration of culture at TAMS',
  ],
  ['#e4efd8', '#476053', '#aaba8f', 'Mac Park', 'OUTDOORS', 'SATURDAY   9 AM', 'Help us clean up campus.'],
  [
    '#273342',
    '#fbdfba',
    '#b76346',
    'Jazz',
    'LIVE  AT  TAMS',
    'FRIDAY EVENING',
    'An evening of student performances',
  ],
  [
    '#fffaf5',
    '#66344a',
    '#cd729c',
    'Trivia',
    'TAMS ACADEMIC SOCIETY',
    'TAS  /  7:00 PM',
    'Bring your team to Mac Café.',
  ],
  [
    '#244e44',
    '#fff0eb',
    '#78c5b0',
    'Robotics',
    'DESIGN   +   BUILD',
    'JETS',
    'Weekly engineering workshops',
  ],
]
// One print sheet for both display cases. Each pinned sheet lifts slightly at the free corners.
function flyerPaper() {
  const map = canvas(1536, 2048, (c) => {
    events.forEach(([bg, ink, mid, title, kind, when, sub], i) => {
      c.save()
      c.translate((i % 4) * 384, Math.floor(i / 4) * 512)
      c.fillStyle = bg
      c.fillRect(0, 0, 384, 512)
      c.strokeStyle = ink
      c.strokeRect(17, 17, 350, 478)
      c.textAlign = 'center'
      const type = (s, f, y) => {
        c.fillStyle = ink
        c.font = f
        c.fillText(s, 192, y, 308)
      }
      const lower = i % 3 === 1
      type(kind, 'bold 18px sans-serif', 54)
      type(
        title,
        ['bold 87px serif', 'italic bold 88px serif', 'bold 72px sans-serif'][i % 3],
        lower ? 370 : 137,
      )
      c.save()
      c.translate(192, lower ? 167 : 264)
      c.fillStyle = mid
      c.strokeStyle = mid
      c.lineWidth = 2
      const disc = (x, y, r) => {
        c.beginPath()
        c.arc(x, y, r, 0, 2 * PI)
        c.fill()
      }
      if (i === 1) {
        for (let r = 0; r < 6; r++)
          for (let j = 0; j < 6; j++) {
            c.fillStyle = (r + j) % 2 ? mid : ink
            c.fillRect(j * 32 - 96, r * 32 - 96, 32, 32)
          }
      } else if ([2, 7, 10, 15].includes(i)) {
        for (let k = 0; k < 29; k++) {
          c.beginPath()
          c.ellipse(0, 0, 105, 49, k * 0.107, 0, PI * 2)
          c.stroke()
        }
        c.fillStyle = ink
        disc(0, 0, 20)
      } else if ([3, 13, 14].includes(i)) {
        c.fillStyle = mid
        disc(0, 0, 104)
        c.fillStyle = ink
        disc(0, 0, 88)
        for (let r = 28; r < 86; r += 7) {
          c.beginPath()
          c.arc(0, 0, r, 0, PI * 2)
          c.stroke()
        }
        c.fillStyle = mid
        disc(0, 0, 23)
        c.fillStyle = bg
        disc(0, 0, 6)
      } else if (i % 2) {
        for (let k = 0; k < 12; k++) {
          c.rotate(PI / 6)
          c.fillStyle = k % 2 ? ink : mid
          disc(0, 75, 24)
        }
        disc(0, 0, 42)
      } else {
        for (let k = 0; k < 15; k++) {
          c.strokeStyle = k > 6 ? ink : mid
          c.lineWidth = 4
          c.beginPath()
          for (let u = -146; u < 150; u += 3) c.lineTo(u, (k - 7) * 8 + Math.sin(u * 0.02 + k * 0.27) * 45)
          c.stroke()
        }
      }
      c.restore()
      type(when, 'bold 24px sans-serif', 423)
      type(sub, '18px serif', 461)
      c.restore()
    })
  })
  return mat(0xffffff, 0.79, 0, { map })
}
function noticeboard(p, x, paper) {
  const a = group(p, x, 1.64, 0.079)
  box(a, tawny, 0, 0, 0, 2.19, 1.21, 0.072)
  box(a, paint(0xb68152), 0, 0, 0.038, 2.13, 1.15, 0.018)
  for (const s of [-1, 1]) {
    box(a, edge, s * 1.086, 0, 0.047, 0.047, 1.236, 0.046, 0.005)
    box(a, edge, 0, s * 0.595, 0.047, 2.13, 0.046, 0.046, 0.005)
    for (const j of [-1, 1]) stud(a, bronze, s * 1.086, j * 0.577, 0.071, 0.006, 0.005, 8)
  }
  const layouts =
    x < 0
      ? [
          [-0.801, 0.174, 0.41, 0],
          [-0.408, 0.225, 0.319, 10],
          [-0.033, 0.27, 0.33, 8],
          [0.295, 0.24, 0.268, 4],
          [0.712, 0.176, 0.427, 11],
          [-0.82, -0.305, 0.245, 7],
          [-0.528, -0.269, 0.281, 13],
          [-0.188, -0.219, 0.333, 2],
          [0.208, -0.223, 0.309, 9],
          [0.571, -0.272, 0.24, 1],
          [0.861, -0.328, 0.208, 5],
        ]
      : [
          [-0.851, 0.237, 0.306, 6],
          [-0.49, 0.26, 0.267, 3],
          [-0.126, 0.197, 0.384, 14],
          [0.283, 0.165, 0.307, 1],
          [0.686, 0.21, 0.343, 12],
          [-0.768, -0.222, 0.356, 5],
          [-0.355, -0.246, 0.298, 15],
          [0.056, -0.251, 0.27, 10],
          [0.38, -0.301, 0.217, 7],
          [0.762, -0.236, 0.39, 9],
        ]
  layouts.forEach(([u, v, w, id], i) => {
    const h = (w * 4) / 3
    const sheet = group(a, u, v, 0.052 + i * 0.00052)
    sheet.rotation.z = 0.091 * Math.sin(7.77 * i + x)
    const geom = new T.PlaneGeometry(w, h, 6, 7)
    const { position, uv } = geom.attributes
    for (let k = 0; k < uv.count; k++) {
      const q = uv.getX(k),
        r = uv.getY(k)
      position.setZ(k, (1 - r) ** 4 * (0.006 + 0.013 * q * q) + 0.007 * (q - 0.5) ** 2)
      uv.setXY(k, ((id % 4) + 0.006 + 0.988 * q) / 4, 1 - (Math.floor(id / 4) + 0.994 - 0.988 * r) / 4)
    }
    geom.computeVertexNormals()
    mesh(sheet, geom, paper, 0, 0, 0)
    stud(sheet, i % 3 === 1 ? alarm : porcelain, 0.018 * Math.sin(i), h / 2 - 0.016, 0.005, 0.007, 0.009, 8)
  })
}
function clock(p) {
  const a = group(p, 2.31, 2.325, 0.052)
  stud(a, black, 0, 0, 0, 0.169, 0.091, 42)
  stud(a, steel, 0, 0, 0.05, 0.162, 0.02, 42)
  const map = canvas(384, 384, (c) => {
    c.fillStyle = '#fffaf2'
    c.fillRect(0, 0, 384, 384)
    c.translate(192, 192)
    c.fillStyle = '#18201f'
    c.font = 'bold 33px sans-serif'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    for (let i = 1; i <= 60; i++) {
      const theta = (PI * i) / 30
      c.save()
      c.rotate(theta)
      c.fillRect(-1, -182, i % 5 ? 2 : 4, i % 5 ? 8 : 16)
      c.restore()
      if (i % 5 === 0) c.fillText(i / 5, 142 * Math.sin(theta), -142 * Math.cos(theta))
    }
    for (const [a, w, len] of [
      [3.49, 9, 95],
      [4.19, 6, 129],
      [0.81, 3, 141],
    ]) {
      c.save()
      c.rotate(a)
      if (w === 3) c.fillStyle = '#a32324'
      c.fillRect(-w / 2, -len, w, len + 15)
      c.restore()
    }
  })
  mesh(a, new T.CircleGeometry(0.153, 42), mat(0xffffff, 0.33, 0, { map }), 0, 0, 0.062)
}
function returnAir(p, x) {
  const a = group(p, x, 3.45, 0.279)
  box(a, bronze, 0, 0, 0, 1.02, 0.181, 0.013)
  box(a, black, 0, 0, 0.009, 0.984, 0.15, 0.009)
  for (let i = -3; i < 4; i++) box(a, matte, 0, i * 0.02, 0.018, 0.984, 0.008, 0.017).rotation.x = -0.48
  for (let i = -1; i < 2; i++) box(a, bronze, 0.311 * i, 0, 0.019, 0.009, 0.155, 0.021)
}
function counter(p) {
  box(p, edge, 0, 1.635, 0.062, 2.43, 1.46, 0.119)
  box(p, steel, 0, 1.65, 0.125, 2.31, 1.32, 0.025)
  for (let i = -22; i < 23; i++) box(p, matte, 0, 1.65 + i * 0.028, 0.14, 2.31, 0.003, 0.004)
  box(p, oak, 0, 0.975, 0.213, 2.58, 0.065, 0.44, 0.006)
  box(p, tawny, 0, 0.937, 0.215, 2.56, 0.014, 0.423)
  box(p, steel, 0, 1.043, 0.147, 2.307, 0.065, 0.021)
  box(p, steel, 0, 2.28, 0.154, 2.307, 0.104, 0.052)
  for (const j of [-1, 1]) {
    box(p, matte, j * 1.132, 1.65, 0.153, 0.048, 1.315, 0.045)
    box(p, steel, j * 1.132, 1.65, 0.179, 0.041, 1.316, 0.008)
    for (let y of [1.126, 1.634, 2.185]) stud(p, bronze, j * 1.132, y, 0.186, 0.005, 0.004, 6)
    tube(
      p,
      matte,
      [
        [j * 0.63, 1.05, 0.151],
        [j * 0.63, 1.05, 0.198],
        [j * 0.57, 1.05, 0.207],
        [j * 0.49, 1.05, 0.198],
        [j * 0.49, 1.05, 0.151],
      ],
      0.009,
    )
    for (const x of [0.288, 1.058]) {
      box(p, matte, x * j, 0.754, 0.081, 0.048, 0.333, 0.02)
      box(p, matte, x * j, 0.912, 0.22, 0.048, 0.021, 0.314)
      box(p, matte, x * j, 0.761, 0.22, 0.029, 0.398, 0.027).rotation.x = 0.776
    }
  }
  stud(p, bronze, 0, 1.044, 0.163, 0.021, 0.012)
  box(p, black, 0, 1.044, 0.171, 0.005, 0.018, 0.002)
  label(p, 0, 2.28, 0.182, 0.169, 0.048, '#203934', '#fff', ['KITCHENETTE'], 98)
}
export function gallery(p, block, carpet, floor) {
  const a = group(p, 6.1, 0, 0, -PI / 2)
  box(a, wood(0x966337, 8, 0.41), 0, 3.444, 0, 21.96, 0.466, 0.55)
  box(a, tawny, 0, 3.212, 0, 21.96, 0.024, 0.565)
  box(a, bronze, 0, 3.625, 0, 21.96, 0.018, 0.56)
  for (const x of [-9.81, -6.585, -2.195, 2.195, 6.585, 9.81]) returnAir(a, x)
  for (let i of [-2, -1, 0, 1, 2]) {
    const x = i * 4.39
    box(a, blue, x, 1.667, 0, 0.529, 3.326, 0.529)
    box(a, sand, x, 0.825, 0, 0.549, 1.65, 0.549)
    for (const [y, w, h, m] of [
      [1.656, 0.582, 0.048, edge],
      [1.686, 0.596, 0.014, oak],
      [1.626, 0.571, 0.014, tawny],
      [0.112, 0.567, 0.223, rubber],
      [0.241, 0.581, 0.031, bronze],
      [3.182, 0.555, 0.04, tawny],
    ]) {
      box(a, m, x, y, 0, w, h, w, 0.004)
    }
    if (i % 2 === 1 || i === -1) {
      cylinder(a, matte, x, 2.274, 0.281, 0.008, 1.852, 8)
      for (const y of [1.482, 1.906, 2.82]) box(a, steel, x, y, 0.291, 0.037, 0.022, 0.014)
    }
    power(a, x, 1.29, 0.279)
    block(6.1, x, 0.58, 0.58)
  }
  const baluster = new T.LatheGeometry(
    [
      [0.027, 0],
      [0.027, 0.104],
      [0.035, 0.119],
      [0.035, 0.135],
      [0.024, 0.144],
      [0.023, 0.182],
      [0.029, 0.197],
      [0.036, 0.221],
      [0.037, 0.263],
      [0.029, 0.293],
      [0.023, 0.311],
      [0.025, 0.346],
      [0.028, 0.36],
      [0.026, 0.376],
      [0.018, 0.394],
      [0.021, 0.516],
      [0.032, 0.562],
      [0.039, 0.597],
      [0.04, 0.619],
      [0.033, 0.644],
      [0.023, 0.662],
      [0.023, 0.705],
      [0.036, 0.725],
      [0.036, 0.741],
      [0.03, 0.752],
      [0.03, 0.83],
    ].map((q) => new T.Vector2(...q)),
    10,
  )
  for (let j of [-1, 1]) {
    const x = j * 6.585
    box(a, wood(0xc38748, 3, 0.67), x, 0.229, 0, 3.83, 0.458, 0.51)
    box(a, rubber, x, 0.052, 0.259, 3.83, 0.104, 0.012)
    for (let i = -8; i < 9; i++) box(a, tawny, x + i * 0.221, 0.274, 0.256, 0.003, 0.334, 0.002)
    box(a, oak, x, 0.463, 0, 3.844, 0.041, 0.57, 0.008)
    box(a, edge, x, 0.504, 0, 3.844, 0.05, 0.132, 0.005)
    box(a, tawny, x, 1.323, 0, 3.844, 0.04, 0.087, 0.006)
    box(a, edge, x, 1.367, 0, 3.844, 0.061, 0.119, 0.021)
    box(a, oak, x, 1.343, 0, 3.844, 0.01, 0.116)
    for (let k = -11; k <= 11; k++) mesh(a, baluster, edge, x + k * 0.158, 0.512, 0)
    for (let k of [-1, 1]) {
      const sx = x + k * 1.833
      box(a, tawny, sx, 0.964, 0, 0.102, 0.92, 0.102, 0.005)
      box(a, edge, sx, 1.422, 0, 0.128, 0.047, 0.128, 0.009)
      mesh(a, new T.SphereGeometry(0.057, 12, 9), edge, sx, 1.489, 0)
    }
    block(6.1, x, 0.52, 4.39)
  }
  const tread = mat(0xaaa99d, 0.89, 0, {
    map: tex('carpet.jpg', 1, 0.12),
    bumpMap: tex('carpet.jpg', 1, 0.12, false),
    bumpScale: 0.0011,
  })
  tread.userData.albedo = carpet.userData.albedo
  for (const [x, w] of [
    [-9.88, 2.18],
    [-2.195, 4.39],
    [2.195, 4.39],
    [9.88, 2.18],
  ]) {
    for (let i = 0; i < 3; i++) {
      const y = ((i + 1) * 0.46) / 3,
        z = 0.76 - 0.31 * i
      box(a, tread, x, y / 2, z - 0.155, w, y, 0.31)
      box(a, tawny, x, y - 0.014, z + 0.003, w, 0.028, 0.024)
      box(a, matte, x, y + 0.002, z - 0.017, w, 0.006, 0.068)
      for (const k of [0, 1, 2, 3]) box(a, rubber, x, y + 0.006, z + 0.004 - k * 0.014, w, 0.004, 0.008)
      for (let k = -2; k <= 2; k++)
        cylinder(a, steel, x + k * w * 0.214, y + 0.009, z - 0.006, 0.004, 0.002, 6)
    }
  }
  box(a, tawny, 0, 0.225, -2.52, 21.96, 0.45, 4.76)
  plane(a, floor, 0, 0.46, -2.53, 21.96, 4.72, 0, -PI / 2, 0.066)
  const wall = group(a, 0, 0.46, -4.88)
  box(wall, butter, 0, 1.6, -0.08, 21.96, 3.2, 0.16)
  wainscot(wall, 0, 0, 14.88, 0, 1.02)
  const glass = wiredGlass(),
    paper = flyerPaper()
  for (let j of [-1, 1]) {
    wainscot(wall, j * 10.3, 0, 1.36, 0, 1.02)
    doors(wall, j * 8.53, glass)
    noticeboard(wall, j * 4.46, paper)
  }
  clock(wall)
  counter(wall)
  block(10.78, 0, 0.42, 2.6)
  for (let x of [-2, 2, -6.5, 6.5]) power(wall, x, 0.82, 0.044)
}
