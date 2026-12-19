import * as T from 'three'
import { finishes, applySurface } from './finishes.js'
const S = new T.Vector3(-1, 0.42, -0.52).normalize()

// The bake stores diffuse irradiance / pi. Direct sun and the view-dependent
// specular lobe are evaluated independently from the current camera.
export async function light(renderer, scene, { room, count }, bake) {
  const shared = (scene.userData.shared = finishes())
  const packed = new Uint8Array(
    await (await fetch(window.macAssets?.['/gi.bin'] || '/gi.bin?rev=4')).arrayBuffer(),
  )
  if (packed.length !== 3 * count) throw Error('Rebake lighting for updated mesh')
  for (const o of room.children) {
    const m = o.material,
      from = 3 * o.userData.start
    const rgb = packed.subarray(from, from + 3 * o.geometry.attributes.position.count)
    o.geometry.setAttribute('indirect', new T.BufferAttribute(rgb, 3, true))
    m.shadowSide = T.DoubleSide
    m.customProgramCacheKey = () => m.userData.finish || 'standard'
    m.onBeforeCompile = (s) => {
      s.vertexShader =
        'attribute vec3 indirect; varying vec3 bounce; varying vec3 wp;\n' +
        s.vertexShader.replace(
          '#include <begin_vertex>',
          `
    #include <begin_vertex>
    bounce = indirect*indirect*2.38843;
    wp = position;
   `,
        )
      s.fragmentShader =
        'varying vec3 bounce; varying vec3 wp;\n' +
        s.fragmentShader
          .replace(
            '#include <lights_fragment_maps>',
            `
     #include <lights_fragment_maps>
     irradiance += PI*bounce*vec3(1.63,1.85,2.01);
     iblIrradiance = vec3(0.);
     radiance *= smoothstep(0.,.19,bounce.g)*.76+.17;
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
  const sun = new T.DirectionalLight(new T.Color(1, 0.579, 0.278), Math.PI * 8.25)
  sun.position.copy(S).multiplyScalar(29)
  sun.castShadow = true
  const shadow = sun.shadow
  shadow.mapSize.set(4096, 2048)
  Object.assign(shadow.camera, { left: -15.6, right: 15.6, top: 10, bottom: -6, near: 9, far: 50 })
  shadow.camera.updateProjectionMatrix()
  shadow.bias = -0.000085
  shadow.normalBias = 0.006
  shadow.radius = 2.18
  scene.add(sun)
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  renderer.shadowMap.autoUpdate = false
  renderer.shadowMap.needsUpdate = true
  scene.userData.sun = sun
  if (!bake) {
    let res = await fetch(window.macAssets?.['/probe.bin'] || '/probe.bin?rev=4')
    if (res.ok) {
      const pixels = new Uint8Array(await res.arrayBuffer())
      const color = Uint16Array.from(pixels, (x) => T.DataUtils.toHalfFloat(16 * (x / 255) ** 4))
      const tex = new T.DataTexture(color, 1024, 512, T.RGBAFormat, T.HalfFloatType)
      tex.generateMipmaps = true
      tex.minFilter = T.LinearMipmapLinearFilter
      tex.magFilter = T.LinearFilter
      tex.wrapS = T.RepeatWrapping
      tex.mapping = T.EquirectangularReflectionMapping
      tex.needsUpdate = true
      scene.environment = tex
    }
  }
}

export function shootProbe(renderer, scene) {
  const target = new T.WebGLCubeRenderTarget(256, { type: T.HalfFloatType })
  const cam = new T.CubeCamera(0.06, 95, target)
  cam.position.set(0, 1.5, 0)
  cam.update(renderer, scene)
  const mat = new T.ShaderMaterial({
    uniforms: { cube: { value: target.texture } },
    vertexShader: 'varying vec2 st;void main(){ st=uv; gl_Position=vec4(position,1.); }',
    fragmentShader: `uniform samplerCube cube; varying vec2 st;
 void main(){
   vec2 a=(st-.5)*vec2(6.2831853,3.14159265);
   vec3 d=vec3(cos(a.x)*cos(a.y),sin(a.y),sin(a.x)*cos(a.y));
   gl_FragColor=vec4(pow(textureCube(cube,d).rgb*.0625,vec3(.25)),1.);
 }`,
  })
  const out = new T.WebGLRenderTarget(1024, 512)
  renderer.setRenderTarget(out)
  renderer.render(new T.Mesh(new T.PlaneGeometry(2, 2), mat), new T.Camera())
  const bytes = new Uint8Array(1024 * 512 * 4)
  renderer.readRenderTargetPixels(out, 0, 0, 1024, 512, bytes)
  window.probe = bytes.toBase64()
  renderer.setRenderTarget(null)
}
