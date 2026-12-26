import './yearbooks.css'
import {
  library,
  classes,
  bookOf,
  spreadsOf,
  archive,
  recordOf,
  scanPage,
  previewOf,
  scanImage,
} from './yearbookPages.js'

const STORE = 'mac-cafe.yearbooks'
const ZOOMS = [1, 1.5, 2, 3, 4]
const SLOW_SCAN_MS = 7000

const titleOf = ({ year }) => (year < 2007 ? 'The Witness' : year < 2011 ? 'TAMS Yearbook' : 'The Replay')
const calm = matchMedia('(prefers-reduced-motion: reduce)')

const clamp = (value, low, high) => Math.min(high, Math.max(low, value))
const named = (book, scan) => `${titleOf(book)} ${book.year}, scan ${scan}`

const searchable = (text) =>
  text
    .normalize('NFD')
    .replace(/\p{Mark}/gu, '')
    .toLowerCase()

function sectionAt(book, scan) {
  const [name, start] = book.sections.findLast(([, at]) => at <= scan) ?? ['', 0]
  return /cover$/i.test(name) && start !== scan ? '' : name
}

const icon = (path) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg>`
const icons = {
  back: icon('M15 5l-7 7 7 7'),
  next: icon('M9 5l7 7-7 7'),
  close: icon('M6 6l12 12M18 6L6 18'),
  contents: icon('M4 6h1M9 6h11M4 12h1M9 12h11M4 18h1M9 18h11'),
  bookmark: icon('M6.5 3.5h11v17L12 16l-5.5 4.5z'),
  link: icon(
    'M10 14a4 4 0 0 0 6 .4l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-6-.4l-3 3a4 4 0 0 0 5.7 5.7l1-1',
  ),
  source: icon('M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5'),
  search: icon('M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13zM15.5 15.5L20 20'),
  minus: icon('M6 12h12'),
  plus: icon('M6 12h12M12 6v12'),
}

const markup = `
<div class="frame" tabindex="-1">
  <div class="bar">
    <button type="button" class="tool book-only" data-do="shelf" title="All classes">${icons.back}<span>All classes</span></button>
    <div class="heading"><h2 id="yearbooks-title"></h2><p class="subtitle"></p></div>
    <button type="button" class="tool book-only" data-do="panel" aria-expanded="false" aria-controls="yearbooks-panel" title="Contents (C)">${icons.contents}<span>Contents</span></button>
    <button type="button" class="tool book-only" data-do="bookmark" aria-pressed="false" title="Bookmark (B)">${icons.bookmark}<span>Bookmark</span></button>
    <button type="button" class="tool book-only" data-do="copy" title="Copy page link">${icons.link}<span>Copy page link</span></button>
    <button type="button" class="tool" data-do="close" title="Close (Esc)" aria-label="Close yearbooks">${icons.close}</button>
  </div>
  <div class="shelf shelf-only">
    <p class="missing" role="alert"></p>
    <section class="saved"><h3>Bookmarks</h3><ul class="rows"></ul></section>
    <ul class="covers"></ul>
    <p class="credit">Covers and scans come from the <a href="${archive}/explore/collections/TXAMS/" target="_blank" rel="noopener">UNT Digital Library</a>.</p>
  </div>
  <div class="reader book-only">
    <aside id="yearbooks-panel" class="panel" aria-label="Contents" hidden>
      <form class="find" role="search">
        <label for="yearbooks-find">Find a section, page, scan or name</label>
        <div class="field">${icons.search}<input id="yearbooks-find" type="search" autocomplete="off" spellcheck="false" enterkeyhint="go"></div>
      </form>
      <div class="found"></div>
    </aside>
    <div class="desk" tabindex="0" role="region" aria-label="Yearbook pages"><div class="spread"></div></div>
  </div>
  <div class="foot book-only">
    <button type="button" class="tool" data-do="previous" title="Previous (Left arrow)" aria-label="Previous">${icons.back}</button>
    <input class="scrub" type="range" min="1" step="1" aria-label="Scan">
    <output class="count" aria-live="polite"></output>
    <button type="button" class="tool" data-do="next" title="Next (Right arrow)" aria-label="Next">${icons.next}</button>
    <div class="zoom" role="group" aria-label="Zoom">
      <button type="button" class="tool" data-do="smaller" title="Zoom out (-)" aria-label="Zoom out">${icons.minus}</button>
      <button type="button" class="tool level" data-do="fit" title="Fit page (0)"></button>
      <button type="button" class="tool" data-do="larger" title="Zoom in (+)" aria-label="Zoom in">${icons.plus}</button>
    </div>
    <p class="credit"><a class="source" target="_blank" rel="noopener"></a><span><span class="attribution"></span>. <a href="${archive}/terms-of-use/" target="_blank" rel="noopener">Terms of use</a></span></p>
  </div>
  <p class="toast" role="status"></p>
</div>`

function el(tag, props, ...children) {
  const node = Object.assign(document.createElement(tag), props)
  node.append(...children)
  return node
}

function loadMarks() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORE) || '[]')
    return new Set(
      saved.filter((mark) => {
        if (typeof mark !== 'string' || !/^\d{4}\.\d{1,4}$/.test(mark)) return false
        const [year, scan] = mark.split('.').map(Number)
        return Number.isInteger(scan) && scan > 0 && scan <= bookOf(year)?.pages
      }),
    )
  } catch {
    return new Set()
  }
}

const canPrepare = () =>
  navigator.onLine &&
  !document.hidden &&
  !navigator.connection?.saveData &&
  !/2g/.test(navigator.connection?.effectiveType)

function request(url, priority) {
  const image = new Image()
  image.draggable = false
  image.fetchPriority = priority
  image.decoding = 'async'
  image.src = url
  return image
}

function sheet(book, scan, prepared, cover, measured, ready) {
  const joined = book.joined.includes(scan)
  const message = el('p', { role: 'status' }),
    again = el('button', {
      type: 'button',
      className: 'plain',
      textContent: 'Try again',
    }),
    source = el('a', {
      href: scanPage(book, scan),
      target: '_blank',
      rel: 'noopener',
      textContent: 'Open at UNT',
    })
  const note = el('div', { className: 'note' }, message, el('div', {}, again, source))
  const node = el('div', { className: joined ? 'sheet joined' : 'sheet' }, note)
  const description = [named(book, scan), sectionAt(book, scan)].filter(Boolean).join(', ')
  const pending = new Set()
  let shown, timer, detail

  function state(name, text = '') {
    node.dataset.state = name
    node.setAttribute('aria-busy', pending.size > 0)
    message.textContent = text
  }
  function cancel() {
    clearTimeout(timer)
    for (const image of pending) image.removeAttribute('src')
    pending.clear()
  }
  function display(image) {
    image.alt = description
    if (shown) shown.replaceWith(image)
    else {
      node.prepend(image)
      if (!calm.matches) image.animate([{ opacity: 0 }, {}], { duration: 180, easing: 'ease-out' })
    }
    shown = image
  }
  function failed() {
    if (shown) {
      state('limited', 'Showing preview')
      ready()
    } else if (navigator.onLine) state('failed', `Scan ${scan} did not load from UNT.`)
    else state('failed', `You are offline. Scan ${scan} will load when you reconnect.`)
  }
  function start(full) {
    cancel()
    detail = full
    if (!navigator.onLine) return failed()
    let backup = !full,
      late = false,
      large
    function load(image) {
      pending.add(image)
      image.decode().then(
        () => {
          if (!pending.delete(image)) return
          if (image === large || !full) cancel()
          display(image)
          if (pending.size) waiting()
          else if (full && image !== large) {
            clearTimeout(timer)
            state('limited', 'Showing preview')
          } else state('ready')
          measured(image.naturalWidth / image.naturalHeight / (joined ? 2 : 1))
          ready()
        },
        () => {
          if (!pending.delete(image) || pending.size) return
          clearTimeout(timer)
          if (backup && navigator.onLine) return tryAlternate()
          failed()
        },
      )
    }
    function waiting() {
      if (shown) {
        if (late) state('limited', 'Still loading detail…')
        else state('refining', 'Loading detail…')
      } else if (late) state('slow', `Still loading scan ${scan} from UNT…`)
      else state('loading', `Loading scan ${scan}…`)
    }
    function tryAlternate() {
      late = true
      if (backup && navigator.onLine) {
        backup = false
        load(request(scanImage(book, scan, '700,'), 'high'))
      }
      waiting()
    }

    if (!full || !shown) {
      const image = prepared ?? request(previewOf(book, scan), 'high')
      image.fetchPriority = 'high'
      prepared = null
      load(image)
    }
    if (full) {
      large = request(scanImage(book, scan, 'max'), 'auto')
      load(large)
    }
    waiting()
    timer = setTimeout(tryAlternate, SLOW_SCAN_MS)
  }

  if (cover?.naturalWidth) display(cover.cloneNode())
  again.onclick = () => start(detail)
  return {
    scan,
    node,
    recover() {
      if (['failed', 'limited'].includes(node.dataset.state)) start(detail)
    },
    show(full) {
      if (!node.dataset.state) start(full)
      else if (full && !detail && node.dataset.state === 'ready') start(true)
    },
    drop() {
      cancel()
      node.remove()
    },
  }
}

export function yearbooks({ show, copy }) {
  const dialog = el('dialog', { className: 'yearbooks', innerHTML: markup })
  dialog.setAttribute('aria-labelledby', 'yearbooks-title')
  const find = (selector) => dialog.querySelector(selector)
  const button = (name) => find(`[data-do="${name}"]`)
  const frame = find('.frame'),
    desk = find('.desk'),
    spread = find('.spread'),
    panel = find('.panel'),
    query = find('#yearbooks-find'),
    found = find('.found'),
    scrub = find('.scrub'),
    count = find('.count'),
    toast = find('.toast')
  const paired = matchMedia('(min-width: 900px) and (min-height: 520px) and (orientation: landscape)'),
    docked = matchMedia('(min-width: 900px)')
  let marks = loadMarks(),
    localOnly = false
  let choice, scan
  let slots = [],
    ratio = 0.785,
    measured = false,
    zoom = 1,
    highResolution = false,
    prepareTimer,
    stopCovers,
    spreads,
    finish,
    fading

  const ahead = new Map()
  const sheets = () => slots.filter(Boolean)
  const settle = () => finish?.()

  function say(text) {
    clearTimeout(fading)
    toast.textContent = text
    fading = setTimeout(() => (toast.textContent = ''), 3600)
  }

  function open(year, at) {
    if (!dialog.isConnected) document.body.append(dialog)
    if (!dialog.open) show(dialog)
    const wanted = classes.find((entry) => entry.year === year)
    if (wanted) read(wanted, Number.isFinite(at) ? at : wanted.scan)
    else shelve(year)
  }

  function shelve(missing) {
    const last = choice?.year
    clear()
    choice = null
    frame.dataset.view = 'shelf'
    const years = library.map((book) => book.year)
    find('h2').textContent = 'TAMS yearbooks'
    find('.subtitle').textContent =
      `${Math.min(...years)} to ${Math.max(...years)}, from the UNT Digital Library`
    find('.missing').textContent =
      missing === undefined ? '' : `There is no ${missing} yearbook on this table.`
    const covers = find('.covers')
    covers.replaceChildren(...classes.map((entry) => el('li', {}, cover(entry))))
    stopCovers = observeCovers(covers)
    listSaved()
    const target = last && find(`[data-year="${last}"]`)
    const initial = target || find('.saved .row') || find('.cover')
    initial.focus({ preventScroll: !target })
    if (!target) find('.shelf').scrollTop = 0
  }

  function observeCovers(covers) {
    const visible = new Set()
    const pending = new Map()
    const observer = new IntersectionObserver(
      (changes) => {
        if (!covers.offsetWidth) return
        for (const { target, isIntersecting } of changes) {
          if (isIntersecting) {
            if (!pending.has(target)) visible.add(target)
          } else {
            visible.delete(target)
            cancel(target)
          }
        }
        pump()
      },
      { root: find('.shelf') },
    )
    function cancel(card) {
      const image = pending.get(card)
      if (!image) return
      pending.delete(card)
      image.onload = image.onerror = null
      image.removeAttribute('src')
    }
    function pump() {
      while (visible.size && pending.size < 3 && covers.offsetWidth) {
        const [card] = visible
        visible.delete(card)
        const image = request(card.dataset.src, 'low')
        pending.set(card, image)
        image.alt = ''
        image.onload = image.onerror = () => {
          image.onload = image.onerror = null
          pending.delete(card)
          observer.unobserve(card)
          card.classList.remove('loading-cover')
          if (image.naturalWidth) card.prepend(image)
          else card.classList.add('unavailable')
          pump()
        }
      }
    }
    function reconnect() {
      for (const card of covers.querySelectorAll('.unavailable')) {
        card.classList.replace('unavailable', 'loading-cover')
        observer.observe(card)
      }
    }
    for (const card of covers.querySelectorAll('.board')) {
      if (navigator.onLine) observer.observe(card)
      else card.classList.replace('loading-cover', 'unavailable')
    }
    addEventListener('online', reconnect)
    return () => {
      removeEventListener('online', reconnect)
      observer.disconnect()
      for (const card of pending.keys()) cancel(card)
    }
  }

  function cover(entry) {
    const { year, book, junior } = entry
    const board = el(
      'span',
      { className: 'board loading-cover' },
      el('span', {
        className: 'cover-label',
        textContent: junior ? 'Junior pages' : titleOf(book),
      }),
    )
    board.dataset.src = scanImage(book, 1, '320,')
    board.setAttribute('aria-hidden', 'true')
    const node = el(
      'button',
      {
        type: 'button',
        className: junior ? 'cover junior' : 'cover',
        onclick: () => read(entry, entry.scan),
      },
      board,
      el('strong', { textContent: `Class of ${year}` }),
      el('small', {
        textContent: junior ? `Juniors in ${book.year}` : `${book.pages} scans`,
      }),
    )
    node.dataset.year = year
    return node
  }

  function listSaved() {
    const rows = [...marks].map((mark) => {
      const [year, at] = mark.split('.').map(Number)
      return { year, at }
    })
    rows.sort((a, b) => b.year - a.year || a.at - b.at)
    find('.saved').hidden = !rows.length
    find('.saved ul').replaceChildren(...rows.map(({ year, at }) => savedRow(bookOf(year), at)))
  }

  function savedRow(book, at) {
    const remove = el('button', {
      type: 'button',
      className: 'remove',
      innerHTML: icons.close,
      title: 'Remove bookmark',
      onclick() {
        changeMarks([`${book.year}.${at}`], false)
        ;(find(choice ? '.found .row' : '.saved .row') || find('.cover')).focus()
      },
    })
    remove.setAttribute('aria-label', `Remove bookmark, ${named(book, at)}`)
    const link = choice
      ? row(`Scan ${at}`, sectionAt(book, at), () => leap(at))
      : row(named(book, at), sectionAt(book, at), () => open(book.year, at))
    return el('li', {}, link, remove)
  }

  function row(name, detail, onclick) {
    return el(
      'button',
      { type: 'button', className: 'row', onclick },
      el('span', { textContent: name }),
      el('small', { textContent: detail }),
    )
  }

  function showMarks() {
    if (!dialog.open) return
    if (choice) refresh()
    else listSaved()
  }

  function changeMarks(scans, add) {
    if (!localOnly) marks = loadMarks()
    for (const key of scans) {
      if (add) marks.add(key)
      else marks.delete(key)
    }
    try {
      localStorage.setItem(STORE, JSON.stringify([...marks]))
      localOnly = false
    } catch {
      localOnly = true
      say('This browser is not saving bookmarks. They last until you leave.')
    }
    showMarks()
  }

  addEventListener('storage', ({ key }) => {
    if (localOnly || (key !== STORE && key !== null)) return
    marks = loadMarks()
    showMarks()
  })

  function read(entry, at) {
    clear()
    choice = entry
    const { book, year, junior } = entry
    frame.dataset.view = 'book'
    measured = false
    zoom = 1
    spreads = spreadsOf(book)
    query.value = ''
    scrub.max = book.pages
    find('.attribution').textContent = book.attribution
    find('h2').textContent = `${titleOf(book)} ${book.year}`
    find('.subtitle').classList.toggle('junior', !!junior)
    find('.subtitle').textContent = junior ? `Class of ${year} as juniors` : `Class of ${year}`
    togglePanel(innerWidth >= 1280)
    go(at)
    desk.focus()
  }

  function clear() {
    stopCovers?.()
    stopCovers = null
    discardAhead()
    settle()
    for (const page of sheets()) page.drop()
    slots = []
    spread.replaceChildren()
  }

  function go(at) {
    const { book } = choice
    const from = scan
    scan = clamp(Math.trunc(at), 1, book.pages)
    render(slots.length ? Math.sign(scan - from) : 0)
  }
  function leap(at) {
    go(at)
    if (!docked.matches) togglePanel(false)
    desk.focus()
  }
  function step(direction) {
    const shown = sheets().map((page) => page.scan)
    const at = direction > 0 ? Math.max(...shown) + 1 : Math.min(...shown) - 1
    if (at < 1 || at > choice.book.pages) return
    go(paired.matches ? spreadAt(at).find(Boolean) : at)
  }

  const spreadAt = (at) => spreads.find((pages) => pages.includes(at))

  function discardAhead() {
    clearTimeout(prepareTimer)
    for (const image of ahead.values()) image.removeAttribute('src')
    ahead.clear()
  }

  function prepareNext() {
    clearTimeout(prepareTimer)
    if (
      !choice ||
      !canPrepare() ||
      zoom !== 1 ||
      !sheets().every((page) => ['ready', 'refining', 'limited'].includes(page.node.dataset.state))
    )
      return
    prepareTimer = setTimeout(() => {
      if (!choice || !canPrepare() || zoom !== 1) return
      const next = Math.max(...sheets().map((page) => page.scan)) + 1
      if (next > choice.book.pages) return
      const pages = paired.matches ? spreadAt(next) : [next]
      for (const at of pages) {
        if (at && !ahead.has(at)) ahead.set(at, request(previewOf(choice.book, at), 'low'))
      }
    }, 120)
  }

  function displayed() {
    for (const page of sheets()) page.show(highResolution)
    prepareNext()
  }

  function render(direction) {
    settle()
    const { book } = choice
    const wanted = paired.matches ? spreadAt(scan) : [scan]
    if (wanted.length === slots.length && wanted.every((at, i) => at === (slots[i]?.scan ?? null)))
      return refresh()
    const before = slots
    const reusable = before.filter(Boolean)
    slots = wanted.map((at) => {
      if (!at) return null
      const same = reusable.find((page) => page.scan === at)
      if (same) return same
      const prepared = ahead.get(at)
      ahead.delete(at)
      const cover = at === 1 && find(`[data-year="${book.year}"] img`)
      return sheet(book, at, prepared, cover, measure, displayed)
    })
    discardAhead()
    fit(wanted)
    if (slots.length === 2) slots.forEach((page, i) => page?.node.classList.add(i ? 'recto' : 'verso'))
    const lay = () => {
      for (const page of reusable) if (!slots.includes(page)) page.drop()
      spread.replaceChildren(...slots.map(nodeOf))
    }
    const moving = direction && zoom === 1 && !calm.matches
    const flips = before.length === 2 && slots.length === 2
    if (moving && flips) flip(direction > 0, before, lay)
    else lay()
    if (moving && !flips)
      spread.animate(
        [
          {
            transform: `translateX(calc(${offset(slots)}% + ${direction * 22}px))`,
            opacity: 0.3,
          },
          {},
        ],
        {
          duration: 190,
          easing: 'ease-out',
        },
      )
    if (zoom > 1) desk.scrollTo(0, 0)
    refresh()
  }

  const nodeOf = (page) => page?.node ?? el('div', { className: 'empty' })
  const offset = (pages) => (pages[0] ? (pages[1] === null ? 25 : 0) : -25)

  function flip(ahead, before, lay) {
    const leaf = el('div', { className: ahead ? 'leaf ahead' : 'leaf' })
    const under = ahead ? [before[0], slots[1]] : [slots[0], before[1]]
    spread.replaceChildren(...under.map(nodeOf), leaf)
    leaf.append(nodeOf(ahead ? before[1] : before[0]), nodeOf(ahead ? slots[0] : slots[1]))
    const timing = { duration: 480, easing: 'cubic-bezier(.4,.05,.25,1)' }
    const turn = leaf.animate(
      [{ transform: 'rotateY(0)' }, { transform: `rotateY(${ahead ? -180 : 180}deg)` }],
      timing,
    )
    const slide = spread.animate(
      [before, slots].map((pages) => ({
        transform: `translateX(${offset(pages)}%)`,
      })),
      timing,
    )
    finish = () => {
      finish = null
      turn.cancel()
      slide.cancel()
      lay()
    }
    turn.onfinish = settle
  }

  function measure(value) {
    if (measured) return
    measured = true
    ratio = value
    fit()
  }

  function layout(pages) {
    const { width, height } = desk.getBoundingClientRect()
    const margin = Math.min(width, height) < 480 ? 8 : 26
    const joined = choice.book.joined.includes(pages[0])
    const across = joined ? 2 : pages.length
    const breadth = Math.min((height - margin * 2) * ratio, (width - margin * 2) / across) * zoom
    const pixels = breadth * (joined ? 2 : 1)
    const detail = zoom > 1 || (canPrepare() && pixels * Math.max(1, devicePixelRatio) > 700)
    return { breadth, across, detail }
  }

  function fit(pages = slots.map((page) => page?.scan ?? null)) {
    if (!choice) return
    const { breadth, across, detail } = layout(pages)
    if (breadth <= 0) return
    highResolution = detail
    spread.style.setProperty('--page', `${breadth}px`)
    spread.style.setProperty('--ratio', ratio)
    spread.style.transform = zoom === 1 && across === 2 ? `translateX(${offset(pages)}%)` : ''
    spread.style.setProperty('--read', scan / choice.book.pages)
    desk.classList.toggle('zoomed', zoom > 1)
    if (zoom > 1) discardAhead()
    displayed()
  }

  function setZoom(value, x, y) {
    settle()
    const area = desk.getBoundingClientRect()
    x ??= area.left + area.width / 2
    y ??= area.top + area.height / 2
    const boxes = sheets().map(({ node }) => ({
      node,
      box: node.getBoundingClientRect(),
    }))
    const { node, box } = boxes.find(({ box }) => x >= box.left && x <= box.right) || boxes[0]
    const u = (x - box.left) / box.width,
      v = (y - box.top) / box.height
    zoom = clamp(value, 1, ZOOMS.at(-1))
    fit()
    const now = node.getBoundingClientRect()
    desk.scrollBy(now.left + u * now.width - x, now.top + v * now.height - y)
    refreshZoom()
  }
  const larger = () => setZoom(ZOOMS.find((level) => level > zoom + 0.01) ?? zoom)
  const smaller = () => setZoom(ZOOMS.findLast((level) => level < zoom - 0.01) ?? zoom)

  const positionOf = (pages) => `${pages.length > 1 ? 'Scans' : 'Scan'} ${pages.join(' and ')}`

  function refresh() {
    const { book } = choice
    const pages = sheets().map((page) => page.scan)
    const section = sectionAt(book, scan)
    count.textContent = `${positionOf(pages)} of ${book.pages}`
    scrub.value = scan
    scrub.style.setProperty('--at', `${((scan - 1) / (book.pages - 1)) * 100}%`)
    scrub.setAttribute('aria-valuetext', `Scan ${scan} of ${book.pages}, ${section}`)
    button('previous').setAttribute('aria-disabled', pages[0] === 1)
    button('next').setAttribute('aria-disabled', pages.at(-1) === book.pages)
    const marked = pages.some((at) => marks.has(`${book.year}.${at}`))
    button('bookmark').setAttribute('aria-pressed', marked)
    const source = find('.source')
    source.href = scanPage(book, scan)
    const page = book.printed[scan - 1]
    source.textContent = page ? `View page ${page} at UNT` : `View scan ${scan} at UNT`
    refreshZoom()
    list()
  }
  function refreshZoom() {
    const percent = `${Math.round(zoom * 100)}%`
    button('fit').textContent = percent
    button('fit').setAttribute('aria-label', `Zoom ${percent}, fit page`)
    button('smaller').setAttribute('aria-disabled', zoom === 1)
    button('larger').setAttribute('aria-disabled', zoom === ZOOMS.at(-1))
  }

  function group(title, rows) {
    return rows.length ? [el('h3', { textContent: title }), el('ul', { className: 'rows' }, ...rows)] : []
  }
  function list() {
    const { book } = choice
    const text = query.value.trim()
    const needle = searchable(text)
    const match = /^(page|p\.?|scan)?\s*(\d+)$/i.exec(text)
    const number = Number(match?.[2])
    const current = sectionAt(book, scan)
    const sections = book.sections
      .filter(([name]) => searchable(name).includes(needle))
      .map(([name, at]) => {
        const item = row(name, `Scan ${at}`, () => leap(at))
        if (name === current) item.setAttribute('aria-current', 'true')
        return el('li', {}, item)
      })
    const jump = []
    function result(name, detail, at) {
      jump.push(
        el(
          'li',
          {},
          row(name, detail, () => leap(at)),
        ),
      )
    }
    if (number > 0) {
      if (number <= book.pages && !needle.startsWith('p'))
        result(`Scan ${number}`, sectionAt(book, number), number)
      if (!needle.startsWith('scan'))
        book.printed.forEach((page, index) => {
          if (page === number) result(`Printed page ${number}`, `Scan ${index + 1}`, index + 1)
        })
    }
    const saved = [...marks]
      .map((mark) => mark.split('.').map(Number))
      .filter(([year]) => year === book.year && !text)
      .sort((a, b) => a[1] - b[1])
      .map(([, at]) => savedRow(book, at))
    const full = text
      ? el(
          'a',
          {
            className: 'fulltext',
            href: `${recordOf(book)}hits/?q=${encodeURIComponent(text)}`,
            target: '_blank',
            rel: 'noopener',
          },
          el('span', {
            textContent: `Search the full text at UNT for "${text}"`,
          }),
        )
      : el('p', {
          className: 'hint',
          textContent: 'Try “page 48” or “scan 52”. For a name or event, search the full text at UNT.',
        })
    if (text) full.insertAdjacentHTML('beforeend', icons.source)
    const none =
      text && !sections.length && !jump.length
        ? [
            el('p', {
              className: 'hint',
              textContent: `No section or page matches “${text}”.`,
            }),
          ]
        : []
    found.replaceChildren(
      ...group('Pages and scans', jump),
      ...none,
      ...group('Bookmarks', saved),
      ...group('Sections', sections),
      full,
    )
  }

  function togglePanel(on) {
    panel.hidden = !on
    button('panel').setAttribute('aria-expanded', on)
    desk.inert = on && !docked.matches
  }

  function toggleMark() {
    const { year } = choice.book
    const marked = sheets()
      .map((page) => `${year}.${page.scan}`)
      .filter((mark) => marks.has(mark))
    say(marked.length ? 'Bookmark removed' : `Scan ${scan} bookmarked`)
    if (marked.length) changeMarks(marked, false)
    else changeMarks([`${year}.${scan}`], true)
  }

  async function share() {
    const at = scan
    const copied = await copy(`#book=${choice.book.year}.${at}`)
    say(copied ? `Link to scan ${at} copied` : 'Copying is not available here. Use the UNT link to share.')
  }

  const actions = {
    shelf: () => shelve(),
    close: () => dialog.close(),
    panel() {
      togglePanel(panel.hidden)
      if (!panel.hidden) query.focus()
    },
    bookmark: toggleMark,
    copy: share,
    previous: () => step(-1),
    next: () => step(1),
    smaller,
    larger,
    fit: () => setZoom(1),
  }
  const pan = (x, y) => (zoom > 1 ? desk.scrollBy(x, y) : x && step(Math.sign(x)))
  const keys = {
    ArrowRight: () => pan(90, 0),
    ArrowLeft: () => pan(-90, 0),
    ArrowDown: () => pan(0, 90),
    ArrowUp: () => pan(0, -90),
    PageDown: actions.next,
    PageUp: actions.previous,
    Home: () => go(1),
    End: () => go(choice.book.pages),
    '+': larger,
    '=': larger,
    '-': smaller,
    0: actions.fit,
    b: actions.bookmark,
    c: actions.panel,
    '/'() {
      togglePanel(true)
      query.focus()
    },
  }

  dialog.addEventListener('click', (event) => {
    const target = event.target.closest('[data-do]')
    if (target && target.getAttribute('aria-disabled') !== 'true') actions[target.dataset.do]()
  })
  const onKey = (event) => {
    if (!dialog.open) return
    event.stopPropagation()
    if (!choice || event.ctrlKey || event.metaKey || event.altKey || event.target.matches('input')) return
    if (panel.contains(event.target) || (!panel.hidden && !docked.matches)) return
    const act = keys[event.key.length === 1 ? event.key.toLowerCase() : event.key]
    if (!act) return
    event.preventDefault()
    act()
  }
  addEventListener('keydown', onKey, true)
  dialog.addEventListener('cancel', (event) => {
    if (!choice || panel.hidden || docked.matches) return
    event.preventDefault()
    togglePanel(false)
    button('panel').focus()
  })
  dialog.addEventListener('close', () => {
    if (dialog.open) return
    clear()
    choice = null
  })
  query.addEventListener('input', list)
  find('.find').addEventListener('submit', (event) => {
    event.preventDefault()
    if (query.value.trim()) found.querySelector('.row, a')?.click()
  })
  scrub.addEventListener('input', () => {
    count.textContent = `Scan ${scrub.value} of ${choice.book.pages}`
    scrub.style.setProperty('--at', `${((scrub.value - 1) / (choice.book.pages - 1)) * 100}%`)
  })
  scrub.addEventListener('change', () => go(Number(scrub.value)))

  let pinch, swipe, drag
  const gap = ([a, b]) => Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)
  desk.addEventListener(
    'touchstart',
    ({ touches }) => {
      pinch = touches.length === 2 ? { gap: gap(touches), zoom } : null
      swipe = touches.length === 1 && zoom === 1 ? { x: touches[0].clientX, y: touches[0].clientY } : null
    },
    { passive: true },
  )
  desk.addEventListener(
    'touchmove',
    (event) => {
      if (!pinch || event.touches.length !== 2) return
      event.preventDefault()
      const [a, b] = event.touches
      const scale = (pinch.zoom * gap(event.touches)) / pinch.gap
      setZoom(scale, (a.clientX + b.clientX) / 2, (a.clientY + b.clientY) / 2)
    },
    { passive: false },
  )
  desk.addEventListener('touchend', ({ changedTouches }) => {
    if (pinch && zoom < 1.08) setZoom(1)
    pinch = null
    if (!swipe) return
    const x = changedTouches[0].clientX - swipe.x,
      y = changedTouches[0].clientY - swipe.y
    swipe = null
    if (Math.abs(x) > 44 && Math.abs(x) > Math.abs(y) * 1.6) step(-Math.sign(x))
  })
  desk.addEventListener('touchcancel', () => (pinch = swipe = null))
  desk.addEventListener(
    'wheel',
    (event) => {
      if (!event.ctrlKey) return
      event.preventDefault()
      setZoom(zoom * Math.exp(-event.deltaY * 0.01), event.clientX, event.clientY)
    },
    { passive: false },
  )
  desk.addEventListener('dblclick', (event) => {
    if (event.target.closest('.sheet img')) setZoom(zoom > 1 ? 1 : 2, event.clientX, event.clientY)
  })
  desk.addEventListener('pointerdown', (event) => {
    if (event.pointerType !== 'mouse' || event.button || zoom === 1 || event.target.closest('button, a'))
      return
    drag = { x: event.clientX, y: event.clientY }
    desk.setPointerCapture(event.pointerId)
  })
  desk.addEventListener('pointermove', (event) => {
    if (!drag) return
    desk.scrollBy(drag.x - event.clientX, drag.y - event.clientY)
    drag = { x: event.clientX, y: event.clientY }
  })
  desk.addEventListener('lostpointercapture', () => (drag = null))

  new ResizeObserver(() => fit()).observe(desk)
  paired.addEventListener('change', () => choice && render(0))
  docked.addEventListener('change', () => choice && togglePanel(!panel.hidden && docked.matches))
  addEventListener('online', () => {
    for (const page of sheets()) page.recover()
    fit()
  })
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) discardAhead()
    else if (choice) fit()
  })
  return open
}
