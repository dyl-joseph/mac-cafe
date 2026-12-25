import assert from 'node:assert/strict'
import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { editions } from '../src/editions.js'

const site = 'https://digital.library.unt.edu/ark:/67531/'
const folder = process.argv[2]
async function manifest({ id, year }) {
  if (folder) return JSON.parse(await readFile(join(folder, year + '.json'), 'utf8'))
  const response = await fetch(site + id + '/manifest/', { signal: AbortSignal.timeout(30000) })
  if (!response.ok) throw new Error(year + ' manifest returned ' + response.status)
  return response.json()
}

const rows = []
for (const book of editions) {
  const { year, pages, id, sections } = book
  const { attribution, sequences } = await manifest(book)
  const scans = sequences[0].canvases
  assert.equal(scans.length, pages, 'Scan count changed for ' + year)
  assert(attribution, 'Missing credit for ' + year)
  for (const [name, at] of sections)
    assert(name.trim() && Number.isInteger(at) && at >= 1 && at <= pages, year + ' ' + name)
  const joined = []
  const printed = scans.map((scan, i) => {
    assert.equal(scan['@id'], site + id + '/m1/' + (i + 1) + '/canvas/')
    if (scan.width > scan.height) joined.push(i + 1)
    return /^\d+$/.test(scan.label) ? Number(scan.label) : null
  })
  rows.push('  "' + year + '": ' + JSON.stringify({ attribution, joined, printed }))
}
const content = '{\n' + rows.join(',\n') + '\n}\n'
await writeFile(new URL('../src/scans.json', import.meta.url), content)
console.log('Indexed scan labels and credits for', rows.length, 'yearbooks')
