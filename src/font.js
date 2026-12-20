import './font.css'

export function font(size, style = 'normal') {
  return `${style} ${size}px "Instrument Sans", sans-serif`
}

export function loadFonts(italic) {
  const faces = [document.fonts.load(font(16))]
  if (italic) faces.push(document.fonts.load(font(16, 'italic')))
  return Promise.all(faces)
}
