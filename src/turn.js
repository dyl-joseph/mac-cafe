const slice = 4
let started = 0
let line = Promise.resolve()

// Lets the browser draw and handle input once the current slice is used up.
// Callers go one at a time, so work that arrives together still spreads out.
export function turn() {
  line = line.then(next)
  return line
}

async function next() {
  if (performance.now() - started < slice) return
  // Behind the loading picture nothing moves, so there is no frame to protect.
  const moving = !document.hidden && !document.body.classList.contains('loading')
  if (moving) await new Promise((resolve) => requestAnimationFrame(resolve))
  await new Promise((resolve) => setTimeout(resolve))
  started = performance.now()
}
