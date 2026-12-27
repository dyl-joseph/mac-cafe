import * as T from 'three'
import { finishes, applySurface, bounceGain } from './finishes.js'
import { probes } from './probes.js'
import { background } from './turn.js'
import { roomParts } from './roomParts.js'
import { loadIrradiance } from './room.js'
import { sunDirection } from './sun.js'

function dormProbes(plan) {
  return {
    bedroom: { eye: [plan.width / 2, 1.5, plan.windowZ / 2], size: 256 },
    hall: { eye: [plan.sinkX - plan.passage - plan.partition / 2, 1.46, plan.partition + 0.49], size: 256 },
  }
}

function depthMap(renderer, layer, limits, distance, plan) {
  const sun = new T.DirectionalLight(new T.Color(1, 0.579, 0.278), Math.PI * 6.3)
  if (plan) {
    sun.target.position.fromArray(dormProbes(plan).bedroom.eye)
    sun.target.updateMatrixWorld()
  }
  sun.position.copy(sunDirection(plan)).multiplyScalar(distance).add(sun.target.position)
  const shadow = sun.shadow
  const width = Math.min(plan ? 2048 : 4096, renderer.capabilities.maxTextureSize)
  const height = layer === 2 && !plan ? width / 2 : width
  const depth = new T.DepthTexture(width, height, T.UnsignedShortType)
  depth.compareFunction = T.LessEqualCompare
  depth.minFilter = depth.magFilter = T.LinearFilter
  shadow.map = new T.WebGLRenderTarget(width, height, { format: T.RedFormat, depthTexture: depth })
  Object.assign(shadow.camera, limits)
  shadow.camera.layers.set(layer)
  shadow.camera.updateProjectionMatrix()
  sun.updateMatrixWorld()
  shadow.updateMatrices(sun)
  const { left, right, top, bottom, near, far } = shadow.camera
  return {
    sun,
    uniforms: {
      sunProjection: { value: shadow.matrix },
      sunDepth: { value: depth },
      sunSpan: { value: new T.Vector3(right - left, top - bottom, far - near) },
      cafeWindows: { value: layer === 2 },
    },
  }
}

// Shaders depend on the size of each map, so the maps exist before their pixels.
function reflectionMaps(plan) {
  const maps = {}
  for (const [zone, { size }] of Object.entries(plan ? dormProbes(plan) : probes)) {
    const tex = new T.DataTexture(null, 3 * size, 4 * size, T.RGBFormat, T.UnsignedInt101111Type)
    tex.mapping = T.CubeUVReflectionMapping
    tex.minFilter = tex.magFilter = T.LinearFilter
    maps[zone] = tex
  }
  return maps
}

function streamReflections({ plan, probeUrl }, maps, renderer) {
  function upload(map, pixels) {
    return background(() => {
      if (map.image.data) return
      map.image.data = pixels
      map.needsUpdate = true
      renderer.initTexture(map)
    })
  }

  const manifest = import.meta.env.PROBE_PARTS
  if (manifest && !plan && !probeUrl) {
    const read = roomParts(manifest)
    return async (name) => {
      const map = maps[name]
      const { offset } = manifest.parts.find((part) => part.name === name)
      const count = map.image.width * map.image.height
      const bytes = await read(offset, offset + count * Uint32Array.BYTES_PER_ELEMENT)
      return upload(map, new Uint32Array(bytes.buffer, bytes.byteOffset, count))
    }
  }

  // Local and portable builds share one file. Decode it in bake order.
  let reader, rest
  async function open() {
    const file = probeUrl ?? '/probe.bin'
    const res = await fetch(window.macAssets?.[file] || (plan ? file : file + '?rev=hall-4'))
    if (!res.ok) throw Error('Unable to load room reflections')
    reader = res.body.pipeThrough(new DecompressionStream('gzip')).getReader()
    rest = new Uint8Array()
  }
  async function fill(map) {
    const pixels = new Uint32Array(map.image.width * map.image.height)
    const bytes = new Uint8Array(pixels.buffer)
    for (let at = 0; at < bytes.length; ) {
      if (!rest.length) {
        const { done, value } = await reader.read()
        if (done) throw Error('Unable to load room reflections')
        rest = value
      }
      const part = rest.subarray(0, bytes.length - at)
      bytes.set(part, at)
      at += part.length
      rest = rest.subarray(part.length)
    }
    return upload(map, pixels)
  }
  const names = Object.keys(maps)
  const filled = []
  return (name) => {
    const index = names.indexOf(name)
    while (filled.length <= index) {
      const map = maps[names[filled.length]]
      const filling = (filled.at(-1) ?? open()).then(() => fill(map))
      filled.push(filling)
      // The next request starts the file again.
      filling.catch(() => (filled.length = 0))
    }
    return filled[index]
  }
}

// The bake stores diffuse irradiance / pi. Direct sun and the view-dependent
// specular lobe are evaluated independently from the current camera.
export function light(renderer, scene, model, bake) {
  const { room, plan, loaded } = model
  const shared = (scene.userData.shared = finishes())
  const cafe = plan
    ? depthMap(renderer, 2, { left: -3.1, right: 3.1, top: 2.8, bottom: -2.8, near: 22, far: 36 }, 29, plan)
    : depthMap(renderer, 2, { left: -6.55, right: 12.15, top: 2.92, bottom: -3.91, near: 9, far: 50 }, 29)
  const campus =
    !plan && depthMap(renderer, 3, { left: -70, right: 70, top: 44, bottom: -34, near: 1, far: 190 }, 95)
  scene.add(cafe.sun)
  scene.userData.sun = cafe.sun
  const uniforms = {}
  if (plan) {
    const { bedroom, hall } = dormProbes(plan)
    const direction = sunDirection(plan)
    shared.opening = { value: new T.Vector4(plan.width / 2, plan.windowZ, plan.sill, plan.head) }
    shared.halfWindow = { value: plan.window / 2 }
    shared.roomExtent = { value: new T.Vector3(plan.closetX, plan.height, 0) }
    shared.hallExtent = { value: new T.Vector3(plan.sinkX + plan.counter, plan.height, plan.entryDepth) }
    shared.hallPoint = { value: new T.Vector3(...hall.eye) }
    shared.hallMap = { value: null }
    shared.eyePoint = { value: new T.Vector3(...bedroom.eye) }
    shared.sunSlope = { value: new T.Vector2(direction.x, direction.y).divideScalar(-direction.z) }
    Object.assign(shared, cafe.uniforms, {
      interiorRoom: { value: true },
      irradianceGain: { value: bounceGain },
    })
  } else
    for (const [zone, { eye, walls }] of Object.entries(probes)) {
      uniforms[zone] = {
        ...shared,
        ...(zone === 'cafe' ? cafe : campus).uniforms,
        interiorRoom: { value: walls !== null },
        probeEye: { value: new T.Vector3(...eye) },
        probeMin: { value: new T.Vector3(...(walls?.min ?? [0, 0, 0])) },
        probeMax: { value: new T.Vector3(...(walls?.max ?? [0, 0, 0])) },
        irradianceGain: { value: walls ? bounceGain : new T.Vector3(0.43, 0.46, 0.51) },
      }
    }
  const cutouts = []
  for (const o of room.children) {
    const m = o.material
    const { zone } = o.userData
    if (m.alphaTest && (zone === 'front' || zone === 'park')) {
      cutouts.push([
        o,
        m,
        new T.MeshBasicMaterial({
          map: m.map,
          alphaMap: m.alphaMap,
          side: T.DoubleSide,
          alphaTest: m.alphaTest,
        }),
      ])
      o.layers.enable(4)
    } else if (o.castShadow && !m.userData.hinge) {
      if (plan || zone === 'cafe') o.layers.enable(2)
      if (!plan) o.layers.enable(3)
    }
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
    wp = (modelMatrix * vec4(position,1.)).xyz;
    sunCoord = (sunProjection * vec4(wp,1.)).xyz;
   `,
        )
      s.fragmentShader =
        'centroid varying vec3 bounce; centroid varying vec3 wp; uniform vec3 irradianceGain,probeEye,probeMin,probeMax;\n' +
        s.fragmentShader
          .replace(
            '#include <lights_fragment_maps>',
            `
     #include <lights_fragment_maps>
     irradiance += PI*bounce*irradianceGain;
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
     vec3 edge = mix(probeMin,probeMax,step(vec3(0.),reflectVec));
     vec3 center = probeEye;
     #endif
     vec3 inv=(2.*step(vec3(0.),reflectVec)-1.)/max(abs(reflectVec),vec3(.00001));
     vec3 t=mix(vec3(1.e5),(edge-wp)*inv,step(vec3(.00001),abs(reflectVec)));
     vec3 local=wp+min(t.x,min(t.y,t.z))*reflectVec-center;
     #ifdef DORM
     reflectVec=normalize(mix(normalize(local),reflectVec,0.05));
     if(hall) return textureCubeUV(hallMap,envMapRotation*reflectVec,roughness).rgb*envMapIntensity;
     #else
     if(interiorRoom&&all(greaterThanEqual(wp,probeMin))&&all(lessThanEqual(wp,probeMax))) reflectVec=normalize(mix(normalize(local),reflectVec,0.05));
     #endif
     vec4 envMapColor = textureCubeUV( envMap, envMapRotation * reflectVec`,
            ),
          )
      applySurface(s, m, plan ? shared : uniforms[m.userData.probe ?? zone])
    }
  }
  const occluders = new T.MeshBasicMaterial({ colorWrite: false, side: T.DoubleSide })
  const shadows = plan ? [cafe.sun.shadow] : [cafe.sun.shadow, campus.sun.shadow]
  function releaseShadows(keepDepth) {
    for (const { map } of shadows) {
      const depth = map.depthTexture
      map.depthTexture = null
      map.dispose()
      map.depthTexture = depth
      if (!keepDepth) depth.dispose()
    }
  }
  renderer.domElement.addEventListener('webglcontextlost', () => releaseShadows(false))
  function sunlight() {
    for (const mesh of room.children) mesh.visible = !loaded || loaded.has(mesh.userData.zone)
    for (const child of scene.children) if (child.isGroup) child.visible = true
    scene.overrideMaterial = occluders
    for (const { map, camera } of shadows) {
      renderer.setRenderTarget(map)
      renderer.render(scene, camera)
    }
    scene.overrideMaterial = null
    if (campus) {
      for (const [o, , mask] of cutouts) o.material = mask
      renderer.autoClear = false
      campus.sun.shadow.camera.layers.set(4)
      renderer.render(scene, campus.sun.shadow.camera)
      campus.sun.shadow.camera.layers.set(3)
      for (const [o, m] of cutouts) o.material = m
      renderer.autoClear = true
    }
    renderer.setRenderTarget(null)
    // Each arriving room changes the shadows. After the last pass only depth is sampled.
    if (!loaded || loaded.size === Object.keys(model.zones).length) releaseShadows(true)
  }
  // The leaf shadows are first drawn when the park arrives, too late to build a shader.
  async function compile() {
    if (!campus) return
    renderer.setRenderTarget(campus.sun.shadow.map)
    const [, , mask] = cutouts[0]
    const leaves = renderer.compileAsync(
      new T.Mesh(new T.BufferGeometry(), mask),
      campus.sun.shadow.camera,
      scene,
    )
    renderer.setRenderTarget(null)
    await leaves
  }
  let reflect
  if (!bake) {
    const maps = reflectionMaps(plan)
    reflect = streamReflections(model, maps, renderer)
    if (plan) {
      scene.environment = maps.bedroom
      shared.hallMap.value = maps.hall
    } else
      for (const mesh of room.children)
        mesh.material.envMap = maps[mesh.material.userData.probe ?? mesh.userData.zone]
  }
  const irradiance = plan && loadIrradiance(model, model.giUrl)
  return { sunlight, compile, reflect, irradiance }
}

export function shootProbe(renderer, scene, plan) {
  const generator = new T.PMREMGenerator(renderer)
  const captures = []
  for (const { eye, size } of Object.values(plan ? dormProbes(plan) : probes)) {
    const target = generator.fromScene(scene, 0, 0.06, plan ? 95 : 170, {
      size,
      position: new T.Vector3(...eye),
    })
    const pixels = new Uint16Array(12 * size * size * 4)
    renderer.readRenderTargetPixels(target, 0, 0, 3 * size, 4 * size, pixels)
    target.dispose()
    captures.push(encode(pixels))
  }
  generator.dispose()
  window.probe = captures.join('')
}

function encode(pixels) {
  // Positive half floats share the five exponent bits of R11F_G11F_B10F.
  const rgb = new Uint32Array(pixels.length / 4)
  const channel = (v, bits) => (v & 0x8000 ? 0 : (Math.min(0x7be0, v) + (1 << (bits - 1))) >> bits)
  for (let i = 0, j = 0; i < rgb.length; i++, j += 4) {
    rgb[i] = channel(pixels[j], 4) | (channel(pixels[j + 1], 4) << 11) | (channel(pixels[j + 2], 5) << 22)
  }
  return new Uint8Array(rgb.buffer).toBase64()
}
