// src/islands/BookingIsland.jsx
import React, { useEffect } from "react"
import { useStore } from "@nanostores/react"
import SeatGrid from "../components/SeatGrid.jsx"
import QRViewer from "../components/QRViewer.jsx"
import {
  initStoresFromStorage,
  tryLoadSeatsFromCache,
  setSeatsForStudio,
  bulkMarkSeatsTaken,
  clearSelection,
  setQr,
  setLoading,
  tokenStore,
  selectedSeatsStore,
  qrStore,
  loadingStore,
} from "../lib/stores"
import { api } from "../lib/api"

export default function BookingIsland({ studioId }) {
  const token = useStore(tokenStore)
  const selected = useStore(selectedSeatsStore)
  const qr = useStore(qrStore)
  const loading = useStore(loadingStore)

  // Initialize stores from storage (client-side only)
  useEffect(() => {
    initStoresFromStorage()

    // Try read cached seats for this studio before fetching
    const cached = tryLoadSeatsFromCache(studioId)
    if (cached && Array.isArray(cached) && cached.length > 0) {
      // setSeatsForStudio will persist by default; we set persistCache=false because it's already from cache
      setSeatsForStudio(studioId, cached, { persistCache: false })
    } else {
      // fetch seats from API
      ;(async () => {
        try {
          const seats = await api.getStudioSeats(Number(studioId))
          setSeatsForStudio(studioId, seats)
        } catch (e) {
          console.error("Failed to load seats:", e)
        }
      })()
    }
  }, [studioId])

  async function confirmBooking() {
    if (!selected || selected.length === 0) {
      alert("Pilih minimal 1 kursi")
      return
    }

    const t =
      token || (typeof window !== "undefined" && localStorage.getItem("token"))
    if (!t) {
      alert("Silakan login terlebih dahulu")
      return
    }

    setLoading(true)
    try {
      const payload = { studioId: Number(studioId), seatIds: selected }
      const resp = await api.createOnlineBooking(payload, t)
      // swagger: response => { booking, qrCode }
      const qrCode = resp.qrCode || (resp.booking && resp.booking.qr_code)
      if (qrCode) {
        setQr(qrCode)
      }
      // update seats in store (mark taken) and clear selection
      bulkMarkSeatsTaken(studioId, selected)
      clearSelection()
      alert("Booking berhasil. Tunjukkan QR saat masuk.")
    } catch (err) {
      console.error("Booking error", err)
      // err could be Error object or string
      const msg = err && err.message ? err.message : String(err)
      alert("Gagal booking: " + msg)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      <h2 className="text-2xl mb-4">Booking Studio {studioId}</h2>

      <SeatGrid studioId={studioId} />

      <div className="mt-4 flex items-center gap-3">
        <button
          onClick={confirmBooking}
          disabled={loading}
          className="px-4 py-2 bg-blue-600 text-white rounded disabled:opacity-60"
        >
          {loading ? "Processing..." : `Confirm (${selected.length})`}
        </button>
        <button
          onClick={() => {
            clearSelection()
          }}
          className="px-3 py-2 border rounded"
        >
          Clear seleksi
        </button>
      </div>

      <div className="mt-6">{qr && <QRViewer base64Image={qr} />}</div>
    </div>
  )
}
