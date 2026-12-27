import * as T from 'three'
import { exitSeat } from './places.js'
import { viewLink } from './views.js'
import { bounds, floorHeight, isOpen, locationName, maxStepDown } from './floor.js'
import { ceilingHeight, minHeight, terrain } from './support.js'

const clamp = T.MathUtils.clamp,
  damp = T.MathUtils.damp
const gravity = 9.81
const headroom = 0.16
const pitchLimit = 1.42
const movementKeys = new Set([
  'KeyW',
  'KeyA',
  'KeyS',
  'KeyD',
  'ArrowLeft',
  'ArrowRight',
  'ArrowUp',
  'ArrowDown',
  'ShiftLeft',
  'ShiftRight',
])
export const spawn = [0.35, 1.56, 1.12, -4.2, 1.01, -2.12]

const $ = (id) => document.getElementById(id)

// Sliding circle versus static floor plan. Small fixed substeps keep thin
// obstacles solid even if a browser throttles requestAnimationFrame.
export function travel(state, walls, dx, dz, field, headY) {
  let x = state.x + dx,
    z = state.z + dz
  const radius = 0.222
  const marginSquared = radius * radius - 1e-10
  const onFloor = !field || state.feet <= floorHeight(state.x, state.z)
  const planes = []

  function slide(nx, nz, gap) {
    // Each contact allows steps with dot(step, normal) >= -gap. Project the
    // original step onto this tangent, keeping it inside the earlier contacts.
    let lo = -Infinity,
      hi = Infinity
    for (const p of planes) {
      const cross = nx * p.nz - nz * p.nx
      const limit = gap * (nx * p.nx + nz * p.nz) - p.gap
      if (cross > 0) lo = Math.max(lo, limit / cross)
      if (cross < 0) hi = Math.min(hi, limit / cross)
    }
    if (lo > hi) return false
    const along = clamp(nx * dz - nz * dx, lo, hi)
    x = state.x - nx * gap - nz * along
    z = state.z - nz * gap + nx * along
    planes.push({ nx, nz, gap })
    return true
  }

  function avoid(x0, z0, x1, z1, r) {
    const u = state.x - clamp(state.x, x0, x1)
    const v = state.z - clamp(state.z, z0, z1)
    const dist = u * u + v * v
    // A landing or a change in headroom can put the start inside the margin.
    if (dist < r * r - 1e-10) {
      const a = x - clamp(x, x0, x1),
        b = z - clamp(z, z0, z1)
      const distance = Math.sqrt(a * a + b * b)
      if (!distance) return false
      x += a * (r / distance - 1)
      z += b * (r / distance - 1)
      return true
    }
    const length = Math.sqrt(dist)
    return slide(u / length, v / length, Math.max(0, length - r))
  }

  resolve: for (let pass = 0; pass < 14; pass++) {
    let adjusted = false
    for (const [x0, z0, x1, z1, permanent] of walls) {
      if (!permanent && !onFloor) continue
      const u = x - clamp(x, x0, x1),
        v = z - clamp(z, z0, z1)
      const dist = u * u + v * v
      if (dist < marginSquared) {
        if (field && !permanent) {
          const du = state.x - clamp(state.x, x0, x1),
            dv = state.z - clamp(state.z, z0, z1)
          const alreadyInsideMargin = du * du + dv * dv < marginSquared
          if (alreadyInsideMargin) continue
        }
        if (dist === 0 || !avoid(x0, z0, x1, z1, radius)) break resolve
        adjusted = true
      }
    }
    if (adjusted) continue
    const nx = clamp(x, bounds.left, bounds.right)
    const nz = clamp(z, bounds.back, bounds.front)
    if (x !== nx) {
      const sign = Math.sign(nx - x)
      if (!slide(sign, 0, sign * (state.x - nx))) break
      continue
    }
    if (z !== nz) {
      const sign = Math.sign(nz - z)
      if (!slide(0, sign, sign * (state.z - nz))) break
      continue
    }
    const contact = field?.contact(x, z, state.feet, state.vy === null, headY)
    if (contact === null) break
    if (!contact?.obstacle) {
      state.x = x
      state.z = z
      return contact
    }
    if (!avoid(...contact.obstacle)) break
  }
  return field?.contact(state.x, state.z, state.feet, state.vy === null, headY)
}

export function walk(camera, canvas, walls, wake = () => {}, support, navigation = {}) {
  const { start = spawn, ceiling = ceilingHeight, interact } = navigation
  const field = support && terrain(support)
  const pressed = new Set(),
    state = { x: 0, z: 0 }
  let yaw,
    pitch,
    tyaw,
    tpitch,
    offset,
    roof,
    lean,
    velX,
    velZ,
    stride,
    sway,
    active = false,
    dirty = true
  let pointer = null,
    touch = null,
    mx = 0,
    mz = 0,
    locking = false
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const locked = () => document.pointerLockElement === canvas
  const nav = document.querySelector('nav')
  const heading = document.querySelector('#location h1')
  const arrivals = $('arrivals')
  let startYaw, sweep
  reduced.addEventListener('change', () => {
    if (arrivals?.open) wake()
  })
  function updateLocation() {
    if (navigation.start) return
    const name = locationName(state.x, state.z)
    if (heading.textContent !== name) heading.textContent = name
  }
  function setMoving(moving) {
    document.body.classList.toggle('moving', moving)
    nav.inert = moving
  }
  const hud = $('hud')
  function hideOverlay(hidden = !hud.inert) {
    if (hidden && hud.contains(document.activeElement)) document.activeElement.blur()
    document.body.classList.toggle('clean', hidden)
    hud.inert = hidden
  }
  function placeAtSpawn() {
    const [x, y, z, a, b, c] = start
    Object.assign(state, { x, z, feet: floorHeight(x, z), vy: null, seat: null })
    document.body.classList.remove('seated')
    updateLocation()
    camera.position.set(x, y + state.feet, z)
    camera.lookAt(a, b, c)
    camera.rotation.reorder('YXZ')
    startYaw = yaw = tyaw = camera.rotation.y
    sweep = 0
    pitch = tpitch = camera.rotation.x
    offset = 0
    roof = ceiling
    lean = velX = velZ = stride = sway = 0
    active = false
    if (!locked()) setMoving(false)
  }
  placeAtSpawn()
  function eyeHeight(bob = 0) {
    return Math.min(roof - headroom, start[1] + state.feet + offset + bob)
  }
  function crouch() {
    if (state.seat) return state.seat.eye - state.feet - start[1]
    return Math.min(0, (roof - headroom - state.feet - start[1] - 0.28) / 2)
  }
  function clear(x, z, feet, restoring = false) {
    const head = feet + minHeight - 1e-7
    if (
      x < bounds.left ||
      x > bounds.right ||
      z < bounds.back ||
      z > bounds.front ||
      !isOpen(x, z) ||
      feet + 0.00001 < floorHeight(x, z) ||
      head > ceiling
    )
      return false
    for (const [x0, z0, x1, z1, permanent] of walls) {
      if (restoring && field && !permanent) continue
      if (Math.hypot(x - clamp(x, x0, x1), z - clamp(z, z0, z1)) < 0.2219) return false
    }
    if (!field) return true
    const hit = field.contact(x, z, feet, true)
    if (!hit || head > hit.roof) return false
    return restoring || Math.hypot(hit.dx, hit.dz) < 0.0001
  }
  function restore(view, ease = false) {
    const seat = view.seat ?? null
    const { x, z } = seat ?? view
    const feet = seat ? floorHeight(x, z) : view.feet
    if (!seat && !clear(x, z, feet, true)) return false
    const surface = !seat && field?.contact(x, z, feet, true)
    const grounded = !surface || feet <= surface.ground + 0.001
    Object.assign(state, { x, z, feet, seat, vy: grounded ? null : 0 })
    updateLocation()
    document.body.classList.toggle('seated', !!seat)
    yaw = tyaw = view.yaw
    pitch = tpitch = view.pitch
    roof = surface?.roof ?? ceiling
    lean = velX = velZ = stride = sway = 0
    offset = ease && !reduced.matches ? clamp(camera.position.y - feet - start[1], -0.38, 0) : crouch()
    camera.position.set(x, eyeHeight(), z)
    camera.rotation.set(pitch, yaw, 0, 'YXZ')
    camera.updateMatrixWorld()
    dirty = true
    wake({ relocated: !ease })
    return true
  }
  function stand() {
    if (!state.seat) return
    const exit = exitSeat(state.seat, clear)
    if (exit) restore({ ...exit, yaw, pitch }, true)
    else reset()
  }
  function reset() {
    placeAtSpawn()
    dirty = true
    wake({ relocated: true })
  }
  function jump() {
    if (state.seat) return stand()
    if (state.vy !== null) return
    const rise = Math.max(1.1, field?.rise(state.x, state.z, state.feet) ?? 0)
    state.vy = Math.sqrt(2 * gravity * rise)
    wake()
  }
  function moveView(x, y, s, direct = false) {
    const next = clamp(tpitch - y * s, -pitchLimit, pitchLimit)
    if (!x && next === tpitch) return
    tyaw -= x * s
    tpitch = next
    if (direct) {
      yaw = tyaw
      pitch = tpitch
      dirty = true
    }
    wake()
  }
  function release() {
    const moving = active || touch || pointer || pressed.size
    pressed.clear()
    mx = mz = 0
    touch = pointer = null
    locking = false
    $('stick').style.transform = ''
    if (!locked()) {
      active = false
      setMoving(false)
    }
    if (moving) wake()
  }
  window.addEventListener('blur', release)
  document.addEventListener('pointerlockchange', () => {
    if (locked()) {
      setMoving(true)
      active = true
    } else release()
  })
  document.addEventListener('pointerlockerror', () => (locking = false))
  canvas.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return
    if (locked()) return interact?.()
    canvas.setPointerCapture(e.pointerId)
    pointer = { id: e.pointerId, x: e.clientX, y: e.clientY, touch: e.pointerType === 'touch', dist: 0 }
  })
  window.addEventListener('pointermove', (e) => {
    if (locked()) return
    if (e.pointerId !== pointer?.id) return
    const dx = e.clientX - pointer.x,
      dy = e.clientY - pointer.y
    pointer.x = e.clientX
    pointer.y = e.clientY
    pointer.dist += Math.abs(dx) + Math.abs(dy)
    moveView(dx, dy, pointer.touch ? 0.0045 : 0.0031, pointer.touch)
  })
  document.addEventListener('mousemove', (e) => {
    if (locked() && Math.abs(e.movementX) + Math.abs(e.movementY) < 480)
      moveView(e.movementX, e.movementY, 0.00218)
  })
  function stopLooking(e) {
    if (e.pointerId !== pointer?.id) return
    pointer = null
    if (active) wake()
  }
  canvas.addEventListener('lostpointercapture', stopLooking)
  canvas.addEventListener('pointercancel', stopLooking)
  canvas.addEventListener('pointerup', async (e) => {
    if (e.pointerId !== pointer?.id) return
    const { dist, touch } = pointer
    stopLooking(e)
    if (dist >= (touch ? 9 : 5) || interact?.(e)) return
    if (!touch && !locked() && canvas.requestPointerLock && !locking) {
      locking = true
      try {
        await canvas.requestPointerLock()
      } catch {
        locking = false
      }
    }
  })
  function stick(e) {
    const x = (e.clientX - touch.x) / 37,
      z = (e.clientY - touch.y) / 37
    const len = Math.max(1, Math.hypot(x, z))
    if (mx === x / len && mz === -z / len) return
    mx = x / len
    mz = -z / len
    $('stick').style.transform = 'translate(' + mx * 34 + 'px,' + -mz * 34 + 'px)'
    wake()
  }
  const pad = $('pad')
  pad.onpointerdown = (e) => {
    pad.setPointerCapture(e.pointerId)
    const b = pad.getBoundingClientRect()
    touch = { id: e.pointerId, x: b.x + b.width / 2, y: b.y + b.height / 2 }
    stick(e)
  }
  pad.onpointermove = (e) => {
    if (touch?.id === e.pointerId) stick(e)
  }
  pad.onlostpointercapture = (e) => {
    if (e.pointerId !== touch?.id) return
    touch = null
    mx = mz = 0
    $('stick').style.transform = ''
    wake()
  }
  nav.addEventListener('click', (e) => {
    if (e.detail) e.target.closest('button')?.blur()
  })
  const jumpButton = $('jump')
  jumpButton.onpointerdown = (e) => {
    if (e.button !== 0) return
    e.preventDefault()
    jump()
  }
  jumpButton.onclick = (e) => {
    if (e.detail === 0) jump()
  }
  $('reset').onclick = reset
  const full = $('full')
  const fullscreen = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    } catch {
      hideOverlay()
    }
  }
  full.onclick = fullscreen
  if (!document.fullscreenEnabled) full.hidden = true
  document.onfullscreenchange = () => {
    full.title = full.ariaLabel = document.fullscreenElement ? 'Exit fullscreen (F)' : 'Fullscreen (F)'
  }
  window.addEventListener('keydown', (e) => {
    if (canvas.inert || e.metaKey || e.ctrlKey || e.altKey || document.querySelector('dialog[open]')) return
    const k = e.code
    if (e.target === $('quality')) {
      if (!['KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(k)) return
      e.preventDefault()
    }
    const jumping = k === 'Space' || (k === 'Enter' && e.target === jumpButton)
    if (jumping && !locked() && document.activeElement?.matches('button:not(#jump)')) return
    if (jumping || k.startsWith('Arrow')) e.preventDefault()
    if (e.repeat || pressed.has(k)) return
    if (jumping || movementKeys.has(k)) {
      pressed.add(k)
      if (jumping) jump()
      else wake()
    }
    if (k === 'KeyR') reset()
    if (k === 'KeyH') hideOverlay()
    if (k === 'KeyF') fullscreen()
    if (k === 'Escape') {
      hideOverlay(false)
      release()
    }
  })
  window.addEventListener('keyup', (e) => {
    if (pressed.delete(e.code) && movementKeys.has(e.code)) wake()
  })
  const key = (k) => +pressed.has(k)
  return {
    state,
    get holdingView() {
      return !!pointer?.touch
    },
    view: () => viewLink(state, yaw, pitch),
    reset,
    restore,
    stand,
    suspend() {
      release()
      tyaw = yaw
      tpitch = pitch
      velX = velZ = sway = lean = 0
      offset = crouch()
      camera.position.set(state.x, eyeHeight(), state.z)
      camera.rotation.set(pitch, yaw, 0, 'YXZ')
      dirty = false
    },
    update(dt) {
      if (arrivals?.open && !reduced.matches) {
        // Start at the welcome photo's heading. Keep the last angle on entry.
        sweep += dt
        yaw = tyaw = startYaw + 0.34 * (Math.cos((sweep * Math.PI) / 16) - 1)
        camera.rotation.set(pitch, yaw, 0, 'YXZ')
        return true
      }
      const lateral = key('KeyD') - key('KeyA') + mx
      const forward = key('KeyW') - key('KeyS') + mz
      if (state.seat && (lateral || forward)) stand()
      const side = key('ArrowRight') - key('ArrowLeft'),
        tilt = key('ArrowDown') - key('ArrowUp')
      const running = key('ShiftLeft') || key('ShiftRight')
      const speed = (running ? 3.32 : 1.78) / Math.max(1, Math.hypot(lateral, forward))
      const turning =
        side !== 0 ||
        (tilt !== 0 && tpitch !== -tilt * pitchLimit) ||
        Math.abs(tyaw - yaw) + Math.abs(tpitch - pitch) > 0.00005
      const touchDrag = pointer?.touch && pointer.dist > 0
      const moving = lateral || forward || turning || touchDrag || state.vy !== null
      if (moving && !active) {
        if (nav.contains(document.activeElement)) document.activeElement.blur()
        setMoving(true)
        active = true
      } else if (!moving && !locked() && !pointer && active) {
        setMoving(false)
        active = false
      }
      if (
        !dirty &&
        !moving &&
        sway < 0.001 &&
        Math.abs(velX) + Math.abs(velZ) < 0.001 &&
        Math.abs(lean) < 0.0001
      )
        return false
      let redraw = dirty || turning || state.vy !== null || dt === 0
      dirty = false
      let left = dt
      while (left > 0) {
        const d = Math.min(left, 0.012)
        left -= d
        tyaw -= side * d * 1.55
        tpitch = clamp(tpitch - tilt * d * 1.3, -pitchLimit, pitchLimit)
        yaw = damp(yaw, tyaw, 26, d)
        pitch = damp(pitch, tpitch, 26, d)
        if (state.seat) {
          const target = crouch()
          offset = damp(offset, target, 11, d)
          if (Math.abs(offset - target) < 0.0001) offset = target
          dirty = offset !== target
          continue
        }
        const cs = Math.cos(yaw),
          sn = Math.sin(yaw)
        const targetX = (lateral * cs - forward * sn) * speed
        const targetZ = (-lateral * sn - forward * cs) * speed
        velX = damp(velX, targetX, 13, d)
        velZ = damp(velZ, targetZ, 13, d)
        const { x, z } = state
        const surface = travel(state, walls, velX * d, velZ * d, field, eyeHeight() + headroom)
        const dist = Math.hypot(state.x - x, state.z - z)
        const ground = surface?.ground ?? floorHeight(state.x, state.z)
        roof = surface?.roof ?? ceiling
        const stepDown = state.feet === floorHeight(x, z) ? maxStepDown : 0.06
        if (state.vy === null && state.feet - ground > stepDown) state.vy = 0
        if (state.vy === null) {
          offset += state.feet - ground
          state.feet = ground
          stride += (dist * Math.PI) / (running ? 0.91 : 0.82)
        } else {
          const next = state.feet + (state.vy - 0.5 * gravity * d) * d
          state.vy -= gravity * d
          if (next >= roof - minHeight) {
            state.feet = roof - minHeight
            state.vy = 0
          } else if (state.vy <= 0 && next <= ground) {
            offset += Math.min(0, state.feet - ground)
            state.feet = ground
            state.vy = null
            stride = 0
          } else state.feet = next
        }
        const target = crouch()
        offset = damp(offset, target, 15, d)
        if (Math.abs(offset - target) < 0.00001) offset = target
        dirty = offset !== target
        sway = damp(sway, state.vy === null ? dist / d / 2.05 : 0, 11, d)
        const targetLean = clamp((tyaw - yaw) * 0.11 - lateral * 0.019, -0.055, 0.055)
        lean = damp(lean, targetLean, 9, d)
        redraw ||=
          dist > d * 0.001 ||
          Math.abs(velX - targetX) + Math.abs(velZ - targetZ) >= 0.001 ||
          sway >= 0.001 ||
          Math.abs(lean - targetLean) >= 0.0001
      }
      updateLocation()
      const k = reduced.matches ? 0 : sway,
        roll = reduced.matches ? 0 : lean
      const w = 0.026 * k * Math.sin(stride)
      camera.position.set(
        state.x + w * Math.cos(yaw),
        eyeHeight(k * (0.026 * Math.sin(stride * 2 - 0.7) + 0.006 * Math.sin(stride * 3))),
        state.z - w * Math.sin(yaw),
      )
      camera.rotation.set(
        pitch + 0.006 * k * Math.sin(stride * 2 + 0.45),
        yaw + 0.005 * k * Math.cos(stride),
        roll + 0.013 * k * Math.sin(stride - 0.4),
        'YXZ',
      )
      return redraw || dirty || state.vy !== null
    },
  }
}
