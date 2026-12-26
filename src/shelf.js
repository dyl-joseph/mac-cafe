import { inject } from '@vercel/analytics'
import { copy, readBook } from './links.js'
import { yearbooks } from './yearbookReader.js'

if (import.meta.env.MODE === 'vercel') inject()

let displayedHash
function updateLink(year, scan) {
  const hash = year ? `#book=${year}.${scan}` : ''
  displayedHash = hash
  if (hash === location.hash) return
  if (!location.hash) history.pushState({ fromShelf: true }, '', hash)
  else if (!hash && history.state?.fromShelf) history.back()
  else history.replaceState(history.state, '', hash || location.pathname)
}

const open = yearbooks({ show: (dialog) => dialog.show(), copy, updateLink })
function follow() {
  if (document.documentElement.classList.contains('unavailable')) return
  if (location.hash === displayedHash) return
  const book = readBook(location.hash)
  open(book?.year, book?.scan)
}
addEventListener('hashchange', follow)
follow()
