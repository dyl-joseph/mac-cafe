import * as T from 'three'
import { turn } from './turn.js'

const band = 1 << 19

// Copies about half a million pixels at a time, because sending a 4K image in one
// call holds up the next frame.
async function upload(renderer, view, pixels, current, uploaded) {
  const { width, height } = pixels
  const { source, generateMipmaps, mipmaps } = view
  source.data = pixels
  source.dataReady = false
  try {
    // Three r180 reserves the full chain with generateMipmaps enabled. Supplying
    // level zero keeps it from building that chain before the bands arrive.
    if (generateMipmaps) view.mipmaps = [pixels]
    renderer.initTexture(view)
  } finally {
    view.mipmaps = mipmaps
    view.generateMipmaps = generateMipmaps
    source.data = null
    source.dataReady = true
  }
  // Three can give views with different repeats the same GPU texture.
  const { __webglTexture: texture } = renderer.properties.get(view)
  if (uploaded.has(texture)) return
  uploaded.add(texture)
  const gl = renderer.getContext()
  const target = gl.TEXTURE_2D
  const format = new T.WebGLUtils(gl, renderer.extensions).convert(view.format)
  const rows = Math.max(1, Math.floor(band / width))
  for (let y = 0; y < height && current(); y += rows) {
    const count = Math.min(rows, height - y)
    renderer.state.bindTexture(target, texture)
    gl.pixelStorei(gl.UNPACK_ROW_LENGTH, width)
    gl.pixelStorei(gl.UNPACK_SKIP_ROWS, y)
    gl.texSubImage2D(target, 0, 0, y, width, count, format, gl.UNSIGNED_BYTE, pixels)
    gl.pixelStorei(gl.UNPACK_ROW_LENGTH, 0)
    gl.pixelStorei(gl.UNPACK_SKIP_ROWS, 0)
    if (generateMipmaps && y + count === height) gl.generateMipmap(target)
    renderer.state.unbindTexture()
    await turn()
  }
}

// An image decoded off the main thread. All of its views upload together so the
// decoded pixels can be freed. After a graphics reset it loads again.
export function sceneImage(open) {
  const base = new T.Texture()
  const { source } = base
  const views = []
  let file,
    loading,
    resets = 0

  async function load(renderer) {
    const started = resets
    const current = () => resets === started
    file ??= await open()
    // ImageBitmap ignores the texture's own flipY, so orient the pixels here.
    const [{ flipY }] = views
    if (views.some((view) => view.flipY !== flipY)) throw Error('Mixed orientations of one image')
    const pixels = await createImageBitmap(file, {
      imageOrientation: flipY ? 'flipY' : 'none',
      premultiplyAlpha: 'none',
      colorSpaceConversion: 'none',
    })
    try {
      await turn()
      if (!current()) return
      source.needsUpdate = true
      const uploaded = new Set()
      for (const view of views) {
        if (!current()) break
        await upload(renderer, view, pixels, current, uploaded)
      }
    } finally {
      pixels.close()
    }
  }

  return {
    source,
    view() {
      const view = base.clone()
      views.push(view)
      return view
    },
    load(renderer) {
      if (!loading) {
        const image = load(renderer)
        loading = image
        image.catch(() => {
          if (loading === image) loading = null
        })
      }
      return loading
    },
    reset() {
      resets++
      loading = null
    },
  }
}
