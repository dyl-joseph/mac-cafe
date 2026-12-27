export function sceneDownloads() {
  const waiting = new Set()
  let preferred = 'same-origin'
  let timer

  function restartTimer() {
    clearTimeout(timer)
    if (waiting.size) timer = setTimeout(waiting.values().next().value, 1500)
  }

  return async function download(url, integrity) {
    const controller = new AbortController()
    async function load(credentials, cache) {
      const response = await fetch(url, { credentials, cache, integrity, signal: controller.signal })
      if (!response.ok) throw Error('Unable to load ' + url, { cause: response })
      return { file: await response.blob(), credentials }
    }

    const initial = preferred
    let resume
    const stalled = new Promise((resolve) => {
      resume = resolve
    })
    waiting.add(resume)
    if (waiting.size === 1) restartTimer()
    try {
      const request = load(initial).catch((error) => {
        const transient = error instanceof TypeError || error.cause?.status === 503
        if (!transient || !waiting.has(resume)) throw error
        return load(initial, 'reload')
      })
      const result = await Promise.race([request, stalled])
      if (result) return result.file

      waiting.delete(resume)
      // Chrome can reuse a stalled HTTP/2 connection across requests with the same credentials mode.
      const other = initial === 'same-origin' ? 'omit' : 'same-origin'
      const winner = await Promise.any([request, load(other, 'reload')])
      if (winner.credentials === other && preferred === initial) {
        preferred = other
        for (const retry of waiting) retry()
        waiting.clear()
      }
      return winner.file
    } finally {
      controller.abort()
      waiting.delete(resume)
      restartTimer()
    }
  }
}

export const sceneFile = globalThis.sceneFile ?? sceneDownloads()
