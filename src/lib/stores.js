// src/lib/stores.js
import { atom } from "nanostores"

// --- Stores ---
export const tokenStore = atom(null)
export const seatsStore = atom({}) // { studioId: [seat, ...], ... }
export const selectedSeatsStore = atom([]) // [seatId, ...] (per-session)
export const qrStore = atom(null) // base64 image (session)
export const loadingStore = atom(false)

// --- Persistence keys & settings ---
const KEY_TOKEN = "cinema:token"
const KEY_SELECTED = "cinema:selectedSeats"
const KEY_QR = "cinema:qr"
const KEY_STUDIO_CACHE_PREFIX = "cinema:studio:" // + studioId -> {"ts":..., "seats":[...]}
const STUDIO_CACHE_TTL_MS = 5 * 60 * 1000 // 5 minutes

// --- Helpers to detect client / safe storage access ---
function hasLocalStorage() {
  try {
    return typeof window !== "undefined" && !!window.localStorage
  } catch (e) {
    return false
  }
}
function hasSessionStorage() {
  try {
    return typeof window !== "undefined" && !!window.sessionStorage
  } catch (e) {
    return false
  }
}

// --- Persistence operations ---
function persistToken(token) {
  if (!hasLocalStorage()) return
  if (token === null || token === undefined) {
    localStorage.removeItem(KEY_TOKEN)
  } else {
    localStorage.setItem(KEY_TOKEN, token)
  }
}

function persistSelectedSeats(arr) {
  if (!hasSessionStorage()) return
  if (!arr || arr.length === 0) sessionStorage.removeItem(KEY_SELECTED)
  else sessionStorage.setItem(KEY_SELECTED, JSON.stringify(arr))
}

function persistQr(qr) {
  if (!hasSessionStorage()) return
  if (!qr) sessionStorage.removeItem(KEY_QR)
  else sessionStorage.setItem(KEY_QR, qr)
}

function persistStudioSeatsCache(studioId, seatsArray) {
  if (!hasLocalStorage()) return
  const key = KEY_STUDIO_CACHE_PREFIX + studioId
  const payload = { ts: Date.now(), seats: seatsArray }
  try {
    localStorage.setItem(key, JSON.stringify(payload))
  } catch (e) {
    /* ignore quota errors */
  }
}

function readStudioSeatsCache(studioId) {
  if (!hasLocalStorage()) return null
  const key = KEY_STUDIO_CACHE_PREFIX + studioId
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (!parsed.ts || !parsed.seats) return null
    if (Date.now() - parsed.ts > STUDIO_CACHE_TTL_MS) {
      localStorage.removeItem(key)
      return null
    }
    return parsed.seats
  } catch (e) {
    return null
  }
}

// --- Exported helpers for setting state (safer wrappers) ---
export function setToken(token) {
  tokenStore.set(token)
  persistToken(token)
}

export function clearToken() {
  tokenStore.set(null)
  persistToken(null)
}

export function setSeatsForStudio(
  studioId,
  seatsArray,
  { persistCache = true } = {}
) {
  const current = seatsStore.get()
  seatsStore.set({ ...current, [studioId]: seatsArray })
  if (persistCache) persistStudioSeatsCache(studioId, seatsArray)
}

export function bulkMarkSeatsTaken(studioId, seatIds = []) {
  const current = seatsStore.get()
  const studioSeats = (current[studioId] || []).map((s) =>
    seatIds.includes(s.id) ? { ...s, is_available: false } : s
  )
  seatsStore.set({ ...current, [studioId]: studioSeats })
  // update cache too
  persistStudioSeatsCache(studioId, studioSeats)
}

export function toggleSelectSeat(id) {
  const sel = selectedSeatsStore.get()
  if (sel.includes(id)) selectedSeatsStore.set(sel.filter((x) => x !== id))
  else selectedSeatsStore.set([...sel, id])
  persistSelectedSeats(selectedSeatsStore.get())
}

export function clearSelection() {
  selectedSeatsStore.set([])
  persistSelectedSeats([])
}

export function setQr(imgBase64) {
  qrStore.set(imgBase64)
  persistQr(imgBase64)
}

export function setLoading(val) {
  loadingStore.set(val)
}

// --- Initialization: restore from storage (CLIENT SIDE only) ---
export function initStoresFromStorage() {
  if (typeof window === "undefined") return

  // token -> localStorage
  try {
    const t = localStorage.getItem(KEY_TOKEN)
    if (t) tokenStore.set(t)
  } catch (e) {
    /* ignore */
  }

  // selected seats -> sessionStorage
  try {
    const s = sessionStorage.getItem(KEY_SELECTED)
    if (s) {
      const parsed = JSON.parse(s)
      if (Array.isArray(parsed)) selectedSeatsStore.set(parsed)
    }
  } catch (e) {}

  // qr -> sessionStorage
  try {
    const q = sessionStorage.getItem(KEY_QR)
    if (q) qrStore.set(q)
  } catch (e) {}

  // seatsStore: we do not eagerly load all studios; but if caller wants seats for a studio,
  // they should call `readStudioSeatsCache(studioId)` first. We'll expose a small helper to try cache:
  // (exposed below)
}

// --- Expose read helper for pages to use before fetching ---
export function tryLoadSeatsFromCache(studioId) {
  return readStudioSeatsCache(studioId) // null or seats array
}

// --- Clear all persisted data (useful on logout) ---
export function clearAllPersistence() {
  try {
    if (hasLocalStorage()) {
      localStorage.removeItem(KEY_TOKEN)
      // optionally clear studio caches:
      Object.keys(localStorage).forEach((k) => {
        if (k.startsWith(KEY_STUDIO_CACHE_PREFIX)) localStorage.removeItem(k)
      })
    }
    if (hasSessionStorage()) {
      sessionStorage.removeItem(KEY_SELECTED)
      sessionStorage.removeItem(KEY_QR)
    }
  } catch (e) {}
  // clear stores too
  tokenStore.set(null)
  seatsStore.set({})
  selectedSeatsStore.set([])
  qrStore.set(null)
  loadingStore.set(false)
}

export default {
  tokenStore,
  seatsStore,
  selectedSeatsStore,
  qrStore,
  loadingStore,
  setToken,
  clearToken,
  setSeatsForStudio,
  bulkMarkSeatsTaken,
  toggleSelectSeat,
  clearSelection,
  setQr,
  setLoading,
  initStoresFromStorage,
  tryLoadSeatsFromCache,
  clearAllPersistence,
}
