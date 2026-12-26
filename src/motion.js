import * as T from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { aisleX, stage, zoneAt, mailBay, gardenHinge, entrance, cafe, smittyBounds, screen } from './floor.js'

const wallBaseDepth = 0.85
const reflectionLayer = 5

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
}

function mirrorGlass(scene, surface) {
  const geometry = surface?.geometry ?? new T.PlaneGeometry(screen.width, screen.height)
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
    glass.position.set(screen.x + 0.001, screen.y, screen.z)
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

export function reflections(scene, { room, walls, plan, mirror: surface }, yard, renderer) {
  const glass = mirrorGlass(scene, surface)
  if (!plan) sealWallBases(scene, walls)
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
  const opening = (x0, z0, x1, z1) => new T.Box3(new T.Vector3(x0, -0.1, z0), new T.Vector3(x1, 3.2, z1))
  const windows = plan
    ? new T.Box3(
        new T.Vector3((plan.width - plan.window) / 2, plan.sill, plan.windowZ - plan.reveal),
        new T.Vector3((plan.width + plan.window) / 2, plan.head, plan.windowZ),
      )
    : opening(-6.5, -10.3, -6, 10.3)
  const doors = opening(7.5, 10.7, 10.85, 11.3)
  const gardenDoor = opening(mailBay.left - 1.4, mailBay.door - 0.75, mailBay.left + 0.2, mailBay.door + 0.75)
  const foyer = opening(7.8, 34, 10.6, 35.2)
  const arcade = opening(-3.6, 34, 6.3, 35)
  const gameDoor = opening(7.1, 26.3, 7.95, 34.65)
  const hallFloor = opening(-6.4, 11, 21.1, 34.6)
  const reflectedOpening = (box) =>
    opening(2 * glass.position.x - box.max.x, box.min.z, 2 * glass.position.x - box.min.x, box.max.z)
  const glassBounds = new T.Box3().setFromObject(glass)
  const reflectedDoors = reflectedOpening(doors)
  const reflectedFoyer = reflectedOpening(foyer)
  const visible = {}
  function select(position, warm = false) {
    const { x, z } = position
    const zone = zoneAt(x, z)
    const street = zone === 'front'
    const outdoors = zone === 'park'
    const cafe = zone === 'cafe'
    const games = zone === 'smitty'
    const lobby = zone === 'lobby'
    warm ||= !zone
    const sees = (box) => frustum.intersectsBox(box)
    visible.lobby =
      warm ||
      lobby ||
      (cafe && sees(doors)) ||
      (outdoors && sees(gardenDoor)) ||
      (street && sees(foyer)) ||
      (games && sees(gameDoor))
    visible.cafe = warm || cafe || (outdoors && sees(windows)) || (visible.lobby && sees(doors))
    visible.smitty = warm || games || (street && sees(arcade)) || (visible.lobby && sees(gameDoor))
    visible.front = warm || street || (visible.smitty && sees(arcade)) || (visible.lobby && sees(foyer))
    visible.park =
      warm || (!street && outdoors) || (visible.cafe && sees(windows)) || (visible.lobby && sees(gardenDoor))
    if (visible.lobby && glass.visible) {
      visible.cafe ||= sees(reflectedDoors)
      visible.front ||= sees(reflectedFoyer)
    }
    for (const mesh of room.children) mesh.visible = visible[mesh.userData.zone]
    yard.garden.visible = visible.park
    yard.street.visible = visible.front
  }
  const mirror = new T.PerspectiveCamera()
  const clip = new T.Plane()
  const normal = new T.Vector3(0, 1, 0)
  const plane = new T.Vector4(),
    corner = new T.Vector4()
  const floor = plan
    ? new T.Box3(new T.Vector3(0, 0, plan.windowZ), new T.Vector3(plan.width, 0, plan.entryDepth))
    : new T.Box3(new T.Vector3(aisleX, 0, -11), new T.Vector3(11, 0, 11))
  const surfaces = [{ height: 0, image: reflected, matrix: mirrorProjection, bounds: floor }]
  if (!plan)
    surfaces.push({
      height: stage.height,
      image: stageImage,
      matrix: stageProjection,
      bounds: new T.Box3(
        new T.Vector3(-6.1, stage.height, stage.front),
        new T.Vector3(stage.end, stage.height, 11),
      ),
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
    glass.visible = !saver && (!!plan || (camera.position.x > screen.x && frustum.intersectsBox(glassBounds)))
    if (!plan) {
      swing(camera.position)
      select(camera.position)
      glass.visible &&= visible.lobby
    }
    for (const surface of surfaces) {
      surface.image.value = null
      surface.visible =
        !saver &&
        (((plan || visible.cafe) && frustum.intersectsBox(surface.bounds)) ||
          (surface.height === 0 && visible.lobby && frustum.intersectsBox(hallFloor)))
    }
    if (!plan) yard.dome.visible = false
    for (const { height, visible, target, matrix } of surfaces) {
      if (!visible) continue
      mirror.copy(camera)
      mirror.layers.set(0)
      mirror.layers.enable(reflectionLayer)
      mirror.zoom = 0.86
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
    if (!plan && warm) select(camera.position, true)
  }

  return {
    prepare,
    release() {
      glass.getRenderTarget().dispose()
      for (const { target } of surfaces) target.dispose()
    },
  }
}
