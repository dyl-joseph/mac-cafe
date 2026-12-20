const presets = {
  saver: { name: 'Power saver', still: 1920000, moving: 900000, rate: 24 },
  balanced: { name: 'Balanced', still: 4480000, moving: 1860000, rate: 30 },
  fine: { name: 'High detail', still: 8400000, moving: 3960000, rate: 30 },
}

export function quality(software, full, test, onChange) {
  const compact = matchMedia('(pointer: coarse)').matches || navigator.deviceMemory <= 4
  const select = document.getElementById('quality')
  const key = 'mac-cafe-quality'
  for (const [id, preset] of Object.entries(presets)) select.add(new Option(preset.name, id))
  select.value = full ? 'fine' : software || compact ? 'saver' : 'balanced'
  if (!test && !full) {
    try {
      const saved = localStorage.getItem(key)
      if (Object.hasOwn(presets, saved)) select.value = saved
    } catch {}
  }
  select.disabled = false
  select.addEventListener('change', () => {
    select.blur()
    try {
      if (!test && !full) localStorage.setItem(key, select.value)
    } catch {}
    onChange()
  })

  return (width, height) => {
    const area = width * height
    function pixels(scale) {
      return {
        width: Math.max(1, Math.floor(width * scale)),
        height: Math.max(1, Math.floor(height * scale)),
      }
    }
    const dimensions = (size) => size.width + ' × ' + size.height
    let settings
    for (const option of select.options) {
      const { name, still, moving, rate } = presets[option.value]
      const saver = option.value === 'saver'
      const fine = option.value === 'fine'
      const maxDpr = fine ? 3 : 2
      const density = Math.min(maxDpr, Math.max(fine && !full ? 1.5 : 1.15, devicePixelRatio))
      const maxStill = compact && !fine ? still * 0.65 : still
      const maxMove = software ? 390000 : compact && !fine ? moving * 0.66 : moving
      const dpr = Math.min(density, Math.sqrt(maxStill / area))
      const rest = pixels(dpr)
      const walk = pixels(Math.min(dpr, Math.sqrt(maxMove / area)))
      option.text = name + '  ·  ' + dimensions(rest)
      if (option.selected) {
        select.parentElement.title = option.text + ' at rest, ' + dimensions(walk) + ' moving'
        settings = { rest, walk, saver, fine, interval: 1000 / (software ? 24 : rate) }
      }
    }
    return settings
  }
}
