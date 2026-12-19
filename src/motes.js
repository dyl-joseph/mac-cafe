import * as T from 'three'

// Micrometre-scale dust is only visible when it scatters light toward the lens.
// Distribute particles in the shafts, retaining their identities as the camera
// moves. The drifting positions are reprojected onto the exterior light mask.
export function motes(scene, camera, breeze) {
  let seed = 18891
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const coords = []
  const phase = []
  for (let i = 0; i < 6; i++)
    for (let j = 0; j < 84; j++) {
      const x = 0.32 + random() * 4.76,
        y = 0.74 + random() * 1.7,
        z = 3.66 * i - 9.15 + 1.77 * (random() - 0.5)
      if (y - 0.42 * x < 0.12) continue
      coords.push(x - 6.1, y - 0.42 * x, z + 0.52 * x)
      phase.push(random() * 6.28, random())
    }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(coords, 3))
  g.setAttribute('phase', new T.Float32BufferAttribute(phase, 2))
  const clock = { value: 0 },
    pixels = { value: 1 }
  const material = new T.ShaderMaterial({
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    uniforms: { clock, pixels, leaves: scene.userData.shared.leaves },
    vertexShader: `
    uniform sampler2D leaves;
    uniform float clock,pixels;
    attribute vec2 phase;
    varying float strength;
    void main(){
      vec3 q=position;
      float f=phase.x+clock*(.29+phase.y*.35);
      q+=vec3(.081*sin(f*1.37),.064*cos(f),.121*sin(f*.92));
      vec2 yz=q.yz+vec2(.42,-.52)*(q.x+6.1);
      float transmission=textureLod(leaves,vec2(yz.y/24.+.5,yz.x*.25),1.).r;
      float off=abs(mod(yz.y,3.66)-1.83);
      float through=(1.-smoothstep(.82,.91,off))*(1.-smoothstep(2.29,2.47,yz.x));
      float align=max(0.,dot(normalize(q-cameraPosition),normalize(vec3(-1.,.42,-.52))));
      vec4 mv=viewMatrix*vec4(q,1.);
      float d=max(.02,-mv.z);
      strength=(.015+.39*pow(align,5.))*through*transmission*smoothstep(.21,.66,d);
      strength*= (.15+.85*phase.y)*(1.-smoothstep(2.,7.,d))*(.69+.31*cos(2.*f));
      gl_Position=projectionMatrix*mv;
      gl_PointSize=clamp(pixels*(.0016+.0017*phase.y)/d,1.,6.);
    }`,
    fragmentShader: `
    varying float strength;
    void main(){
      vec2 r=gl_PointCoord*2.-1.;
      gl_FragColor=vec4(1.,.74,.38,strength*exp(-dot(r,r)*3.));
    }`,
  })
  const dust = new T.Points(g, material)
  dust.onBeforeRender = (renderer) => {
    pixels.value = renderer.getRenderTarget()?.height || 1
    if (breeze) clock.value = performance.now() * 0.001
  }
  // Keep faint particles out of the floor and lighting captures.
  dust.layers.set(1)
  camera.layers.enable(1)
  scene.add(dust)
}
