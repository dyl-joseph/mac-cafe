import './font.css'

export function font(size, style = 'normal') {
  const bold = Number(style) >= 600 || String(style).includes('bold')
  return `${style} ${size}px "${bold ? 'Rethink Sans' : 'Instrument Sans'}", sans-serif`
}

export function loadFonts(italic) {
  const styles = italic ? ['normal', 'bold', 'italic', 'italic bold'] : ['normal', 'bold']
  return Promise.all(styles.map((style) => document.fonts.load(font(16, style))))
}
