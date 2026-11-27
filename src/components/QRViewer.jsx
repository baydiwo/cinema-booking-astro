// src/components/QRViewer.jsx
import React from "react"

export default function QRViewer({ base64Image }) {
  if (!base64Image) return null
  return (
    <div className="flex flex-col items-center">
      <img
        src={base64Image}
        alt="QR Code"
        className="w-48 h-48 object-contain"
      />
      <p className="text-sm text-gray-600 mt-2">
        Tunjukkan QR ini saat masuk studio
      </p>
    </div>
  )
}
