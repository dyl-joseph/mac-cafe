import * as T from 'three'
import { full } from './kit.js'
import { motes } from './motes.js'
import { meter } from './meter.js'
import { loadRoom } from './room.js'
import { light, shootProbe } from './light.js'
import { outside } from './outside.js'
import { lens } from './lens.js'
import { motion } from './motion.js'
import { walk } from './walk.js'
import { quality } from './quality.js'

async function init() {
  const search = new URLSearchParams(location.search)
  const test = search.has('test'),
    bake = full && search.has('probe')
  const renderer = new T.WebGLRenderer({
    powerPreference: 'low-power',
    preserveDrawingBuffer: test,
    depth: false,
  })
  const canvas = renderer.domElement
  const gl = renderer.getContext(),
    info = gl.getExtension('WEBGL_debug_renderer_info')
  const software =
    !full && !!info && /swiftshader|llvmpipe|software/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL))
  document.body.prepend(canvas)
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(66, 1, 0.091, 82)
  T.DefaultLoadingManager.onError = (path) =>
    console.warn('Unable to load scene texture', path.slice(0, 100))
  const loaded = new Promise((r) => (T.DefaultLoadingManager.onLoad = r))
  T.DefaultLoadingManager.itemStart('room')
  const model = await loadRoom(bake)
  scene.add(model.room)
  const breeze = !software && !test && !bake && !matchMedia('(prefers-reduced-motion: reduce)').matches
  const yard = outside(scene, breeze)
  let ready = false,
    pending = 0,
    last = 0,
    next = 0
  const controls = walk(camera, canvas, model.walls, wake)
  const lighting = light(renderer, scene, model, bake)
  T.DefaultLoadingManager.itemEnd('room')
  await Promise.all([lighting, loaded])
  delete window.macAssets
  if (bake) {
    shootProbe(renderer, scene)
    window.ready = true
    return
  }

  motes(scene, camera, breeze)
  const measure = meter(renderer)
  const post = lens(renderer, camera, measure)
  const low = test ? null : lens(renderer, camera, measure, true, software)
  const proxy = motion(scene, model.room, yard, software)
  const clock = document.getElementById('time')
  let elapsed = 0,
    settings,
    cleanup
  const fit = quality(software, full, test, resize)
  let viewWidth, viewHeight, density

  function resolution(moving) {
    const { width, height } = moving ? settings.walk : settings.rest
    if (width !== canvas.width || height !== canvas.height) renderer.setSize(width, height, false)
    const pass = moving ? low : post
    pass.resize(width, height, !settings.saver && !(moving && software))
    proxy.toggle(moving, settings.fine)
  }
  function resize() {
    viewWidth = Math.max(innerWidth, 1)
    viewHeight = Math.max(innerHeight, 1)
    density = devicePixelRatio
    settings = fit(viewWidth, viewHeight)
    camera.aspect = viewWidth / viewHeight
    camera.fov = Math.min(85, Math.max(60, 65 * Math.sqrt(1.66 / camera.aspect)))
    camera.updateProjectionMatrix()
    if (last) resolution(true)
    else still()
  }
  function release() {
    post.release()
    if (!last) low?.release()
    gl.flush()
  }
  function still() {
    if (document.hidden || gl.isContextLost()) return
    resolution(false)
    proxy.prepare(renderer, camera)
    post.render(scene, 0)
    clearTimeout(cleanup)
    if (!test) cleanup = setTimeout(release, 1250)
  }
  function pose(x, y, z, tx, ty, tz) {
    camera.position.set(x, y, z)
    camera.lookAt(tx, ty, tz)
    still()
  }

  function wake() {
    if (ready && !pending && !document.hidden && !gl.isContextLost()) pending = requestAnimationFrame(frame)
  }
  function pause() {
    if (!test) controls.suspend()
    clearTimeout(cleanup)
    cancelAnimationFrame(pending)
    pending = last = next = 0
    if (!gl.isContextLost()) release()
  }
  function resume() {
    still()
    wake()
  }
  function frame(t) {
    pending = 0
    if (document.hidden || gl.isContextLost()) return
    if (t < next - 1) return wake()
    const dt = last ? Math.min((t - last) * 0.001, 0.21) : 1 / 60
    if (!controls.update(dt)) {
      if (last) still()
      last = next = 0
      return
    }
    if (!last) resolution(true)
    proxy.prepare(renderer, camera, true, settings.saver)
    low.render(scene, t)
    const seconds = Math.floor(elapsed)
    elapsed += dt
    if (Math.floor(elapsed) !== seconds)
      clock.textContent = new Date(elapsed * 1000).toISOString().slice(11, 19)
    last = t
    next = (t - next >= settings.interval ? t : next) + settings.interval
    wake()
  }
  controls.update(0)
  resize()
  let resizing
  window.addEventListener('resize', () => {
    clearTimeout(resizing)
    if (innerWidth !== viewWidth || innerHeight !== viewHeight || devicePixelRatio !== density)
      resizing = setTimeout(resize, 110)
  })
  document.addEventListener('freeze', pause)
  document.addEventListener('resume', resume)
  canvas.addEventListener('webglcontextlost', pause)
  canvas.addEventListener('webglcontextrestored', () => {
    renderer.shadowMap.needsUpdate = true
    resume()
  })
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause()
    else resume()
  })
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      document.body.classList.remove('loading')
      window.ready = true
      if (test) window.pose = pose
      else {
        ready = true
        wake()
      }
    }),
  )
}
init().catch((error) => {
  console.error(error)
  document.getElementById('status').textContent = 'Unable to start the scene. Refresh with WebGL 2 enabled.'
})
