import scans from './scans.json' with { type: 'json' }
import { editions } from './editions.js'

// UNT has no edition for these two classes. Each appears as juniors in the book a year earlier.
const JUNIORS = [
  { year: 2021, from: 2020, scan: 12 },
  { year: 2026, from: 2025, scan: 11 },
]
// Page 154 of the 2000 book was not scanned, so scan 156 is a right-hand page without a partner.
const GAPS = { 2000: 156 }

const asset = (path) => globalThis.macAssets?.[path] ?? path

export const library = editions.map((book) => ({
  ...book,
  ...scans[book.year],
  cover: asset(`/covers/${book.year}.jpg`),
  thumbnail: asset(`/covers/shelf/${book.year}.webp`),
}))
export const bookOf = (year) => library.find((book) => book.year === year)
export const classes = [
  ...library.map((book) => ({ year: book.year, book, scan: 1 })),
  ...JUNIORS.map(({ year, from, scan }) => ({ year, book: bookOf(from), scan, junior: true })),
].sort((a, b) => b.year - a.year)

export function spreadsOf(book) {
  const spreads = [[null, 1]]
  let run = []
  const pair = () => {
    if (run.length % 2 && run[0] > 2) run.unshift(null)
    for (let i = 0; i < run.length; i += 2) spreads.push([run[i], run[i + 1] ?? null])
    run = []
  }
  for (let scan = 2; scan < book.pages; scan++) {
    const joined = book.joined.includes(scan)
    if (joined || scan === GAPS[book.year]) pair()
    if (joined) spreads.push([scan])
    else run.push(scan)
  }
  pair()
  return [...spreads, [book.pages, null]]
}

export const archive = 'https://digital.library.unt.edu'
export const recordOf = (book) => `${archive}/ark:/67531/${book.id}/`
export const scanPage = (book, scan) => `${recordOf(book)}m1/${scan}/`
export const scanImage = (book, scan, size) =>
  `${archive}/iiif/ark:/67531/${book.id}/m1/${scan}/full/${size}/0/default.jpg`
export const previewOf = (book, scan) => scanPage(book, scan) + 'med_res/'
