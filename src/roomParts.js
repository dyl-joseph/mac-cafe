// Reads byte ranges of the room, downloading only the parts that cover them.
export function roomParts({ size, parts }) {
  const room = new Uint8Array(size)
  const downloads = new Map()

  async function download({ url, integrity, offset }) {
    const signal = offset === 0 ? AbortSignal.timeout?.(15000) : undefined
    // Browsers can cache a response before its integrity check fails.
    const response = await fetch(url, { integrity, signal }).catch(() =>
      fetch(url, { integrity, cache: 'reload' }),
    )
    if (!response.ok) throw Error('Unable to load the room')
    await response.body.pipeThrough(new DecompressionStream('gzip')).pipeTo(
      new WritableStream({
        write(bytes) {
          room.set(bytes, offset)
          offset += bytes.length
        },
      }),
    )
  }

  return async (start, end) => {
    const needed = parts.filter((part, i) => part.offset < end && (parts[i + 1]?.offset ?? size) > start)
    await Promise.all(
      needed.map((part) => {
        if (!downloads.has(part)) {
          const loading = download(part)
          downloads.set(part, loading)
          loading.catch(() => downloads.delete(part))
        }
        return downloads.get(part)
      }),
    )
    return room.subarray(start, end)
  }
}
