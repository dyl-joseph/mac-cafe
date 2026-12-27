import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs'
import { availableParallelism, tmpdir, totalmem } from 'node:os'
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

const requested = Number(process.env.VERIFY_JOBS ?? 3)
if (!Number.isInteger(requested) || requested < 1) throw Error('VERIFY_JOBS must be a positive integer')
// Leave headroom for Chromium's renderer and GPU processes on smaller machines.
const gib = 2 ** 30
const memoryJobs = Math.min(totalmem() / (8 * gib), process.availableMemory() / (4 * gib))
const jobs = Math.max(1, Math.floor(Math.min(requested, 3, availableParallelism() / 4, memoryJobs)))
const active = new Set()
let failure

function stop(error) {
  if (failure) return
  failure = error
  for (const child of active) {
    // Playwright handles SIGINT by closing its browser. Include the Bombadil CLI's native child too.
    const signal = (name) => {
      try {
        if (process.platform === 'win32') child.kill(name)
        else process.kill(-child.pid, name)
      } catch (error) {
        if (error.code !== 'ESRCH') throw error
      }
    }
    signal('SIGINT')
    const timer = setTimeout(() => signal('SIGKILL'), 3000)
    child.once('close', () => clearTimeout(timer))
  }
}
for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => stop(Error(signal)))

async function run(name, env, command, args, read) {
  if (failure) throw failure
  const start = performance.now()
  const output = []
  const child = spawn(command, args, {
    env,
    detached: process.platform !== 'win32',
    stdio: ['ignore', 'pipe', 'pipe'],
  })
  if (child.pid) active.add(child)
  child.once('close', () => active.delete(child))
  if (!read) child.stdout.on('data', (data) => output.push(data))
  child.stderr.on('data', (data) => output.push(data))
  const done = once(child, 'close')
  try {
    const [[code, signal], summary] = await Promise.all([done, read?.(child.stdout)])
    if (code !== 0) throw Error(signal ?? String(code))
    if (summary) output.push(Buffer.from(summary))
  } catch (error) {
    stop(Error(`${name} failed (${error.message})`))
    await done.catch(() => {})
  } finally {
    const seconds = ((performance.now() - start) / 1000).toFixed(1)
    console.log(`\n[${name}] ${seconds}s\n` + Buffer.concat(output).toString().trimEnd())
  }
  if (failure) throw failure
}

async function parallel(stages) {
  async function worker() {
    while (stages.length && !failure) {
      const stage = stages.shift()
      await stage().catch(stop)
    }
  }
  // Drain cancelled children before closing the servers they use.
  await Promise.all(Array.from({ length: jobs }, worker))
  if (failure) throw failure
}

async function checkTrace(input, surface) {
  const actions = {}
  let readPage = false
  for await (const line of createInterface({ input })) {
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
  if (!(actions.PressKey || actions.Click || actions.MouseDrag))
    throw Error(`Bombadil did not exercise the ${surface}`)
  if (surface === 'reader' && !readPage) throw Error('Bombadil did not open a readable yearbook')
  return `Bombadil actions in the ${surface} ${JSON.stringify(actions)}`
}

const node = (name, options = env, ...args) =>
  run([name, ...args].join(' '), options, process.execPath, [`tools/${name}.mjs`, ...args])
const local = { host: '127.0.0.1', port: 0, open: false }
if (task === 'all') {
  console.log('Verification jobs', jobs)
  await parallel(['test', 'geometry', 'album-storage', 'touch-turn.test'].map((name) => () => node(name)))
}

if (task === 'all' || task === 'paths') {
  const source = await createServer({
    server: { watch: null, open: false },
    logLevel: 'error',
  })
  try {
    source.httpServer.listen(0, 'localhost')
    await once(source.httpServer, 'listening')
    const port = String(source.httpServer.address().port)
    console.log('Source routes on port', port)
    const routes = { ...env, MAC_CAFE_PORT: port }
    const stages = [() => node('path', routes), () => node('routes', routes)]
    if (task === 'all')
      stages.push(
        () => node('browser.test'),
        () => node('jump'),
      )
    await parallel(stages)
  } finally {
    await source.close()
  }
}

async function explore(env, shelf) {
  const name = shelf ? 'shelf' : 'play'
  const trace = join(shots, name + '.bin')
  const options = process.env.BOMBADIL_REPLAY
    ? ['--reproduce', process.env.BOMBADIL_REPLAY]
    : ['--exit-on-violation', '--time-limit', process.env.BOMBADIL_TIME || (shelf ? '30s' : '60s')]
  await run('bombadil ' + name, env, 'bombadil', [
    'browser',
    'test',
    '--headless',
    ...options,
    '--output-path',
    trace,
    env.URL + (shelf ? 'yearbooks' : '?quality=fine'),
    shelf ? 'tools/shelf.ts' : 'tools/bombadil.ts',
  ])
  await run('trace ' + name, env, 'bombadil', ['trace', trace, '--json'], (input) =>
    checkTrace(input, shelf ? 'reader' : 'room'),
  )
}

const localScans = {
  name: 'local-yearbook-scans',
  transform(code, id) {
    if (id.endsWith('/yearbookPages.js')) return code.replace(archive, '/covers/2025.jpg?fixture=')
  },
}

async function checkBuild(kind, check) {
  const shelf = kind === 'shelf'
  const packed = kind === 'entry'
  const start = performance.now()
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
    const url = server.resolvedUrls.local[0]
    console.log(`[build ${kind}] ${((performance.now() - start) / 1000).toFixed(1)}s`, url)
    return await check({ ...env, URL: url })
  } finally {
    await server?.close()
    rmSync(outDir, { recursive: true, force: true })
  }
}

async function checkGame(game) {
  if (task === 'all') await node('startup-quality', game)
  await node('ui', game, task === 'ui' || task === 'all' ? 'play' : 'doctor')
  if (task === 'hdr' || task === 'visits') return node(task, game)
  if (task !== 'all' && task !== 'bombadil') return

  const play = () => explore(game, false)
  const stages = []
  if (task === 'all') {
    // Keep startup, short deadlines, 4K resizing, frame pacing and software rendering uncontended.
    for (const name of ['arrival', 'display', 'power', 'entry', 'software-stream']) await node(name, game)
    for (const name of ['hall', 'visits', 'scene-retry', 'check', 'closed'])
      stages.push(() => node(name, { ...game, SHOTS: join(shots, name) }))
  }
  if (process.env.BOMBADIL_REPLAY) return parallel([play, ...stages])
  return checkBuild('shelf', (shelf) => parallel([play, () => explore(shelf, true), ...stages]))
}

// Finish the source server before switching Vite out of development mode (remote debug analytics).
process.env.NODE_ENV = 'production'
if (task === 'entry' || task === 'all') await checkBuild('entry', (entry) => node('entry', entry, 'vercel'))
if (!['paths', 'shelf', 'entry'].includes(task)) await checkBuild('game', checkGame)
if (task === 'shelf') await checkBuild('shelf', (shelf) => explore(shelf, true))
