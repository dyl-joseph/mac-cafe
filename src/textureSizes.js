export const widths = {
  'columns.webp': 768,
  'post-base.webp': 640,
  'timber.webp': 1536,
  'carpet.jpg': 1536,
  'floor.jpg': 1536,
  'floor-n.jpg': 1024,
  'floor-r.jpg': 1024,
  'oak.jpg': 1024,
  'varnish.jpg': 1024,
  'weave.jpg': 512,
  'seal.png': 1280,
  'outside/canopy.webp': 1024,
  'outside/dorm.webp': 1024,
  'outside/grove.jpg': 1536,
  'outside/hedge.webp': 1024,
  'outside/jacaranda.webp': 1024,
  'outside/lawn.jpg': 1024,
}

export function compactPath(name) {
  return widths[name] ? 'compact/' + name.replace(/\.\w+$/, '.webp') : name
}
