import * as T from 'three'
import { fileTexture, mesh, tex } from '../kit.js'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { plan } from './plan.js'

export function daylight(renderer, scene) {
  scene.background = new T.Color(0x999488)
  mesh(
    scene,
    new T.PlaneGeometry(85, 56),
    new T.MeshBasicMaterial({ color: new T.Color(2.1, 2.8, 3.55) }),
    0,
    5,
    -32,
  )
  function vista(file, w, h, x, y, z, scale) {
    const material = new T.MeshBasicMaterial({
      map: fileTexture('outside/' + file),
      color: new T.Color(scale, scale, scale),
      alphaTest: 0.45,
    })
    mesh(scene, new T.PlaneGeometry(w, h), material, x, y, z)
  }
  vista('dorm.webp', 37, 15.4, 4.2, 7.16, -26, 4.5)
  vista('jacaranda.webp', 13.6, 10.1, -1, 4.1, -13, 4.5)
  vista('jacaranda.webp', 10.3, 7.7, 5.8, 3.5, -10.5, 3.8)
  mesh(
    scene,
    new T.PlaneGeometry(80, 80),
    new T.MeshBasicMaterial({ map: tex('outside/lawn.jpg', 9, 9), color: new T.Color(2.1, 2.4, 1.84) }),
    0,
    -0.4,
    -24,
  ).rotation.x = -Math.PI / 2

  scene.add(new T.HemisphereLight(0xfff8ef, 0xf7dbbf, 0.79))
  const sun = new T.DirectionalLight(0xffe6bc, 6.3)
  sun.position.set(5.47, 4.76, -8.65)
  sun.target.position.set(1.64, 1.21, -1.27)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  Object.assign(sun.shadow.camera, { left: -4.35, right: 4.35, top: 4.35, bottom: -4.35, near: 0.8, far: 15 })
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.bias = -0.00016
  sun.shadow.normalBias = 0.0035
  scene.add(sun, sun.target)
  function lamp(color, intensity, distance, x, y, z) {
    const source = new T.PointLight(color, intensity, distance)
    source.position.set(x, y, z)
    scene.add(source)
  }
  const overhead = new T.SpotLight(0xfff3dd, 3.48, 5.2, 1.2, 0.62, 1.85)
  overhead.position.set(plan.width / 2, 2.49, plan.windowZ / 2)
  overhead.target.position.set(plan.width / 2, 0, plan.windowZ / 2)
  overhead.castShadow = true
  overhead.shadow.mapSize.set(2048, 2048)
  overhead.shadow.camera.near = 0.22
  overhead.shadow.normalBias = 0.008
  overhead.shadow.bias = -0.0004
  scene.add(overhead, overhead.target)
  lamp(0xd3e8ff, 1.08, 4.7, plan.width / 2, 1.94, plan.windowZ + 0.45)
  lamp(0xffeee4, 1.74, 2.63, 1.12, 2.29, 0.74)
  lamp(0xfff3e5, 1.32, 2.48, 3.04, 1.97, 0.93)
  renderer.shadowMap.enabled = true
  renderer.shadowMap.autoUpdate = false
  renderer.shadowMap.type = T.PCFSoftShadowMap
  renderer.shadowMap.needsUpdate = true
  renderer.domElement.addEventListener('webglcontextrestored', () => {
    renderer.shadowMap.needsUpdate = true
  })
}

export function vanityMirror(scene, surface) {
  const glass = new Reflector(surface.geometry, {
    color: 0xb1b7b5,
    textureWidth: 1024,
    textureHeight: 640,
    multisample: 2,
  })
  glass.applyMatrix4(surface.matrix)
  glass.translateZ(0.003)
  scene.add(glass)
  return {
    prepare(renderer, camera, saver) {
      glass.visible = !saver
    },
    release() {
      glass.getRenderTarget().dispose()
    },
  }
}
