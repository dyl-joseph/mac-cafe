import * as T from 'three'
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js'
import { windowProjection } from './sun.js'
import { full } from './kit.js'
import { shadeDrops, shadeTop } from './shades.js'

export function lens(renderer, camera, metering, fast, shared) {
  const dorm = !!shared.opening
  const packed = !full && renderer.extensions.has('EXT_color_buffer_float')
  const gl = renderer.getContext()
  const format = packed ? gl.R11F_G11F_B10F : gl.RGBA16F
  const supported = gl.getInternalformatParameter(gl.RENDERBUFFER, format, gl.SAMPLES).filter((n) => n > 0)
  const target = new T.WebGLRenderTarget(1, 1, {
    type: packed ? T.UnsignedInt101111Type : T.HalfFloatType,
    format: packed ? T.RGBFormat : T.RGBAFormat,
    minFilter: T.LinearMipmapLinearFilter,
    generateMipmaps: true,
    depthTexture: fast ? null : new T.DepthTexture(1, 1, T.UnsignedIntType),
  })
  const uniforms = {
    extended: { value: false },
    saver: { value: false },
    hems: { value: shadeDrops.map((drop) => shadeTop - drop) },
    frame: { value: target.texture },
    depth: { value: target.depthTexture },
    unproject: { value: new T.Matrix4() },
    eye: { value: camera.position },
    metering: { value: null },
    leaves: shared.leaves,
    opening: shared.opening,
    sunSlope: shared.sunSlope,
    halfWindow: shared.halfWindow,
  }
  const mat = new T.ShaderMaterial({
    defines: { ...(fast && { FAST: 1 }), ...(dorm && { DORM: 1 }) },
    uniforms,
    vertexShader: 'varying vec2 st; void main(){st=uv;gl_Position=vec4(position,1.);}',
    fragmentShader: `
   varying vec2 st;
   uniform sampler2D frame,depth;
   uniform mat4 unproject;
   uniform vec3 eye;
   uniform sampler2D metering,leaves;
   uniform bool extended, saver;
   uniform float hems[6];
   vec3 blur(vec2 uv,float lod){
     vec2 stepSize=vec2(exp2(lod)*.48)/vec2(textureSize(frame,0));
     return .25*(textureLod(frame,uv+stepSize,lod).rgb+textureLod(frame,uv-stepSize,lod).rgb
       +textureLod(frame,uv+vec2(stepSize.x,-stepSize.y),lod).rgb+textureLod(frame,uv-vec2(stepSize.x,-stepSize.y),lod).rgb);
   }
   #ifdef DORM
   ${windowProjection}
   float dust(vec3 rd,float dist){
     vec3 sun=normalize(vec3(sunSlope,-1.));
     vec2 delta=rd.xy+rd.z*sunSlope;
     vec2 q=windowHit(eye);
     vec2 inv=(2.*step(vec2(0.),delta)-1.)/max(abs(delta),vec2(.00001));
     vec2 lo=(vec2(opening.x-halfWindow,opening.z)-q)*inv;
     vec2 hi=(vec2(opening.x+halfWindow,opening.w)-q)*inv;
     float nearDist=max(0.,max(min(lo.x,hi.x),min(lo.y,hi.y)));
     float farDist=min(dist,min(max(lo.x,hi.x),max(lo.y,hi.y)));
     farDist=min(farDist,(eye.z-opening.y)/max(.0001,-rd.z));
     float len=max(0.,farDist-nearDist);
     float amount=0.;
     for(int k=0;k<4;k++){
       vec2 hit=q+(nearDist+(.125+float(k)*.25)*len)*delta;
       float coverage=smoothstep(.0,.12,windowEdge(hit));
       amount+=.25*len*coverage*(textureLod(leaves,canopyUV(hit),4.).r*.83+.17);
     }
     return amount*(.0048+.059*pow(max(0.,dot(rd,sun)),9.));
   }
   #else
   // Analytically integrate haze inside the six slanted window volumes.
   float dust(vec3 rd,float dist){
     vec3 p=eye;
     p.x+=6.10;
     p.yz+=vec2(.42,-.52)*p.x;
     vec3 dir=rd+vec3(0.,.42,-.52)*rd.x;
     vec3 d=(2.*step(vec3(0.),dir)-1.)/max(abs(dir),vec3(1.e-6));
     // Enclose all six shafts in sheared space, even with the shades fully raised.
     vec3 lo=(vec3(.035,.09-.12,-10.15)-p)*d;
     vec3 hi=(vec3(6.6,${shadeTop}+.13,10.15)-p)*d;
     vec3 entry=min(lo,hi),exitTime=max(lo,hi);
     float enter=max(max(0.,entry.x),max(entry.y,entry.z));
     float leave=min(min(dist,exitTime.x),min(exitTime.y,exitTime.z));
     if(leave<=enter) return 0.;
     float amount=0.;
     for(int i=0;i<6;i++){
       float z=float(i)*3.66-9.15;
       float sill=(i==0)?.09:.72;
       float top=hems[i];
       vec3 a=(vec3(.035,sill-.12,z-.99)-p)*d;
       vec3 b=(vec3(6.6,top+.13,z+.99)-p)*d;
       vec3 t=min(a,b),u=max(a,b);
       float nearDist=max(max(0.,t.x),max(t.y,t.z));
       float len=max(0.,min(min(dist,u.x),min(u.y,u.z))-nearDist);
       if(len>.001){
         // Feather the limits of each shaft and integrate transmission along
         // the ray. A single midpoint sample created a stripe across the wall.
         for (int k=0;k<4;k++) {
           vec3 q=p+(nearDist+(.125+float(k)*.25)*len)*dir;
           float edge=min(min(q.y-sill,top-q.y),.865-abs(q.z-z));
           float coverage=smoothstep(-.128,.154,edge)*smoothstep(.025,.29,q.x);
           vec2 shadowCoord=q.zy/vec2(24.,4.)+vec2(.5,0.);
           float filterSun=textureLod(leaves,shadowCoord,4.+min(1.8,len)).r;
           amount+=.25*len*coverage*(filterSun*.83+.17);
         }
       }
     }
    return amount*(.0048+.059*pow(max(0.,dot(rd,normalize(vec3(-1.,.42,-.52)))),9.));
   }
   #endif
   vec3 compress(vec3 x){
    return x/(1.+1.75*x.g);
   }
   void main(){
    vec2 p=st*2.-1.;
    float r=dot(p,p);
    vec2 uv=st;
    ivec2 pixel=ivec2(gl_FragCoord.xy);
    vec3 col=texelFetch(frame,pixel,0).rgb;
    #ifdef FAST
    vec3 halo=textureLod(frame,uv,4.5).rgb;
    #else
    vec2 tx=1./vec2(textureSize(frame,0));
    ivec2 bounds=textureSize(frame,0)-1;
    vec3 a=texelFetch(frame,min(bounds,pixel+ivec2(1,0)),0).rgb;
    vec3 b=texelFetch(frame,max(ivec2(0),pixel-ivec2(1,0)),0).rgb;
    vec3 c=texelFetch(frame,min(bounds,pixel+ivec2(0,1)),0).rgb;
    vec3 d=texelFetch(frame,max(ivec2(0),pixel-ivec2(0,1)),0).rgb;
    vec3 high=max(max(a,b),max(c,d));
    vec3 low=min(min(a,b),min(c,d));
    col=min(col,1.65*high+.026);
    float peak=max(high.g,col.g);
    float contrast=(peak-min(low.g,col.g))/(peak+.068);
    if(contrast>.155){
      vec2 edge=vec2(a.g-b.g,c.g-d.g);
      vec2 tangent=vec2(-edge.y,edge.x)*inversesqrt(dot(edge,edge)+.0001);
      vec2 offset=tangent*.96*tx;
      vec3 along=.5*(compress(textureLod(frame,uv+offset,0.).rgb)+compress(textureLod(frame,uv-offset,0.).rgb));
      vec3 nearby=.25*(compress(a)+compress(b)+compress(c)+compress(d));
      vec3 v=mix(compress(col),mix(along,nearby,.25),.69*smoothstep(.155,.82,contrast));
      col=min(v/max(.002,1.-1.75*v.g),1.65*high+.026);
    }
    vec3 halo;
    if(saver){
      halo=textureLod(frame,uv,4.5).rgb;
    }else{
      float z=texelFetch(depth,pixel,0).r;
      vec4 wp=unproject*vec4(p,z*2.-1.,1.);
      vec3 delta=wp.xyz/wp.w-eye;
      col+=dust(normalize(delta),length(delta))*vec3(1.,.76,.46);
      float lod=max(2.,log2(float(textureSize(frame,0).y)) - 6.75);
      halo=blur(uv,lod)*.58+blur(uv,lod+2.4)*.42;
    }
    #endif
    col+=.088*max(halo-.43,0.)*vec3(1.,.91,.77)+.021*halo;
    float exposure=texture2D(metering,vec2(.5)).r;
    col*=exposure*(1.-.149*r)*vec3(1.004,.997,.989);
    float l=dot(col,vec3(.22,.7,.08));
    col=mix(vec3(l),col,.965-.081*smoothstep(.48,4.,l));
    col+=vec3(.0012,.0024,.0046)*exp(-6.*l);
    vec3 x=max(vec3(0.),col);
    col=(x*(2.51*x+.032))/(x*(2.51*x+.51)+.18);
    if(extended) col+=2.65*smoothstep(.43,2.2,l)*x/(x+5.);
    col=mix(12.92*col,1.055*pow(col,vec3(1./2.4))-.055,step(vec3(.0031308),col));
    col+=vec3(.003,.004,.006);
    float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
    col+=(grain-.5)*.004;
    gl_FragColor=vec4(col,1.);
   }
  `,
  })
  const quad = new FullScreenQuad(mat)
  return {
    reserve() {
      renderer.initRenderTarget(target)
    },
    release() {
      target.dispose()
    },
    resize(w, h, budget) {
      uniforms.saver.value = budget === 0
      const samples = budget ? (supported.find((n) => n <= budget) ?? supported.at(-1) ?? 0) : 0
      if (target.samples !== samples) {
        target.dispose()
        target.samples = samples
      }
      target.setSize(w, h)
    },
    // Queues every shader so the driver can build them while the room downloads.
    async compile(scene, objects) {
      renderer.setRenderTarget(target)
      const programs = objects.map((object) => renderer.compileAsync(object, camera, scene))
      renderer.setRenderTarget(null)
      await Promise.all(programs)
    },
    ready: renderer.compileAsync(new T.Mesh(new T.BufferGeometry(), mat), camera),
    render(scene, t) {
      renderer.setRenderTarget(target)
      renderer.render(scene, camera)
      uniforms.unproject.value.multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse)
      uniforms.metering.value = metering(target.texture, t)
      renderer.setRenderTarget(null)
    },
    present(extended = false) {
      uniforms.extended.value = extended
      quad.render(renderer)
    },
  }
}
