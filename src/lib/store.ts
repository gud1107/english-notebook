import { useSyncExternalStore } from 'react'
import { emptyProgress, parseProgress, type Progress } from './progress'

export const KEY = 'english-notebook:progress'
const BROKEN_KEY = `${KEY}:broken`

let current: Progress = emptyProgress()
let lastRaw: string | null = null
let saveFailed = false
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())

/** Pull the newest data from disk (another tab may have saved since). */
function sync() {
  let raw: string | null
  try {
    raw = localStorage.getItem(KEY)
  } catch {
    saveFailed = true
    return
  }
  if (raw === lastRaw) return
  lastRaw = raw
  if (raw === null) {
    current = emptyProgress()
    return
  }
  let parsed: Progress | null = null
  try {
    parsed = parseProgress(JSON.parse(raw))
  } catch {
    /* handled below */
  }
  if (parsed) current = parsed
  else {
    // Never silently destroy unreadable data: keep a copy before starting fresh.
    try {
      localStorage.setItem(BROKEN_KEY, raw)
    } catch {
      /* nothing more we can do */
    }
    current = emptyProgress()
  }
}

/** Called after the learner changed something here (not when a synced copy arrives). */
let onChange = () => {}
export const setChangeListener = (fn: () => void) => {
  onChange = fn
}

/** Every answer goes through here and is written to disk immediately. */
export function update(fn: (p: Progress) => Progress) {
  write(fn)
  onChange()
}

/** Put a copy from the server in place without marking it as a local change. */
export const replaceProgress = (p: Progress) => write(() => p)

function write(fn: (p: Progress) => Progress) {
  // After a failed write memory is ahead of disk, so do not go back to the old copy.
  if (!saveFailed) sync()
  current = fn(current)
  try {
    const raw = JSON.stringify(current)
    localStorage.setItem(KEY, raw)
    lastRaw = raw
    saveFailed = false
  } catch {
    saveFailed = true
  }
  emit()
}

/** Newest saved copy, including answers from other tabs. */
export function freshProgress(): Progress {
  if (!saveFailed) sync()
  return current
}

export const getProgress = () => current

const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => listeners.delete(l)
}

export const useProgress = () => useSyncExternalStore(subscribe, () => current)
export const getSaveFailed = () => saveFailed
export const useSaveFailed = () => useSyncExternalStore(subscribe, () => saveFailed)

export function initStore() {
  sync()
  window.addEventListener('storage', (e) => {
    if (e.key === KEY || e.key === null) {
      sync()
      emit()
    }
  })
  // Ask the browser not to evict the data when disk space runs low.
  void navigator.storage?.persist?.().catch(() => {})
}
