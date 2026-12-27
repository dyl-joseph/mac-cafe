const slice = 4
let started = 0
let line = Promise.resolve()

export const sceneVisible = () => !document.hidden && !document.body.classList.contains('loading')

// Lets the browser draw and handle input once the current slice is used up.
// Callers go one at a time, so work that arrives together still spreads out.
export function turn() {
  line = line.then(next)
  return line
}

async function next() {
  if (performance.now() - started < slice) return
  const visible = sceneVisible()
  if (!visible && !document.hidden && typeof globalThis.scheduler?.yield === 'function') {
    await globalThis.scheduler.yield()
  } else {
    if (visible) await new Promise((resolve) => requestAnimationFrame(resolve))
    await new Promise((resolve) => setTimeout(resolve))
  }
  started = performance.now()
}
