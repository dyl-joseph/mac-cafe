import { motes } from './motes.js'
import { meter } from './meter.js'
import * as T from 'three'
import { interior } from './interior.js'
import { light, shootProbe } from './light.js'
import { outside } from './outside.js'
import { lens } from './lens.js'
import { walk, spawn } from './walk.js'

async function init() {
  const search = new URLSearchParams(location.search)
  const test = search.has('test'),
    bake = search.has('probe')
  const renderer = new T.WebGLRenderer({ powerPreference: 'high-performance', preserveDrawingBuffer: test })
  const canvas = renderer.domElement
  const gl = renderer.getContext(),
    info = gl.getExtension('WEBGL_debug_renderer_info')
  const software =
    !search.has('full') &&
    !!info &&
    /swiftshader|llvmpipe|software/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL))
  document.body.prepend(canvas)
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(66, 1, 0.091, 82)
  T.DefaultLoadingManager.onError = (path) =>
    console.warn('Unable to load scene texture', path.slice(0, 100))
  const loaded = new Promise((r) => (T.DefaultLoadingManager.onLoad = r))
  const model = interior()
  scene.add(model.room)
  const breeze = !software && !test && !bake && !matchMedia('(prefers-reduced-motion: reduce)').matches
  outside(scene, breeze)
  const controls = walk(camera, canvas, model.walls)
  await Promise.all([light(renderer, scene, model, bake), loaded])
  if (bake) {
    shootProbe(renderer, scene)
    window.ready = true
    return
  }
  motes(scene, camera, breeze)
  const measure = meter(renderer)
  const samples = gl.getInternalformatParameter(gl.RENDERBUFFER, gl.RGBA16F, gl.SAMPLES)
  const msaa = !software && samples?.some((n) => n >= 2) ? 2 : 0
  const post = lens(renderer, camera, measure, false, msaa)
  const low = software && !test ? lens(renderer, camera, measure, true) : null
  // Preserve the material and geometry detail during movement on a GPU.
  // Where draw time is high, reduce just the active pixel budget.
  const compact = matchMedia('(pointer:coarse)').matches
  const highPixels = software ? 3450000 : compact ? 2850000 : 6650000
  let proxy, ratio, dpr
  proxy = await (await import('./motion.js')).motion(scene, model.room, scene.userData.sun)
  function resize() {
    const w = innerWidth,
      h = innerHeight
    dpr = Math.min(2, Math.max(devicePixelRatio, software ? 1.16 : 1.15), Math.sqrt(highPixels / (w * h)))
    camera.aspect = w / h
    camera.fov = Math.min(85, Math.max(60, 65 * Math.sqrt(1.66 / camera.aspect)))
    camera.updateProjectionMatrix()
    renderer.setPixelRatio(dpr)
    renderer.setSize(w, h)
    post.resize(canvas.width, canvas.height)
    ratio = Math.min(1, Math.sqrt(342000 / (w * h)))
    low?.resize(Math.round(w * ratio), Math.round(h * ratio))
    controls.invalidate()
  }
  resize()
  window.addEventListener('resize', resize)
  function pose(x, y, z, tx, ty, tz) {
    camera.position.set(x, y, z)
    camera.lookAt(tx, ty, tz)
    proxy?.reflect(renderer, camera)
    post.render(scene, 0)
  }
  controls.update(0, 0)
  pose(...spawn)
  const clock = document.getElementById('time')
  let last = performance.now(),
    start = last,
    lastDraw = -3000,
    lastScene = 0,
    motionTime = 0,
    motionFrames = 0,
    motionScale = 1,
    reducedPixels = false,
    quick = false
  function animate(t) {
    const dt = Math.min((t - last) * 0.001, 0.21)
    last = t
    const moving = controls.update(Math.max(dt, 0), t)
    if (moving) {
      if (!low && t - lastDraw < 240 && motionFrames < 16) {
        motionTime += dt
        motionFrames++
        if (motionFrames === 16 && motionTime > 0.48) {
          motionScale = Math.max(0.59, Math.min(0.9, Math.sqrt(0.4 / motionTime)))
        }
      }
      lastDraw = t
      lastScene = t
      if (!low && motionScale < 1 && !reducedPixels) {
        post.resize(Math.round(canvas.width * motionScale), Math.round(canvas.height * motionScale))
        reducedPixels = true
      }
      if (low && !quick) {
        proxy.toggle(true)
        renderer.setPixelRatio(ratio)
        quick = true
      }
      if (!low) proxy?.reflect(renderer, camera)
      ;(low || post).render(scene, t)
    } else if (quick && t - lastDraw > 220) {
      proxy.toggle(false)
      renderer.setPixelRatio(dpr)
      quick = false
      proxy?.reflect(renderer, camera)
      post.render(scene, t)
    } else if (!low && reducedPixels && t - lastDraw > 135) {
      post.resize(canvas.width, canvas.height)
      reducedPixels = false
      lastScene = t
      post.render(scene, t)
    } else if (
      breeze &&
      t - lastScene > 105 &&
      !document.hidden &&
      document.hasFocus() &&
      camera.matrixWorld.elements[8] > -0.48
    ) {
      lastScene = t
      post.render(scene, t)
    } else if (!software && t - lastDraw < 1450) post.resolve(t)
    requestAnimationFrame(animate)
  }
  requestAnimationFrame(() =>
    requestAnimationFrame((t) => {
      document.body.classList.remove('loading')
      start = last = t
      setInterval(() => {
        clock.textContent = new Date(performance.now() - start).toISOString().slice(11, 19)
      }, 500)
      window.ready = true
      if (test) window.pose = pose
      else requestAnimationFrame(animate)
    }),
  )
}
init().catch((error) => {
  console.error(error)
  document.getElementById('status').textContent = 'Unable to start the scene. Refresh with WebGL 2 enabled.'
})
