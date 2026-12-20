import * as T from 'three'

export function footprint(parent, x, y, z, w, d = w, r = w / 2) {
  const list = (parent.userData.feet ??= [])
  list.push([x, y, z, w, d, r])
}

export function contacts(model) {
  const patches = []
  const point = new T.Vector3()
  model.traverse((o) => {
    if (!o.userData.feet) return
    const m = o.matrixWorld
    for (const [x, y, z, w, d, r] of o.userData.feet) {
      point.set(x, y, z).applyMatrix4(m)
      patches.push([point.x, point.y, point.z, m.elements[0], m.elements[8], w / 2, d / 2, r])
    }
  })
  return patches
}

export function contactShadows(patches) {
  const pos = [],
    offsets = [],
    size = [],
    index = []
  for (const [x, y, z, c, s, w, d, r] of patches) {
    const i = pos.length / 3
    for (const a of [-1, 1])
      for (const b of [-1, 1]) {
        const u = a * (w + 0.05),
          v = b * (d + 0.05)
        pos.push(x + c * u + s * v, y + 0.00002, z + c * v - s * u)
        offsets.push(u, v)
        size.push(w, d, r)
      }
    index.push(i, i + 1, i + 2, i + 2, i + 1, i + 3)
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(offsets, 2))
  geo.setAttribute('patchSize', new T.Float32BufferAttribute(size, 3))
  geo.setIndex(index)
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -2,
    vertexShader: `
      attribute vec3 patchSize;
      varying vec3 edge;
      varying vec2 offset;
      void main() {
        offset = uv;
        edge = patchSize;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }`,
    fragmentShader: `
      varying vec3 edge;
      varying vec2 offset;
      void main() {
        float d = max(0., length(max(abs(offset) - edge.xy + edge.z, 0.)) - edge.z);
        d *= max(1., .012 / min(edge.x, edge.y));
        float a = (.41 * exp(-99. * d) + .19 * exp(-32. * d)) * (1. - smoothstep(.03, .05, d));
        gl_FragColor = vec4(0., 0., 0., a);
      }`,
  })
  const mesh = new T.Mesh(geo, material)
  mesh.layers.set(1)
  mesh.renderOrder = -1
  return mesh
}
