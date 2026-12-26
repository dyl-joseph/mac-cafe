import * as T from 'three'
import { finishes, applySurface, bounceGain } from './finishes.js'
const face = 256,
  probeWidth = 3 * face,
  probeHeight = 4 * face
const S = new T.Vector3(-1, 0.42, -0.52).normalize()

// The bake stores diffuse irradiance / pi. Direct sun and the view-dependent
// specular lobe are evaluated independently from the current camera.
export async function light(renderer, scene, { room }, bake) {
  const shared = (scene.userData.shared = finishes())
  for (const o of room.children) {
    const m = o.material
    if (o.castShadow) o.layers.enable(2)
    m.customProgramCacheKey = () => m.userData.finish || 'standard'
    m.onBeforeCompile = (s) => {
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
     vec3 edge = mix(vec3(-6.1,0.,-10.98),vec3(10.98,3.66,10.98),step(vec3(0.),reflectVec));
     vec3 inv=(2.*step(vec3(0.),reflectVec)-1.)/max(abs(reflectVec),vec3(.00001));
     vec3 t=mix(vec3(1.e5),(edge-wp)*inv,step(vec3(.00001),abs(reflectVec)));
     vec3 local=wp+min(t.x,min(t.y,t.z))*reflectVec-vec3(0.,1.5,0.);
     reflectVec=normalize(mix(normalize(local),reflectVec,0.05));
     vec4 envMapColor = textureCubeUV( envMap, envMapRotation * reflectVec`,
            ),
          )
      applySurface(s, m, shared)
    }
  }
  const sun = new T.DirectionalLight(new T.Color(1, 0.579, 0.278), Math.PI * 6.3)
  sun.position.copy(S).multiplyScalar(29)
  scene.add(sun)
  const shadow = sun.shadow
  const width = Math.min(4096, renderer.capabilities.maxTextureSize)
  const height = width / 2
  const depth = new T.DepthTexture(width, height, T.UnsignedShortType)
  depth.compareFunction = T.LessEqualCompare
  depth.minFilter = depth.magFilter = T.LinearFilter
  shadow.map = new T.WebGLRenderTarget(width, height, { format: T.RedFormat, depthTexture: depth })
  Object.assign(shadow.camera, { left: -6.55, right: 12.15, top: 2.92, bottom: -3.91, near: 9, far: 50 })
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
  sunlight()
  renderer.domElement.addEventListener('webglcontextrestored', sunlight)
  scene.userData.sun = sun
  if (!bake) {
    const res = await fetch(window.macAssets?.['/probe.bin'] || '/probe.bin?rev=yearbooks-1')
    if (!res.ok) throw Error('Unable to load room reflections')
    const data = await new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
    const tex = new T.DataTexture(
      new Uint32Array(data),
      probeWidth,
      probeHeight,
      T.RGBFormat,
      T.UnsignedInt101111Type,
    )
    tex.mapping = T.CubeUVReflectionMapping
    tex.minFilter = tex.magFilter = T.LinearFilter
    tex.needsUpdate = true
    scene.environment = tex
  }
}

export function shootProbe(renderer, scene) {
  const generator = new T.PMREMGenerator(renderer)
  const target = generator.fromScene(scene, 0, 0.06, 95, {
    size: face,
    position: new T.Vector3(0, 1.5, 0),
  })
  const pixels = new Uint16Array(probeWidth * probeHeight * 4)
  renderer.readRenderTargetPixels(target, 0, 0, probeWidth, probeHeight, pixels)
  target.dispose()
  generator.dispose()
  // Positive half floats share the five exponent bits of R11F_G11F_B10F.
  const rgb = new Uint32Array(probeWidth * probeHeight)
  const channel = (v, bits) => (v & 0x8000 ? 0 : (Math.min(0x7be0, v) + (1 << (bits - 1))) >> bits)
  for (let i = 0, j = 0; i < rgb.length; i++, j += 4) {
    rgb[i] =
      channel(pixels[j], 4) | (channel(pixels[j + 1], 4) << 11) | (channel(pixels[j + 2], 5) << 22)
  }
  window.probe = new Uint8Array(rgb.buffer).toBase64()
}
