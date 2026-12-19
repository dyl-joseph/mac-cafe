import * as T from 'three'
import { tex } from './kit.js'

// Keep the dirt field independent of the UVs of repeated parts.
export function finishes() {
  const map = tex('transmission.png', 1, 1, false)
  map.wrapS = map.wrapT = T.ClampToEdgeWrapping
  return {
    leaves: { value: map },
    faults: { value: tex('patina.jpg', 1, 1, false) },
    coat: { value: tex('varnish.jpg', 1, 1, false) },
    reflected: { value: null },
    mirrorProjection: { value: new T.Matrix4() },
  }
}

export const bounceGain = 'vec3(1.99,2.26,2.45)'

export const transmittance = `
 uniform sampler2D leaves;
 float canopy(vec3 pt){
  vec2 yz=pt.yz+vec2(.42,-.52)*(pt.x+6.10);
  float fromCenter=abs(mod(yz.y,3.66)-1.83);
  float win=step(-7.32,yz.y);
  float width=.975-.04*win;
  float side=(1.-smoothstep(width-.014,width+.023,fromCenter))*(1.-smoothstep(10.1,10.18,abs(yz.y)));
  float overSill=smoothstep(.68*win-.03,.68*win+.008,yz.x);
  float head=1.-smoothstep(2.75+.18*win,2.79+.18*win,yz.x);
  float light=mix(1.,side*overSill*head,smoothstep(-6.15,-6.09,pt.x));
  return light*texture2D(leaves,vec2(yz.y/24.+.5,yz.x*.25)).r;
 }
`

// Applied in linear space before evaluating the BRDF. Paint scuffing follows the
// baseboard and chair rail, foot traffic runs down the center of the carpet.
const surface = {
  wall: `
  vec3 n=inverseTransformDirection(normal,viewMatrix);
  vec2 axis=vec2(abs(n.x)>.5?wp.z:wp.x,wp.y);
  vec3 paint=texture2D(faults,axis*.59).rgb;
  float foot=1.-smoothstep(.09,.44,wp.y);
  float marks=smoothstep(.65,.83,paint.b);
  float seam=1.-smoothstep(0.,.033,abs(wp.y-1.20));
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
  float wear=texture2D(coat,wp.xz*.285).r;
  float gloss=clamp(roughnessFactor*.65+.072+(wear-.48)*.42,.138,.57);
  roughnessFactor=gloss;
  diffuseColor.rgb*=.998+.22*(wear-.48);
 `,
  veneer: `
  vec3 marks=texture2D(faults,wp.zy*vec2(.53,1.8)).rgb;
  float handling=exp(-36.*(wp.y-.99)*(wp.y-.99));
  float scuffs=(1.-smoothstep(.02,.33,wp.y))*smoothstep(.31,.72,marks.b);
  diffuseColor.rgb*=.98-.14*scuffs-.09*handling*marks.g+.19*(marks.r-.85);
  roughnessFactor=clamp(.52+.24*(marks.g-.5)-.12*handling+.11*scuffs,.29,.79);
 `,
  glazing: `
  vec3 haze=texture2D(faults,wp.zy*vec2(.74,.47)).rgb;
  float grazing=1.-clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.);
  roughnessFactor=.067+.105*haze.g;
  diffuseColor.a=clamp(.19+.44*pow(grazing,3.)+.23*(haze.g-.5)+.3*max(0.,haze.b-.7),.11,.66);
 `,
  window: `
  vec2 windowUV=vec2(wp.z,wp.y)*.57;
  vec3 dirt=texture2D(faults,windowUV).rgb;
  float edge=abs(mod(wp.z,3.66)-1.83);
  float trace=smoothstep(.32,.55,texture2D(faults,windowUV*vec2(2.,.39)).g);
  float stain=(.5+trace)*smoothstep(.60,.93,edge);
  roughnessFactor=.11+.12*stain+.075*dirt.g;
  diffuseColor.a=clamp(.062+.27*pow(clamp(1.-abs(dot(normal,normalize(vViewPosition))),0.,1.),3.)+.064*stain+max(0.,dirt.b-.6)*.43,.05,.6);
 `,
}
const finish = {
  maple: `
  if(wp.y<.05 && cameraPosition.y>0.){
    vec4 coord=mirrorProjection*vec4(wp,1.);
    vec2 mirrorUV=coord.xy/max(coord.w,.0001)*.5+.5;
    vec3 wn=inverseTransformDirection(normal,viewMatrix);
    mirrorUV+=.047*wn.xz;
    float grazing=clamp(1.-abs(dot(normal,normalize(vViewPosition))),0.,1.);
    float blur=clamp(gloss*14.6-grazing*1.12+.55,1.45,5.35);
    vec3 bounceImage=textureLod(reflected,mirrorUV,blur).rgb;
    float fresnel=.054+.69*pow(grazing,5.);
    float spec=clamp((.99-1.46*gloss)*fresnel,.012,.54);
    outgoingLight-=reflectedLight.indirectSpecular*.94;
    outgoingLight=mix(outgoingLight,bounceImage,spec);
  }
 `,
  pile: `
  float sheen=pow(clamp(1.-abs(dot(normal,normalize(vViewPosition))),0.,1.),4.);
  outgoingLight+=bounce*.042*sheen;
 `,
  window: `
  vec3 viewRay=normalize(cameraPosition-wp);
  float back=pow(max(0.,dot(viewRay,normalize(vec3(1.,-.42,.52)))),13.);
  outgoingLight+=vec3(.83,.64,.39)*back*clamp(.55+trace*.26+dirt.g*.25,0.,1.);
 `,
}
export function applySurface(shader, m, shared) {
  const kind = m.userData.finish
  Object.assign(shader.uniforms, shared)
  const declarations = `uniform sampler2D faults,coat,reflected;uniform mat4 mirrorProjection;`
  shader.fragmentShader =
    declarations +
    transmittance +
    shader.fragmentShader
      .replace(
        '#include <lights_fragment_begin>',
        T.ShaderChunk.lights_fragment_begin.replace(
          'getDirectionalLightInfo( directionalLight, directLight );',
          'getDirectionalLightInfo( directionalLight, directLight ); directLight.color *= canopy(wp);',
        ),
      )
      .replace(
        '#include <lights_physical_fragment>',
        (surface[kind] || '') + '\n#include <lights_physical_fragment>',
      )
      .replace('#include <opaque_fragment>', (finish[kind] || '') + '\n#include <opaque_fragment>')
}
