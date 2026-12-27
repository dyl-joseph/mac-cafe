import * as T from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { sightlines } from './sight.js'
import {
  aisleX,
  stage,
  zoneAt,
  mailBay,
  gardenHinge,
  entrance,
  cafe,
  smittyBounds,
  screen as display,
  landingHeight,
} from './floor.js'

const wallBaseDepth = 0.85
const reflectionLayer = 5
// Reflections render slightly beyond the screen for rough floors to sample.
const mirrorZoom = 0.86
// Rough floors blur and bend what they reflect.
const mirrorReach = 0.12
const grow = ({ left, right, bottom, top }, by) => ({
  left: left - by,
  right: right + by,
  bottom: bottom - by,
  top: top + by,
})
const zones = ['cafe', 'lobby', 'smitty', 'front', 'park']

// The mail alcove hides its garden door from the rest of the lobby.
function areaAt({ x, z }) {
  const zone = zoneAt(x, z)
  const alcove = x < mailBay.right && z >= mailBay.back && z <= mailBay.shelfWall
  return zone === 'lobby' && alcove ? 'mail' : zone
}

function sealWallBases(scene, walls) {
  const bases = walls.filter(
    ([, back, right, front, fixed]) =>
      fixed && back <= smittyBounds.front && front >= cafe.back && right >= cafe.left,
  )
  const skirt = new T.InstancedMesh(
    new T.BoxGeometry(),
    new T.MeshBasicMaterial({ color: 0x211c18 }),
    bases.length,
  )
  const transform = new T.Matrix4()
  for (const [i, [left, back, right, front]] of bases.entries()) {
    transform.makeScale(right - left, wallBaseDepth, front - back)
    transform.setPosition((left + right) * 0.5, -wallBaseDepth * 0.5, (back + front) * 0.5)
    skirt.setMatrixAt(i, transform)
  }
  skirt.layers.set(reflectionLayer)
  scene.add(skirt)
  return skirt
}

function mirrorGlass(scene, surface) {
  const geometry = surface?.geometry ?? new T.PlaneGeometry(display.width, display.height)
  const glass = new Reflector(geometry, {
    color: surface ? 0xb1b7b5 : 0x656b72,
    textureWidth: 1024,
    textureHeight: 640,
    multisample: 2,
  })
  glass.layers.set(1)
  glass.camera.layers.enable(1)
  if (surface) {
    glass.applyMatrix4(surface.matrix)
    glass.translateZ(0.003)
  } else {
    glass.rotation.y = Math.PI / 2
    glass.position.set(display.x + 0.001, display.y, display.z)
  }
  glass.updateMatrixWorld()
  scene.add(glass)
  return glass
}

export function movingDoors(room, normal) {
  function hinge(id, x, z) {
    const parts = room.children.filter((o) => o.material.userData.hinge === id)
    let previous = 0
    return (angle) => {
      if (previous === angle) return
      previous = angle
      const c = Math.cos(angle),
        s = Math.sin(angle)
      for (const part of parts) {
        part.rotation.y = angle
        part.position.set(x - c * x - s * z, 0, z + s * x - c * z)
      }
    }
  }
  const garden = hinge('garden', gardenHinge.x, gardenHinge.z)
  const { x, z, halfWidth } = entrance
  const left = hinge(-1, x - halfWidth, z + entrance.hinge)
  const right = hinge(1, x + halfWidth, z + entrance.hinge)
  const quarter = Math.PI / 2
  return (eye) => {
    const toGarden = Math.hypot(eye.x - gardenHinge.x, eye.z - mailBay.door)
    const open = quarter * (1 - T.MathUtils.smoothstep(toGarden, 1.35, 2.56))
    garden(-open)
    normal.set(Math.cos(open), Math.sin(open))
    const distance = Math.hypot(eye.x - x, eye.z - z)
    const close = quarter * T.MathUtils.smoothstep(distance, 1.85, 3.34)
    left(close)
    right(-close)
  }
}

export function reflections(scene, { room, walls, plan, loaded, mirror: surface }, yard, renderer) {
  const glass = mirrorGlass(scene, surface)
  const skirt = !plan && sealWallBases(scene, walls)
  const swing = !plan && movingDoors(room, scene.userData.shared.doorNormal.value)
  const { reflected, mirrorProjection, stageImage, stageProjection } = scene.userData.shared
  for (const o of room.children) {
    const finish = o.material.userData.finish
    if (finish === 'maple' || finish === 'pile') {
      o.layers.disable(0)
      o.layers.enable(1)
    }
  }
  const frustum = new T.Frustum()
  const projection = new T.Matrix4()
  // Openings extend below ground to cover their reflections in the floor.
  const opening = (x0, z0, x1, z1) => new T.Box3(new T.Vector3(x0, -3.2, z0), new T.Vector3(x1, 3.2, z1))
  const windows = plan
    ? new T.Box3(
        new T.Vector3((plan.width - plan.window) / 2, plan.sill, plan.windowZ - plan.reveal),
        new T.Vector3((plan.width + plan.window) / 2, plan.head, plan.windowZ),
      )
    : opening(-6.5, -10.3, -6, 10.3)
  const openings = [
    { zones: ['cafe', 'park'], box: windows },
    { zones: ['cafe', 'lobby'], box: opening(7.5, 10.7, 10.85, 11.3) },
    { zones: ['lobby', 'front'], box: opening(7.8, 34, 10.6, 35.2) },
    {
      zones: ['lobby', 'mail'],
      box: opening(7.4, mailBay.back - 0.05, 7.6, mailBay.front + 0.07),
    },
    {
      zones: ['mail', 'park'],
      box: opening(mailBay.left - 1.4, mailBay.door - 0.75, mailBay.left + 0.2, mailBay.door + 0.75),
    },
    {
      zones: ['lobby', 'smitty'],
      box: opening(7.1, 26.3, 7.95, 34.65),
      gap: opening(7.1, 29.8, 7.95, 31.7),
    },
    { zones: ['smitty', 'front'], box: opening(-3.6, 34, 6.3, 35) },
  ]
  const sight = sightlines(openings)
  const glassBounds = new T.Box3().setFromObject(glass)
  // The kiosk glass shows the building mirrored across its own plane.
  const mirrorX = 2 * glass.position.x
  const flip = ({ min, max }) => opening(mirrorX - max.x, min.z, mirrorX - min.x, max.z)
  const reflectedSight = sightlines(
    openings.map(({ zones, box, gap }) => ({
      zones,
      box: flip(box),
      gap: gap && flip(gap),
    })),
  )
  function show(rooms) {
    const visible = {}
    for (const zone of zones) {
      const seen = rooms.has(zone) || (zone === 'lobby' && rooms.has('mail'))
      visible[zone] = seen && (!loaded || loaded.has(zone))
    }
    for (const mesh of room.children) mesh.visible = visible[mesh.userData.zone]
    yard.garden.visible = visible.park
    yard.street.visible = visible.front
  }
  const screen = grow({ left: -1, right: 1, bottom: -1, top: 1 }, 1 / mirrorZoom - 1)
  const everywhere = new Map(zones.map((zone) => [zone, screen]))
  let visible, reflectedRooms
  function look(camera) {
    const zone = areaAt(camera.position)
    sight.aim(camera)
    visible = sight.trace(zone ? [[zone, screen]] : everywhere)
    const pane = visible.has('lobby') && sight.clip(glassBounds, visible.get('lobby'))
    glass.visible &&= !!pane
    if (!glass.visible) return
    reflectedSight.aim(camera)
    reflectedRooms = reflectedSight.trace([['lobby', pane]])
  }
  if (!plan) {
    const reflect = glass.onBeforeRender
    glass.onBeforeRender = function (...args) {
      show(reflectedRooms)
      reflect.apply(this, args)
      show(visible)
    }
  }
  const mirror = new T.PerspectiveCamera()
  const clip = new T.Plane()
  const normal = new T.Vector3(0, 1, 0)
  const plane = new T.Vector4(),
    corner = new T.Vector4()
  const floor = plan
    ? new T.Box3(new T.Vector3(0, 0, plan.windowZ), new T.Vector3(plan.width, 0, plan.entryDepth))
    : new T.Box3(new T.Vector3(aisleX, 0, -11), new T.Vector3(11, 0, 11))
  const hallFloor = new T.Box3(new T.Vector3(-6.4, 0, 11), new T.Vector3(21.1, landingHeight, 34.6))
  const surfaces = [
    {
      height: 0,
      image: reflected,
      matrix: mirrorProjection,
      floors: [
        ['cafe', floor],
        ['lobby', hallFloor],
        ['mail', hallFloor],
      ],
    },
  ]
  if (!plan)
    surfaces.push({
      height: stage.height,
      image: stageImage,
      matrix: stageProjection,
      floors: [
        [
          'cafe',
          new T.Box3(
            new T.Vector3(-6.1, stage.height, stage.front),
            new T.Vector3(stage.end, stage.height, 11),
          ),
        ],
      ],
    })
  const packed = renderer.extensions.has('EXT_color_buffer_float')
  for (const surface of surfaces) {
    surface.target = new T.WebGLRenderTarget(640, 448, {
      type: packed ? T.UnsignedInt101111Type : T.HalfFloatType,
      format: packed ? T.RGBFormat : T.RGBAFormat,
      generateMipmaps: true,
      minFilter: T.LinearMipmapLinearFilter,
      samples: 2,
    })
  }

  function prepare(renderer, camera, saver, warm) {
    camera.updateMatrixWorld()
    projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    frustum.setFromProjectionMatrix(projection)
    const direct = plan && frustum.intersectsBox(windows)
    glass.visible =
      !saver && (!!plan || (camera.position.x > display.x && frustum.intersectsBox(glassBounds)))
    if (!plan) {
      swing(camera.position)
      look(camera)
    }
    for (const surface of surfaces) {
      surface.image.value = null
      surface.visible = !saver
      if (plan) surface.visible &&= frustum.intersectsBox(floor)
      else if (!saver) {
        // A reflection only needs the rooms seen from the visible part of its floor.
        const starts = []
        for (const [zone, box] of surface.floors) {
          const area = visible.has(zone) && sight.clip(box, visible.get(zone))
          if (area) starts.push([zone, grow(area, mirrorReach)])
        }
        surface.visible = starts.length > 0
        surface.rooms = sight.trace(starts)
      }
    }
    if (!plan) yard.dome.visible = false
    for (const { height, visible, rooms, target, matrix } of surfaces) {
      if (!visible) continue
      if (!plan) show(rooms)
      mirror.copy(camera)
      mirror.layers.set(0)
      mirror.layers.enable(reflectionLayer)
      mirror.zoom = mirrorZoom
      mirror.updateProjectionMatrix()
      mirror.position.y = 2 * height - camera.position.y
      mirror.quaternion.x *= -1
      mirror.quaternion.z *= -1
      mirror.updateMatrixWorld()
      const depth = Math.min(wallBaseDepth, -mirror.position.y - mirror.near)
      clip.set(normal, plan ? -height : depth).applyMatrix4(mirror.matrixWorldInverse)
      plane.set(...clip.normal, clip.constant)
      const p = mirror.projectionMatrix.elements
      corner.set(Math.sign(plane.x) / p[0], Math.sign(plane.y) / p[5], -1, (1 + p[10]) / p[14])
      plane.multiplyScalar(2 / plane.dot(corner))
      p[2] = plane.x
      p[6] = plane.y
      p[10] = plane.z + 1
      p[14] = plane.w
      matrix.value.multiplyMatrices(mirror.projectionMatrix, mirror.matrixWorldInverse)
      if (plan) yard.visible = frustum.setFromProjectionMatrix(matrix.value).intersectsBox(windows)
      renderer.setRenderTarget(target)
      renderer.render(scene, mirror)
    }
    if (plan) yard.visible = direct
    else yard.dome.visible = true
    for (const { visible, image, target } of surfaces) if (visible) image.value = target.texture
    if (!plan) show(warm ? everywhere : visible)
  }

  return {
    prepare,
    warm(upload) {
      renderer.initRenderTarget(glass.getRenderTarget())
      for (const { target } of surfaces) renderer.initRenderTarget(target)
      if (!upload) return
      if (skirt) upload(skirt)
      if (!glass.visible) upload(glass)
    },
    rooms(camera) {
      camera.updateMatrixWorld()
      look(camera)
      return zones.filter((zone) => visible.has(zone) || (zone === 'lobby' && visible.has('mail')))
    },
    release() {
      glass.getRenderTarget().dispose()
      for (const { target } of surfaces) target.dispose()
    },
  }
}
