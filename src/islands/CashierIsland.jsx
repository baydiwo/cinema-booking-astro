// src/islands/CashierIsland.jsx
import React, { useEffect, useState } from "react"
import { useStore } from "@nanostores/react"
import QRViewer from "../components/QRViewer.jsx"
import {
  initStoresFromStorage,
  tryLoadSeatsFromCache,
  setSeatsForStudio,
  bulkMarkSeatsTaken,
  setQr,
  setLoading,
  qrStore,
  loadingStore,
} from "../lib/stores"
import { api } from "../lib/api"

export default function CashierIsland() {
  const [studioId, setStudioId] = useState(1)
  const [seatIdsText, setSeatIdsText] = useState("") // "1,2,3"
  const [customerName, setCustomerName] = useState("")
  const [customerEmail, setCustomerEmail] = useState("")
  const qr = useStore(qrStore)
  const loading = useStore(loadingStore)

  useEffect(() => {
    initStoresFromStorage()
    // optionally load cached seats for the default studio
    const cached = tryLoadSeatsFromCache(studioId)
    if (cached) setSeatsForStudio(studioId, cached, { persistCache: false })
    else {
      // fetch seats for UI if you want to show them (not required here)
      api
        .getStudioSeats(Number(studioId))
        .then((seats) => setSeatsForStudio(studioId, seats))
        .catch(() => {})
    }
  }, [])

  async function createOffline() {
    const seatIds = seatIdsText
      .split(",")
      .map((s) => Number(s.trim()))
      .filter(Boolean)
    if (!customerName || !customerEmail || seatIds.length === 0) {
      alert("Lengkapi data: nama, email, dan seat IDs.")
      return
    }
    setLoading(true)
    try {
      const payload = {
        studioId: Number(studioId),
        seatIds,
        customerName,
        customerEmail,
      }
      const resp = await api.createOfflineBooking(payload)
      // swagger offline returns 201 but may not include body; try parse booking or qrCode
      const qrCode = resp?.qrCode || resp?.booking?.qr_code || null
      if (qrCode) {
        setQr(qrCode)
      } else {
        // if backend didn't return, attempt to fetch booking detail if API available
        // else show success message
        setQr(null)
      }
      // mark seats taken in UI store
      bulkMarkSeatsTaken(studioId, seatIds)
      alert("Offline booking berhasil.")
    } catch (e) {
      console.error("Offline booking failed", e)
      const msg = e && e.message ? e.message : String(e)
      alert("Gagal: " + msg)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      <h2 className="text-2xl mb-4">Cashier — Offline Booking</h2>

      <div className="mb-3">
        <label className="block mb-1">StudioId</label>
        <input
          type="number"
          value={studioId}
          onChange={(e) => setStudioId(Number(e.target.value))}
          className="border p-2 rounded w-40"
        />
      </div>

      <div className="mb-3">
        <label className="block mb-1">Seat IDs (contoh: 1,2,3)</label>
        <input
          type="text"
          value={seatIdsText}
          onChange={(e) => setSeatIdsText(e.target.value)}
          className="border p-2 rounded w-full"
        />
      </div>

      <div className="mb-3">
        <input
          placeholder="Customer name"
          value={customerName}
          onChange={(e) => setCustomerName(e.target.value)}
          className="border p-2 rounded w-full mb-2"
        />
        <input
          placeholder="Customer email"
          value={customerEmail}
          onChange={(e) => setCustomerEmail(e.target.value)}
          className="border p-2 rounded w-full"
        />
      </div>

      <div className="flex gap-3">
        <button
          onClick={createOffline}
          disabled={loading}
          className="px-4 py-2 bg-indigo-600 text-white rounded disabled:opacity-60"
        >
          {loading ? "Processing..." : "Create Offline Booking"}
        </button>
        <button
          onClick={() => {
            setSeatIdsText("")
            setCustomerName("")
            setCustomerEmail("")
          }}
          className="px-3 py-2 border rounded"
        >
          Clear
        </button>
      </div>

      <div className="mt-6">{qr && <QRViewer base64Image={qr} />}</div>
    </div>
  )
}
