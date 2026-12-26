import { always, eventually } from '@antithesishq/bombadil'
import { actions, extract, weighted } from '@antithesishq/bombadil/browser'
import { clicks, scroll } from '@antithesishq/bombadil/browser/defaults/actions'
export * from '@antithesishq/bombadil/browser/defaults/properties'

const reader = extract(({ document, window }) => {
  const dialog = document.querySelector('dialog.yearbooks[open]')
  const view = dialog?.querySelector<HTMLElement>('.frame')?.dataset.view
  const panel = dialog?.querySelector<HTMLElement>('#yearbooks-panel')
  const scrub = dialog?.querySelector<HTMLInputElement>('.scrub')
  const controls = document.querySelectorAll<HTMLElement>('.bar button, .bar a, .foot button, .foot input')
  const blocked = [...controls]
    .filter((el) => {
      if (!el.getClientRects().length) return false
      const r = el.getBoundingClientRect()
      const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)
      return (
        !el.contains(hit) ||
        r.left < 0 ||
        r.top < 0 ||
        r.right > window.innerWidth ||
        r.bottom > window.innerHeight
      )
    })
    .map((el) => el.dataset.do ?? el.getAttribute('aria-label') ?? el.tagName)
  return {
    ready: !!view && !!dialog?.querySelector('h2')?.textContent,
    book: view === 'book',
    room:
      !!document.querySelector('body > canvas, #hud') ||
      window.performance
        .getEntriesByType('resource')
        .some(({ name }) => /\/(?:room|gi|probe)\.bin(?:\?|$)/.test(name)),
    years: [...document.querySelectorAll<HTMLElement>('.cover')].map((el) => el.dataset.year ?? ''),
    junior: [...document.querySelectorAll<HTMLElement>('.cover.junior')].map((el) => el.dataset.year ?? ''),
    blocked,
    offset: dialog?.scrollTop ?? 0,
    panel: panel?.hidden === false,
    expanded: dialog?.querySelector('[data-do=panel]')?.getAttribute('aria-expanded') ?? null,
    hash: window.location.hash,
    scan: Number(scrub?.value ?? 0),
    count: Number(scrub?.max ?? 0),
    source: dialog?.querySelector<HTMLAnchorElement>('.source')?.href ?? '',
    readable: [...document.querySelectorAll<HTMLImageElement>('.sheet img')].some(
      (img) => img.naturalWidth > 0,
    ),
  }
})

export const opens = always(eventually(() => reader.current.ready).within(8, 'seconds'))
export const noRoom = always(() => !reader.current.room)
export const controlsFit = always(
  () => !reader.current.ready || (!reader.current.offset && !reader.current.blocked.length),
)
export const classes = always(() => {
  const { ready, book, years, junior } = reader.current
  return (
    !ready ||
    book ||
    (years.length === 34 &&
      years.every((year, i) => Number(year) === 2026 - i) &&
      junior.join() === '2026,2021')
  )
})
export const contents = always(
  () => !reader.current.book || String(reader.current.panel) === reader.current.expanded,
)
export const scanMatchesLink = always(() => {
  const { book, hash, scan, count, source } = reader.current
  return (
    !book ||
    (scan >= 1 &&
      scan <= count &&
      /^#book=\d{4}\.\d+$/.test(hash) &&
      hash.endsWith('.' + scan) &&
      source.endsWith('/m1/' + scan + '/'))
  )
})
export const pageLoads = always(
  eventually(() => !reader.current.book || reader.current.readable).within(8, 'seconds'),
)

const button = clicks.filter(
  (a) =>
    typeof a === 'object' &&
    'Click' in a &&
    a.Click.fingerprint.tag.toLowerCase() === 'button' &&
    !/copy/i.test(a.Click.fingerprint.accessibleName ?? a.Click.fingerprint.textContent ?? ''),
)
const shortcuts = actions(() =>
  [9, 27, 33, 34, 35, 36, 37, 39, 48, 66, 67, 187, 189].map((code) => ({ PressKey: { code } })),
)
const resize = actions(() => [
  { SetViewport: { width: [320, 450], height: [480, 910] } },
  { SetViewport: { width: [480, 915], height: [265, 480] } },
  { SetViewport: { width: [685, 1536], height: [480, 960] } },
])
export const browse = weighted([
  [10, button.when(() => reader.current.ready)],
  [4, shortcuts.when(() => reader.current.book)],
  [2, scroll.when(() => reader.current.ready)],
  [3, resize.when(() => reader.current.ready)],
  [1, 'Wait'],
])
