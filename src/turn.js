const slice = 4
let started = 0
let line = Promise.resolve()
let swipes

export function protectSwipes(canvas) {
  const gap = 300
  swipes = { jobs: Promise.resolve(), resumeAt: performance.now() + gap }
  function pause(event) {
    if (event.pointerType === 'touch') swipes.resumeAt = performance.now() + gap
  }
  canvas.addEventListener('pointerdown', pause)
  canvas.addEventListener('pointermove', pause)
  return () => {
    canvas.removeEventListener('pointerdown', pause)
    canvas.removeEventListener('pointermove', pause)
    swipes = null
  }
}

export const sceneVisible = () => !document.hidden && !document.body.classList.contains('loading')

export function background(work) {
  if (!swipes || !sceneVisible()) return work()
  const task = swipes.jobs.then(turn).then(work)
  swipes.jobs = task.catch(() => {})
  return task
}

// Lets the browser draw and handle input once the current slice is used up.
// Callers go one at a time, so work that arrives together still spreads out.
export function turn() {
  line = line.then(next)
  return line
}

function swiping() {
  return swipes && performance.now() < swipes.resumeAt && sceneVisible()
}

async function next() {
  if (performance.now() - started < slice && !swiping()) return
  do {
    if (sceneVisible()) await new Promise((resolve) => requestAnimationFrame(resolve))
    await new Promise((resolve) => setTimeout(resolve))
  } while (swiping())
  started = performance.now()
}
