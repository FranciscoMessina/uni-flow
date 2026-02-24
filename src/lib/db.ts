import { DEFAULT_APP_DATA, type AppData, type Subject } from './types'

const DB_NAME = 'uni-flow-db'
const STORE_NAME = 'app-data'
const KEY = 'root'
const LOCAL_STORAGE_KEY = 'uni-flow-app-data'

const canUseBrowserStorage = () =>
  typeof window !== 'undefined' && typeof window.localStorage !== 'undefined'

const canUseIndexedDB = () =>
  typeof window !== 'undefined' && typeof window.indexedDB !== 'undefined'

const loadFromLocalStorage = (): AppData => {
  if (!canUseBrowserStorage()) {
    return DEFAULT_APP_DATA
  }

  try {
    const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY)
    if (!raw) {
      return DEFAULT_APP_DATA
    }

    return JSON.parse(raw) as AppData
  } catch {
    return DEFAULT_APP_DATA
  }
}

const saveToLocalStorage = (data: AppData) => {
  if (!canUseBrowserStorage()) {
    return
  }

  try {
    window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(data))
  } catch {
    // Ignore writes when storage is unavailable/full.
  }
}

const openDb = async (): Promise<IDBDatabase> =>
  new Promise((resolve, reject) => {
    const request = window.indexedDB.open(DB_NAME, 1)

    request.onupgradeneeded = () => {
      const db = request.result
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME)
      }
    }

    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })

const idbRead = async (): Promise<AppData | null> => {
  if (!canUseIndexedDB()) {
    return null
  }

  const db = await openDb()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly')
    const store = tx.objectStore(STORE_NAME)
    const request = store.get(KEY)

    request.onsuccess = () => {
      const data = request.result as AppData | undefined
      resolve(data ?? null)
    }
    request.onerror = () => reject(request.error)
    tx.oncomplete = () => db.close()
    tx.onerror = () => reject(tx.error)
  })
}

const idbWrite = async (data: AppData) => {
  if (!canUseIndexedDB()) {
    return
  }

  const db = await openDb()
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite')
    const store = tx.objectStore(STORE_NAME)
    store.put(data, KEY)

    tx.oncomplete = () => {
      db.close()
      resolve()
    }
    tx.onerror = () => {
      db.close()
      reject(tx.error)
    }
  })
}

const sanitizeData = (data: AppData): AppData => {
  if (!Array.isArray(data.subjects)) {
    return DEFAULT_APP_DATA
  }

  return {
    subjects: data.subjects.map((subject) => ({
      ...subject,
      dependencies: Array.isArray(subject.dependencies)
        ? subject.dependencies
        : [],
    })),
  }
}

export const loadAppData = async (): Promise<AppData> => {
  const idbData = await idbRead().catch(() => null)
  if (idbData) {
    return sanitizeData(idbData)
  }

  return sanitizeData(loadFromLocalStorage())
}

export const saveAppData = async (data: AppData): Promise<void> => {
  const normalized = sanitizeData(data)

  await idbWrite(normalized).catch(() => {
    saveToLocalStorage(normalized)
  })
  saveToLocalStorage(normalized)
}

export const loadSubjects = async (): Promise<Subject[]> => {
  const data = await loadAppData()
  return data.subjects
}

export const saveSubjects = async (subjects: Subject[]) => {
  await saveAppData({ subjects })
}
