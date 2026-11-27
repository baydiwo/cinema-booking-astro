// src/islands/LoginIsland.jsx
import React, { useEffect, useState } from "react"
import { useStore } from "@nanostores/react"
import { api } from "../lib/api"
import { initStoresFromStorage, setToken, tokenStore } from "../lib/stores"

export default function LoginIsland() {
  const currentToken = useStore(tokenStore)
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [loading, setLoadingLocal] = useState(false)

  useEffect(() => {
    // restore token if any (client-side)
    initStoresFromStorage()
  }, [])

  async function handleLogin(e) {
    e.preventDefault()
    if (!email || !password) return alert("Masukkan email dan password")

    setLoadingLocal(true)
    try {
      const resp = await api.login({ email, password })
      // resp expected: { user, token }
      const token = resp?.token
      if (!token) throw new Error("Response tidak mengandung token")
      setToken(token) // juga simpan ke localStorage via stores helper
      alert("Login berhasil")
      // redirect to homepage or booking
      window.location.href = "/"
    } catch (err) {
      console.error("Login error", err)
      const msg = err?.message || String(err)
      alert("Gagal login: " + msg)
    } finally {
      setLoadingLocal(false)
    }
  }

  function handleLogout() {
    // clear token by setting null via setToken
    setToken(null)
    alert("Anda sudah logout")
    window.location.reload()
  }

  // if already logged in show simple info + logout
  if (currentToken) {
    return (
      <div className="p-4 border rounded">
        <p className="mb-3">Anda sudah login.</p>
        <button
          onClick={handleLogout}
          className="px-4 py-2 bg-red-600 text-white rounded"
        >
          Logout
        </button>
      </div>
    )
  }

  return (
    <form onSubmit={handleLogin} className="max-w-md p-4 border rounded">
      <h2 className="text-xl mb-4">Login</h2>

      <label className="block mb-2">
        <div className="text-sm mb-1">Email</div>
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full border p-2 rounded"
          required
        />
      </label>

      <label className="block mb-4">
        <div className="text-sm mb-1">Password</div>
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="w-full border p-2 rounded"
          required
        />
      </label>

      <div className="flex gap-3">
        <button
          type="submit"
          disabled={loading}
          className="px-4 py-2 bg-blue-600 text-white rounded"
        >
          {loading ? "Logging in..." : "Login"}
        </button>

        <button
          type="button"
          onClick={() => {
            setEmail("")
            setPassword("")
          }}
          className="px-3 py-2 border rounded"
        >
          Clear
        </button>
      </div>
    </form>
  )
}
