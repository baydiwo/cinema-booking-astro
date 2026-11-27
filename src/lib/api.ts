// src/lib/api.ts
const BASE = import.meta.env.PUBLIC_API_BASE || "http://localhost:3000"

async function request(path, opts = {}) {
  const url = `${BASE}${path}`
  const res = await fetch(url, {
    headers: {
      "Content-Type": "application/json",
      ...(opts.headers || {}),
    },
    ...opts,
  })
  if (!res.ok) {
    const txt = await res.text()
    throw new Error(`API ${res.status}: ${txt}`)
  }
  // try parse json safely
  const ct = res.headers.get("content-type") || ""
  if (ct.includes("application/json")) return res.json()
  return res.text()
}

export const api = {
  // Auth
  register: (payload) =>
    request("/api/auth/register", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  login: (payload) =>
    request("/api/auth/login", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  // Cinema
  getStudios: () => request("/api/cinema/studios", { method: "GET" }),
  getStudioSeats: (id) =>
    request(`/api/cinema/studios/${id}/seats`, { method: "GET" }),

  // Booking
  createOnlineBooking: (payload, token) =>
    request("/api/booking/online", {
      method: "POST",
      body: JSON.stringify(payload),
      headers: { Authorization: token ? `Bearer ${token}` : "" },
    }),
  createOfflineBooking: (payload) =>
    request("/api/booking/offline", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  validateBooking: (bookingCode) =>
    request("/api/booking/validate", {
      method: "POST",
      body: JSON.stringify({ bookingCode }),
    }),
  getMyBookings: (token) =>
    request("/api/booking/my-bookings", {
      method: "GET",
      headers: { Authorization: token ? `Bearer ${token}` : "" },
    }),
}
