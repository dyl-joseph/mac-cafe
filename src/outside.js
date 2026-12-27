import { campus } from './campus.js'
import { barkLength, gardenShrubs } from './planting.js'
import { font } from './font.js'
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { canvas, fileTexture, group, mesh } from './kit.js'

const trees = [
  // Depth into the lawn, position along the wall, crown height
  [9.5, 6.2, 11.8],
  [12.4, -14, 13.9],
  [18.4, -2.2, 10],
  [23.5, 12.1, 17],
  [11.9, 19.4, 12.3],
  [20.5, -24.3, 15],
]
const poles = [-11.8, -3.95, 10.4]
const right = Math.PI / 2
const texture = (file, colorSpace) => fileTexture('outside/' + file, colorSpace)
const basic = (params) => new T.MeshBasicMaterial(params)

// The environment is encoded in linear RGB with a fourth-root curve. Keep
// the disk and halo brighter than the camera white point until tone mapping.
function sky(parent) {
  const g = new T.PlaneGeometry(1, 1, 120, 58)
  const pos = g.attributes.position
  const uv = g.attributes.uv
  for (let i = 0; i < pos.count; i++) {
    const lon = (uv.getX(i) - 0.5) * 4.7
    const lat = (1 - ((1 - uv.getY(i)) * 1540) / 1370) * right
    const r = Math.cos(lat)
    pos.setXYZ(i, -r * Math.cos(lon), Math.sin(lat), -r * Math.sin(lon))
  }
  const mat = basic({
    map: texture('grove.jpg', T.NoColorSpace),
    side: T.DoubleSide,
    depthWrite: false,
    fog: false,
  })
  mat.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace(
      '#include <project_vertex>',
      `
      vec4 mvPosition = vec4(mat3(modelViewMatrix) * position, 1.);
      gl_Position = (projectionMatrix * mvPosition).xyww;
    `,
    )
    s.fragmentShader = s.fragmentShader.replace(
      '#include <map_fragment>',
      `
      vec3 radiance = texture2D(map, vMapUv).rgb;
      radiance *= radiance;
      vec2 d = (vMapUv - vec2(.60203, .31136)) * vec2(4.4, 1.77);
      float glow = exp(-dot(d,d)*590.);
      diffuseColor.rgb = 16. * radiance * radiance + vec3(13., 7., 2.) * glow;
    `,
    )
  }
  const dome = mesh(parent, g, mat, 0, 0, 0)
  dome.frustumCulled = false
  dome.renderOrder = 1000
}

function lawn(parent) {
  const map = texture('lawn.jpg')
  map.flipY = false
  map.anisotropy = 8
  const ground = basic({ map, color: new T.Color(2.55, 2.55, 2.75), fog: false })
  const shade = texture('canopy.webp', T.NoColorSpace)
  shade.format = T.RGFormat
  shade.flipY = false
  shade.anisotropy = 4
  const turfDetail = texture('grass.webp')
  turfDetail.wrapS = turfDetail.wrapT = T.RepeatWrapping
  turfDetail.anisotropy = 4
  ground.onBeforeCompile = (s) => {
    s.uniforms.canopyShade = { value: shade }
    s.uniforms.cover = { value: turfDetail }
    s.fragmentShader =
      'uniform sampler2D canopyShade,cover;\n' +
      s.fragmentShader.replace(
        '#include <map_fragment>',
        `
      #include <map_fragment>
      vec2 lawnUv=vMapUv*vec2(48.,32.);
      vec2 shadeUv=vec2((lawnUv.x-8.)/32.,lawnUv.y/16.);
      float sunlit=texture2D(canopyShade,shadeUv).g;
      sunlit=mix(1.,sunlit,smoothstep(.0,.012,min(shadeUv.x,1.-shadeUv.x)));
      vec3 shadowTint=vec3(.125,.24,.48);
      diffuseColor.rgb*=mix(shadowTint,vec3(1.),sunlit);
      float road=min(abs(lawnUv.x-33.15)-1.38,abs(lawnUv.y-3.94)-1.24);
      float turf=smoothstep(.0,.08,road);
      diffuseColor.rgb*=mix(vec3(.94,.95,.99),vec3(.61,.59,.65),turf);
      diffuseColor.rgb+=vec3(.041,.028,.024);
      float detail=texture2D(cover,lawnUv*.435).g;
      float overcast=texture2D(cover,lawnUv*.031).g;
      diffuseColor.rgb*=mix(1.,.78+overcast*.96,turf);
      diffuseColor.rgb*=1.+(detail-.211)*mix(.31,2.38,turf);
      float mulch=1.-smoothstep(.65,.97,abs(lawnUv.y-1.23)+.24*detail);
      mulch*=1.-smoothstep(31.26,31.56,lawnUv.x+.21*detail);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.14,.077,.034)*(.33+detail*3.),mulch);
    `,
      )
  }
  const plane = mesh(parent, new T.PlaneGeometry(48, 32), ground, -16, -0.04, 0)
  plane.rotation.set(-right, right, 0, 'YXZ')

  const foliage = texture('jacaranda.webp')
  const leaves = basic({
    color: new T.Color(2.65, 2.34, 1.78),
    map: foliage,
    transparent: true,
    alphaTest: 0.04,
    depthWrite: false,
    fog: false,
  })
  leaves.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      '#include <map_fragment>',
      `
      #include <map_fragment>
      diffuseColor.rgb += vec3(.047, .038, .028);
    `,
    )
  }
  for (const [x, z, h] of trees) {
    const billboard = mesh(parent, new T.PlaneGeometry(h * 1.328, h), leaves, -x, h * 0.474 - 0.04, z)
    billboard.rotation.y = right + Math.atan2(z, x + 6) * 0.72
    if (x > 12 && x < 20) billboard.scale.x = -1
    billboard.renderOrder = -2
  }
}

// Black bell-shaped fixtures like the ones alongside the UNT campus walks.
function lighting(parent) {
  const banner = canvas(256, 512, (ctx, w, h) => {
    const green = ctx.createLinearGradient(0, 0, w, h)
    green.addColorStop(0, '#00543e')
    green.addColorStop(0.6, '#04865b')
    green.addColorStop(1, '#00693e')
    ctx.fillStyle = green
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = '#048255'
    for (let i = 0; i < 4; i++) {
      ctx.beginPath()
      ctx.moveTo(0, 280 + i * 54)
      ctx.lineTo(w, 120 + i * 54)
      ctx.lineTo(w, 140 + i * 54)
      ctx.lineTo(0, 300 + i * 54)
      ctx.fill()
    }
    ctx.fillStyle = '#fff7da'
    ctx.textAlign = 'center'
    ctx.font = font(100, 'bold')
    ctx.fillText('UNT', 128, 132)
    ctx.font = font(24, 'bold')
    ctx.fillText('NORTH TEXAS', 128, 450)
  })
  const banners = basic({ map: banner, color: new T.Color(1.33, 1.05, 0.85) })
  const pieces = []
  const shade = [
    [0, 4.05],
    [0.045, 4.05],
    [0.06, 4.01],
    [0.084, 3.97],
    [0.091, 3.86],
    [0.106, 3.86],
    [0.106, 3.84],
    [0.091, 3.83],
    [0.112, 3.77],
    [0.234, 3.71],
    [0.26, 3.689],
    [0.26, 3.67],
    [0, 3.67],
  ]
  const stand = [
    [0.13, 0],
    [0.13, 0.1],
    [0.114, 0.11],
    [0.101, 0.37],
    [0.075, 0.43],
    [0.075, 0.49],
    [0.054, 0.495],
    [0.042, 4.102],
    [0.038, 4.126],
    [0, 4.15],
  ]
  const lathe = (pts) =>
    new T.LatheGeometry(
      pts.map(([x, y]) => new T.Vector2(x, y)),
      16,
    ).toNonIndexed()
  for (const z of poles) {
    const x = -5.46
    pieces.push(lathe(stand).translate(x, 0, z), lathe(shade).translate(x + 0.48, 0, z))
    pieces.push(new T.BoxGeometry(0.5, 0.045, 0.05).toNonIndexed().translate(x + 0.236, 4.047, z))
    for (const y of [2.02, 3.36])
      pieces.push(new T.BoxGeometry(0.035, 0.035, 0.78).toNonIndexed().translate(x, y, z - 0.375))
    mesh(parent, new T.PlaneGeometry(0.66, 1.32), banners, x, 2.69, z - 0.405).rotation.y = right
  }
  const lamp = mergeGeometries(pieces)
  const { normal, position } = lamp.attributes
  const tint = new Float32Array(normal.count * 3)
  for (let i = 0; i < normal.count; i++) {
    const x = normal.getX(i),
      y = normal.getY(i),
      z = normal.getZ(i)
    const sky = 0.029 + 0.13 * Math.max(0, y)
    const edge = 0.046 * Math.pow(1 - Math.abs(x), 4)
    const glint = 0.4 * Math.pow(Math.max(0, 0.31 * x + 0.05 * y - 0.948 * z), 30)
    const haze = 0.012 * position.getY(i)
    tint.set(
      [
        sky * 0.78 + edge + glint + haze,
        sky * 0.84 + edge * 0.75 + glint * 0.73 + haze * 0.68,
        sky + edge * 0.6 + glint * 0.42 + haze * 0.38,
      ],
      i * 3,
    )
  }
  lamp.setAttribute('color', new T.BufferAttribute(tint, 3))
  mesh(parent, lamp, basic({ vertexColors: true, side: T.DoubleSide }), 0, -0.05, 0)
}

// Surrounding brick halls give the campus a second depth plane.
function quad(parent) {
  const dorm = texture('dorm.webp')
  dorm.anisotropy = 4
  const front = basic({ map: dorm, color: new T.Color(1.5, 1.4, 1.31) })
  const flank = basic({ map: dorm, color: new T.Color(1.9, 1.54, 1.17), side: T.DoubleSide })
  const hedge = basic({
    map: texture('hedge.webp'),
    alphaTest: 0.45,
    side: T.DoubleSide,
    color: new T.Color(0.81, 0.85, 0.82),
  })
  const building = new T.PlaneGeometry(23.04, 9.6)
  mesh(parent, building, front, -29.8, 4.76, -10.59).rotation.y = right
  mesh(parent, building, flank, -41.32, 4.76, 0.93)
  mesh(parent, building, flank, -18.83, 4.76, 22)
  // Deep limestone cornice and separate projecting stone sills break up the
  // flat silhouette of the background hall when viewed along the footpath.
  const masonry = []
  function ledge(x, y, z, w, h, d) {
    masonry.push(new T.BoxGeometry(w, h, d).translate(x, y, z))
  }
  ledge(-29.65, 9.48, -10.59, 0.46, 0.12, 23.44)
  ledge(-29.72, 9.33, -10.59, 0.25, 0.17, 23.16)
  ledge(-29.76, 6.24, -10.59, 0.15, 0.11, 23.12)
  for (let k = 0; k < 8; k++) {
    const z = -10.59 + 10.08 - k * 2.88
    for (const y of [0.66, 3.98, 6.56]) {
      if (k === 3 && y < 1) continue
      ledge(-29.74, y, z, 0.2, 0.08, 1.59)
    }
  }
  const trim = mergeGeometries(masonry)
  const n = trim.attributes.normal
  const rgb = new Float32Array(n.count * 3)
  for (let j = 0; j < n.count; j++) {
    const d = 0.44 + 0.27 * n.getY(j) + 0.14 * n.getZ(j)
    rgb.set([d, d * 0.78, d * 0.64], 3 * j)
  }
  trim.setAttribute('color', new T.BufferAttribute(rgb, 3))
  mesh(parent, trim, basic({ vertexColors: true }), 0, 0, 0)
  const g = new T.PlaneGeometry(11.68, 1.64)
  for (const z of [-15.95, -2, 9.6, 21.1]) mesh(parent, g, hedge, -28.8, 0.72, z).rotation.y = right
  for (const z of [-21, 20.72]) {
    for (const x of [-4.6, -16, -27.5]) mesh(parent, g, hedge, x, 0.72, z)
  }
}
export function outside(scene, breeze, plan) {
  if (!plan) return campus(scene, breeze, nearTrees)
  const parent = group(scene, plan.width / 2, 0, plan.windowZ, plan.courtyardYaw)
  parent.translateZ(-1.83)
  parent.name = 'Campus'
  sky(parent)
  lawn(parent)
  quad(parent)
  lighting(parent)
  nearTrees(parent, breeze)
  return parent
}
// Real branches in front of the distant photographed canopy. Each spray
// starts at a twig tip. The trunk, roots and crown are two draw calls per grove.
function nearTrees(parent, breeze, trees, hedge = false) {
  const V = T.Vector3
  const v = (x, y, z) => new V(x, y, z)
  const sun = v(-1, 0.42, -0.52).normalize()
  let state = 17639
  const random = () => (state = (state * 16807) % 2147483647) / 2147483647
  const grove = trees ?? [
    [-6.78, -6.53, 1.08],
    [-5.96, 2.62, 0.92],
    [-6.24, 12.05, 1.21],
  ]
  // Each quad emits six vertices of eight floats. Count the trunk, roots, arms and twigs.
  const treeQuads = 14 * 12 + 7 * 5 * 7 + 9 * 7 * 7 + 9 * 6 * 4 * 5
  const shrubs = hedge ? 12 + gardenShrubs.length : 0
  const wood = new Float32Array((grove.length * treeQuads + shrubs * 6 * 4 * 5) * 6 * 8)
  const sprays = grove.length * 9 * 6 * 9 + shrubs * 193 + (trees ? 0 : 15 * 136)
  const cards = new Float32Array(sprays * 6 * 8)
  let woodOffset = 0
  let cardOffset = 0
  const across = v(1, 0, 0)
  const up = v(0, 1, 0)
  function twig(pos, dir, amt, base) {
    const w = amt * (0.77 + random() * 0.57)
    const page = Math.floor(random() * 4)
    const facing = v(random() - 0.5, random() - 0.5, random() - 0.5).normalize()
    const side = facing.cross(dir).normalize()
    const light = (0.19 + random() ** 2.1 * 2.48) * base
    for (const [u, t] of [
      [0, 0],
      [1, 0],
      [1, 1],
      [1, 1],
      [0, 1],
      [0, 0],
    ]) {
      const p = pos
        .clone()
        .addScaledVector(dir, t * w)
        .addScaledVector(side, (u - 0.5) * w)
      const m = light * (0.27 + 0.79 * t)
      cards[cardOffset++] = p.x
      cards[cardOffset++] = p.y
      cards[cardOffset++] = p.z
      cards[cardOffset++] = ((page % 2) + u) * 0.5
      cards[cardOffset++] = (Math.floor(page / 2) + t) * 0.5
      cards[cardOffset++] = m * 1.16
      cards[cardOffset++] = m * 0.93
      cards[cardOffset++] = m * 0.32
    }
  }
  function limb(points, radius, steps, n) {
    const spline = new T.CatmullRomCurve3(points)
    const pts = spline.getPoints(steps)
    let last
    const dist = barkLength(spline)
    let prev
    for (let j = 0; j <= steps; j++) {
      let t = j / steps
      const p = pts[j]
      const tangent = pts[Math.min(j + 1, steps)]
        .clone()
        .sub(pts[Math.max(0, j - 1)])
        .normalize()
      const axis = tangent
        .clone()
        .cross(prev || across)
        .normalize()
      const cross = axis.clone().cross(tangent)
      prev = cross
      const ring = []
      for (let i = 0; i <= n; i++) {
        const angle = (i * Math.PI * 2) / n
        const r =
          radius *
          (1 - 0.86 * t ** 1.38) *
          (1 + 0.058 * Math.cos(angle * 5 + 7 * t)) *
          (1 + (radius > 0.17 ? 0.36 : 0) * Math.exp(-12 * t))
        const normal = cross.clone().multiplyScalar(Math.cos(angle)).addScaledVector(axis, Math.sin(angle))
        const pos = p.clone().addScaledVector(normal, r)
        const back = Math.max(0, normal.dot(sun))
        const bounce = (0.46 + 0.25 * normal.y) * Math.min(1, 0.36 + p.y)
        ring.push([
          pos.x,
          pos.y,
          pos.z,
          i / n,
          (dist * t) / (9.2 * radius),
          bounce + back * 3.2,
          bounce + back * 1.8,
          bounce + back * 0.62,
        ])
      }
      if (j > 0)
        for (let i = 0; i < n; i++)
          for (const b of [last[i], last[i + 1], ring[i], ring[i], last[i + 1], ring[i + 1]]) {
            wood.set(b, woodOffset)
            woodOffset += 8
          }
      last = ring
    }
    return spline
  }
  for (const [x, z, size] of grove) {
    const base = v(x, -0.11, z)
    const top = base.clone().add(v(0.24 * random(), 3.44 * size, -0.35))
    const trunk = limb(
      [base, base.clone().add(v(-0.12, 0.94, 0.04)), base.clone().add(v(0.05, 2.13 * size, -0.08)), top],
      0.195 * size,
      14,
      12,
    )
    const offset = random() * Math.PI
    for (let i = 0; i < 7; i++) {
      const a = i * 0.897 + offset
      const reach = v(Math.cos(a), 0, Math.sin(a))
      limb(
        [
          base.clone().addScaledVector(up, 0.38),
          base.clone().addScaledVector(reach, 0.23).addScaledVector(up, 0.128),
          base.clone().addScaledVector(reach, 0.63),
        ],
        0.073,
        5,
        7,
      )
    }
    for (let i = 0; i < 9; i++) {
      const a = i * 2.401 + offset
      const pos = trunk.getPoint(0.49 + i * 0.063)
      const reach = v(Math.cos(a), 0, Math.sin(a))
      const horiz = 2.26 * size * (1 - 0.052 * i)
      const height = 1.03 + i * 0.18 + random() * 0.4
      const path = [pos]
      for (let j = 1; j <= 4; j++) {
        const u = j / 4
        path.push(
          pos
            .clone()
            .addScaledVector(reach, horiz * u)
            .addScaledVector(up, height * (u * 0.4 + Math.sqrt(u) * 0.6))
            .add(v((random() - 0.5) * 0.25, (random() - 0.5) * 0.32, (random() - 0.5) * 0.25)),
        )
      }
      let arm = limb(path, 0.097 * size * (1 - 0.066 * i), 7, 7)
      for (let k = 0; k < 6; k++) {
        let b = a + (k % 2 ? 1 : -1) * (0.35 + random() * 1.15)
        let q = arm.getPoint(0.33 + k * 0.132)
        let aim = v(Math.cos(b), random() * 0.92 - 0.21, Math.sin(b)).normalize()
        let end = q.clone().addScaledVector(aim, 0.68 + random() * 0.94)
        let mid = q
          .clone()
          .lerp(end, 0.52)
          .add(v(0.22 * random(), 0.14, 0.17 * (random() - 0.5)))
        let stick = limb([q, mid, end], 0.03 * size, 4, 5)
        for (let l = 0; l < 9; l++) {
          const root = stick.getPoint(0.34 + random() * 0.66)
          const spread = aim
            .clone()
            .add(v(random() * 1.84 - 0.92, random() * 2.1 - 1.18, random() * 1.84 - 0.92))
            .normalize()
          twig(root, spread, 0.71 * size, 0.69 + 0.25 * (k / 5) + 0.19 * random())
        }
      }
    }
  }
  // Staggered clusters of clipped foundation planting by the window sills.
  if (!trees) {
    for (let t = 0; t < 15; t++) {
      const z = -6.67 + 1.27 * t
      const h = 0.64 + 0.33 * random()
      const radius = 0.63 + 0.15 * random()
      const x = -(1.17 + random() * 0.22)
      shrub(x, z, radius, h, 136)
    }
  }
  const planting = []
  if (hedge) {
    for (let j = 0; j < 12; j++)
      planting.push([
        -7.27 - 0.22 * random(),
        -6.75 + 1.216 * j,
        0.63 + 0.15 * random(),
        0.64 + 0.33 * random(),
      ])
    planting.push(...gardenShrubs)
  }
  for (const [x, z, radius, h] of planting) {
    for (let j = 0; j < 6; j++) {
      const theta = j * 2.4
      const root = v(x, 0.012, z)
      const stem = root
        .clone()
        .add(v(0.234 * radius * Math.cos(theta), 0.275 * h, 0.231 * radius * Math.sin(theta)))
      const tip = root
        .clone()
        .add(v(0.822 * radius * Math.cos(theta), 0.602 * h, 0.827 * radius * Math.sin(theta)))
      limb([root, stem, tip], 0.021, 4, 5)
    }
    shrub(x, z, radius, h, 193)
  }
  function shrub(x, z, radius, h, count) {
    for (let n = 0; n < count; n++) {
      const r = random() ** 0.52
      const a = 2.4 * n
      const dx = r * radius * Math.cos(a),
        dz = r * radius * Math.sin(a)
      const y = trees
        ? h * (1 - 0.57 * r ** 3) * (0.54 + random() * 0.52)
        : h * (1 - 0.51 * r ** 3) * (0.72 + random() * 0.32)
      const dir = v(
        dx + 0.24 * random() - 0.12,
        0.44 + random() * 0.44,
        dz + 0.22 * random() - 0.11,
      ).normalize()
      const tip = v(x + dx, y, z + dz)
      const w = 0.48 + 0.18 * random()
      twig(tip.addScaledVector(dir, -w * 0.68), dir, w, 0.21 + Math.max(0, -dx + 0.46 * y) * 0.91)
    }
  }
  if (woodOffset !== wood.length || cardOffset !== cards.length) throw new Error('Tree vertex count mismatch')
  function batch(data, mat) {
    const g = new T.BufferGeometry(),
      buffer = new T.InterleavedBuffer(data, 8)
    g.setAttribute('position', new T.InterleavedBufferAttribute(buffer, 3, 0))
    g.setAttribute('uv', new T.InterleavedBufferAttribute(buffer, 2, 3))
    g.setAttribute('color', new T.InterleavedBufferAttribute(buffer, 3, 5))
    return mesh(parent, g, mat, 0, 0, 0)
  }
  const bark = texture('bark.webp')
  bark.wrapS = bark.wrapT = T.RepeatWrapping
  batch(wood, basic({ map: bark, vertexColors: true, side: T.DoubleSide })).layers.enable(3)
  const leaves = basic({
    map: texture('branch.webp'),
    vertexColors: true,
    alphaTest: 0.48,
    side: T.DoubleSide,
  })
  leaves.onBeforeCompile = (s) => {
    s.uniforms.sway = { value: 0 }
    leaves.userData.time = s.uniforms.sway
    s.vertexShader =
      'uniform float sway;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      float wind=sin(1.21*sway+position.x*1.23+position.z*.47)+.33*sin(3.6*sway+position.z*1.8);
      transformed.xz+=vec2(.015,.021)*wind*clamp(position.y*.21,0.,1.);
    `,
      )
    s.fragmentShader = s.fragmentShader.replace(
      '#include <map_fragment>',
      `
      #include <map_fragment>
      diffuseColor.rgb += vec3(.025,.022,.011);
    `,
    )
  }
  const crown = batch(cards, leaves)
  crown.layers.enable(4)
  if (!breeze) return
  crown.onBeforeRender = () => {
    if (leaves.userData.time) leaves.userData.time.value = performance.now() * 0.001
  }
}
