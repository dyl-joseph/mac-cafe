export function shareUrl(fragment) {
  if (!/^https?:$/.test(location.protocol)) return null
  const address = new URL(fragment.startsWith('#book=') ? '/yearbooks' : location.pathname, location.origin)
  address.hash = fragment
  return address.href
}

export async function copy(fragment) {
  const address = shareUrl(fragment)
  if (!address) return false
  try {
    await navigator.clipboard.writeText(address)
    return true
  } catch {
    const field = document.createElement('textarea')
    field.value = address
    field.readOnly = true
    field.style.cssText = 'position:fixed;opacity:0;left:0;top:0;font-size:16px;user-select:text'
    const focus = document.activeElement
    const parent = document.querySelector('dialog[open]') ?? document.body
    parent.append(field)
    field.select()
    try {
      return document.execCommand('copy')
    } catch {
      return false
    } finally {
      field.remove()
      focus?.focus({ preventScroll: true })
    }
  }
}

export function readBook(hash) {
  const match = /^#book=(\d{4})\.(\d{1,4})$/.exec(hash)
  return match && { year: Number(match[1]), scan: Number(match[2]) }
}
