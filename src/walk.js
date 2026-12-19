import * as T from 'three'
import { audio } from './audio.js'
import { floorHeight, isCarpet } from './floor.js'

const clamp = T.MathUtils.clamp,
  damp = T.MathUtils.damp
const gravity = 9.81
export const spawn = [0.35, 1.56, 1.12, -4.2, 1.01, -2.12]

const $ = (id) => document.getElementById(id)

// Sliding circle versus static floor plan. Small fixed substeps keep thin
// obstacles solid even if a browser throttles requestAnimationFrame.
export function travel(state, walls, dx, dz) {
  let x = state.x + dx,
    z = state.z + dz
  const radius = 0.222
  for (let pass = 0; pass < 14; pass++) {
    let adjusted = false
    for (const [x0, z0, x1, z1] of walls) {
      const u = x - clamp(x, x0, x1),
        v = z - clamp(z, z0, z1)
      const dist = u * u + v * v
      if (dist === 0) return
      if (dist < radius * radius - 1e-10) {
        adjusted = true
        const scale = radius / Math.sqrt(dist) - 1
        x += scale * u
        z += scale * v
      }
    }
    const nx = clamp(x, -5.79, 10.67)
    const nz = clamp(z, -10.58, 10.58)
    if (!adjusted && x === nx && z === nz) break
    x = nx
    z = nz
    // Avoid creeping between two close pieces of furniture when the
    // overlapping collision circles have no viable sliding destination.
    if (pass === 13) return
  }
  state.x = x
  state.z = z
}

export function walk(camera, canvas, walls) {
  const step = audio($('audio'))
  const pressed = new Set(),
    state = { x: 0, z: 0 }
  let yaw,
    pitch,
    tyaw,
    tpitch,
    height,
    lean,
    velX,
    velY,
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
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  const locked = () => document.pointerLockElement === canvas
  const show = () => document.body.classList.remove('moving')
  function reset() {
    const [x, y, z, a, b, c] = spawn
    Object.assign(state, { x, z })
    camera.position.set(x, y, z)
    camera.lookAt(a, b, c)
    camera.rotation.reorder('YXZ')
    yaw = tyaw = camera.rotation.y
    pitch = tpitch = camera.rotation.x
    height = y
    velY = null
    lean = velX = velZ = stride = sway = 0
    dirty = true
    active = false
    if (!locked()) show()
  }
  reset()
  function jump() {
    if (velY === null) velY = 2.75
  }
  function moveView(x, y, s) {
    tyaw -= x * s
    tpitch = clamp(tpitch - y * s, -1.42, 1.42)
    active = true
  }
  function release() {
    pressed.clear()
    mx = mz = 0
    touch = pointer = null
    locking = false
    $('stick').style.transform = ''
    if (!locked()) show()
  }
  window.addEventListener('blur', release)
  document.addEventListener('pointerlockchange', () => {
    if (locked()) {
      document.body.classList.add('moving')
      active = true
    } else release()
  })
  document.addEventListener('pointerlockerror', () => (locking = false))
  canvas.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || locked()) return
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
    moveView(dx, dy, pointer.touch ? 0.0045 : 0.0031)
  })
  document.addEventListener('mousemove', (e) => {
    if (locked() && Math.abs(e.movementX) + Math.abs(e.movementY) < 480)
      moveView(e.movementX, e.movementY, 0.00218)
  })
  canvas.addEventListener('pointerup', async (e) => {
    if (e.pointerId !== pointer?.id) return
    const click = pointer.dist < 5 && !pointer.touch
    pointer = null
    if (click && !locked() && canvas.requestPointerLock && !locking) {
      locking = true
      try {
        await canvas.requestPointerLock()
      } catch {
        locking = false
      }
    }
  })
  canvas.addEventListener('pointercancel', release)
  function stick(e) {
    let x = (e.clientX - touch.x) / 37,
      z = (e.clientY - touch.y) / 37
    const len = Math.max(1, Math.hypot(x, z))
    mx = x / len
    mz = -z / len
    $('stick').style.transform = 'translate(' + mx * 34 + 'px,' + -mz * 34 + 'px)'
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
  pad.onlostpointercapture = () => {
    touch = null
    mx = mz = 0
    $('stick').style.transform = ''
  }
  document.querySelector('nav').addEventListener('click', (e) => {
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
      document.body.classList.toggle('clean')
    }
  }
  full.onclick = fullscreen
  if (!document.fullscreenEnabled) full.hidden = true
  document.onfullscreenchange = () => {
    full.title = full.ariaLabel = document.fullscreenElement ? 'Exit fullscreen (F)' : 'Fullscreen (F)'
  }
  window.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return
    const k = e.code
    if (k === 'Space' || (k === 'Enter' && e.target === jumpButton)) {
      if (!locked() && document.activeElement?.matches('nav button')) return
      e.preventDefault()
      if (!e.repeat && !pressed.has(k)) jump()
    }
    if (k.startsWith('Arrow')) e.preventDefault()
    pressed.add(k)
    if (!e.repeat) {
      if (k === 'KeyR') reset()
      if (k === 'KeyH') document.body.classList.toggle('clean')
      if (k === 'KeyM') $('audio').click()
      if (k === 'KeyF') fullscreen()
      if (k === 'Escape') {
        document.body.classList.remove('clean')
        release()
      }
    }
  })
  window.addEventListener('keyup', (e) => pressed.delete(e.code))
  const key = (k) => +pressed.has(k)
  return {
    state,
    invalidate() {
      dirty = true
    },
    update(dt, t) {
      const lateral = key('KeyD') - key('KeyA') + mx
      const forward = key('KeyW') - key('KeyS') + mz
      const side = key('ArrowRight') - key('ArrowLeft'),
        tilt = key('ArrowDown') - key('ArrowUp')
      const running = key('ShiftLeft') || key('ShiftRight')
      const speed = (running ? 3.32 : 1.78) / Math.max(1, Math.hypot(lateral, forward))
      const turning = side || tilt || Math.abs(tyaw - yaw) + Math.abs(tpitch - pitch) > 0.00005
      const moving = lateral || forward || turning || velY !== null
      if (moving) {
        if (!active && document.activeElement?.matches('nav button')) document.activeElement.blur()
        document.body.classList.add('moving')
        active = true
      } else if (!locked() && !pointer && active) {
        show()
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
      dirty = false
      let left = dt
      while (left > 0) {
        const d = Math.min(left, 0.012)
        left -= d
        tyaw -= side * d * 1.55
        tpitch = clamp(tpitch - tilt * d * 1.3, -1.42, 1.42)
        yaw = damp(yaw, tyaw, 26, d)
        pitch = damp(pitch, tpitch, 26, d)
        const cs = Math.cos(yaw),
          sn = Math.sin(yaw)
        velX = damp(velX, (lateral * cs - forward * sn) * speed, 13, d)
        velZ = damp(velZ, (-lateral * sn - forward * cs) * speed, 13, d)
        const { x, z } = state
        travel(state, walls, velX * d, velZ * d)
        const dist = Math.hypot(state.x - x, state.z - z)
        const standing = spawn[1] + floorHeight(state.x, state.z)
        let footfall = false
        if (velY === null) {
          height = damp(height, standing, 15, d)
          if (Math.abs(height - standing) < 0.00001) height = standing
          const prior = stride
          stride += (dist * Math.PI) / (running ? 0.91 : 0.82)
          footfall = Math.floor(prior / Math.PI) !== Math.floor(stride / Math.PI)
        } else {
          const next = height + (velY - 0.5 * gravity * d) * d
          velY -= gravity * d
          if (velY <= 0 && next <= standing) {
            height = Math.min(height, standing)
            velY = null
            stride = 0
            footfall = true
          } else height = next
        }
        dirty = velY === null && height !== standing
        if (footfall) step(!isCarpet(state.x, state.z), !!running)
        sway = damp(sway, velY === null ? dist / d / 2.05 : 0, 11, d)
        lean = damp(lean, clamp((tyaw - yaw) * 0.11 - lateral * 0.019, -0.055, 0.055), 9, d)
      }
      const k = reduced ? 0 : sway,
        roll = reduced ? 0 : lean
      const w = 0.026 * k * Math.sin(stride)
      camera.position.set(
        state.x + w * Math.cos(yaw),
        height + k * (0.026 * Math.sin(stride * 2 - 0.7) + 0.006 * Math.sin(stride * 3)),
        state.z - w * Math.sin(yaw),
      )
      camera.rotation.set(
        pitch + 0.006 * k * Math.sin(stride * 2 + 0.45),
        yaw + 0.005 * k * Math.cos(stride),
        roll + 0.013 * k * Math.sin(stride - 0.4),
        'YXZ',
      )
      return true
    },
  }
}
