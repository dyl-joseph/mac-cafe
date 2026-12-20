import * as T from 'three'

import { transmittance, bounceGain } from './finishes.js'
import { aisleX } from './floor.js'

export function motion(scene, room, yard, software) {
  const { sun } = scene.userData
  const proxy = new T.Group()
  const levels = []
  const white = new T.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1)
  white.needsUpdate = true
  const depth = { value: null }
  for (const o of room.children) {
    const a = o.material,
      original = o.geometry
    if (!o.castShadow) continue
    let g = original
    if (o.userData.moving) {
      g = new T.BufferGeometry()
      for (const [name, attr] of Object.entries(original.attributes)) g.setAttribute(name, attr)
      g.setIndex(o.userData.moving)
      levels.push({ mesh: o, original, coarse: g })
    }
    const m = new T.ShaderMaterial({
      side: a.side,
      uniforms: {
        leaves: scene.userData.shared.leaves,
        albedo: { value: a.map || white },
        tint: { value: a.color },
        tiling: { value: a.map?.repeat || new T.Vector2(1, 1) },
        sunColor: { value: sun.color.clone().multiplyScalar(sun.intensity / Math.PI) },
        lamp: { value: a.emissive.clone().multiplyScalar(a.emissiveIntensity) },
        shadowTex: depth,
        lightMatrix: { value: sun.shadow.matrix },
        roughness: { value: a.roughnessMap ? a.roughness * 0.57 : a.roughness },
        metal: { value: a.metalness },
        roomProbe: { value: scene.environment },
      },
      vertexShader: `
    attribute vec3 indirect;
    varying vec3 ambient,sc,pt,wn;
    varying vec2 st;
    varying float cosine;
    uniform mat4 lightMatrix;
    uniform vec2 tiling;
    void main(){
     wn=normal;pt=position;st=uv*tiling;
     ambient=indirect*indirect*2.38843*${bounceGain};
     sc=(lightMatrix*vec4(position+normal*.009,1.)).xyz;
     cosine=max(0.,dot(normal,normalize(vec3(-1.,.42,-.52))));
     gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
    }`,
      fragmentShader:
        transmittance +
        `
    uniform sampler2D albedo,shadowTex,roomProbe;
    uniform float metal,roughness;
    uniform vec3 tint,lamp,sunColor;
    varying vec3 ambient,sc,pt,wn;
    varying vec2 st;
    varying float cosine;
    void main(){
     float litFraction=0.;
     if(cosine>0.){
       for(int i=0;i<4;i++){
         vec2 tap=vec2(float(i%2)-.5,float(i/2)-.5)*2.25/vec2(textureSize(shadowTex,0));
         float occ=dot(texture2D(shadowTex,sc.xy+tap),vec4(.99609375,.0038909912,.000015199,.0000000596));
         litFraction+=.25*step(sc.z-.00018,occ);
       }
     }
     vec3 sun=sunColor*canopy(pt)*cosine*litFraction;
     vec3 sampleRGB=texture2D(albedo,st).rgb;
     vec3 normalW=normalize(wn);
     vec3 v=normalize(cameraPosition-pt);
     vec3 ref=reflect(-v,normalW);
     vec3 edge=mix(vec3(-6.1,0.,-10.98),vec3(10.98,3.66,10.98),step(vec3(0.),ref));
     vec3 t=(edge-pt)/(ref+.000001);
     vec3 r=normalize(pt+min(t.x,min(t.y,t.z))*ref-vec3(0.,1.5,0.));
     vec2 probeUV=vec2(atan(r.z,r.x)*.15915494,asin(clamp(r.y,-1.,1.))*.31830988)+.5;
     vec3 spec=textureLod(roomProbe,probeUV,roughness*7.4).rgb;
     float grazing=1.-clamp(dot(v,normalW),0.,1.);
     vec3 f0=mix(vec3(.04),tint,metal);
     vec3 glint=f0+(1.-f0)*pow(grazing,5.);
     float k=pow(max(.0,dot(ref,normalize(vec3(-1.,.42,-.52)))),max(8.,1.8/pow(roughness+.07,3.)));
     vec3 lit=sampleRGB*(tint*(sun+ambient)*(1.-metal)+lamp);
     gl_FragColor=vec4(lit+(spec+sun*k)*glint*(1.-.82*roughness)+.002,1.);
    }`,
    })
    proxy.add(new T.Mesh(g, m))
  }
  proxy.visible = false
  scene.add(proxy)
  const useProxy = (active) => {
    if (active) depth.value = sun.shadow.map.texture
    room.visible = !active
    proxy.visible = active
  }

  const frustum = new T.Frustum()
  const projection = new T.Matrix4()
  const windows = new T.Box3(new T.Vector3(-6.42, 0, -10.2), new T.Vector3(-6.04, 3, 10.2))
  const floor = new T.Box3(new T.Vector3(aisleX, 0, -11), new T.Vector3(11, 0, 11))
  const mirror = new T.PerspectiveCamera()
  const target = new T.WebGLRenderTarget(560, 350, {
    type: T.HalfFloatType,
    generateMipmaps: true,
    minFilter: T.LinearMipmapLinearFilter,
  })
  const { reflected, mirrorProjection } = scene.userData.shared
  let valid = false
  const previous = new T.PerspectiveCamera()
  function toggle(moving, fine = false) {
    if (software) return useProxy(moving)
    for (const { mesh, original, coarse } of levels) mesh.geometry = moving && !fine ? coarse : original
  }
  function prepare(renderer, camera, moving = false, saver = false) {
    camera.updateMatrixWorld()
    projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    frustum.setFromProjectionMatrix(projection)
    yard.visible = frustum.intersectsBox(windows)
    reflected.value = null
    if ((moving && (software || saver)) || !frustum.intersectsBox(floor)) return
    if (
      moving &&
      valid &&
      previous.aspect === camera.aspect &&
      camera.position.distanceToSquared(previous.position) < 0.0081 &&
      Math.abs(camera.quaternion.dot(previous.quaternion)) > 0.999
    ) {
      reflected.value = target.texture
      return
    }
    previous.copy(camera)
    // Reflection in the maple aisle. Flip the y axis of the
    // camera and reverse pitch/roll; the projection carries that flip to UV.
    mirror.copy(camera)
    mirror.layers.set(0)
    mirror.zoom = 0.86
    mirror.updateProjectionMatrix()
    mirror.position.y *= -1
    mirror.quaternion.x *= -1
    mirror.quaternion.z *= -1
    mirror.updateMatrixWorld()
    mirrorProjection.value.multiplyMatrices(mirror.projectionMatrix, mirror.matrixWorldInverse)
    const direct = yard.visible
    yard.visible = frustum.setFromProjectionMatrix(mirrorProjection.value).intersectsBox(windows)
    // During the first pass Three builds the static shadow map from the full
    // meshes. Later frames can use the decimated meshes for this small image.
    if (sun.shadow.map && !renderer.shadowMap.needsUpdate) useProxy(true)
    renderer.setRenderTarget(target)
    renderer.render(scene, mirror)
    renderer.setRenderTarget(null)
    yard.visible = direct
    reflected.value = target.texture
    valid = true
    useProxy(false)
  }
  return { toggle, prepare }
}
