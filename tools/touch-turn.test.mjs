import assert from 'node:assert/strict'
import test from 'node:test'
import { PerspectiveCamera } from 'three'
import { walk } from '../src/walk.js'

function scene(t) {
  const nav = Object.assign(new EventTarget(), { contains: () => false })
  const canvas = Object.assign(new EventTarget(), { setPointerCapture() {} })
  const classes = new Set()
  const classList = {
    remove: (name) => classes.delete(name),
    toggle: (name, on) => (on ? classes.add(name) : classes.delete(name)),
  }
  globalThis.window = new EventTarget()
  globalThis.matchMedia = () => new EventTarget()
  globalThis.document = Object.assign(new EventTarget(), {
    body: { classList },
    querySelector: (selector) => (selector === 'nav' ? nav : null),
    getElementById: () => ({}),
  })
  t.after(() => {
    delete globalThis.window
    delete globalThis.matchMedia
    delete globalThis.document
  })

  const camera = new PerspectiveCamera()
  let awake = true
  const wake = () => (awake = true)
  const controls = walk(camera, canvas, [], wake, undefined, { start: [0, 1.56, 0, 0, 1.56, -1] })
  function frame() {
    assert(awake, 'the controls must wake the game before it can draw')
    awake = controls.update(1 / 60)
    return awake
  }
  function send(type, clientX, clientY, pointerType = 'touch') {
    const target = type === 'pointermove' ? window : canvas
    const event = Object.assign(new Event(type), { pointerId: 1, button: 0, clientX, clientY, pointerType })
    target.dispatchEvent(event)
  }
  function moving(expected) {
    assert.equal(classes.has('moving'), expected)
    assert.equal(nav.inert, expected)
  }
  frame()
  assert.equal(frame(), false)
  return { controls, rotation: camera.rotation, frame, send, moving }
}

test('touch look follows the finger in one frame and sleeps while held or released', (t) => {
  const { rotation, frame, send, moving } = scene(t)
  send('pointerdown', 100, 200)
  send('pointermove', 200, 160)
  assert.equal(frame(), true)
  assert(Math.abs(rotation.y + 0.45) < 1e-10, '100 px right turns 0.45 radians on the next frame')
  assert(Math.abs(rotation.x - 0.18) < 1e-10)
  assert.equal(rotation.z, 0)
  assert.equal(frame(), false)
  moving(true)
  send('pointerup', 200, 160)
  assert.equal(frame(), false)
  moving(false)
})

test('a seated swipe ending between frames draws its final clamped view once', (t) => {
  const { controls, rotation, frame, send, moving } = scene(t)
  const seat = { id: 'chair', x: 0, z: 0, eye: 1.18 }
  controls.restore({ seat, yaw: 0, pitch: 0 })
  frame()
  assert.equal(frame(), false)
  send('pointerdown', 200, 500)
  send('pointermove', 150, 400)
  send('pointermove', 100, 100)
  send('pointerup', 100, 100)
  assert.equal(frame(), true)
  assert.equal(rotation.x, 1.42)
  assert(Math.abs(rotation.y - 0.45) < 1e-10)
  assert.equal(controls.state.seat, seat)
  assert.equal(frame(), false)
  moving(false)
})

test('mouse drags still ease toward the target', (t) => {
  const { rotation, frame, send } = scene(t)
  send('pointerdown', 100, 100, 'mouse')
  send('pointermove', 200, 100, 'mouse')
  send('pointerup', 200, 100, 'mouse')
  assert.equal(frame(), true)
  assert(rotation.y < 0 && rotation.y > -0.31)
  assert.equal(frame(), true)
})
