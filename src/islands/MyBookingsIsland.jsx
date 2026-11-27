// src/islands/MyBookingsIsland.jsx
import React, { useEffect, useState } from "react"
import { useStore } from "@nanostores/react"
import { initStoresFromStorage, tokenStore } from "../lib/stores"
import { api } from "../lib/api"
import QRViewer from "../components/QRViewer.jsx"

export default function MyBookingsIsland() {
  const token = useStore(tokenStore)
  const [bookings, setBookings] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    // restore token from storage (client-side)
    initStoresFromStorage()

    // if token is available immediately in store, fetch bookings
    // otherwise wait a tick (tokenStore init might set it)
    const t =
      token || (typeof window !== "undefined" && localStorage.getItem("token"))
    if (t) fetchBookings(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function fetchBookings(tkn) {
    setLoading(true)
    setError(null)
    try {
      const t =
        tkn ||
        token ||
        (typeof window !== "undefined" && localStorage.getItem("token"))
      if (!t) {
        setError("Belum login — silakan login terlebih dahulu.")
        setBookings([])
        setLoading(false)
        return
      }
      const resp = await api.getMyBookings(t)
      // according to swagger: returns array of Booking
      setBookings(Array.isArray(resp) ? resp : [])
    } catch (err) {
      console.error("fetchBookings error", err)
      // If API returned 401, inform user to login
      const msg = err?.message || String(err)
      setError("Gagal memuat bookings: " + msg)
      setBookings([])
    } finally {
      setLoading(false)
    }
  }

  function handleRefresh() {
    const t =
      token || (typeof window !== "undefined" && localStorage.getItem("token"))
    fetchBookings(t)
  }

  if (loading && !bookings) {
    return <div>Loading my bookings...</div>
  }

  return (
    <div className="max-w-3xl">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-2xl">My Bookings</h2>
        <div className="flex gap-2">
          <button onClick={handleRefresh} className="px-3 py-2 border rounded">
            Refresh
          </button>
          <a href="/" className="px-3 py-2 border rounded">
            Home
          </a>
        </div>
      </div>

      {error && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded">
          {error}
        </div>
      )}

      {!bookings || bookings.length === 0 ? (
        <div className="text-gray-600">
          Belum ada booking. Coba refresh atau login jika belum.
        </div>
      ) : (
        <div className="space-y-4">
          {bookings.map((b) => (
            <div
              key={b.id}
              className="p-4 border rounded flex gap-4 items-start"
            >
              <div className="flex-1">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-lg font-semibold">
                      Booking #{b.id} — {b.booking_code}
                    </div>
                    <div className="text-sm text-gray-600">
                      {b.user_name
                        ? `${b.user_name} • ${b.user_email}`
                        : "Customer anonim"}
                    </div>
                  </div>
                  <div className="text-sm">
                    <div>
                      Status:{" "}
                      <span
                        className={`font-medium ${
                          b.status === "active"
                            ? "text-green-600"
                            : "text-gray-500"
                        }`}
                      >
                        {b.status}
                      </span>
                    </div>
                    <div className="text-gray-500">{b.booking_type || "—"}</div>
                  </div>
                </div>

                <div className="mt-3 text-sm text-gray-700">
                  <div>Studio ID: {b.studio_id}</div>
                  <div>
                    Seats:{" "}
                    {Array.isArray(b.seat_ids)
                      ? b.seat_ids.join(", ")
                      : b.seat_ids}
                  </div>
                  <div>
                    Created:{" "}
                    {b.created_at
                      ? new Date(b.created_at).toLocaleString()
                      : "—"}
                  </div>
                </div>
              </div>

              <div className="w-48">
                {b.qr_code ? (
                  <div className="flex flex-col items-center">
                    <QRViewer base64Image={b.qr_code} />
                    <a
                      className="text-xs mt-2 text-blue-600 underline"
                      href={b.qr_code}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Open image
                    </a>
                  </div>
                ) : (
                  <div className="text-sm text-gray-500">QR tidak tersedia</div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {loading && bookings && <div className="mt-3">Updating...</div>}
    </div>
  )
}
