import './album.css'
import { film } from './film.js'
import { crop, expose, finish, pngOf, lettering, paper, printMm } from './prints.js'

const icon = (path) => `<svg viewBox="0 0 24 24" aria-hidden="true">${path}</svg>`
const icons = {
  back: icon('<path d="M19 12H5m6-6-6 6 6 6"/>'),
  close: icon('<path d="m6 6 12 12M18 6 6 18"/>'),
  share: icon('<path d="M12 15V3.5M7.5 8 12 3.5 16.5 8M5 12.5V20h14v-7.5"/>'),
  save: icon('<path d="M12 4v11.5M7.5 11l4.5 4.5 4.5-4.5M5 20h14"/>'),
  copy: icon(
    '<rect x="8" y="8" width="12" height="13" rx="2"/><path d="M5 16H4a1 1 0 0 1-1-1V5a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2"/>',
  ),
  link: icon(
    '<path d="M10 14a4.2 4.2 0 0 0 6 0l3.2-3.2a4.2 4.2 0 0 0-6-6L12 6M14 10a4.2 4.2 0 0 0-6 0l-3.2 3.2a4.2 4.2 0 0 0 6 6L12 18"/>',
  ),
  pin: icon('<path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0z"/><circle cx="12" cy="10" r="2.9"/>'),
}

const shell = `
  <section class="album-pages">
    <div class="album-head">
      <div>
        <h2 id="album-title" tabindex="-1">Photo album</h2>
        <p data-part="count"></p>
      </div>
      <button type="button" class="album-round" data-do="close" aria-label="Close album">${icons.close}</button>
    </div>
    <p class="album-warning" data-part="warning" hidden></p>
    <ul data-part="prints"></ul>
    <p class="album-empty" data-part="empty" hidden>No photos yet. The ones you take around the café will be here.</p>
  </section>
  <section class="album-photo" hidden>
    <div class="album-stage" data-part="stage"></div>
    <div class="album-panel">
      <div class="album-bar">
        <button type="button" class="album-text" data-do="back">${icons.back}All photos</button>
        <button type="button" class="album-round" data-do="close" aria-label="Close album">${icons.close}</button>
      </div>
      <h2 id="album-place" data-part="place" tabindex="-1"></h2>
      <p data-part="when"></p>
      <p class="album-warning" data-part="unsaved" hidden></p>
      <div class="album-fields">
        <label>Caption
          <input id="album-caption" name="caption" maxlength="32" autocomplete="off" enterkeyhint="done">
        </label>
        <label>Class year
          <input name="year" inputmode="numeric" maxlength="4" autocomplete="off" enterkeyhint="done" placeholder="Optional" aria-describedby="album-year-help">
        </label>
        <p id="album-year-help" data-part="help" hidden>Use a four-digit year from 1890 to 2100.</p>
      </div>
      <fieldset class="album-format">
        <legend>Image format</legend>
        <label><input type="radio" name="album-format" value="print" checked><span>Print</span></label>
        <label title="Vertical image (9:16)"><input type="radio" name="album-format" value="social"><span>Post on social media</span></label>
      </fieldset>
      <p class="album-status" data-part="status" role="status"></p>
      <div class="album-actions">
        <button type="button" class="album-main" data-do="share" hidden>${icons.share}Share</button>
        <a class="album-main" data-part="save">${icons.save}Save image</a>
        <button type="button" class="album-main" data-do="copyImage">${icons.copy}Copy image</button>
      </div>
      <div class="album-spot">
        <button type="button" class="album-text" data-do="visit">${icons.pin}Go to this spot</button>
        <button type="button" class="album-text" data-do="copy">${icons.link}Copy link to spot</button>
        <p>The link opens this view. It leaves out your photo and caption.</p>
      </div>
      <div class="album-remove">
        <button type="button" class="album-text" data-do="ask">Remove photo</button>
        <div data-part="confirm" hidden>
          <span>Remove this photo for good?</span>
          <button type="button" class="album-text" data-do="keep">Keep</button>
          <button type="button" class="album-text" data-do="remove">Remove</button>
        </div>
      </div>
    </div>
  </section>`

const moment = new Intl.DateTimeFormat('en-US', { dateStyle: 'long', timeStyle: 'short' }).format

const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches

function printOf(photo, picture) {
  const print = document.createElement('span')
  print.className = 'print'
  picture.classList.add('print-photo')
  print.append(picture)
  for (const name of ['title', 'note']) {
    const line = document.createElement('span')
    line.className = `print-${name}`
    print.append(line)
  }
  letter(print, photo)
  return print
}

async function letter(print, photo) {
  for (const { name, text, size, y } of await lettering(photo)) {
    const line = print.querySelector(`.print-${name}`)
    line.textContent = text
    line.style.fontSize = `${(size / printMm.width) * 100}cqw`
    line.style.top = `${(y / printMm.height) * 100}%`
  }
}

function pictureOf(entry) {
  const picture = new Image()
  picture.decoding = 'async'
  picture.alt = ''
  picture.src = entry.url
  return picture
}

export function album({ capture, show, copy, visit }) {
  const button = document.getElementById('album')
  const latest = document.getElementById('latest')
  const dialog = document.createElement('dialog')
  dialog.className = 'album'
  dialog.innerHTML = shell
  const tray = document.createElement('aside')
  tray.className = 'album-tray'
  tray.innerHTML = '<p role="status"></p>'
  document.body.append(dialog, tray)
  for (const root of [dialog, tray])
    for (const side of ['left', 'top', 'photo'])
      root.style.setProperty(
        `--${side}`,
        `${(printMm[side] / (side === 'top' ? printMm.height : printMm.width)) * 100}%`,
      )

  const part = (name) => dialog.querySelector(`[data-part="${name}"]`)
  const control = (name) => dialog.querySelector(`[data-do="${name}"]`)
  const [pages, page] = dialog.querySelectorAll('section')
  const { caption, year } = Object.fromEntries(
    ['caption', 'year'].map((name) => [name, dialog.querySelector(`[name="${name}"]`)]),
  )

  let entries = []
  let unlisted = 0
  let fromCard = false
  let unread = null
  let current = null
  let format = 'print'
  let prepared = null
  let file = null
  let fileUrl = ''
  let render = 0
  let flying = null
  let last = 0
  let sync = 0

  // Keep every button in tab order. Only nearby prints need the original JPEG.
  const tiles = new WeakMap()
  const nearby = new IntersectionObserver(
    (changes) => {
      for (const { target, isIntersecting } of changes) {
        const entry = tiles.get(target)
        if (!entry) continue
        entry.near = isIntersecting
        if (isIntersecting) load(entry)
        else if (dialog.open && !current) release(entry)
      }
    },
    { root: part('prints'), rootMargin: '400px 0px' },
  )

  function release(entry) {
    if (!entry.url || entry.writing || entry.storage !== 'saved' || latest.src === entry.url) return
    URL.revokeObjectURL(entry.url)
    entry.url = ''
    delete entry.photo.blob
    entry.listing.tile.replaceChildren()
    entry.listing.print = null
  }

  async function load(entry, activate = false) {
    if (entry.url) return itemOf(entry)
    const stub = entry.photo
    try {
      const photo = await (entry.reading ??= film.get(stub.id))
      if (entry.photo !== stub || !tiles.has(entry.listing.tile)) return
      if (!photo) {
        forget(entry)
        refresh()
        return
      }
      if (!entry.near && !activate && document.activeElement !== entry.listing.tile) return
      entry.photo = photo
      entry.url = URL.createObjectURL(photo.blob)
      itemOf(entry)
    } catch (error) {
      unread = error
      warn()
    } finally {
      entry.reading = null
    }
  }

  function add(entry) {
    if (entry.photo.blob) entry.url = URL.createObjectURL(entry.photo.blob)
    entries.push(entry)
  }

  async function loadCover() {
    try {
      const { count, photo } = await film.cover()
      if (photo) {
        add({ photo, storage: 'saved', landed: true })
        unlisted = count - 1
        badge()
      }
    } catch (error) {
      unread = error
      badge()
      warn()
    }
  }

  // A page that is closing may not finish writing the last edit.
  function store(entry) {
    entry.changed = true
    return (entry.writing ??= write(entry))
  }

  async function write(entry) {
    await ready
    while (entry.changed && entry.storage !== 'removed') {
      entry.changed = false
      try {
        const id = await film.put(entry.photo, { updateIfPresent: !entry.fresh })
        entry.fresh = false
        entry.storage = id === undefined ? 'removed' : 'saved'
      } catch {
        entry.storage = 'temporary'
      }
    }
    entry.writing = null
    if (entry.storage === 'removed' && entry !== current && !entry.removing) discard(entry)
    warn()
  }

  function retry() {
    return Promise.all(entries.filter((entry) => entry.storage === 'temporary' && !entry.removing).map(store))
  }

  async function retryAndSync() {
    const turn = ++sync
    await ready
    await retry()
    if (turn !== sync) return
    const before = entries.filter((entry) => entry.storage === 'saved')
    const replaceable = (entry) =>
      entry !== current && !entry.writing && !entry.removing && entry.storage === 'saved'
    try {
      const loaded = before.filter((entry) => entry.url && entry.listing)
      const photos = await film.list(new Set(loaded.map((entry) => entry.photo.id)))
      if (turn !== sync) return
      const known = new Map(entries.map((entry) => [entry.photo.id, entry]))
      for (const photo of photos) {
        const entry = known.get(photo.id)
        if (!entry) add({ photo, storage: 'saved', landed: true })
        else if (replaceable(entry)) {
          if (photo.blob) {
            entry.url ||= URL.createObjectURL(photo.blob)
            entry.photo = photo
          } else entry.photo.created = photo.created
        }
        known.delete(photo.id)
      }
      for (const entry of before) if (known.has(entry.photo.id) && replaceable(entry)) forget(entry)
      unlisted = 0
      unread = null
    } catch (error) {
      if (turn !== sync) return
      unread = error
    }
    refresh()
    warn()
  }

  function discard(entry) {
    forget(entry)
    refresh()
    retryAndSync()
  }

  function forget(entry) {
    if (entry.listing) {
      nearby.unobserve(entry.listing.tile)
      tiles.delete(entry.listing.tile)
    }
    entries = entries.filter((other) => other !== entry)
    if (entry.url) URL.revokeObjectURL(entry.url)
    if (prepared?.entry === entry) prepared = null
  }

  function refresh() {
    badge()
    if (dialog.open && !current) fill()
  }

  function badge() {
    entries.sort((a, b) => b.photo.created - a.photo.created)
    const shown = entries.find((entry) => entry.landed)
    button.hidden = !shown && (!unread || unread.name === 'SecurityError')
    latest.hidden = !shown
    if (!shown) {
      button.ariaLabel = 'Photo album'
      return latest.removeAttribute('src')
    }
    if (shown.url && latest.src !== shown.url) latest.src = shown.url
    button.ariaLabel = `Photo album, ${tally()}`
  }

  function tally() {
    const count = entries.length + unlisted
    return `${count} ${count === 1 ? 'photo' : 'photos'}`
  }

  function warn() {
    const loose = entries.filter((entry) => entry.storage === 'temporary').length
    part('warning').hidden = !loose && !unread
    part('warning').textContent = loose
      ? `This browser couldn’t keep ${loose === 1 ? 'one of these photos' : `${loose} of these photos`}. Save the image before you close or reload the page.`
      : 'This browser won’t open its saved photos. New ones may only last until you close the page.'
    const removed = current?.storage === 'removed'
    part('unsaved').hidden = !removed && current?.storage !== 'temporary'
    part('unsaved').textContent = removed
      ? 'This photo was removed in another tab. Save the image before leaving this photo.'
      : 'This browser couldn’t save your latest changes. Save the image before you close or reload the page.'
  }

  function present(entry, picture) {
    flying?.land()
    const card = document.createElement('button')
    card.type = 'button'
    card.className = 'album-card'
    card.ariaLabel = 'Open your new photo to add a caption or share it'
    const print = printOf(entry.photo, picture)
    const hint = document.createElement('span')
    hint.className = 'album-hint'
    hint.textContent = 'Add a caption or share'
    card.append(print, hint)
    tray.append(card)

    const wait = card.animate([], still() ? 5200 : 7000)
    const reasons = new Set()
    const hold = (reason, held) => {
      if (held) reasons.add(reason)
      else reasons.delete(reason)
      if (flight.landing) return
      if (reasons.size) wait.pause()
      else wait.play()
    }
    card.onpointerenter = () => hold('pointer', true)
    card.onpointerleave = card.onpointercancel = () => hold('pointer', false)
    card.onfocus = () => hold('focus', true)
    card.onblur = () => hold('focus', false)

    const flight = {
      landing: false,
      async land(instant = still()) {
        if (flight.landing) return
        flight.landing = true
        wait.cancel()
        if (flying === flight) flying = null
        card.inert = true
        if (!instant) {
          button.hidden = false
          const from = print.getBoundingClientRect()
          const to = button.getBoundingClientRect()
          const x = to.x + to.width / 2 - from.x - from.width / 2
          const y = to.y + to.height / 2 - from.y - from.height / 2
          hint.style.visibility = 'hidden'
          await print
            .animate(
              [
                {},
                { opacity: 1, offset: 0.75 },
                { transform: `translate(${x}px, ${y}px) scale(${to.width / from.width})`, opacity: 0 },
              ],
              { duration: 520, easing: 'cubic-bezier(.55,.05,.2,1)', fill: 'forwards' },
            )
            .finished.catch(() => {})
        }
        card.remove()
        entry.landed = true
        badge()
      },
      fail(message) {
        hint.textContent = message
        hint.classList.add('album-warning')
        if (!flight.landing) wait.currentTime = 0
      },
    }
    wait.onfinish = () => flight.land()
    card.onkeydown = (event) => {
      if (event.key !== 'Escape') return
      event.stopPropagation()
      flight.land()
    }
    flying = flight
    return { card, flight }
  }

  const announce = (text) => (tray.firstElementChild.textContent = text)

  function take() {
    const { canvas, view, location, question } = capture()
    const picture = crop(canvas)
    last = Math.max(Date.now(), last + 1)
    const id = `${last.toString(36)}-${Math.random().toString(36).slice(2, 10)}`
    const photo = { id, created: last, view, location, question, caption: '', year: null, blob: null }
    const entry = { photo, url: '', storage: 'pending', fresh: true, landed: false }
    announce('')
    const { card, flight } = present(entry, picture)
    const ready = develop(entry, picture, flight)
    card.onclick = async () => {
      await ready
      if (!entry.url || flying !== flight || document.querySelector('dialog[open]')) return
      flight.land(true)
      start(entry)
    }
  }

  async function develop(entry, picture, flight) {
    try {
      entry.photo.blob = await expose(picture)
    } catch {
      flight.fail('This photo didn’t come out. Try another.')
      return announce('This photo didn’t come out. Try another.')
    }
    add(entry)
    refresh()
    keep(entry, flight)
  }

  async function keep(entry, flight) {
    await store(entry)
    if (entry.storage === 'saved') return announce('Photo added to your album.')
    flight.fail('This browser couldn’t keep the photo. Open it to save the image.')
    announce('This browser couldn’t keep the photo. Open the album to save the image.')
  }

  function start(entry) {
    fromCard = !!entry
    if (entry) {
      turnTo(entry)
      retry()
    } else showPages()
    if (!dialog.open) show(dialog)
  }

  function fill() {
    part('count').textContent = entries.length
      ? `${tally()}, kept only in this browser`
      : 'Photos stay in this browser'
    part('empty').hidden = entries.length > 0
    const list = part('prints')
    const items = entries.map(itemOf)
    // Recheck loaded tiles after returning to the grid or refreshing saved photos.
    for (const entry of entries) {
      if (!entry.url) continue
      nearby.unobserve(entry.listing.tile)
      nearby.observe(entry.listing.tile)
    }
    if (list.children.length === items.length && items.every((item, i) => list.children[i] === item))
      return
    const focused = tiles.get(document.activeElement)
    list.replaceChildren(...items)
    focused?.listing.tile.focus()
  }

  function itemOf(entry) {
    const { caption, year, location, created } = entry.photo
    const listed = (entry.listing ??= makeItem(entry))
    const { item, tile, print } = listed
    tile.disabled = !!entry.removing
    if (!entry.url) {
      if (!tile.ariaLabel) tile.ariaLabel = 'Photo, ' + moment(created)
      return item
    }
    if (
      print &&
      listed.caption === caption &&
      listed.year === year &&
      listed.location === location &&
      listed.created === created
    )
      return listed.item

    if (print) letter(print, entry.photo)
    else if (entry.near) {
      listed.print = printOf(entry.photo, pictureOf(entry))
      tile.append(listed.print)
    }
    tile.ariaLabel = [caption, location, moment(created)].filter(Boolean).join(', ')
    Object.assign(listed, { caption, year, location, created })
    return item
  }

  function makeItem(entry) {
    const item = document.createElement('li')
    const tile = document.createElement('button')
    tile.type = 'button'
    tile.dataset.id = entry.photo.id
    tile.style.aspectRatio = `${printMm.width} / ${printMm.height}`
    tiles.set(tile, entry)
    nearby.observe(tile)
    tile.onfocus = () => load(entry)
    tile.onclick = async () => {
      const turn = ++render
      if (!entry.url) await load(entry, true)
      if (!entry.url || turn !== render || !dialog.open || !tiles.has(tile)) return
      turnTo(entry)
      part('place').focus({ preventScroll: true })
    }
    item.append(tile)
    return { item, tile }
  }

  function showPages(from) {
    leave(from)
    pages.hidden = false
    page.hidden = true
    dialog.setAttribute('aria-labelledby', 'album-title')
    fill()
    warn()
    const tile = from?.listing?.tile
    if (tile?.isConnected && !tile.disabled) tile.focus()
    else if (dialog.open) dialog.querySelector('#album-title').focus()
    if (!from || (fromCard && from.storage !== 'removed')) retryAndSync()
    fromCard = false
  }

  function turnTo(entry) {
    leave(entry)
    current = entry
    const { photo } = entry
    pages.hidden = true
    page.hidden = false
    page.scrollTop = 0
    dialog.setAttribute('aria-labelledby', 'album-place')
    part('place').textContent = photo.location
    part('when').textContent = moment(photo.created)
    caption.value = photo.caption
    caption.placeholder = photo.location
    year.value = photo.year ?? ''
    checkYear()
    confirming(false)
    say('')
    warn()
    pose()
    prepare()
  }

  function leave(entry) {
    render++
    if (current?.storage === 'removed' && !current.removing) discard(current)
    if (prepared?.entry !== entry) prepared = null
    current = null
    part('stage').replaceChildren()
    offer(null)
  }

  function pose() {
    const stage = part('stage')
    stage.dataset.format = format
    if (format === 'print') return stage.replaceChildren(printOf(current.photo, pictureOf(current)))
    const picture = new Image()
    picture.className = 'album-social'
    picture.hidden = true
    stage.replaceChildren(picture)
  }

  // Share sheets only open from a tap, so the file has to exist beforehand.
  async function prepare(delay = 0) {
    const turn = ++render
    offer(null)
    await new Promise((resolve) => setTimeout(resolve, delay))
    if (turn !== render) return
    try {
      const { blob, created, caption, year, location, question } = current.photo
      const fonts = Array.from(document.fonts, (face) => face.status).join()
      const inputs = [blob, new Date(created).toDateString(), caption, year, location, question, format, fonts]
      if (prepared && inputs.every((value, i) => value === prepared.inputs[i])) {
        // Clipboard callbacks use File identity to recognize the current offer.
        const { made } = prepared
        return offer(new File([made], made.name, { type: made.type }))
      }
      prepared = null
      const made = await finish(current.photo, format)
      if (turn !== render) return
      offer(made)
      prepared = { entry: current, inputs, made }
    } catch {
      if (turn === render) say('This image couldn’t be made. Go back to the album and open the photo again.')
    }
  }

  function offer(made) {
    const save = part('save')
    const share = control('share')
    file = made
    share.disabled = !made
    control('copyImage').disabled = !made
    save.setAttribute('aria-disabled', String(!made))
    // A download that has just started may still be reading the previous file.
    if (fileUrl) setTimeout(URL.revokeObjectURL.bind(URL), 60000, fileUrl)
    fileUrl = ''
    if (!made) return save.removeAttribute('href')
    fileUrl = URL.createObjectURL(made)
    save.href = fileUrl
    save.download = made.name
    share.hidden = !navigator.canShare?.({ files: [made] })
    const social = part('stage').querySelector('.album-social')
    if (!social) return
    social.src = fileUrl
    social.alt = [current.photo.caption, current.photo.location, current.photo.question]
      .filter(Boolean)
      .join(' · ')
    social.hidden = false
  }

  function edited() {
    say('')
    const print = part('stage').querySelector('.print')
    if (print) letter(print, current.photo)
    if (current.storage !== 'removed') store(current)
    prepare(180)
  }

  function checkYear(typing = false) {
    const value = Number(year.value)
    const right =
      !year.value ||
      (typing && year.value.length < 4) ||
      (/^\d{4}$/.test(year.value) && value >= 1890 && value <= 2100)
    year.ariaInvalid = String(!right)
    part('help').hidden = right
    return right
  }

  let dismiss
  function say(text, temporary = false) {
    const status = part('status')
    clearTimeout(dismiss)
    status.textContent = text
    status.classList.toggle('temporary', temporary)
    if (temporary) dismiss = setTimeout(() => (status.textContent = ''), 5000)
  }

  function confirming(on) {
    for (const field of [caption, year, control('keep'), control('remove')])
      field.disabled = !!current.removing
    control('ask').hidden = on
    part('confirm').hidden = !on
  }

  const actions = {
    close: () => dialog.close(),
    back: () => showPages(current),
    async share() {
      say('')
      try {
        await navigator.share({ files: [file] })
      } catch (error) {
        if (error.name !== 'AbortError') say('Sharing didn’t work here. Save the image instead.')
      }
    },
    visit() {
      const { view } = current.photo
      dialog.close()
      visit(view)
    },
    async copyImage() {
      const selected = file
      if (!selected) return
      const unavailable = 'Image copying is unavailable here. Use Save image instead.'
      if (
        !navigator.clipboard?.write ||
        !window.ClipboardItem ||
        ClipboardItem.supports?.('image/png') === false
      )
        return say(unavailable)
      try {
        // Safari needs write() in the tap handler, before PNG encoding finishes.
        const item = new ClipboardItem({ 'image/png': pngOf(fileUrl) })
        await navigator.clipboard.write([item])
        if (selected === file) say('Image copied.', true)
      } catch {
        if (selected === file) say('Couldn’t copy the image. Use Save image instead.')
      }
    },
    async copy() {
      const entry = current
      const copied = await copy(entry.photo.view)
      if (entry === current) say(copied ? 'Link copied.' : 'The link couldn’t be copied here.', copied)
    },
    ask() {
      confirming(true)
      control('keep').focus()
    },
    keep() {
      confirming(false)
      control('ask').focus()
    },
    async remove() {
      const entry = current
      entry.removing = true
      confirming(true)
      try {
        await entry.writing
        if (!entry.fresh && entry.storage !== 'removed') await film.remove(entry.photo.id)
      } catch {
        entry.removing = false
        if (entry.listing) entry.listing.tile.disabled = false
        const message = 'This photo couldn’t be removed. Try again.'
        if (entry === current) {
          confirming(true)
          say(message)
        } else if (dialog.open && !current) {
          part('warning').hidden = false
          part('warning').textContent = message
        }
        return
      }
      entry.storage = 'removed'
      discard(entry)
      if (entry === current) showPages(entry)
    },
  }

  dialog.addEventListener('click', (event) => {
    actions[event.target.closest('[data-do]')?.dataset.do]?.()
  })
  dialog.addEventListener('keydown', (event) => {
    if (!dialog.open) return
    event.stopPropagation()
    if (event.key === 'Enter' && event.target.matches('.album-fields input')) event.target.blur()
  })
  caption.oninput = () => {
    current.photo.caption = caption.value.trim()
    edited()
  }
  year.oninput = () => {
    const next = checkYear(true) && year.value.length === 4 ? Number(year.value) : null
    if (next === current.photo.year) return
    current.photo.year = next
    edited()
  }
  year.onchange = () => checkYear()
  for (const choice of dialog.querySelectorAll('[name="album-format"]'))
    choice.onchange = () => {
      format = choice.value
      say('')
      pose()
      prepare()
    }
  dialog.addEventListener('close', () => {
    if (!dialog.open) leave()
  })
  paper().then(
    (url) => {
      for (const root of [dialog, tray]) root.style.setProperty('--paper', `url(${url})`)
    },
    () => {},
  )
  const ready = loadCover()

  return {
    take,
    open() {
      flying?.land(true)
      start()
    },
  }
}
