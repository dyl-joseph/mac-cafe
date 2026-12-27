import assert from 'node:assert/strict'

export function deviceProfile() {
  const gl = document.querySelector('canvas').getContext('webgl2')
  const ext = gl.getExtension('WEBGL_debug_renderer_info')
  return {
    software: ext && /swiftshader|llvmpipe|software/i.test(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)),
    compact: matchMedia('(pointer: coarse)').matches || navigator.deviceMemory <= 4,
  }
}

export function changeHash(hash) {
  if (location.hash === hash) return
  return new Promise((resolve) => {
    addEventListener('hashchange', () => requestAnimationFrame(() => requestAnimationFrame(resolve)), {
      once: true,
    })
    location.hash = hash
  })
}

export function assertInViewport(box, width, height, label) {
  assert(box && box.x >= 0 && box.y >= 0 && box.x + box.width <= width && box.y + box.height <= height, label)
}
