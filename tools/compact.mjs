import { execFileSync } from 'node:child_process'
import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { compactPath, widths } from '../src/textureSizes.js'

const requested = new Set(process.argv.slice(2))
for (const name of requested) {
  if (!Object.hasOwn(widths, name))
    throw Error(`Unknown texture "${name}". Use a path from src/textureSizes.js`)
}

for (const [name, width] of Object.entries(widths)) {
  if (requested.size && !requested.has(name)) continue
  const output = 'public/' + compactPath(name)
  mkdirSync(dirname(output), { recursive: true })
  execFileSync('cwebp', [
    '-quiet',
    '-q',
    '92',
    '-m',
    '5',
    '-resize',
    String(width),
    '0',
    'public/' + name,
    '-o',
    output,
  ])
}
