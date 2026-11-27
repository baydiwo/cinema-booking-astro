// src/islands/RegisterIsland.jsx
import React, { useEffect, useState } from "react"
import { useStore } from "@nanostores/react"
import { api } from "../lib/api"
import { initStoresFromStorage, setToken, tokenStore } from "../lib/stores"

export default function RegisterIsland() {
  const currentToken = useStore(tokenStore)
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [loading, setLoadingLocal] = useState(false)

  useEffect(() => {
    initStoresFromStorage()
  }, [])

  async function handleRegister(e) {
    e.preventDefault()
    if (!name || !email || !password) return alert("Lengkapi semua data")

    if (password.length < 6) return alert("Password minimal 6 karakter")

    setLoadingLocal(true)
    try {
      // api.register returns 201 with { user, token }
      const resp = await api.register({ name, email, password })
      const token = resp?.token
      if (!token) throw new Error("Response tidak mengandung token")
      setToken(token)
      alert("Registrasi berhasil. Anda otomatis login.")
      window.location.href = "/"
    } catch (err) {
      console.error("Register error", err)
      const msg = err?.message || String(err)
      alert("Gagal registrasi: " + msg)
    } finally {
      setLoadingLocal(false)
    }
  }

  // if already logged in show simple info + link to home
  if (currentToken) {
    return (
      <div className="p-4 border rounded">
        <p className="mb-3">Anda sudah login.</p>
        <a href="/" className="px-4 py-2 bg-gray-700 text-white rounded">
          Kembali ke beranda
        </a>
      </div>
    )
  }

  return (
    <form onSubmit={handleRegister} className="max-w-md p-4 border rounded">
      <h2 className="text-xl mb-4">Register</h2>

      <label className="block mb-2">
        <div className="text-sm mb-1">Nama</div>
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="w-full border p-2 rounded"
          required
        />
      </label>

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
          className="px-4 py-2 bg-green-600 text-white rounded"
        >
          {loading ? "Registering..." : "Register & Login"}
        </button>

        <button
          type="button"
          onClick={() => {
            setName("")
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
