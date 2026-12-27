import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createInterface } from 'node:readline'
import { build, createServer, preview } from 'vite'
import { archive, classes } from '../src/yearbookPages.js'

const task = process.argv[2] ?? 'all'
if (!['all', 'doctor', 'paths', 'ui', 'visits', 'hdr', 'bombadil', 'shelf', 'entry'].includes(task))
  throw Error('Expected all, doctor, paths, ui, visits, hdr, bombadil, shelf or entry')
const parent = process.env.SHOTS || 'research/verify'
mkdirSync(parent, { recursive: true })
const shots = mkdtempSync(join(parent, 'run-'))
console.log('Evidence', shots)
const env = { ...process.env, OFFLINE: '', LIVE_UNT: '', SHOTS: shots }

async function run(command, ...args) {
  const child = spawn(command, args, { stdio: 'inherit', env })
  const [code, signal] = await once(child, 'exit')
  if (code !== 0) throw Error(`${command} ${args[0]} failed (${signal ?? code})`)
}
async function checkTrace(file, surface) {
  const trace = spawn('bombadil', ['trace', file, '--json'], {
    stdio: ['ignore', 'pipe', 'inherit'],
  })
  const done = once(trace, 'exit')
  const actions = {}
  let readPage = false
  for await (const line of createInterface({ input: trace.stdout })) {
    const { metadata, error } = JSON.parse(line)
    if (error?.kind === 'time_limit') continue
    if (error || metadata.violations.length) throw Error(JSON.stringify(error ?? metadata.violations))
    const { action, snapshots } = metadata
    const state = snapshots.find((s) => s.name === surface)?.value
    if (!state?.ready) continue
    if (state.book) {
      const year = Number(state.hash.slice(6, 10))
      const entry = classes.find((item) => item.year === year)
      if (
        !entry ||
        !state.source.endsWith(`/ark:/67531/${entry.book.id}/m1/${state.scan}/`) ||
        state.count !== entry.book.pages
      )
        throw Error(`Wrong edition for ${state.hash} at ${state.source}`)
      if (state.readable) readPage = true
    }
    if (!action) continue
    const name = typeof action === 'string' ? action : Object.keys(action)[0]
    actions[name] = (actions[name] ?? 0) + 1
  }
  if ((await done)[0] !== 0 || !(actions.PressKey || actions.Click || actions.MouseDrag))
    throw Error(`Bombadil did not exercise the ${surface}`)
  if (surface === 'reader' && !readPage) throw Error('Bombadil did not open a readable yearbook')
  console.log(`Bombadil actions in the ${surface}`, actions)
}

const node = (name, ...args) => run(process.execPath, `tools/${name}.mjs`, ...args)
const local = { host: '127.0.0.1', port: 0, open: false }
if (task === 'all') {
  await node('test')
  await node('geometry')
  await node('browser.test')
  await node('touch-turn.test')
  await node('album-storage')
}

if (task === 'all' || task === 'paths') {
  const source = await createServer({
    server: { watch: null, open: false },
    logLevel: 'error',
  })
  try {
    source.httpServer.listen(0, 'localhost')
    await once(source.httpServer, 'listening')
    env.MAC_CAFE_PORT = String(source.httpServer.address().port)
    console.log('Source routes on port', env.MAC_CAFE_PORT)
    await node('path')
    await node('routes')
  } finally {
    await source.close()
    delete env.MAC_CAFE_PORT
  }
}

async function explore(shelf) {
  const trace = join(shots, shelf ? 'shelf.bin' : 'play.bin')
  const options = process.env.BOMBADIL_REPLAY
    ? ['--reproduce', process.env.BOMBADIL_REPLAY]
    : ['--exit-on-violation', '--time-limit', process.env.BOMBADIL_TIME || (shelf ? '30s' : '60s')]
  await run(
    'bombadil',
    'browser',
    'test',
    '--headless',
    ...options,
    '--output-path',
    trace,
    env.URL + (shelf ? 'yearbooks' : '?quality=fine'),
    shelf ? 'tools/shelf.ts' : 'tools/bombadil.ts',
  )
  await checkTrace(trace, shelf ? 'reader' : 'room')
}

const localScans = {
  name: 'local-yearbook-scans',
  transform(code, id) {
    if (id.endsWith('/yearbookPages.js')) return code.replace(archive, '/covers/2025.jpg?fixture=')
  },
}

async function checkBuild(kind = 'game') {
  // The source route server leaves Vite in development mode, which loads remote debug analytics.
  process.env.NODE_ENV = 'production'
  const shelf = kind === 'shelf'
  const packed = kind === 'entry'
  const outDir = mkdtempSync(join(tmpdir(), 'mac-cafe-'))
  let server
  try {
    const plugins = shelf ? [localScans] : []
    await build({
      mode: packed ? 'vercel' : 'production',
      build: { outDir, copyPublicDir: true },
      plugins,
      logLevel: 'error',
    })
    const headers = shelf ? { 'Content-Security-Policy': "img-src 'self'; connect-src 'self'" } : {}
    server = await preview({ build: { outDir }, preview: { ...local, headers } })
    env.URL = server.resolvedUrls.local[0]
    console.log('Private build', env.URL)
    if (shelf) return await explore(true)
    if (packed) return await node('entry', 'vercel')
    if (task === 'all') await node('startup-quality')
    await node('ui', task === 'ui' || task === 'all' ? 'play' : 'doctor')
    if (task === 'all') {
      for (const name of ['arrival', 'jump', 'check', 'visits', 'display', 'power', 'entry', 'scene-retry', 'hall', 'closed']) await node(name)
    }
    if (task === 'hdr' || task === 'visits') await node(task)
    if (task === 'all') await node('software-stream')
    if (task === 'all' || task === 'bombadil') await explore(false)
  } finally {
    await server?.close()
    rmSync(outDir, { recursive: true, force: true })
  }
}
if (task === 'entry' || task === 'all') await checkBuild('entry')
if (!['paths', 'shelf', 'entry'].includes(task)) await checkBuild()
if (task === 'shelf' || (['all', 'bombadil'].includes(task) && !process.env.BOMBADIL_REPLAY))
  await checkBuild('shelf')
