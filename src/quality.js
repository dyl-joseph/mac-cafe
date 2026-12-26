const presets = {
  saver: { name: 'Power saver', pixels: 1920000, rate: 30 },
  balanced: { name: 'Balanced', pixels: 3840 * 2160, rate: 60 },
  fine: { name: 'High detail', pixels: 3840 * 2160, rate: 60 },
}

export function quality(software, full, test, onChange) {
  const compact = matchMedia('(pointer: coarse)').matches || navigator.deviceMemory <= 4
  const select = document.getElementById('quality')
  const key = 'mac-cafe-quality'
  for (const [id, preset] of Object.entries(presets)) select.add(new Option(preset.name, id))
  select.value = 'fine'
  let chosen = test || full || software
  if (!test && !full) {
    try {
      const saved = localStorage.getItem(key)
      if (Object.hasOwn(presets, saved)) choose(saved)
    } catch {}
    const requested = new URLSearchParams(location.search).get('quality')
    if (Object.hasOwn(presets, requested)) choose(requested)
  }
  function choose(id) {
    select.value = id
    chosen = true
  }
  select.disabled = false
  select.addEventListener('change', () => {
    select.blur()
    chosen = true
    try {
      if (!test && !full) localStorage.setItem(key, select.value)
    } catch {}
    onChange()
  })

  function fit(width, height) {
    let settings
    for (const option of select.options) {
      const { name, pixels, rate } = presets[option.value]
      const saver = option.value === 'saver'
      const fine = option.value === 'fine'
      const max = software ? 680000 : compact && !fine ? (saver ? 1280000 : 3200000) : pixels
      const density = Math.max(fine && !full ? 1.5 : 1, devicePixelRatio)
      const scale = Math.min(density, Math.sqrt(max / (width * height)))
      const w = Math.max(1, Math.round(width * scale))
      const h = Math.max(1, Math.round(height * scale))
      option.text = name + '  ·  ' + w + ' × ' + h
      if (option.selected) {
        select.parentElement.title = option.text
        settings = { width: w, height: h, saver, fine, interval: 1000 / (software ? 24 : rate) }
      }
    }
    return settings
  }

  // Moves to the next lighter mode unless the visitor picked one.
  function lighten() {
    if (chosen || !select.selectedIndex) return false
    select.selectedIndex--
    onChange()
    return true
  }
  return { fit, lighten }
}
