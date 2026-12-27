import * as T from 'three'
import { turn } from './turn.js'

// Loads the building one room at a time. A room joins the loaded set, and so
// becomes visible, once its images, reflections, shaders and geometry are all in place.
export function roomStream({ room, zones, shared, read, unpackBatch, loaded }, reflect, compile, renderer) {
  const names = {}
  for (const { material, userData } of room.children)
    (names[userData.zone] ??= new Set()).add(material.userData.probe ?? userData.zone)
  const loading = new Map()
  const pixel = new T.WebGLRenderTarget(1, 1)
  const camera = new T.Camera()
  const blank = new T.MeshBasicMaterial({ colorWrite: false })
  const restoring = new Set()
  let attempt = 0

  // Geometry otherwise uploads the first time it is drawn, all at once when a
  // turn brings a whole room into view.
  function upload({ geometry, instanceMatrix }) {
    const mesh = new T.Mesh(geometry, blank)
    mesh.frustumCulled = false
    renderer.setRenderTarget(pixel)
    // Three binds and uploads the index even when the draw has no triangles.
    const { start, count } = geometry.drawRange
    geometry.setDrawRange(0, 0)
    // The plain upload mesh needs the instance transforms as a geometry attribute.
    if (instanceMatrix) geometry.setAttribute('instanceMatrix', instanceMatrix)
    try {
      renderer.render(mesh, camera)
    } finally {
      if (instanceMatrix) geometry.deleteAttribute('instanceMatrix')
      geometry.setDrawRange(start, count)
      renderer.setRenderTarget(null)
    }
  }

  async function load(zone) {
    const started = attempt
    const { batches, images } = zones[zone]
    const last = batches.at(-1)
    // Request the geometry now so it downloads while the images decode.
    const geometry = read(batches[0].start, last.start + last.size)
    await Promise.all([
      geometry,
      ...Array.from(names[zone], reflect),
      compile(room.children.filter((mesh) => mesh.userData.zone === zone)),
      ...[...shared, ...images].map((image) => image.load(renderer)),
    ])
    for (const batch of batches) {
      await turn()
      if (attempt !== started) return
      await unpackBatch(batch)
      upload(batch)
    }
    if (attempt === started) loaded.add(zone)
  }

  function request(zone) {
    if (!loading.has(zone)) {
      const room = load(zone)
      loading.set(zone, room)
      room.catch(() => {
        if (loading.get(zone) === room) loading.delete(zone)
      })
    }
    return loading.get(zone)
  }

  return {
    upload,
    load: (wanted) => Promise.all(Array.from(wanted, request)),
    has: (zone) => !zone || loaded.has(zone),
    get missing() {
      return Object.keys(zones).filter((zone) => !loaded.has(zone))
    },
    // Losing the graphics context discards everything uploaded so far. Rooms that
    // were still downloading are left to whoever asked for them.
    async rebuild() {
      const started = ++attempt
      // A second loss can interrupt a rebuild, so rooms stay listed until they are back.
      for (const zone of loaded) restoring.add(zone)
      loading.clear()
      loaded.clear()
      for (const image of shared) image.reset()
      for (const { images } of Object.values(zones)) for (const image of images) image.reset()
      await this.load(restoring)
      if (attempt === started) restoring.clear()
    },
  }
}
