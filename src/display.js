export function display(gl, redraw) {
  if (!navigator.gpu || !gl.drawingBufferStorage || !gl.getExtension('EXT_color_buffer_float')) return
  const range = matchMedia('(dynamic-range: high)')
  const canvas = gl.canvas
  const screen = document.createElement('canvas')
  screen.setAttribute('aria-hidden', 'true')
  screen.style.pointerEvents = 'none'
  let active,
    opening = false

  function close() {
    if (!active) return
    const { context, device } = active
    active = null
    screen.remove()
    context.unconfigure()
    device.destroy()
    if (!gl.isContextLost()) gl.drawingBufferStorage(gl.RGBA8, canvas.width, canvas.height)
    redraw()
  }
  function resize() {
    if (!active || gl.isContextLost()) return
    screen.width = canvas.width
    screen.height = canvas.height
    gl.drawingBufferStorage(gl.RGBA16F, screen.width, screen.height)
    if (gl.getParameter(gl.RED_BITS) !== 16) close()
  }
  async function update() {
    if (!range.matches) return close()
    if (active || opening) return
    opening = true
    let device
    try {
      const context = screen.getContext('webgpu')
      if (!context?.getConfiguration) return
      const adapter = await navigator.gpu.requestAdapter({ powerPreference: 'low-power' })
      if (!adapter) return
      device = await adapter.requestDevice()
      if (!range.matches || gl.isContextLost()) return
      context.configure({
        device,
        format: 'rgba16float',
        toneMapping: { mode: 'extended' },
        alphaMode: 'opaque',
        usage: GPUTextureUsage.COPY_DST | GPUTextureUsage.RENDER_ATTACHMENT,
      })
      if (context.getConfiguration().toneMapping?.mode !== 'extended') {
        context.unconfigure()
        return
      }
      active = { device, context }
      const failed = () => {
        if (device === active?.device) close()
      }
      device.lost.then(failed)
      device.addEventListener('uncapturederror', failed)
      resize()
      if (active) {
        canvas.after(screen)
        redraw()
      }
    } catch {
      close()
    } finally {
      opening = false
      if (device && device !== active?.device) device.destroy()
    }
  }
  range.addEventListener('change', update)
  canvas.addEventListener('webglcontextrestored', () => (active ? resize() : update()))
  update()
  return {
    resize,
    get extended() {
      return !!active
    },
    present() {
      if (!active) return
      const { device, context } = active
      try {
        device.queue.copyExternalImageToTexture(
          { source: canvas },
          { texture: context.getCurrentTexture() },
          [screen.width, screen.height],
        )
      } catch {
        close()
      }
    },
  }
}
