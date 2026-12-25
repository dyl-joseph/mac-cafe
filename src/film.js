let database,
  needsBytes = false

function connect() {
  database ??= new Promise((resolve, reject) => {
    const request = indexedDB.open('mac-cafe-album', 1)
    request.onupgradeneeded = () => request.result.createObjectStore('photos', { keyPath: 'id' })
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

async function all() {
  const records = await run('readonly', (photos) => photos.getAll())
  return records.map(({ bytes, ...photo }) => {
    if (bytes) photo.blob = new Blob([bytes], { type: 'image/jpeg' })
    return photo
  })
}

export const film = {
  all,
  put,
  remove: (id) => run('readwrite', (photos) => photos.delete(id)),
}
