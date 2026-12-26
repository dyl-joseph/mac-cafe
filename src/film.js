let database,
  needsBytes = false

function connect() {
  database ??= new Promise((resolve, reject) => {
    const request = indexedDB.open('mac-cafe-album', 1)
    request.onupgradeneeded = () => {
      const photos = request.result.createObjectStore('photos', { keyPath: 'id' })
      photos.createIndex('created', 'created')
    }
    request.onsuccess = () => {
      const db = request.result
      db.onclose = () => (database = null)
      db.onversionchange = () => {
        db.close()
        database = null
      }
      resolve(db)
    }
    request.onerror = () => reject(request.error)
  }).catch((error) => {
    database = null
    throw error
  })
  return database
}

async function run(mode, act, again = true) {
  const db = await connect()
  try {
    return await new Promise((resolve, reject) => {
      const work = db.transaction('photos', mode)
      const request = act(work.objectStore('photos'))
      // A quota failure can arrive after the request itself has succeeded.
      work.oncomplete = () => resolve(request.result)
      work.onabort = () => reject(work.error || request.error)
    })
  } catch (error) {
    // Safari can drop the connection while the page is in the background.
    if (!again || !['InvalidStateError', 'UnknownError'].includes(error?.name)) throw error
    db.close()
    database = null
    return run(mode, act, false)
  }
}

async function put(photo) {
  if (!needsBytes) {
    try {
      return await run('readwrite', (photos) => photos.put(photo))
    } catch (error) {
      // Temporary WebKit profiles can store bytes but reject Blob values.
      if (!['UnknownError', 'DataCloneError'].includes(error.name)) throw error
    }
  }
  const { blob, ...fields } = photo
  const bytes = await blob.arrayBuffer()
  await run('readwrite', (photos) => photos.put({ ...fields, bytes }))
  needsBytes = true
}

function decode({ bytes, ...photo }) {
  if (bytes) photo.blob = new Blob([bytes], { type: 'image/jpeg' })
  return photo
}

// Older builds open version 1 explicitly. Their photo IDs start with the creation time.
function legacyCover(photos, keep) {
  const keys = photos.getAllKeys()
  keys.onsuccess = () => {
    const ids = keys.result
    if (!ids.length) return
    if (ids.every((id) => /^[a-z0-9]{8}-[a-z0-9]{0,8}$/.test(id))) {
      const prefix = ids.at(-1).slice(0, 8)
      const latest = photos.get(ids.find((id) => id.startsWith(prefix)))
      latest.onsuccess = () => {
        if (latest.result.created === parseInt(prefix, 36)) keep(latest.result)
        else scan()
      }
    } else scan()
  }

  function scan() {
    const cursor = photos.openCursor()
    cursor.onsuccess = () => {
      if (!cursor.result) return
      keep(cursor.result.value)
      cursor.result.continue()
    }
  }
}

async function cover() {
  let newest
  const count = await run('readonly', (photos) => {
    newest = undefined
    if (photos.indexNames.contains('created')) {
      const latest = photos.index('created').openCursor(null, 'prevunique')
      latest.onsuccess = () => (newest = latest.result?.value)
    } else {
      legacyCover(photos, (photo) => {
        if (!newest || photo.created > newest.created) newest = photo
      })
    }
    return photos.count()
  })
  return { count, photo: newest && decode(newest) }
}

async function all() {
  const records = await run('readonly', (photos) => photos.getAll())
  return records.map(decode)
}

export const film = {
  cover,
  all,
  put,
  remove: (id) => run('readwrite', (photos) => photos.delete(id)),
}
