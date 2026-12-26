import * as T from 'three'
import { courtTrees, parkTrees, frontTrees, gardenShrubs } from './planting.js'
import { canvas, fileTexture, group, mesh } from './kit.js'

const right = Math.PI / 2
const texture = (file, colorSpace) => fileTexture('outside/' + file, colorSpace)
const basic = (params) => new T.MeshBasicMaterial(params)

function sky(parent) {
  const g = new T.PlaneGeometry(1, 1, 120, 58)
  const pos = g.attributes.position
  const uv = g.attributes.uv
  for (let i = 0; i < pos.count; i++) {
    const lon = (uv.getX(i) - 0.5) * 2 * Math.PI
    uv.setX(i, lon / 4.7 + 0.5)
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
  mat.map.wrapS = T.MirroredRepeatWrapping
  mat.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace(
      '#include <project_vertex>',
      `
      vec4 mvPosition = vec4(mat3(viewMatrix) * position, 1.);
      gl_Position = (projectionMatrix * mvPosition).xyww;
    `,
    )
    s.fragmentShader = s.fragmentShader.replace(
      '#include <map_fragment>',
      `
      vec2 skyUV=vMapUv;
      float altitude = min((skyUV.y-.11039)/.88961,1.);
      float aroundSun=1.-smoothstep(.02,.145,length((skyUV-vec2(.60203,.31136))*vec2(2.92,1.)));
      float height=mix(.195+max(.56*altitude,4.37*altitude),.512+.488*altitude,smoothstep(.066,.116,altitude));
      skyUV.y = mix(height,skyUV.y,aroundSun);
      vec3 fourthRootRadiance = texture2D(map, skyUV).rgb;
      float seam = smoothstep(.52, .668, abs(vMapUv.x-.5));
      fourthRootRadiance = mix(fourthRootRadiance,texture2D(map, vec2(1.-skyUV.x,skyUV.y)).rgb,.5*seam);
      fourthRootRadiance = mix(fourthRootRadiance,vec3(.739,.632,.573),(.18+.35*smoothstep(.02,.095,altitude))*(1.-aroundSun)*(1.-smoothstep(-.05,.36,altitude)));
      vec3 sqrtRadiance = fourthRootRadiance * fourthRootRadiance;
      vec3 radiance = sqrtRadiance * sqrtRadiance;
      vec2 d = (vMapUv - vec2(.60203, .31136)) * vec2(4.4, 1.77);
      float glow = exp(-dot(d,d)*590.);
      diffuseColor.rgb = 4.9 * radiance * vec3(.46,.89,1.52) + vec3(13., 7., 2.) * glow;
    `,
    )
  }
  const dome = mesh(parent, g, mat, 0, 0, 0)
  dome.frustumCulled = false
  dome.renderOrder = 1000
  return dome
}

function treeLine(parent, centerZ, rows) {
  const canopy = basic({
    color: new T.Color(1.54, 1.78, 1.21),
    map: texture('jacaranda.webp'),
    alphaTest: 0.36,
    side: T.DoubleSide,
  })
  const stand = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1),
    canopy,
    rows.reduce((n, row) => n + row[3], 0),
  )
  const tree = new T.Object3D()
  let index = 0
  for (const [x, z, yaw, count] of rows) {
    for (let i = 0; i < count; i++) {
      const h = 9 + 5.6 * Math.sin(i * 1.08 + 1) ** 2
      const along = i * 8.9,
        across = Math.cos(4.3 * i) * 2.4
      const tx = x + along * Math.cos(yaw) + across * Math.sin(yaw)
      const tz = z - along * Math.sin(yaw) + across * Math.cos(yaw)
      tree.position.set(tx, h * 0.481, tz)
      tree.scale.set(h * 1.328, h, 1)
      tree.rotation.y = Math.atan2(3 - tx, centerZ - tz) + (i % 2) * Math.PI + 0.18 * Math.sin(i * 1.73)
      tree.updateMatrix()
      stand.setMatrixAt(index++, tree.matrix)
    }
  }
  parent.add(stand)
}

export function campus(scene, breeze, nearTrees) {
  const dome = sky(scene)
  const garden = group(scene, 0, 0, 0)
  const street = group(scene, 0, 0, 0)
  treeLine(garden, -27, [
    [-60, -74, 0, 16],
    [-62, 8, right, 3],
    [-62, -26, right, 7],
    [66, -75, -right, 7],
    [66, -11, -right, 5],
    [-42, -61, 0, 11],
    [38, 5, 0, 4],
  ])
  treeLine(street, 43, [
    [-34, 59, Math.PI, 5],
    [69, 61, Math.PI, 5],
    [-68, 34, 0, 3],
    [53, 34, 0, 4],
    [68, 34, -right, 1],
    [67, 59, -right, 1],
    [-66, 58, right, 1],
    [-65, 36, right, 1],
  ])
  const groundShade = basic({
    map: canvas(96, 96, (ctx) => {
      const fade = ctx.createRadialGradient(48, 48, 0, 48, 48, 48)
      fade.addColorStop(0, '#100d05da')
      fade.addColorStop(0.24, '#130e0697')
      fade.addColorStop(0.53, '#1d190938')
      fade.addColorStop(1, '#1c1c0b00')
      ctx.fillStyle = fade
      ctx.fillRect(0, 0, 96, 96)
    }),
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -3,
  })
  function undergrowth(parent, sites) {
    const contact = new T.InstancedMesh(new T.PlaneGeometry(1, 1), groundShade, sites.length)
    const placement = new T.Object3D()
    placement.rotation.x = -right
    for (const [i, [x, z, r]] of sites.entries()) {
      placement.position.set(x, 0.00015, z)
      placement.scale.set(r * 1.56, r * 1.48, 1)
      placement.updateMatrix()
      contact.setMatrixAt(i, placement.matrix)
    }
    contact.layers.set(1)
    parent.add(contact)
  }
  undergrowth(garden, [...courtTrees, ...parkTrees, ...gardenShrubs.map(([x, z, r]) => [x, z, 2.16 * r])])
  undergrowth(street, frontTrees)
  nearTrees(garden, breeze, courtTrees, true)
  nearTrees(garden, breeze, parkTrees)
  nearTrees(street, breeze, frontTrees)
  return { garden, street, dome }
}
