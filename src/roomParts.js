export async function loadRoomParts({ size, parts }) {
  const room = new Uint8Array(size)
  await Promise.all(
    parts.map(async ({ url, integrity, offset }) => {
      // Browsers can cache a response before its integrity check fails.
      const response = await fetch(url, { integrity }).catch(() =>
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
    }),
  )
  return room.buffer
}
