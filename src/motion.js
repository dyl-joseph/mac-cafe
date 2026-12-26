import * as T from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { aisleX, stage } from './floor.js'

function vanityMirror(scene, surface) {
  const glass = new Reflector(surface.geometry, {
    color: 0xb1b7b5,
    textureWidth: 1024,
    textureHeight: 640,
    multisample: 2,
  })
  glass.layers.set(1)
  glass.camera.layers.enable(1)
  glass.applyMatrix4(surface.matrix)
  glass.translateZ(0.003)
  scene.add(glass)
  return glass
}

export function reflections(scene, { room, plan, mirror: surface }, yard, renderer) {
  const glass = surface && vanityMirror(scene, surface)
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
  const windows = plan
    ? new T.Box3(
        new T.Vector3((plan.width - plan.window) / 2, plan.sill, plan.windowZ - plan.reveal),
        new T.Vector3((plan.width + plan.window) / 2, plan.head, plan.windowZ),
      )
    : new T.Box3(new T.Vector3(-6.42, 0, -10.2), new T.Vector3(-6.04, 3, 10.2))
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

  function prepare(renderer, camera, saver) {
    if (glass) glass.visible = !saver
    camera.updateMatrixWorld()
    projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    frustum.setFromProjectionMatrix(projection)
    const direct = frustum.intersectsBox(windows)
    for (const surface of surfaces) {
      surface.image.value = null
      surface.visible = !saver && frustum.intersectsBox(surface.bounds)
    }
    for (const { height, visible, target, matrix } of surfaces) {
      if (!visible) continue
      mirror.copy(camera)
      mirror.layers.set(0)
      mirror.zoom = 0.86
      mirror.updateProjectionMatrix()
      mirror.position.y = 2 * height - camera.position.y
      mirror.quaternion.x *= -1
      mirror.quaternion.z *= -1
      mirror.updateMatrixWorld()
      clip.set(normal, -height).applyMatrix4(mirror.matrixWorldInverse)
      plane.set(...clip.normal, clip.constant)
      const p = mirror.projectionMatrix.elements
      corner.set(Math.sign(plane.x) / p[0], Math.sign(plane.y) / p[5], -1, (1 + p[10]) / p[14])
      plane.multiplyScalar(2 / plane.dot(corner))
      p[2] = plane.x
      p[6] = plane.y
      p[10] = plane.z + 1
      p[14] = plane.w
      matrix.value.multiplyMatrices(mirror.projectionMatrix, mirror.matrixWorldInverse)
      yard.visible = frustum.setFromProjectionMatrix(matrix.value).intersectsBox(windows)
      renderer.setRenderTarget(target)
      renderer.render(scene, mirror)
    }
    for (const { visible, image, target } of surfaces) if (visible) image.value = target.texture
    yard.visible = direct
  }

  return {
    prepare,
    release() {
      glass?.getRenderTarget().dispose()
      for (const { target } of surfaces) target.dispose()
    },
  }
}
