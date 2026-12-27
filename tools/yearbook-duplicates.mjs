import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { setTimeout as pause } from 'node:timers/promises'
import { parseArgs } from 'node:util'
import { library, scanImage } from '../src/yearbookPages.js'
import { launchBrowser } from './browser.mjs'

const { values, positionals } = parseArgs({
  options: { download: { type: 'boolean' }, year: { type: 'string' } },
  allowPositionals: true,
})

function defaultCache() {
  try {
    const dir = execFileSync('git', ['rev-parse', '--path-format=absolute', '--git-common-dir'], {
      encoding: 'utf8',
      stdio: 'pipe',
    })
    return join(dir.trimEnd(), 'yearbook-scans')
  } catch {
    return 'research/yearbook-scans'
  }
}

const cache = positionals[0] ?? defaultCache()
const books = values.year === undefined ? library : library.filter(({ year }) => String(year) === values.year)
if (!books.length) throw Error(`No yearbook for ${values.year}`)

async function download(url, retry = true) {
  await pause(3100)
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(30000) })
    if (!response.ok) throw Error(`HTTP ${response.status}`)
    return Buffer.from(await response.arrayBuffer())
  } catch (error) {
    if (retry && error.name === 'TimeoutError') return download(url, false)
    throw Error(`Failed to download ${url}`, { cause: error })
  }
}

function lockDownloads() {
  mkdirSync(cache, { recursive: true })
  const lock = join(cache, 'download.lock')
  try {
    writeFileSync(lock, String(process.pid), { flag: 'wx' })
  } catch (error) {
    if (error.code !== 'EEXIST') throw error
    throw Error(`Download locked. Remove ${lock} only if its process has stopped.`)
  }
  process.on('exit', () => rmSync(lock, { force: true }))
  process.once('SIGINT', () => process.exit(130))
  process.once('SIGTERM', () => process.exit(143))
}

async function jpeg(book, scan) {
  const file = scan === 1 ? 'public' + book.cover : join(cache, `${book.year}-${scan}.jpg`)
  const missing = !existsSync(file)
  if (missing && (scan === 1 || !values.download)) throw Error(`Missing ${file}`)
  const bytes = missing ? await download(scanImage(book, scan, 'max')) : readFileSync(file)
  assert(
    bytes.length >= 4 && bytes.readUInt16BE() === 0xffd8 && bytes.readUInt16BE(bytes.length - 2) === 0xffd9,
    `Invalid JPEG: ${file}`,
  )
  if (missing) {
    writeFileSync(file + '.tmp', bytes)
    renameSync(file + '.tmp', file)
  }
  return { file, bytes }
}

async function pixelDistance(sources) {
  const [a, b] = await Promise.all(
    sources.map(async (src) => {
      const image = new Image()
      image.src = src
      await image.decode()
      return image
    }),
  )
  if (a.width !== b.width || a.height !== b.height) return null
  const context = new OffscreenCanvas(a.width, a.height).getContext('2d', { willReadFrequently: true })
  function pixels(image) {
    context.drawImage(image, 0, 0)
    return context.getImageData(0, 0, image.width, image.height).data
  }
  const left = pixels(a)
  const right = pixels(b)
  let distance = 0
  for (let i = 0; i < left.length; i++) distance += Math.abs(left[i] - right[i])
  return distance
}

let browser, page
async function check(book) {
  const seen = new Map()
  const duplicates = []
  for (let scan = 1; scan <= book.pages; scan++) {
    const { file, bytes } = await jpeg(book, scan)
    const candidates = seen.get(bytes.length) ?? []
    for (const candidate of candidates) {
      const original = readFileSync(candidate.file)
      if (!original.equals(bytes)) continue
      browser ??= await launchBrowser()
      page ??= await browser.newPage()
      const sources = [original, bytes].map((data) => 'data:image/jpeg;base64,' + data.toString('base64'))
      if ((await page.evaluate(pixelDistance, sources)) === 0) duplicates.push([candidate.scan, scan])
      break
    }
    candidates.push({ scan, file })
    seen.set(bytes.length, candidates)
  }
  return duplicates
}

if (values.download) lockDownloads()
try {
  for (const book of books) {
    const duplicates = await check(book)
    console.log(book.year, book.pages, 'scans, exact duplicates', JSON.stringify(duplicates))
  }
} finally {
  await browser?.close()
}
