import * as T from 'three'
import { tex } from './kit.js'
import { windowProjection } from './sun.js'
import { shadeDrops, shadeTop } from './shades.js'

// Keep the dirt field independent of the UVs of repeated parts.
export function finishes() {
  const map = tex('transmission.png', 1, 1, false)
  map.wrapS = map.wrapT = T.ClampToEdgeWrapping
  return {
    leaves: { value: map },
    hems: { value: shadeDrops.map((drop) => shadeTop - drop) },
    faults: { value: tex('patina.jpg', 1, 1, false) },
    coat: { value: tex('varnish.jpg', 1, 1, false) },
    reflected: { value: null },
    stageImage: { value: null },
    stageProjection: { value: new T.Matrix4() },
    mirrorProjection: { value: new T.Matrix4() },
  }
}

export const bounceGain = 'vec3(1.65,1.87,2.08)'

const transmittance = `
 uniform highp sampler2DShadow sunDepth;
 uniform mat4 sunProjection;
 uniform vec3 sunSpan;
 centroid varying vec3 sunCoord;
 // Each bilinear depth comparison covers two neighbours per axis. Combine
 // pairs so the 1,3,4,3,1 tent slides continuously across shadow texels.
 float sunlight(vec3 n) {
  if(any(lessThan(sunCoord,vec3(0.)))||any(greaterThan(sunCoord,vec3(1.)))) return 1.;
  vec2 size=vec2(textureSize(sunDepth,0));
  vec2 p=sunCoord.xy*size+.5;
  vec2 base=floor(p), f=p-base;
  vec2 w0=4.-3.*f, w2=1.+3.*f;
  vec2 a=(3.-2.*f)/w0-2.-f;
  vec2 b=(3.+f)/7.-f;
  vec2 c=f/w2+2.-f;
  vec3 u=vec3(a.x,b.x,c.x), v=vec3(a.y,b.y,c.y);
  vec3 wu=vec3(w0.x,7.,w2.x), wv=vec3(w0.y,7.,w2.y);
  vec3 axis=(sunProjection*vec4(n,0.)).xyz*sunSpan;
  vec2 slope=axis.xy*sunSpan.xy/(size*sunSpan.z*max(.18,-axis.z));
  float z=sunCoord.z-.000039-.72*dot(abs(slope),vec2(1.));
  float sum=0.;
  for(int j=0;j<3;j++)for(int i=0;i<3;i++){
    vec2 offset=vec2(u[i],v[j]);
    vec3 q=vec3(sunCoord.xy+offset/size,z+dot(slope,offset));
    sum+=wu[i]*wv[j]*texture(sunDepth,q);
  }
  return sum/144.;
 }

 uniform sampler2D leaves;
 float canopy(vec3 pt){
  #ifdef DORM
  vec2 hit=windowHit(pt);
  float edge=windowEdge(pt.z<opening.y ? pt.xy : hit);
  return smoothstep(-.009,.006,edge)*texture2D(leaves,canopyUV(hit)).r;
  #else
  vec2 yz=pt.yz+vec2(.42,-.52)*(pt.x+6.10);
  float fromCenter=abs(mod(yz.y,3.66)-1.83);
  float win=step(-7.32,yz.y);
  float width=.975-.04*win;
  float side=(1.-smoothstep(width-.014,width+.023,fromCenter))*(1.-smoothstep(10.1,10.18,abs(yz.y)));
  float overSill=smoothstep(.68*win-.03,.68*win+.008,yz.x);
  float head=1.-smoothstep(2.75+.18*win,2.79+.18*win,yz.x);
  float light=mix(1.,side*overSill*head,smoothstep(-6.15,-6.09,pt.x));
  return light*texture2D(leaves,vec2(yz.y/24.+.5,yz.x*.25)).r;
  #endif
 }
`

// Applied in linear space before evaluating the BRDF. Paint scuffing follows the
// baseboard and chair rail, foot traffic runs down the center of the carpet.
const surface = {
  enamel: `
  vec3 n = abs(inverseTransformDirection(normal,viewMatrix));
  vec2 planeUV = n.x > max(n.y,n.z) ? wp.zy : (n.y > n.z ? wp.xz : wp.xy);
  vec2 grain = texture2D(coat,planeUV*vec2(1.21,.67)).rg - .5;
  float curve = 1. - max(max(n.x,n.y),n.z);
  float wear = smoothstep(.04,.24,curve)*smoothstep(-.16,.18,grain.y);
  diffuseColor.rgb *= 1.+.19*grain.x + .87*wear;
  roughnessFactor=clamp(roughnessFactor+.21*grain.x-.09*wear,.22,.54);
  `,
  lacquer: `
  vec2 varnish=texture2D(coat,vMapUv*1.27+wp.xz*.076).rg-.5;
  roughnessFactor=clamp(.045+.91*roughnessFactor+.31*varnish.x+.15*varnish.y,.26,.56);
  diffuseColor.rgb*=1.+.11*varnish.x+.073*varnish.y;
  normal=normalize(mix(nonPerturbedNormal,normal,.76));
 `,
  fabric: `
  float lint=texture2D(faults,vMapUv*.63+wp.xz*.4).g-.56;
  roughnessFactor=clamp(roughnessFactor+.11*lint,.69,.96);
  diffuseColor.rgb*=1.+.25*lint;
  normal=normalize(mix(nonPerturbedNormal,normal,.71));
 `,
  shade: `
  float through=clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.);
  vec2 weave=wp.zy*vec2(390.,512.);
  vec2 attenuation=1.-smoothstep(vec2(.08),vec2(.46),fwidth(weave));
  vec2 yarn=sin(weave*6.283185)*attenuation;
  float mesh=1.+.21*yarn.x+.25*yarn.y;
  diffuseColor.a=1.-.044*mesh*pow(through,1.48);
  diffuseColor.rgb*=1.+.12*(yarn.x+yarn.y);
  totalEmissiveRadiance+=vec3(.011,.014,.018)*mesh*through;
 `,
  wall: `
  vec3 n=inverseTransformDirection(normal,viewMatrix);
  vec2 axis=vec2(abs(n.x)>.5?wp.z:wp.x,wp.y);
  #ifdef DORM
  if(abs(n.y)>.5)axis=wp.xz;
  #endif
  vec3 paint=texture2D(faults,axis*.59).rgb;
  float foot=1.-smoothstep(.09,.44,wp.y);
  float marks=smoothstep(.65,.83,paint.b);
  #ifdef DORM
  float seam=0.;
  paint=mix(vec3(.866,.55,.5),paint,.54);
  #else
  float seam=1.-smoothstep(0.,.033,abs(wp.y-1.20));
  #endif
  float smudge=(1.-smoothstep(.34,.52,paint.g))*(foot+.3*seam+.14);
  diffuseColor.rgb*=clamp(.986+(paint.r-.866)*.86-smudge*.23-.11*seam-.18*foot-marks*.08,.46,1.1);
  roughnessFactor=clamp(roughnessFactor-.07+(paint.g-.55)*.65,.4,.95);
 `,
  pile: `
  vec3 pile=texture2D(faults,wp.xz*.245).rgb;
  float wear=exp(-pow(abs(wp.x-.78),2.)*1.24)+.68*exp(-pow(abs(wp.z-1.11),2.)*2.);
  diffuseColor.rgb*=vec3(1.,1.02,1.05)*(.97+(pile.g-.57)*.32+.102*wear);
  roughnessFactor=clamp(.94-.078*wear+.18*(pile.g-.5),.74,.98);
 `,
  maple: `
  float board=vMapUv.y*51.-.095;
  float joint=fract(board+.5)-.5;
  float width=.031+.6*fwidth(board);
  float bevel=(1.-smoothstep(0.,width,abs(joint)))*(.031/width);
  normal=normalize(mix(nonPerturbedNormal,normal,1.32)-viewMatrix[0].xyz*(.10*bevel*joint/width));
  vec2 grain=mat2(.257,.117,-.117,.257)*wp.xz+.0037*wp.zx*wp.zx;
  float scuff=texture2D(coat,grain).r-.48;
  vec2 lanes=abs(wp.xx-vec2(7.04,9.64));
  float traffic=1.-smoothstep(.18,1.15,min(min(lanes.x,lanes.y),length(vec2(wp.x-9.15, max(0.,7.8-wp.z)*.6)))+.6*scuff);
  roughnessFactor=clamp(.86*roughnessFactor+.035-.053*traffic+(.45+.21*traffic)*scuff+.11*bevel,.16,.54);
  diffuseColor.rgb*=vec3(1.085,1.1,1.16)*(1.+.23*scuff-.18*bevel-.024*traffic);
 `,
  veneer: `
  vec3 marks=texture2D(faults,vec2(abs(inverseTransformDirection(normal,viewMatrix).x)>.5 ? wp.z : wp.x,wp.y)*vec2(.53,1.8)).rgb;
  float handling=exp(-36.*(wp.y-.99)*(wp.y-.99));
  diffuseColor.rgb=mix(diffuseColor.rgb,diffuse*vec3(.71,.74,.77),.71);
  float scuffs=(1.-smoothstep(.02,.33,wp.y))*smoothstep(.31,.72,marks.b);
  diffuseColor.rgb*=.98-.14*scuffs-.09*handling*marks.g+.19*(marks.r-.85);
  roughnessFactor=clamp(.45+.21*(marks.g-.5)-.105*handling+.1*scuffs,.27,.75);
 `,
  glazing: `
  vec3 haze=texture2D(faults,vec2(abs(inverseTransformDirection(normal,viewMatrix).x)>.5 ? wp.z : wp.x,wp.y)*vec2(.74,.47)).rgb;
  float grazing=1.-clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.);
  roughnessFactor=.067+.105*haze.g;
  diffuseColor.a=clamp(.19+.44*pow(grazing,3.)+.23*(haze.g-.5)+.3*max(0.,haze.b-.7),.11,.66);
 `,
  window: `
  #ifdef DORM
  vec2 windowUV=wp.xy*.57;
  float edge=.93*abs(wp.x-opening.x)/halfWindow;
  #else
  vec2 windowUV=wp.zy*.57;
  float edge=abs(mod(wp.z,3.66)-1.83);
  #endif
  vec3 dirt=texture2D(faults,windowUV).rgb;
  float trace=smoothstep(.32,.55,texture2D(faults,windowUV*vec2(2.,.39)).g);
  float stain=(.5+trace)*smoothstep(.60,.93,edge);
  roughnessFactor=.11+.12*stain+.075*dirt.g;
  diffuseColor.a=clamp(.062+.27*pow(clamp(1.-abs(dot(normal,normalize(vViewPosition))),0.,1.),3.)+.064*stain+max(0.,dirt.b-.6)*.43,.05,.6);
 `,
}
const finish = {
  pull: `
  vec3 r=reflect(normalize(wp-cameraPosition),inverseTransformDirection(normal,viewMatrix));
  bool hall=wp.z>10.98;
  float t=((hall ? 2.804 : 3.56)-wp.y)/max(.1,r.y);
  vec2 hit=wp.xz+r.xz*t;
  vec2 a=hall ? vec2(9.15,12.) : vec2(7.32,8.54);
  vec2 b=hall ? vec2(9.15,14.05) : vec2(9.76,8.54);
  vec2 edge=min(abs(hit-a),abs(hit-b))-vec2(.6,.15);
  float radius=.06+.105*t;
  float panel=1.-smoothstep(-radius,radius,max(edge.x,edge.y));
  outgoingLight+=vec3(1.,.93,.8)*(.035+.042*max(0.,r.y)+1.18*panel);
 `,
  lacquer: `
  vec3 wn=inverseTransformDirection(normal,viewMatrix);
  vec3 eye=normalize(wp-cameraPosition);
  vec3 r=reflect(eye,wn);
  #ifdef DORM
  float t=max(.0,wp.z-opening.y)/max(.06,-r.z);
  vec2 hit=wp.xy+r.xy*t;
  float side=halfWindow-abs(hit.x-opening.x);
  float vertical=min(hit.y-opening.z,opening.w-hit.y);
  float incidence=-r.z;
  #else
  float t=max(.0,wp.x+6.1)/max(.06,-r.x);
  vec2 hit=wp.zy+r.zy*t;
  int bay=clamp(int(floor((hit.x+10.98)/3.66)),0,5);
  float side=.88-abs(hit.x-(float(bay)*3.66-9.15));
  float sill=bay==0 ? .1 : .72;
  float vertical=min(hit.y-sill,hems[bay]-hit.y);
  float incidence=-r.x;
  #endif
  float blur=.022+t*material.roughness*material.roughness*1.53;
  float pane=smoothstep(-blur,blur,side)*smoothstep(-blur,blur,vertical);
  float sky=pane*smoothstep(.06,.51,incidence)/(1.+.44*blur*blur);
  float grazing=1.-clamp(dot(wn,-eye),0.,1.);
  float fresnel=.043+.54*pow(grazing,5.);
  float open=smoothstep(.009,.063,bounce.g);
  outgoingLight+=vec3(.94,1.02,1.12)*sky*fresnel*open;
  vec3 sunGlint=reflectedLight.directSpecular;
  outgoingLight-=sunGlint*(1.-1./(1.+.076*sunGlint.g));
 `,
  fabric: `
  vec3 wn=inverseTransformDirection(normal,viewMatrix);
  float edge=1.-clamp(dot(normal,geometryViewDir),0.,1.);
  #ifdef DORM
  float skylight=max(0.,.55*wn.y-.74*wn.z+.21);
  float fade=clamp(1.-.09*(wp.z-opening.y),.0,1.);
  #else
  float skylight=max(0.,.55*wn.y-.74*wn.x+.21);
  float fade=clamp(.55-.09*wp.x,.0,1.);
  #endif
  vec3 nap=mix(vec3(.92,.96,1.),diffuseColor.rgb,.47);
  outgoingLight+=nap*edge*edge*(.27*bounce+.049*skylight*fade);
 `,
  glazing: `
  outgoingLight+=reflectedLight.indirectSpecular*(1./diffuseColor.a-1.);
 `,
  maple: `
  bool raised=wp.y>.24;
  if(cameraPosition.y>0. && (raised ? textureSize(stageImage,0).x>1 : wp.y<.05 && textureSize(reflected,0).x>1)){
    vec3 wn=inverseTransformDirection(normal,viewMatrix);
    vec3 incident=wp-cameraPosition;
    vec3 bend=reflect(incident,wn)-incident*vec3(1.,-1.,1.);
    vec4 coord=(raised ? stageProjection : mirrorProjection)*vec4(wp+.32*bend,1.);
    vec2 uv=coord.xy/max(coord.w,.0001)*.5+.5;
    float grazing=1.-clamp(dot(normal,geometryViewDir),0.,1.);
    float blur=clamp(roughnessFactor*14.+.53-.88*grazing,2.25,5.8);
    vec3 image=raised ? textureLod(stageImage,uv,blur).rgb : textureLod(reflected,uv,blur).rgb;
    float fresnel=min(.52,.047+(.92-roughnessFactor)*pow(grazing,5.));
    vec2 edge=min(uv,1.-uv);
    float weight=smoothstep(.002,.044,min(edge.x,edge.y));
    outgoingLight=mix(outgoingLight,mix(totalDiffuse,image,fresnel)+reflectedLight.directSpecular,weight);
  }
 `,
  pile: `
  float sheen=pow(clamp(1.-abs(dot(normal,normalize(vViewPosition))),0.,1.),4.);
  outgoingLight+=bounce*.042*sheen;
 `,
  window: `
  vec3 viewRay=normalize(cameraPosition-wp);
  #ifdef DORM
  vec3 fromSun=vec3(-sunSlope,1.);
  #else
  vec3 fromSun=vec3(1.,-.42,.52);
  #endif
  float back=pow(max(0.,dot(viewRay,normalize(fromSun))),13.);
  outgoingLight+=vec3(.83,.64,.39)*back*clamp(.55+trace*.26+dirt.g*.25,0.,1.);
 `,
}
export function applySurface(shader, m, shared) {
  const kind = m.userData.finish
  Object.assign(shader.uniforms, shared)
  const declarations = `uniform float hems[6];uniform sampler2D faults,coat,reflected,stageImage;uniform mat4 mirrorProjection,stageProjection;`
  shader.fragmentShader =
    declarations +
    (shared.opening
      ? windowProjection +
        'uniform vec3 roomExtent, eyePoint, hallExtent, hallPoint;uniform sampler2D hallMap;\n'
      : '') +
    transmittance +
    shader.fragmentShader
      .replace(
        '#include <lights_fragment_begin>',
        T.ShaderChunk.lights_fragment_begin.replace(
          'getDirectionalLightInfo( directionalLight, directLight );',
          'getDirectionalLightInfo( directionalLight, directLight ); float light = canopy(wp); if(receiveShadow && light>0.)light *= sunlight(inverseTransformDirection(nonPerturbedNormal,viewMatrix)); directLight.color *= light;',
        ),
      )
      .replace(
        '#include <lights_physical_fragment>',
        (surface[kind] || '') + '\n#include <lights_physical_fragment>',
      )
      .replace('#include <opaque_fragment>', (finish[kind] || '') + '\n#include <opaque_fragment>')
}
