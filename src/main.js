import { inject } from '@vercel/analytics'
import * as T from 'three'
import { full } from './kit.js'
import { motes } from './motes.js'
import { contactShadows } from './contact.js'
import { meter } from './meter.js'
import { loadRoom } from './room.js'
import { loadDorm } from './dorm/room190.js'
import { daylight, vanityMirror } from './dorm/light.js'
import { light, shootProbe } from './light.js'
import { outside } from './outside.js'
import { lens } from './lens.js'
import { reflections } from './motion.js'
import { walk } from './walk.js'
import { display } from './display.js'
import { quality } from './quality.js'

if (import.meta.env.MODE === 'vercel') inject()

async function init() {
  const search = new URLSearchParams(location.search)
  const dorm = document.body.classList.contains('dorm')
  const test = search.has('test'),
    bake = !dorm && full && search.has('probe')
  if (window.macAssets) document.getElementById('destination').hidden = true
  const renderer = new T.WebGLRenderer({
    powerPreference: 'low-power',
    preserveDrawingBuffer: test,
    depth: false,
  })
  const canvas = renderer.domElement
  const gl = renderer.getContext(),
    info = gl.getExtension('WEBGL_debug_renderer_info')
  const software =
    !full &&
    !!info &&
    /swiftshader|llvmpipe|software/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL))
  document.body.prepend(canvas)
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(66, 1, 0.065, 82)
  T.DefaultLoadingManager.onError = (path) =>
    console.warn('Unable to load scene texture', path.slice(0, 100))
  const loaded = new Promise((r) => (T.DefaultLoadingManager.onLoad = r))
  T.DefaultLoadingManager.itemStart('room')
  const model = dorm ? loadDorm() : await loadRoom(canvas)
  scene.add(model.room)
  const breeze = !software && !test && !bake && !matchMedia('(prefers-reduced-motion: reduce)').matches
  const yard = !dorm && outside(scene, breeze)
  let ready = false,
    pending = 0,
    last = 0,
    next = 0
  const controls = walk(camera, canvas, model.walls, wake, model.support, model.navigation)
  const lighting = dorm ? daylight(renderer, scene) : light(renderer, scene, model, bake)
  T.DefaultLoadingManager.itemEnd('room')
  await Promise.all([lighting, loaded])
  delete window.macAssets
  if (bake) {
    shootProbe(renderer, scene)
    window.ready = true
    return
  }

  camera.layers.enable(1)
  scene.add(contactShadows(model.patches))
  if (!dorm) motes(scene, breeze)
  const post = lens(renderer, camera, meter(renderer), software, !dorm)
  const mirrors = dorm
    ? vanityMirror(scene, model.mirror)
    : reflections(scene, model.room, yard, renderer)
  const output = !test && !software ? display(gl, still) : null
  let settings, cleanup
  let firstFrame = true
  const fit = quality(software, full, test, resize)
  let viewWidth, viewHeight, density, resolution, resizing

  function scheduleResize() {
    clearTimeout(resizing)
    if (innerWidth !== viewWidth || innerHeight !== viewHeight || devicePixelRatio !== density)
      resizing = setTimeout(resize, 110)
  }

  function sizeView() {
    clearTimeout(resizing)
    viewWidth = Math.max(innerWidth, 1)
    viewHeight = Math.max(innerHeight, 1)
    if (density !== devicePixelRatio) {
      resolution?.removeEventListener('change', scheduleResize)
      density = devicePixelRatio
      resolution = matchMedia(`(resolution: ${density}dppx)`)
      resolution.addEventListener('change', scheduleResize)
    }
    // At fractional scaling the compositor can expose a strip of the page
    // background even if the drawing buffer itself covers the last pixel.
    const cover = (pixels) => Math.max(1, Math.round(pixels) / pixels)
    const sx = cover(viewWidth * density)
    const sy = cover(viewHeight * density)
    document.documentElement.style.setProperty('--coverage', `scale(${sx},${sy})`)
    settings = fit(viewWidth, viewHeight)
    camera.aspect = viewWidth / viewHeight
    camera.fov = Math.min(85, Math.max(60, 65 * Math.sqrt(1.66 / camera.aspect)))
    camera.updateProjectionMatrix()
    const { width, height, saver, fine } = settings
    if (width !== canvas.width || height !== canvas.height) {
      renderer.setSize(width, height, false)
      output?.resize()
    }
    post.resize(width, height, saver ? 0 : fine ? 4 : 2)
  }
  function resize() {
    sizeView()
    still()
  }
  function release() {
    post.release()
    mirrors.release()
    if (!gl.isContextLost()) gl.flush()
  }
  function draw(t) {
    // A display switch can change only the pixel ratio without a resize event.
    if (density !== devicePixelRatio) sizeView()
    mirrors.prepare(renderer, camera, settings.saver)
    // Submit off-camera batches once so the first turn never has to compile
    // their materials or upload their textures.
    if (firstFrame) for (const mesh of model.room.children) mesh.frustumCulled = false
    post.render(scene, t, output?.extended)
    if (firstFrame) {
      for (const mesh of model.room.children) mesh.frustumCulled = true
      firstFrame = false
    }
    output?.present()
  }
  function idle() {
    clearTimeout(cleanup)
    if (!test) cleanup = setTimeout(release, 1250)
  }
  function still() {
    if (document.hidden || gl.isContextLost()) return
    draw(0)
    if (!last) idle()
  }
  function pose(x, y, z, tx, ty, tz) {
    camera.position.set(x, y, z)
    camera.lookAt(tx, ty, tz)
    still()
  }

  function wake() {
    if (ready && !pending && !document.hidden && !gl.isContextLost())
      pending = requestAnimationFrame(frame)
  }
  function pause() {
    if (!test) controls.suspend()
    clearTimeout(cleanup)
    cancelAnimationFrame(pending)
    pending = last = next = 0
    release()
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
      if (last) idle()
      last = next = 0
      return
    }
    if (!last) clearTimeout(cleanup)
    draw(t)
    last = t
    next = (t - next >= settings.interval ? t : next) + settings.interval
    wake()
  }
  controls.update(0)
  resize()
  window.addEventListener('resize', scheduleResize)
  window.addEventListener('focus', scheduleResize)
  document.addEventListener('freeze', pause)
  document.addEventListener('resume', resume)
  canvas.addEventListener('webglcontextlost', pause)
  canvas.addEventListener('webglcontextrestored', () => {
    firstFrame = true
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
  document.getElementById('status').textContent =
    'Unable to start the scene. Refresh with WebGL 2 enabled.'
})
