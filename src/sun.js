import * as T from 'three'

export function sunDirection(plan) {
  const sun = new T.Vector3(-1, 0.42, -0.52).normalize()
  if (plan) sun.applyAxisAngle(new T.Vector3(0, 1, 0), plan.courtyardYaw)
  return sun
}

export const windowProjection = `
  uniform vec4 opening;
  uniform float halfWindow;
  uniform vec2 sunSlope;
  vec2 windowHit(vec3 p) {
    return p.xy + sunSlope * (p.z - opening.y);
  }
  float windowEdge(vec2 hit) {
    return min(halfWindow - abs(hit.x - opening.x), min(hit.y - opening.z, opening.w - hit.y));
  }
  vec2 canopyUV(vec2 hit) {
    return vec2((opening.x - hit.x + 1.83) / 24. + .5, hit.y * .25);
  }
`
