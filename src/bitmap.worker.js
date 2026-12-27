self.addEventListener('messageerror', () => self.postMessage(null))
self.onmessage = async ({ data: [file, options] }) => {
  let pixels
  try {
    pixels = await createImageBitmap(file, options)
    self.postMessage(pixels, [pixels])
  } catch {
    pixels?.close()
    self.postMessage(null)
  }
}
