import { always, eventually, next } from '@antithesishq/bombadil'
import { actions, extract, weighted } from '@antithesishq/bombadil/browser'
import { clicks } from '@antithesishq/bombadil/browser/defaults/actions'
export * from '@antithesishq/bombadil/browser/defaults/properties'

const room = extract(({ document, window, lastAction }) => {
  const hud = document.querySelector('#hud')
  const canvas = document.querySelector('canvas')
  const dialogs = [...document.querySelectorAll('dialog[open]')]
  const quality = document.querySelector<HTMLSelectElement>('#quality')
  const sound = document.querySelector('#audio')
  const width = window.innerWidth
  const height = window.innerHeight
  const bounds = canvas?.getBoundingClientRect()
  const clipped = [
    ...document.querySelectorAll('#destination, #hud nav button, #quality, #pad, #jump, #seatActions button'),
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
    destination: document.querySelector('#destination')?.textContent?.trim() ?? '',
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
    mutedUnavailable: sound?.hasAttribute('disabled') ?? true,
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
    sound: sound?.getAttribute('aria-pressed') ?? '',
    label: sound?.getAttribute('aria-label') ?? '',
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
export const audioMatchesButton = always(() => {
  const { ready, sound, label } = room.current
  return (
    !ready || (sound === 'true' && label === 'Mute sound') || (sound === 'false' && label === 'Enable sound')
  )
})
export const roomsKeepTheirTools = always(() => {
  const { ready, dorm, heading, destination, cafeTools } = room.current
  if (!ready) return true
  return dorm
    ? heading === 'Room 190' && destination === 'Mac Café' && !cafeTools
    : heading === 'Mac Café' && destination === 'Room 190' && cafeTools
})
export const oneDialogAtATime = always(() => {
  const { modalNames, focusBehindModal } = room.current
  return !focusBehindModal && modalNames.length <= 1 && modalNames.every(Boolean)
})
export const shortcutsTakeEffect = always(() => {
  const { ready, menuFocused, mutedUnavailable, sound, hidden } = room.current
  if (!ready || menuFocused || room.current.modal) return true
  return next(() => {
    if (room.current.pressed === 77 && !mutedUnavailable) return room.current.sound !== sound
    if (room.current.pressed === 72) return room.current.hidden !== hidden
    return true
  })
})
export const qualityChoices = always(() => {
  const { ready, modes, mode } = room.current
  return (
    !ready ||
    (modes.join(',') === 'Power saver,Balanced,High detail' && ['saver', 'balanced', 'fine'].includes(mode))
  )
})

const keys = actions(() =>
  [9, 27, 32, 37, 38, 39, 40, 65, 68, 70, 72, 77, 82, 83, 87].map((code) => ({ PressKey: { code } })),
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
const toolbar = clicks.filter(
  (a) =>
    typeof a === 'object' &&
    'Click' in a &&
    ['audio', 'reset', 'full', 'quality', 'jump', 'books', 'album', 'stand', 'destination'].includes(
      a.Click.fingerprint.id ?? '',
    ),
)
const playing = () => room.current.ready && !room.current.modal
export const play = weighted([
  [5, keys.when(playing)],
  [1, visits.when(() => playing() && !room.current.dorm)],
  [3, toolbar.when(playing)],
  [2, turn.when(playing)],
  [6, dialogKeys.when(() => room.current.modal)],
  [2, resize.when(() => room.current.ready)],
  [1, 'Wait'],
])
