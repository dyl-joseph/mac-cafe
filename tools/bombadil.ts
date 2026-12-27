import { always, eventually, next } from '@antithesishq/bombadil'
import { actions, extract, weighted } from '@antithesishq/bombadil/browser'
import { clicks } from '@antithesishq/bombadil/browser/defaults/actions'
import { openZones } from '../src/floor.js'
export * from '@antithesishq/bombadil/browser/defaults/properties'

const room = extract(({ document, window, lastAction }) => {
  const hud = document.querySelector('#hud')
  const canvas = document.querySelector('canvas')
  const dialogs = [...document.querySelectorAll('dialog[open]')]
  const quality = document.querySelector<HTMLSelectElement>('#quality')
  const width = window.innerWidth
  const height = window.innerHeight
  const bounds = canvas?.getBoundingClientRect()
  const clipped = [
    ...document.querySelectorAll('#destination, #arrivals button, #hud nav button, #quality, #pad, #jump, #seatActions button'),
  ]
    .filter((el) => el.getClientRects().length)
    .filter((el) => {
      const rect = el.getBoundingClientRect()
      return rect.left < 0 || rect.top < 0 || rect.right > width || rect.bottom > height
    })
    .map((el) => el.id)
  return {
    dorm: document.body.classList.contains('dorm'),
    heading: document.querySelector('h1')?.textContent ?? '',
    destination: !!document.querySelector('#destination')?.getClientRects().length,
    cafeTools: !!document.querySelector('#actions')?.getClientRects().length,
    modal: dialogs.length > 0,
    modalNames: dialogs.map((d) => d.getAttribute('aria-labelledby')),
    focusBehindModal: dialogs.length > 0 && !!hud?.contains(document.activeElement),
    hasPhotos: !!document.querySelector('#album:not([hidden])'),
    ready: !!hud && !document.body.classList.contains('loading'),
    failed: /unavailable|unable|failed/i.test(document.querySelector('#status')?.textContent ?? ''),
    width,
    height,
    clipped,
    resetFocused: document.activeElement?.id === 'reset',
    menuFocused: quality === document.activeElement,
    pressed:
      lastAction && typeof lastAction === 'object' && 'PressKey' in lastAction ? lastAction.PressKey.code : 0,
    hidden: hud?.hasAttribute('inert') ?? false,
    covered:
      !!canvas &&
      !!bounds &&
      canvas.width > 0 &&
      canvas.height > 0 &&
      bounds.left <= 0 &&
      bounds.top <= 0 &&
      bounds.right >= width &&
      bounds.bottom >= height,
    modes:
      quality && !quality.disabled
        ? [...quality.options].map((option) => option.text.split('·')[0].trim())
        : [],
    mode: quality?.value ?? '',
    selectedIndex: quality?.selectedIndex ?? -1,
    selectedSize: quality?.selectedOptions[0]?.text.split('·')[1]?.trim() ?? '',
    canvasSize: canvas ? `${canvas.width} × ${canvas.height}` : '',
    hiddenFocus: !!document.activeElement?.closest('[inert]'),
    hiddenInput:
      !!hud?.hasAttribute('inert') &&
      [...hud.querySelectorAll('button,select,#pad')].some((el) => {
        const r = el.getBoundingClientRect()
        return (
          r.width > 0 && hud.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2))
        )
      }),
  }
})

export const sceneLoads = always(eventually(() => room.current.ready).within(45, 'seconds'))
export const noStartupFailure = always(() => !room.current.failed)
export const canvasCoversView = always(() => !room.current.ready || room.current.covered)
export const controlsFit = always(() => !room.current.ready || !room.current.clipped.length)
export const hiddenControlsReleaseInput = always(() => !room.current.hiddenFocus && !room.current.hiddenInput)
const names = {
  cafe: ['Mac Café'],
  lobby: ['Vestibule', 'Foyer', 'Mail Alcove', 'Lobby'],
  smitty: ['Smitty'],
  front: ['Front Entrance'],
  park: ['Mac Park', 'Courtyard'],
}
const publicLocations = openZones.flatMap((zone) => names[zone as keyof typeof names])
export const publicLocationsOnly = always(() => {
  const { ready, dorm, heading, destination, cafeTools } = room.current
  return !ready || (!dorm && publicLocations.includes(heading) && !destination && cafeTools)
})
export const oneDialogAtATime = always(() => {
  const { modalNames, focusBehindModal } = room.current
  return !focusBehindModal && modalNames.length <= 1 && modalNames.every(Boolean)
})
export const shortcutsTakeEffect = always(() => {
  const { ready, menuFocused, hidden } = room.current
  if (!ready || menuFocused || room.current.modal) return true
  return next(() => {
    if (room.current.pressed === 72) return room.current.hidden !== hidden
    return true
  })
})
export const qualityReleasesFocus = always(() => {
  const { menuFocused, mode } = room.current
  return !menuFocused || next(() => room.current.mode === mode || !room.current.menuFocused)
})
export const qualityChoices = always(() => {
  const { ready, modes, mode, selectedSize, canvasSize } = room.current
  return (
    !ready ||
    (modes.join(',') === 'Power saver,Balanced,High detail' &&
      ['saver', 'balanced', 'fine'].includes(mode) &&
      selectedSize === canvasSize)
  )
})

const album = extract(({ document }) => {
  const dialog = document.querySelector('dialog.album[open]')
  if (!dialog) return null
  const tiles = [...dialog.querySelectorAll('[data-id]')]
  return {
    list: !!dialog.querySelector('.album-pages:not([hidden])'),
    photo: !!dialog.querySelector('.album-photo:not([hidden])'),
    label: dialog.getAttribute('aria-labelledby'),
    empty: !!dialog.querySelector('.album-empty:not([hidden])'),
    tiles: tiles.map((button) => button.getAttribute('aria-label')),
    format: dialog.querySelector<HTMLInputElement>('[name=album-format]:checked')?.value ?? null,
    preview: dialog.querySelector<HTMLElement>('[data-part=stage]')?.dataset.format ?? null,
    save: !!dialog.querySelector('[data-part=save][href][aria-disabled=false]'),
    picture: !!dialog.querySelector<HTMLImageElement>('[data-part=stage] img')?.naturalWidth,
  }
})

export const albumView = always(() => {
  const view = album.current
  if (!view) return true
  if (view.list === view.photo) return false
  if (view.list) return view.label === 'album-title' && view.empty === !view.tiles.length
  return view.label === 'album-place' && !!view.format && view.format === view.preview
})
export const photoReady = always(
  eventually(() => !album.current?.photo || (album.current.picture && album.current.save)).within(
    12,
    'seconds',
  ),
)

const albumButtons = clicks.filter((action) => {
  if (!album.current || typeof action !== 'object' || !('Click' in action)) return false
  const { tag, accessibleName, textContent, nameAttr } = action.Click.fingerprint
  const name = accessibleName ?? textContent
  if (nameAttr === 'album-format') return true
  if (tag.toLowerCase() === 'label') return name === 'Print' || name === 'Post on social media'
  return (
    tag.toLowerCase() === 'button' &&
    !!name &&
    (album.current.tiles.includes(name) ||
      ['Close album', 'All photos', 'Go to this spot', 'Remove photo', 'Keep', 'Remove'].includes(name))
  )
})
const tab = actions(() => [{ PressKey: { code: 9 } }])
const presets = actions(() => {
  const { resetFocused, menuFocused, modes, selectedIndex } = room.current
  if (resetFocused) return [{ PressKey: { code: 9, shift: true } }]
  if (!menuFocused) return []
  return modes
    .filter((_, i) => i !== selectedIndex)
    .map((name) => ({ PressKey: { code: name.charCodeAt(0) } }))
})
const keys = actions(() =>
  [9, 27, 32, 37, 38, 39, 40, 65, 68, 70, 72, 82, 83, 87].map((code) => ({ PressKey: { code } })),
)
const visits = actions(() =>
  [66, 69, ...(room.current.hasPhotos ? [] : [67])].map((code) => ({ PressKey: { code } })),
)
const dialogKeys = actions(() => [9, 27, 37, 39].map((code) => ({ PressKey: { code } })))
const turn = actions(() => {
  const { width, height } = room.current
  const from = { x: Math.round(width / 2), y: Math.round(height / 2) }
  return [0.25, 0.75].map((fraction) => ({
    MouseDrag: {
      from,
      to: { x: Math.round(width * fraction), y: from.y },
      steps: [2, 9],
      delayMillis: [5, 35],
    },
  }))
})
const resize = actions(() => [
  { SetViewport: { width: [320, 450], height: [540, 910] } },
  { SetViewport: { width: [540, 915], height: [320, 450] } },
  { SetViewport: { width: [685, 1280], height: [480, 900] } },
])
const photos = clicks.filter(
  (a) =>
    typeof a === 'object' &&
    'Click' in a &&
    (a.Click.fingerprint.id === (room.current.hasPhotos ? 'album' : 'camera') ||
      a.Click.fingerprint.accessibleName === 'Open your new photo to add a caption or share it'),
)
const toolbar = clicks.filter(
  (a) =>
    typeof a === 'object' &&
    'Click' in a &&
    ['reset', 'full', 'quality', 'jump', 'books', 'stand', 'chooseRoom'].includes(a.Click.fingerprint.id ?? ''),
)
const destinations = clicks.filter(
  (a) => typeof a === 'object' && 'Click' in a && !!a.Click.fingerprint.accessibleName?.startsWith('Open ') &&
    room.current.modalNames.includes('hallTitle'),
)
const playing = () => room.current.ready && !room.current.modal
export const play = weighted([
  [3, tab.when(() => playing() && !room.current.hidden)],
  [16, presets.when(playing)],
  [5, keys.when(playing)],
  [1, visits.when(playing)],
  [3, toolbar.when(playing)],
  [6, destinations],
  [2, turn.when(playing)],
  [1, photos.when(playing)],
  [10, albumButtons],
  [6, dialogKeys.when(() => room.current.modal)],
  [2, resize.when(() => room.current.ready)],
  [1, 'Wait'],
])
