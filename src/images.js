import * as T from 'three'

// An image decoded off the main thread. Its views are uploaded together so the
// decoded pixels can be freed, and the file is decoded again if graphics reset.
export function sceneImage(open) {
  const base = new T.Texture()
  const views = []
  let file, decoding

  async function decode() {
    file ??= await open()
    // ImageBitmap ignores the texture's own flipY, so orient the pixels here.
    const [{ flipY }] = views
    if (views.some((view) => view.flipY !== flipY)) throw Error('Mixed orientations of one image')
    base.source.data = await createImageBitmap(file, {
      imageOrientation: flipY ? 'flipY' : 'none',
      premultiplyAlpha: 'none',
      colorSpaceConversion: 'none',
    })
    base.source.needsUpdate = true
  }

  return {
    view() {
      const view = base.clone()
      views.push(view)
      return view
    },
    load: () => (decoding ??= decode()),
    upload(renderer) {
      if (!base.source.data) return
      for (const view of views) renderer.initTexture(view)
      base.source.data.close()
      base.source.data = null
      decoding = null
    },
  }
}
