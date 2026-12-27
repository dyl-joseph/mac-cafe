import { inject } from '@vercel/analytics'
import * as T from 'three'
import { full } from './kit.js'
import { motes } from './motes.js'
import { contactShadows } from './contact.js'
import { meter } from './meter.js'
import { loadRoom } from './room.js'
import { light, shootProbe } from './light.js'
import { outside } from './outside.js'
import { lens } from './lens.js'
import { reflections } from './motion.js'
import { walk } from './walk.js'
import { display } from './display.js'
import { quality, touch } from './quality.js'
import { nearbyCovers } from './bookTable.js'
import { places } from './places.js'
import { roomStream } from './stream.js'
import { readView } from './views.js'
import { openZones, zoneAt } from './floor.js'
import { closeHall, closureWall } from './closure.js'
import { visits } from './visits.js'

if (import.meta.env.MODE === 'vercel') inject()

const arrivals = document.getElementById('arrivals')

function retry(message) {
  arrivals.close()
  if (message) document.querySelector('#retry span').textContent = message
  document.documentElement.classList.add('unavailable')
  document.querySelector('#retry button').focus()
}

async function init() {
  if (document.documentElement.classList.contains('unavailable')) return
  const search = new URLSearchParams(location.search)
  const dorm =
    import.meta.env.MODE === 'dorm' || (import.meta.env.DEV_SERVER && search.get('room') === '190')
      ? await import('./dorm/room190.js')
      : null
  const test = search.has('test'),
    bake = full && search.has('probe')
  if (dorm) {
    document.body.classList.add('dorm')
    document.title = 'Room 190 · McConnell Hall, TAMS'
    document.querySelector('h1').textContent = 'Room 190'
    document.querySelector('.touch-tip').textContent = 'Drag to look'
    document.getElementById('destination').hidden = !!window.macAssets
  } else if (!test && !full && !search.has('room') && openZones.includes('lobby')) {
    const heading = document.querySelector('#location h1')
    const destination = location.hash || arrivals.returnValue
    if (destination && destination !== '#yearbooks') {
      const rooms = arrivals.querySelectorAll('.destinations button')
      const room = Array.from(rooms).find((button) => button.value === destination)
      heading.textContent = room?.textContent ?? ''
    } else {
      arrivals.onsubmit = ({ submitter }) => {
        if (submitter.value !== '#yearbooks') heading.textContent = submitter.textContent
      }
      if (window.macAssets) arrivals.showModal()
    }
  }
  let renderer
  try {
    renderer = new T.WebGLRenderer({
      powerPreference: 'low-power',
      preserveDrawingBuffer: test,
      depth: false,
    })
  } catch (error) {
    console.error(error)
    return retry('Use a browser with WebGL 2 enabled to view the scene.')
  }
  // Reading the log of a working shader makes the browser wait for its compiler.
  renderer.debug.checkShaderErrors = import.meta.env.DEV || test
  const canvas = renderer.domElement
  const gl = renderer.getContext(),
    info = gl.getExtension('WEBGL_debug_renderer_info')
  const software =
    !full && !!info && /swiftshader|llvmpipe|software/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL))
  canvas.inert = true
  document.body.prepend(canvas)
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(66, 1, 0.065, dorm ? 82 : 175)
  const breeze = !software && !test && !bake && !matchMedia('(prefers-reduced-motion: reduce)').matches
  const textures = new Promise((resolve, reject) => {
    T.DefaultLoadingManager.onLoad = resolve
    T.DefaultLoadingManager.onError = (path) =>
      reject(Error('Unable to load scene texture ' + path.slice(0, 100)))
  })
  let ready = false,
    rebuilding = false,
    pending = 0,
    last = 0,
    next = 0,
    resetExposure = false
  let visit
  async function loadScene() {
    T.DefaultLoadingManager.itemStart('room')
    const model = dorm ? dorm.loadDorm() : await loadRoom()
    await waitForGraphics()
    const closed = !dorm && !bake && !openZones.includes('lobby')
    if (closed) closeHall(model)
    const walls = closed ? [...model.walls, closureWall] : model.walls
    scene.add(model.room)
    const yard = outside(scene, breeze, model.plan)
    const { sunlight, compile, reflect, irradiance } = light(renderer, scene, model, bake)
    T.DefaultLoadingManager.itemEnd('room')
    const targets = dorm ? null : places(walls)
    const view = bake ? {} : effects(model, yard)
    const leafShadows = bake ? null : compile()
    const stream =
      model.zones && roomStream(model, reflect, (meshes) => view.post.compile(scene, meshes), renderer)
    const controls = walk(camera, canvas, walls, wake, model.support, {
      ...model.navigation,
      interact: (e) => visit?.interact(e),
    })
    // The native dialog also accepts a destination while the model downloads.
    const opening = !test && targets && readView(location.hash || arrivals.returnValue, targets.seats)
    if (opening) controls.restore(opening)
    controls.update(0)
    const { x, z } = camera.position
    const covers = targets && !test ? nearbyCovers(model.room, still) : null
    const roomReady = stream
      ? stream.load(test || touch ? stream.missing : [zoneAt(x, z) ?? 'cafe'])
      : Promise.all([irradiance, reflect?.(model.plan ? 'hall' : 'park')])
    const openingCovers = touch && covers?.(camera.position, roomReady)
    await Promise.all([roomReady, openingCovers, view.shaders, leafShadows])
    return { model, sunlight, targets, stream, controls, covers, ...view }
  }
  function effects(model, yard) {
    camera.layers.enable(1)
    scene.add(contactShadows(model.patches))
    motes(scene, breeze)
    const post = lens(renderer, camera, meter(renderer), software, scene.userData.shared)
    const mirrors = reflections(scene, model, yard, renderer)
    const shaders = [post.ready, post.compile(scene, model.zones ? around(model.room) : [scene])]
    return { post, mirrors, shaders: Promise.all(shaders) }
  }
  const around = (room) => scene.children.filter((object) => object !== room)
  let lost = false
  canvas.addEventListener('webglcontextlost', () => {
    lost = true
    document.body.classList.add('loading')
  })
  async function waitForGraphics() {
    if (!gl.isContextLost()) return
    const choosing = arrivals.open
    retry('Graphics were interrupted. Wait for them to return or reload the page.')
    await new Promise((resolve) => canvas.addEventListener('webglcontextrestored', resolve, { once: true }))
    document.documentElement.classList.remove('unavailable')
    if (choosing) arrivals.showModal()
  }
  const [{ model, sunlight, post, mirrors, targets, stream, controls, covers }] = await Promise.all([
    loadScene(),
    textures,
  ])
  // Losing the context discards geometry, textures and shadows.
  async function rebuild() {
    lost = false
    await Promise.all([stream?.rebuild(), touch && stream && post.compile(scene, around(model.room))])
    if (!gl.isContextLost()) sunlight()
  }
  while (lost) {
    await waitForGraphics()
    await rebuild()
  }
  sunlight()
  if (bake) {
    shootProbe(renderer, scene, model.plan)
    window.ready = true
    return
  }

  const output = !test && !software ? display(gl, still) : null
  let settings, cleanup
  let firstFrame = true
  const { fit, canLighten, lighten } = quality(software, full, test, resize)
  const frameTolerance = touch ? 3.5 : 1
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
    const previous = settings
    settings = fit(viewWidth, viewHeight)
    camera.aspect = viewWidth / viewHeight
    camera.fov = Math.min(85, Math.max(60, 65 * Math.sqrt(1.66 / camera.aspect)))
    camera.updateProjectionMatrix()
    const { width, height, singlePass, fine } = settings
    if (width !== canvas.width || height !== canvas.height) {
      renderer.setSize(width, height, false)
      output?.resize()
    }
    post.resize(width, height, singlePass ? 0 : fine ? 4 : 2)
    if (touch && stream && previous?.singlePass && !singlePass) mirrors.warm(stream.upload)
  }
  function resize() {
    sizeView()
    still()
  }
  let cancelRefresh
  function reserve() {
    if (!ready || last || !canDraw()) return
    post.reserve()
    if (!settings.singlePass) mirrors.warm()
    gl.flush()
    idle()
  }
  function release() {
    cancelRefresh?.()
    post.release()
    mirrors.release()
    if (touch && !test) canvas.addEventListener('pointerdown', reserve, { once: true })
    if (!gl.isContextLost()) gl.flush()
  }
  function prepare(t) {
    cancelRefresh?.()
    // A display switch can change only the pixel ratio without a resize event.
    if (density !== devicePixelRatio) sizeView()
    covers?.(camera.position)
    mirrors.prepare(renderer, camera, settings.singlePass, firstFrame)
    if (!firstFrame) return post.render(scene, t)
    const warmAll = touch && !!stream
    if (warmAll && !settings.singlePass) mirrors.warm(stream.upload)
    const root = warmAll ? scene : model.room
    const culled = []
    root.traverseVisible((object) => {
      if (!object.geometry || !object.frustumCulled) return
      culled.push(object)
      object.frustumCulled = false
    })
    post.render(scene, t)
    for (const object of culled) object.frustumCulled = true
    firstFrame = false
  }
  function present(photo) {
    post.present(!photo && output?.extended)
    if (!photo) output?.present()
  }
  function draw(t, photo = false) {
    prepare(t)
    present(photo)
  }
  function capture() {
    if (rebuilding || gl.isContextLost() || waiting()) throw Error('The scene is unavailable.')
    const image = document.createElement('canvas')
    try {
      // Copy a fresh SDR frame before the browser discards the WebGL buffer.
      draw(0, true)
      image.width = canvas.width
      image.height = canvas.height
      image.getContext('2d', { alpha: false }).drawImage(canvas, 0, 0)
      return {
        canvas: image,
        view: controls.view(),
        question: controls.state.seat?.question ?? 'Where did you always sit?',
        location: document.querySelector('#location h1').textContent,
      }
    } finally {
      if (output?.extended) still()
      else if (!last) idle()
    }
  }
  function idle() {
    clearTimeout(cleanup)
    if (!test) cleanup = setTimeout(() => (controls.holdingView ? idle() : release()), 1250)
  }
  let slowReload = document.getElementById('slowReload')
  // Shows the loading picture when a link leads to a room that is still downloading.
  function waiting() {
    const { x, z } = camera.position
    const missing = !!stream && !stream.has(zoneAt(x, z))
    const loading = missing || (!test && !ready)
    document.body.classList.toggle('loading', loading)
    if (!loading && slowReload) {
      slowReload.remove()
      slowReload = null
    }
    return missing
  }
  function canDraw() {
    return !document.hidden && !rebuilding && !gl.isContextLost() && !waiting()
  }
  function still() {
    if (!canDraw()) return
    draw(0)
    if (!last) idle()
  }
  // Software compositors read the canvas synchronously. Keep it untouched
  // until the room and its reflections have finished rendering offscreen.
  async function refreshRoom() {
    if (!canDraw()) return
    clearTimeout(cleanup)
    prepare(0)
    const done = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)
    gl.flush()
    let cancelled = false
    while (done && !gl.isContextLost() && gl.getSyncParameter(done, gl.SYNC_STATUS) !== gl.SIGNALED) {
      await new Promise((resolve) => {
        const id = requestAnimationFrame(resolve)
        cancelRefresh = () => {
          cancelled = true
          cancelAnimationFrame(id)
          resolve()
        }
      })
      if (cancelled) break
    }
    cancelRefresh = null
    if (done && !gl.isContextLost()) gl.deleteSync(done)
    if (cancelled || !canDraw()) return
    present(false)
    idle()
  }
  function pose(x, y, z, tx, ty, tz) {
    camera.position.set(x, y, z)
    camera.lookAt(tx, ty, tz)
    still()
  }

  function wake({ relocated = false } = {}) {
    resetExposure ||= relocated
    if (ready && !rebuilding && !pending && !document.hidden && !gl.isContextLost())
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
    if (t < next - frameTolerance) return wake()
    if (waiting()) {
      last = next = 0
      return
    }
    const dt = last ? Math.min((t - last) * 0.001, 0.21) : 1 / 60
    if (!controls.update(dt)) {
      if (last) idle()
      last = next = 0
      return
    }
    if (!last) clearTimeout(cleanup)
    draw(resetExposure ? 0 : t)
    resetExposure = false
    visit?.moved()
    last = t
    const interval = arrivals.open ? Math.max(settings.interval, 1000 / 30) : settings.interval
    next = (t - next >= interval ? t : next) + interval
    wake()
  }
  resize()
  window.addEventListener('resize', scheduleResize)
  window.addEventListener('focus', scheduleResize)
  document.addEventListener('freeze', pause)
  document.addEventListener('resume', resume)
  canvas.addEventListener('webglcontextlost', pause)
  canvas.addEventListener('webglcontextrestored', () => {
    firstFrame = true
    rebuilding = true
    rebuild()
      .then(() => {
        rebuilding = false
        resume()
      })
      .catch(fail)
  })
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause()
    else resume()
  })
  await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
  async function loadOtherRooms() {
    let delay = 3000
    while (stream?.missing.length) {
      const { missing } = stream
      const { x, z } = camera.position
      const next = [zoneAt(x, z), ...mirrors.rooms(camera), ...missing].find((zone) => missing.includes(zone))
      try {
        await stream.load([next])
        delay = 3000
        if (gl.isContextLost() || rebuilding) continue
        sunlight()
        // Changing rooms must paint the destination in the same task that reveals it.
        if (!last && software && !document.body.classList.contains('loading')) {
          await refreshRoom()
          if (gl.isContextLost())
            await new Promise((resolve) => canvas.addEventListener('webglcontextrestored', resolve, { once: true }))
        } else if (!last) still()
        wake()
      } catch (error) {
        // The rooms already open stay usable, so keep trying behind them.
        console.warn('Unable to load the next room', error)
        await new Promise((resolve) => {
          function finishWait() {
            clearTimeout(timer)
            window.removeEventListener('online', finishWait)
            resolve()
          }
          const timer = setTimeout(finishWait, delay)
          window.addEventListener('online', finishWait)
        })
        delay = Math.min(30000, 2 * delay)
      }
    }
    delete window.macAssets
    window.loaded = true
  }
  async function frameTime() {
    const start = performance.now()
    draw(0)
    const done = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)
    gl.flush()
    while (!gl.isContextLost() && gl.getSyncParameter(done, gl.SYNC_STATUS) !== gl.SIGNALED)
      await new Promise((resolve) => setTimeout(resolve))
    gl.deleteSync(done)
    return performance.now() - start
  }
  async function calibrate() {
    let slow = 0
    for (;;) {
      if (document.hidden || rebuilding || gl.isContextLost()) {
        await waitForGraphics()
        await new Promise(requestAnimationFrame)
        slow = 0
        continue
      }
      // Finish a normal frame after warming off-camera meshes, even for a fixed preset.
      const current = settings
      const elapsed = await frameTime()
      if (current !== settings || document.hidden || rebuilding || gl.isContextLost()) {
        slow = 0
        continue
      }
      if (!canLighten() || elapsed < settings.interval) return
      if (++slow === 4) {
        lighten()
        slow = 0
      }
    }
  }
  if (!test) await calibrate()
  await waitForGraphics()
  window.ready = true
  if (test) window.pose = pose
  else {
    ready = true
    if (targets) {
      document.getElementById('chooseRoom').hidden = !openZones.includes('lobby')
      visit = visits({ controls, camera, canvas, targets, capture })
    }
    wake()
  }
  canvas.inert = false
  waiting()
  return loadOtherRooms()
}
function fail(error) {
  console.error(error)
  retry()
}
init().catch(fail)
