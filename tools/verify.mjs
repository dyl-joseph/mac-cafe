import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createInterface } from 'node:readline'
import { build, createServer, preview } from 'vite'

const task = process.argv[2] ?? 'all'
if (!['all', 'doctor', 'paths', 'ui', 'visits', 'hdr', 'bombadil'].includes(task))
  throw Error('Expected all, doctor, paths, ui, visits, hdr or bombadil')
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
async function checkTrace(file) {
  const trace = spawn('bombadil', ['trace', file, '--json'], {
    stdio: ['ignore', 'pipe', 'inherit'],
  })
  const done = once(trace, 'exit')
  const actions = {}
  for await (const line of createInterface({ input: trace.stdout })) {
    const { metadata, error } = JSON.parse(line)
    if (error?.kind === 'time_limit') continue
    if (error || metadata.violations.length) throw Error(JSON.stringify(error ?? metadata.violations))
    const { action, snapshots } = metadata
    if (!action || !snapshots.some((s) => s.name === 'room' && s.value.ready)) continue
    const name = typeof action === 'string' ? action : Object.keys(action)[0]
    actions[name] = (actions[name] ?? 0) + 1
  }
  if ((await done)[0] !== 0 || !(actions.PressKey || actions.Click || actions.MouseDrag))
    throw Error('Bombadil did not exercise the playable room')
  console.log('Bombadil actions in the room', actions)
}

const node = (name, ...args) => run(process.execPath, `tools/${name}.mjs`, ...args)
const local = { host: '127.0.0.1', port: 0, open: false }
if (task === 'all') {
  await node('test')
  await node('geometry')
  await node('browser.test')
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

async function checkBuild() {
  const outDir = mkdtempSync(join(tmpdir(), 'mac-cafe-'))
  let server
  try {
    await build({ build: { outDir }, logLevel: 'error' })
    server = await preview({ build: { outDir }, preview: local })
    env.URL = server.resolvedUrls.local[0]
    console.log('Private build', env.URL)
    await node('ui', task === 'ui' || task === 'all' ? 'play' : 'doctor')
    if (task === 'all') {
      for (const name of ['jump', 'check', 'visits', 'display', 'power', 'hall']) await node(name)
    }
    if (task === 'hdr' || task === 'visits') await node(task)
    if (task === 'all' || task === 'bombadil') {
      const trace = join(shots, 'play.bin')
      const options = process.env.BOMBADIL_REPLAY
        ? ['--reproduce', process.env.BOMBADIL_REPLAY]
        : ['--exit-on-violation', '--time-limit', process.env.BOMBADIL_TIME || '60s']
      await run(
        'bombadil',
        'browser',
        'test',
        '--headless',
        ...options,
        '--output-path',
        trace,
        env.URL + '?quality=fine',
        'tools/bombadil.ts',
      )
      await checkTrace(trace)
    }
  } finally {
    await server?.close()
    rmSync(outDir, { recursive: true, force: true })
  }
}
if (task !== 'paths') await checkBuild()
