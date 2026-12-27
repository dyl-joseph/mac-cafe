let database,
  needsBytes = false

function invalidate(opening) {
  if (database === opening) database = null
}

function connect() {
  if (database) return database
  const opening = new Promise((resolve, reject) => {
    const request = indexedDB.open('mac-cafe-album', 1)
    request.onupgradeneeded = () => {
      const photos = request.result.createObjectStore('photos', { keyPath: 'id' })
      photos.createIndex('created', 'created')
    }
    request.onsuccess = () => {
      const db = request.result
      db.onclose = () => invalidate(opening)
      db.onversionchange = () => {
        db.close()
        invalidate(opening)
      }
      resolve(db)
    }
    request.onerror = () => reject(request.error)
  }).catch((error) => {
    invalidate(opening)
    throw error
  })
  database = opening
  return opening
}

async function run(mode, act, again = true) {
  const opening = connect()
  const db = await opening
  try {
    return await new Promise((resolve, reject) => {
      const work = db.transaction('photos', mode)
      const request = act(work.objectStore('photos'), reject)
      // A quota failure can arrive after the request itself has succeeded.
      work.oncomplete = () => resolve(request.result)
      work.onabort = () => reject(work.error || request.error)
    })
  } catch (error) {
    // Safari can drop the connection while the page is in the background.
    if (!again || !['InvalidStateError', 'UnknownError'].includes(error?.name)) throw error
    db.close()
    invalidate(opening)
    return run(mode, act, false)
  }
}

async function put(photo, { updateIfPresent = false } = {}) {
  function save(record) {
    return run('readwrite', (photos, reject) => {
      if (!updateIfPresent) return photos.put(record)
      const key = photos.getKey(record.id)
      key.onsuccess = () => {
        if (key.result === undefined) return
        try {
          photos.put(record)
        } catch (error) {
          reject(error)
        }
      }
      return key
    })
  }

  if (!needsBytes) {
    try {
      return await save(photo)
    } catch (error) {
      // Temporary WebKit profiles can store bytes but reject Blob values.
      if (!['UnknownError', 'DataCloneError'].includes(error.name)) throw error
    }
  }
  const { blob, ...fields } = photo
  const bytes = await blob.arrayBuffer()
  const id = await save({ ...fields, bytes })
  needsBytes = true
  return id
}

function decode({ bytes, ...photo }) {
  if (bytes) photo.blob = new Blob([bytes], { type: 'image/jpeg' })
  return photo
}

// Older builds open version 1 explicitly. Their photo IDs start with the creation time.
const appId = (id) => typeof id === 'string' && /^[a-z0-9]{8}-[a-z0-9]{0,8}$/.test(id)

function legacyCover(photos, keep) {
  const keys = photos.getAllKeys()
  keys.onsuccess = () => {
    const ids = keys.result
    if (!ids.length) return
    if (ids.every(appId)) {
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

// Refresh the cover and loaded prints in the same snapshot as the ordered keys.
function list(loaded) {
  return run('readonly', (photos) => {
    const result = []
    const indexed = photos.indexNames.contains('created')
    const start = indexed ? photos.count() : photos.getAllKeys()
    start.onsuccess = () => {
      if ((indexed ? start.result : start.result.length) <= 24) {
        const all = photos.getAll()
        all.onsuccess = () => result.push(...all.result.map(decode))
        return
      }
      if (!indexed && start.result.every(appId)) {
        for (const id of start.result) result.push({ id, created: parseInt(id.slice(0, 8), 36) })
        read()
        return
      }
      const scan = indexed ? photos.index('created').openKeyCursor() : photos.openCursor()
      scan.onsuccess = () => {
        const cursor = scan.result
        if (!cursor) return read()
        result.push({ id: cursor.primaryKey, created: indexed ? cursor.key : cursor.value.created })
        cursor.continue()
      }
    }

    function read() {
      const first = result.reduce((a, b) => (!a || b.created > a.created ? b : a), null)
      for (const photo of result) {
        if (photo !== first && !loaded.has(photo.id)) continue
        const request = photos.get(photo.id)
        request.onsuccess = () => Object.assign(photo, decode(request.result))
      }
    }
    return { result }
  })
}

async function get(id) {
  const photo = await run('readonly', (photos) => photos.get(id))
  return photo && decode(photo)
}

async function all() {
  const records = await run('readonly', (photos) => photos.getAll())
  return records.map(decode)
}

export const film = {
  cover,
  list,
  get,
  all,
  put,
  remove: (id) => run('readwrite', (photos) => photos.delete(id)),
}
