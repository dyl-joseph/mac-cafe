import { album } from './album.js'
import { yearbooks } from './yearbooks.js'
import { readView } from './views.js'

const $ = (id) => document.getElementById(id)

function shareUrl(fragment) {
  if (!/^https?:$/.test(location.protocol)) return null
  const address = new URL(location.pathname, location.origin)
  address.hash = fragment
  return address.href
}

async function copy(fragment) {
  const address = shareUrl(fragment)
  if (!address) return false
  try {
    await navigator.clipboard.writeText(address)
    return true
  } catch {
    const field = document.createElement('textarea')
    field.value = address
    field.readOnly = true
    field.style.cssText = 'position:fixed;opacity:0;left:0;top:0;font-size:16px;user-select:text'
    const focus = document.activeElement
    const parent = document.querySelector('dialog[open]') ?? document.body
    parent.append(field)
    field.select()
    try {
      return document.execCommand('copy')
    } catch {
      return false
    } finally {
      field.remove()
      focus?.focus({ preventScroll: true })
    }
  }
}

export function visits({ controls, camera, canvas, targets, capture }) {
  const hint = $('aim'),
    notice = $('notice')
  const locked = () => document.pointerLockElement === canvas
  let activeDialog
  const modal = () => (activeDialog?.open ? activeDialog : null)
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  let hideNotice
  function notify(text, time = 2600) {
    notice.classList.remove('seat-hint')
    notice.textContent = text
    notice.hidden = false
    clearTimeout(hideNotice)
    hideNotice = setTimeout(() => (notice.hidden = true), time)
  }
  function seatHint() {
    if (touch.matches) return
    notify('Press E to stand up.', 3400)
    notice.classList.add('seat-hint')
  }
  function show(dialog) {
    if (modal() && activeDialog !== dialog) activeDialog.close()
    if (locked()) document.exitPointerLock()
    controls.suspend()
    clearAim()
    notice.hidden = true
    activeDialog = dialog
    if (!dialog.open) dialog.showModal()
    remind()
  }
  function visit(hash) {
    const view = readView(hash, targets.seats)
    if (locked()) document.exitPointerLock()
    controls.suspend()
    if (!view || !controls.restore(view)) {
      notify('This spot is unavailable.')
      return false
    }
    clearAim()
    if (view.seat) seatHint()
    return true
  }
  const photos = album({ show, copy, visit, capture })
  const open = yearbooks({ show, copy })
  function follow() {
    const hash = location.hash
    if (!hash) return
    const match = /^#book=(\d{4})\.(\d{1,4})$/.exec(hash)
    if (match) {
      open(Number(match[1]), Number(match[2]))
    } else if (hash.startsWith('#view=')) {
      modal()?.close()
      visit(hash)
    }
  }
  window.addEventListener('hashchange', follow)
  function target(e) {
    return targets.pick(
      camera,
      e ? (2 * e.clientX) / innerWidth - 1 : 0,
      e ? 1 - (2 * e.clientY) / innerHeight : 0,
    )
  }
  function clearAim() {
    hint.hidden = true
    canvas.classList.remove('can-use')
  }
  function aim(e) {
    if (modal() || (!e && controls.state.seat) || e?.buttons || e?.pointerType === 'touch') return clearAim()
    const choice = target(e)
    if (!choice || choice === controls.state.seat) return clearAim()
    const x = e?.clientX ?? innerWidth / 2,
      y = e?.clientY ?? innerHeight / 2
    hint.textContent = (e ? '' : 'E · ') + (choice === 'books' ? 'Open yearbooks' : 'Take a seat')
    hint.hidden = false
    hint.style.left = Math.max(90, Math.min(x, innerWidth - 90)) + 'px'
    hint.style.top = (e && y > innerHeight - 72 ? y - 54 : y + 24) + 'px'
    if (e) canvas.classList.add('can-use')
  }
  canvas.addEventListener('pointermove', (e) => {
    if (!locked()) aim(e)
  })
  canvas.addEventListener('pointerleave', clearAim)
  canvas.addEventListener('pointerdown', clearAim)
  document.addEventListener('pointerlockchange', () => {
    document.body.classList.toggle('locked', locked())
    if (locked()) aim()
    else clearAim()
  })
  function interact(e) {
    if (modal()) return false
    const choice = target(e)
    if (!choice || choice === controls.state.seat) return false
    clearAim()
    if (choice === 'books') open()
    else {
      controls.suspend()
      if (controls.restore({ seat: choice, yaw: choice.yaw, pitch: -0.13 }, true)) seatHint()
    }
    return true
  }
  const touch = matchMedia('(pointer: coarse)')
  let reminder,
    remaining = 30000,
    start
  function remind() {
    if (reminder !== undefined) {
      clearTimeout(reminder)
      reminder = undefined
      remaining -= performance.now() - start
    }
    if (document.hidden || modal() || remaining <= 0) return
    start = performance.now()
    reminder = setTimeout(() => {
      remaining = 0
      notify(touch.matches ? 'Tap the camera to take a photo.' : 'Press C to take a photo.', 5200)
      if (!reduced.matches)
        $('camera').animate(
          [{ transform: 'scale(1)' }, { transform: 'scale(1.12)' }, { transform: 'scale(1)' }],
          { duration: 550, iterations: 2 },
        )
    }, remaining)
  }
  document.addEventListener('visibilitychange', remind)
  document.addEventListener('close', remind, true)
  function take() {
    if (modal()) return
    clearTimeout(reminder)
    remaining = 0
    notice.hidden = true
    clearAim()
    if (locked()) document.exitPointerLock()
    try {
      photos.take()
      if (!reduced.matches)
        $('shutter').animate([{ opacity: 0.65 }, { opacity: 0 }], { duration: 235, easing: 'ease-out' })
    } catch {
      notify('Photo unavailable. Try again when the room is visible.')
    }
  }
  $('camera').onclick = take
  $('album').onclick = () => photos.open()
  $('books').onclick = () => open()
  $('stand').onclick = () => controls.stand()
  $('seatLink').onclick = async () => {
    const where = controls.view()
    const url = shareUrl(where)
    if (!url) return notify('Open the web version to share a seat link.')
    if (navigator.share) {
      try {
        await navigator.share({ title: 'My seat in McConnell Hall', url })
        return
      } catch (error) {
        if (error.name === 'AbortError') return
      }
    }
    notify((await copy(where)) ? 'Seat link copied' : 'Could not copy a seat link.')
  }
  window.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.repeat || modal() || e.target === $('quality')) return
    if (e.code === 'KeyC') take()
    if (e.code === 'KeyB') open()
    if (e.code === 'KeyE') {
      if (controls.state.seat) {
        clearAim()
        controls.stand()
      } else interact()
    }
  })
  follow()
  remind()
  return {
    interact,
    moved() {
      if (locked()) aim()
      else if (!hint.hidden) clearAim()
    },
  }
}
