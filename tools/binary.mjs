import { closeSync, fstatSync, openSync, readSync } from 'node:fs'

export function withBinary(path, inspect) {
  const fd = openSync(path, 'r')
  function read(buffer, position = null) {
    let offset = 0
    while (offset < buffer.byteLength) {
      const bytes = readSync(
        fd,
        buffer,
        offset,
        buffer.byteLength - offset,
        position === null ? null : position + offset,
      )
      if (!bytes) throw Error('Unexpected end of ' + path)
      offset += bytes
    }
    return buffer
  }
  try {
    return inspect(read, fstatSync(fd).size)
  } finally {
    closeSync(fd)
  }
}
