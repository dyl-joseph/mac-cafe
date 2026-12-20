import * as T from 'three'
import { full } from './kit.js'
import { shadeDrops, shadeTop } from './shades.js'

// Linear half-float capture, lens diffusion, vignette, gentle barrel distortion
// and sensor curve. Mips approximate progressively broader scatter kernels.
export function lens(renderer, camera, metering, moving = false, fast = false) {
  const packed = !full && renderer.extensions.has('EXT_color_buffer_float')
  const gl = renderer.getContext()
  const format = packed ? gl.R11F_G11F_B10F : gl.RGBA16F
  const msaa = gl.getInternalformatParameter(gl.RENDERBUFFER, format, gl.SAMPLES)?.some((n) => n >= 2)
    ? 2
    : 0
  const target = new T.WebGLRenderTarget(1, 1, {
    type: packed ? T.UnsignedInt101111Type : T.HalfFloatType,
    format: packed ? T.RGBFormat : T.RGBAFormat,
    minFilter: T.LinearMipmapLinearFilter,
    generateMipmaps: true,
    depthTexture: fast ? null : new T.DepthTexture(1, 1, T.UnsignedIntType),
  })
  const uniforms = {
    hems: { value: shadeDrops.map((drop) => shadeTop - drop) },
    frame: { value: target.texture },
    depth: { value: target.depthTexture },
    unproject: { value: new T.Matrix4() },
    eye: { value: camera.position },
    metering: { value: null },
    leaves: { value: null },
  }
  const mat = new T.ShaderMaterial({
    defines: fast ? { FAST: 1 } : moving ? { MOVING: 1 } : {},
    uniforms,
    vertexShader: 'varying vec2 st; void main(){st=uv;gl_Position=vec4(position,1.);}',
    fragmentShader: `
   varying vec2 st;
   uniform sampler2D frame,depth;
   uniform mat4 unproject;
   uniform vec3 eye;
   uniform sampler2D metering,leaves;
   uniform float hems[6];
   vec3 blur(vec2 uv,float lod){
     vec2 stepSize=vec2(exp2(lod)*.48)/vec2(textureSize(frame,0));
     return .25*(textureLod(frame,uv+stepSize,lod).rgb+textureLod(frame,uv-stepSize,lod).rgb
       +textureLod(frame,uv+vec2(stepSize.x,-stepSize.y),lod).rgb+textureLod(frame,uv-vec2(stepSize.x,-stepSize.y),lod).rgb);
   }
   // Analytically integrate haze inside the six slanted window volumes.
   float dust(vec3 rd,float dist,float jitter){
     vec3 p=eye;
     p.x+=6.10;
     p.yz+=vec2(.42,-.52)*p.x;
     vec3 d=1./(rd+vec3(0.,.42,-.52)*rd.x+vec3(.000001));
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
           vec3 q=p+(nearDist+(.125+float(k)*.25)*len)/d;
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
   vec3 reconstruct(vec2 uv){
    vec2 res=vec2(textureSize(depth,0));
    uv=(floor(uv*res)+.5)/res;
    float z=texture(depth,uv).r;
    vec4 wp=unproject*vec4(uv*2.-1.,z*2.-1.,1.);
    return wp.xyz/wp.w;
   }
   // Near-field contact occlusion from the visible depth surface.
   float contact(vec2 uv,vec3 here,float jitter){
    vec2 pixel=1./vec2(textureSize(depth,0));
    vec3 dx=reconstruct(uv+vec2(pixel.x,0.))-here;
    vec3 dy=reconstruct(uv+vec2(0.,pixel.y))-here;
    vec3 bx=here-reconstruct(uv-vec2(pixel.x,0.));
    vec3 by=here-reconstruct(uv-vec2(0.,pixel.y));
    if(dot(dx,dx)>dot(bx,bx))dx=bx;
    if(dot(dy,dy)>dot(by,by))dy=by;
    vec3 n=cross(dx,dy); n *= inversesqrt(max(dot(n,n),1.e-16));
    float occ=0., r=clamp(.116/length(here-eye),.002,.095);
    vec2 uvStep=vec2(textureSize(frame,0));
    float a=jitter*6.283185;
    vec2 ray=vec2(cos(a),sin(a));
    #ifdef MOVING
    const int taps=6;
    #else
    const int taps=16;
    #endif
    for(int i=0;i<taps;i++){
     float t=(float(i)+.8)/float(taps);
     ray=mat2(-.73737,.67549,-.67549,-.73737)*ray;
     vec3 d=reconstruct(uv+ray*vec2(uvStep.y/uvStep.x,1.)*r*(.1+t*t))-here;
     float len=length(d);
     occ+=max(0.,(dot(n,d)-.005)/(len+.001)-.08)*max(0.,1.-len*3.7);
    }
    return max(.39,1.-occ*1.84/float(taps));
   }
   void main(){
    vec2 p=st*2.-1.;
    float r=dot(p,p);
    vec2 uv=.5+p*(.499-.023*r);
    float j=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
    #ifdef FAST
    vec3 col=texture(frame,uv).rgb;
    vec3 spill=textureLod(frame,uv,4.5).rgb;
    col+=.18*max(spill-.28,0.)*vec3(1.,.86,.66)+.026*spill;
    #else
    vec2 ca=p*r*.00037;
    vec3 col=vec3(texture(frame,uv+ca).r,texture(frame,uv).g,texture(frame,uv-ca).b);
    vec2 tx=1./vec2(textureSize(frame,0));
    vec3 a=texture(frame,uv+vec2(tx.x,0.)).rgb;
    vec3 b=texture(frame,uv-vec2(tx.x,0.)).rgb;
    vec3 c=texture(frame,uv+vec2(0.,tx.y)).rgb;
    vec3 d=texture(frame,uv-vec2(0.,tx.y)).rgb;
    // Bound isolated highlights to their local neighbourhood. This catches
    // subpixel specular fireflies in the wide-angle lens without clipping
    // the HDR highlights of larger light sources or sunlit surfaces.
    vec3 diag=max(max(texture(frame,uv+tx).rgb,texture(frame,uv-tx).rgb),
                  max(texture(frame,uv+vec2(tx.x,-tx.y)).rgb,texture(frame,uv+vec2(-tx.x,tx.y)).rgb));
    vec3 bound=1.28*max(diag,min(max(a,b),max(c,d)))+.010;
    vec2 edge=vec2(a.g-b.g,c.g-d.g);
    vec2 offset=clamp(edge/(col.g+.12),-1.,1.).yx*tx*vec2(-.55,.55);
    col=mix(col,.5*(texture(frame,uv+offset).rgb+texture(frame,uv-offset).rgb),.63);

    col=min(col,bound);
    vec3 here=reconstruct(uv);
    vec3 delta=here-eye;
    col*=contact(uv,here,j);
    col+=dust(normalize(delta),length(delta),j)*vec3(1.,.72,.369);
    #ifdef MOVING
    vec3 halo=blur(uv,3.65)*.58+textureLod(frame,uv,5.75).rgb*.42;
    #else
    vec3 halo=blur(uv,3.)*.3+blur(uv,5.)*.4+blur(uv,6.5)*.3;
    #endif
    col+=.18*max(halo-.28,0.)*vec3(1.,.86,.66)+.026*halo;
    #endif
    float exposure=texture2D(metering,vec2(.5)).r;
    col*=exposure*(1.-.208*r)*vec3(1.004,.997,.989);
    // Film shoulder with a small amount of highlight desaturation
    float l=dot(col,vec3(.22,.7,.08));
    col=mix(vec3(l),col,.945-.087*smoothstep(.43,3.,l));
    col+=vec3(.0012,.0024,.0046)*exp(-6.*l);
    vec3 x=max(vec3(0.),col);
    col=(x*(2.51*x+.032))/(x*(2.43*x+.59)+.18);
    col=pow(clamp(col,0.,1.),vec3(.45455));
    col=col*.992+vec3(.007,.009,.013);
    vec3 hash=fract(vec3(gl_FragCoord.xyx)*vec3(.1031,.103,.0973));
    hash+=dot(hash,hash.yzx+33.33);
    float grain=fract((hash.x+hash.y)*hash.z);
    col+=(grain-.5)*(.010+.005*(1.-col.g));
    gl_FragColor=vec4(col,1.);
   }
  `,
  })
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), mat)
  const screenCamera = new T.Camera()
  return {
    release() {
      target.dispose()
    },
    resize(w, h, antialias) {
      const samples = antialias ? msaa : 0
      if (target.samples !== samples) {
        target.dispose()
        target.samples = samples
      }
      target.setSize(w, h)
    },
    render(scene, t) {
      uniforms.leaves.value = scene.userData.shared.leaves.value
      renderer.setRenderTarget(target)
      renderer.render(scene, camera)
      uniforms.unproject.value.multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse)
      uniforms.metering.value = metering(target.texture, t)
      renderer.setRenderTarget(null)
      renderer.render(quad, screenCamera)
    },
  }
}
