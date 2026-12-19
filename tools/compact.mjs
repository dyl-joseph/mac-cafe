import { execFileSync } from 'node:child_process'
import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { compactPath, widths } from '../src/textureSizes.js'

for (const [name, width] of Object.entries(widths)) {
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
