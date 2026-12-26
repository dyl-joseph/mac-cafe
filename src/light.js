import * as T from 'three'
import { finishes, applySurface, bounceGain } from './finishes.js'
import { loadIrradiance } from './room.js'
import { sunDirection } from './sun.js'

const face = 256,
  probeWidth = 3 * face,
  probeHeight = 4 * face

function probePosition(plan) {
  return plan ? new T.Vector3(plan.width / 2, 1.5, plan.windowZ / 2) : new T.Vector3(0, 1.5, 0)
}

function hallPosition(plan) {
  const { sinkX, passage, partition } = plan
  return new T.Vector3(sinkX - passage - partition / 2, 1.46, partition + 0.49)
}

function reflectionTexture(buffer, index) {
  const count = probeWidth * probeHeight
  const tex = new T.DataTexture(
    new Uint32Array(buffer, index * count * 4, count),
    probeWidth,
    probeHeight,
    T.RGBFormat,
    T.UnsignedInt101111Type,
  )
  tex.mapping = T.CubeUVReflectionMapping
  tex.minFilter = tex.magFilter = T.LinearFilter
  tex.needsUpdate = true
  return tex
}

// The bake stores diffuse irradiance / pi. Direct sun and the view-dependent
// specular lobe are evaluated independently from the current camera.
export async function light(renderer, scene, model, bake) {
  const { room, plan } = model
  const shared = (scene.userData.shared = finishes())
  const direction = sunDirection(plan)
  if (plan) {
    shared.opening = { value: new T.Vector4(plan.width / 2, plan.windowZ, plan.sill, plan.head) }
    shared.halfWindow = { value: plan.window / 2 }
    shared.roomExtent = { value: new T.Vector3(plan.closetX, plan.height, 0) }
    shared.hallExtent = { value: new T.Vector3(plan.sinkX + plan.counter, plan.height, plan.entryDepth) }
    shared.hallPoint = { value: hallPosition(plan) }
    shared.hallMap = { value: null }
    shared.eyePoint = { value: probePosition(plan) }
    shared.sunSlope = { value: new T.Vector2(direction.x, direction.y).divideScalar(-direction.z) }
    await loadIrradiance(model, model.giUrl)
  }
  for (const o of room.children) {
    const m = o.material
    if (o.castShadow) o.layers.enable(2)
    if (!m.isMeshStandardMaterial) continue
    m.customProgramCacheKey = () => m.userData.finish || 'standard'
    m.onBeforeCompile = (s) => {
      if (plan) s.defines.DORM = 1
      s.vertexShader =
        'uniform mat4 sunProjection; centroid varying vec3 sunCoord;\n' +
        'attribute vec3 indirect; centroid varying vec3 bounce; centroid varying vec3 wp;\n' +
        s.vertexShader.replace(
          '#include <begin_vertex>',
          `
    #include <begin_vertex>
    bounce = indirect*indirect*2.38843;
    wp = position;
    sunCoord = (sunProjection * vec4(position,1.)).xyz;
   `,
        )
      s.fragmentShader =
        'centroid varying vec3 bounce; centroid varying vec3 wp;\n' +
        s.fragmentShader
          .replace(
            '#include <lights_fragment_maps>',
            `
     #include <lights_fragment_maps>
     irradiance += PI*bounce*${bounceGain};
     iblIrradiance = vec3(0.);
     radiance *= mix(.17+.76*smoothstep(.0,.19,bounce.g),1.15,metalnessFactor);
    `,
          )
          .replace(
            '#include <envmap_physical_pars_fragment>',
            T.ShaderChunk.envmap_physical_pars_fragment.replace(
              'vec4 envMapColor = textureCubeUV( envMap, envMapRotation * reflectVec',
              `
     #ifdef DORM
     bool hall = wp.z > .0001;
     vec3 nearEdge = hall ? vec3(0.) : vec3(0.,0.,opening.y);
     vec3 edge = mix(nearEdge, hall ? hallExtent : roomExtent, step(vec3(0.),reflectVec));
     vec3 center = hall ? hallPoint : eyePoint;
     #else
     vec3 edge = mix(vec3(-6.1,0.,-10.98),vec3(10.98,3.66,10.98),step(vec3(0.),reflectVec));
     vec3 center = vec3(0.,1.5,0.);
     #endif
     vec3 inv=(2.*step(vec3(0.),reflectVec)-1.)/max(abs(reflectVec),vec3(.00001));
     vec3 t=mix(vec3(1.e5),(edge-wp)*inv,step(vec3(.00001),abs(reflectVec)));
     vec3 local=wp+min(t.x,min(t.y,t.z))*reflectVec-center;
     reflectVec=normalize(mix(normalize(local),reflectVec,0.05));
     #ifdef DORM
     if(hall) return textureCubeUV(hallMap,envMapRotation*reflectVec,roughness).rgb*envMapIntensity;
     #endif
     vec4 envMapColor = textureCubeUV( envMap, envMapRotation * reflectVec`,
            ),
          )
      applySurface(s, m, shared)
    }
  }
  const sun = new T.DirectionalLight(new T.Color(1, 0.579, 0.278), Math.PI * 6.3)
  if (plan) {
    sun.target.position.copy(probePosition(plan))
    sun.target.updateMatrixWorld()
  }
  sun.position.copy(direction).multiplyScalar(29).add(sun.target.position)
  scene.add(sun)
  const shadow = sun.shadow
  const width = Math.min(plan ? 2048 : 4096, renderer.capabilities.maxTextureSize)
  const height = plan ? width : width / 2
  const depth = new T.DepthTexture(width, height, T.UnsignedShortType)
  depth.compareFunction = T.LessEqualCompare
  depth.minFilter = depth.magFilter = T.LinearFilter
  shadow.map = new T.WebGLRenderTarget(width, height, { format: T.RedFormat, depthTexture: depth })
  Object.assign(
    shadow.camera,
    plan
      ? { left: -3.1, right: 3.1, top: 2.8, bottom: -2.8, near: 22, far: 36 }
      : { left: -6.55, right: 12.15, top: 2.92, bottom: -3.91, near: 9, far: 50 },
  )
  shadow.camera.layers.set(2)
  shadow.camera.updateProjectionMatrix()
  sun.updateMatrixWorld()
  shadow.updateMatrices(sun)
  shared.sunProjection = { value: shadow.matrix }
  shared.sunDepth = { value: depth }
  const { left, right, top, bottom, near, far } = shadow.camera
  shared.sunSpan = { value: new T.Vector3(right - left, top - bottom, far - near) }
  const occluders = new T.MeshBasicMaterial({ colorWrite: false, side: T.DoubleSide })
  function sunlight() {
    scene.overrideMaterial = occluders
    renderer.setRenderTarget(shadow.map)
    renderer.render(scene, shadow.camera)
    renderer.setRenderTarget(null)
    scene.overrideMaterial = null
  }
  if (!renderer.getContext().isContextLost()) sunlight()
  renderer.domElement.addEventListener('webglcontextrestored', sunlight)
  scene.userData.sun = sun
  if (!bake) {
    const file = model.probeUrl ?? '/probe.bin'
    const res = await fetch(window.macAssets?.[file] || (plan ? file : file + '?rev=gallery-paint-1'))
    if (!res.ok) throw Error('Unable to load room reflections')
    const data = await new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
    scene.environment = reflectionTexture(data, 0)
    if (plan) shared.hallMap.value = reflectionTexture(data, 1)
  }
}

function captureProbe(renderer, scene, generator, position) {
  const target = generator.fromScene(scene, 0, 0.06, 95, { size: face, position })
  const pixels = new Uint16Array(probeWidth * probeHeight * 4)
  renderer.readRenderTargetPixels(target, 0, 0, probeWidth, probeHeight, pixels)
  target.dispose()
  // Positive half floats share the five exponent bits of R11F_G11F_B10F.
  const rgb = new Uint32Array(probeWidth * probeHeight)
  const channel = (v, bits) => (v & 0x8000 ? 0 : (Math.min(0x7be0, v) + (1 << (bits - 1))) >> bits)
  for (let i = 0, j = 0; i < rgb.length; i++, j += 4) {
    rgb[i] = channel(pixels[j], 4) | (channel(pixels[j + 1], 4) << 11) | (channel(pixels[j + 2], 5) << 22)
  }
  return rgb
}

export function shootProbe(renderer, scene, plan) {
  const generator = new T.PMREMGenerator(renderer)
  const points = [probePosition(plan)]
  if (plan) points.push(hallPosition(plan))
  const size = probeWidth * probeHeight
  const packed = new Uint32Array(points.length * size)
  for (const [index, point] of points.entries()) {
    packed.set(captureProbe(renderer, scene, generator, point), index * size)
  }
  generator.dispose()
  window.probe = new Uint8Array(packed.buffer).toBase64()
}
