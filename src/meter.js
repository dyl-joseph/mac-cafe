import * as T from 'three'
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js'

// Adapt using the log average of the rendered HDR image. A 1x1 ping-pong
// pair keeps the metering history on GPU, including during resolution changes.
export function meter(renderer) {
  const settings = {
    type: T.HalfFloatType,
    depthBuffer: false,
    minFilter: T.NearestFilter,
    magFilter: T.NearestFilter,
  }
  let prev = new T.WebGLRenderTarget(1, 1, settings),
    next = prev.clone(),
    last = -1
  const uniforms = { frame: { value: null }, history: { value: null }, dt: { value: 0 } }
  const pass = new FullScreenQuad(
    new T.ShaderMaterial({
      uniforms,
      vertexShader: 'void main(){gl_Position=vec4(position,1.);}',
      fragmentShader: `
  uniform sampler2D frame,history;
  uniform float dt;
  void main(){
    float total=0.,count=0.;
    float level=max(0.,log2(float(textureSize(frame,0).y))-3.);
    for(int y=0;y<6;y++)for(int x=0;x<9;x++){
      vec2 uv=(vec2(float(x),float(y))+.5)/vec2(9.,6.);
      vec3 col=textureLod(frame,uv,level).rgb;
      float luma=dot(vec3(.2126,.7152,.0722),col);
      float weight=1.-.75*distance(uv,vec2(.5));
      count+=weight;total+=weight*log2(max(.019,luma));
    }
    float key=exp2(total/count);
    float adaptation=mix(.567,.395,smoothstep(.034,.078,key));
    float goal=clamp(1.43*pow(.155/key,adaptation),.51,2.58);
    float old=texture2D(history,vec2(.5)).r;
    float gain=mix(old,goal,1.-exp(-dt*(goal>old?2.65:6.2)));
    gl_FragColor=vec4(gain,key,0.,1.);
  }`,
    }),
  )
  return (frame, t) => {
    if (t === 0) renderer.initRenderTarget(prev)
    uniforms.dt.value = last < 0 || t === 0 ? 10 : Math.min(0.18, (t - last) * 0.001)
    uniforms.frame.value = frame
    uniforms.history.value = prev.texture
    renderer.setRenderTarget(next)
    pass.render(renderer)
    last = t
    ;[prev, next] = [next, prev]
    return prev.texture
  }
}
