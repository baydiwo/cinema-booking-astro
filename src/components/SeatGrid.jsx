// src/components/SeatGrid.jsx
import React from "react"
import { useStore } from "@nanostores/react"
import { seatsStore, selectedSeatsStore, toggleSelectSeat } from "../lib/stores"

export default function SeatGrid({ studioId }) {
  const allSeatsMap = useStore(seatsStore)
  const seats = allSeatsMap[studioId] || []
  const selected = useStore(selectedSeatsStore)

  function onClickSeat(s) {
    if (!s.is_available) return
    toggleSelectSeat(s.id)
  }

  return (
    <div className="grid grid-cols-5 gap-3">
      {seats.map((s) => {
        const disabled = !s.is_available
        const isSel = selected.includes(s.id)
        const cls = disabled
          ? "opacity-40 cursor-not-allowed bg-gray-200"
          : isSel
          ? "bg-green-500 text-white"
          : "bg-white"
        return (
          <button
            key={s.id}
            disabled={disabled}
            onClick={() => onClickSeat(s)}
            className={`p-3 border rounded ${cls}`}
            title={disabled ? "Tidak tersedia" : `Kursi ${s.seat_number}`}
          >
            {s.seat_number}
          </button>
        )
      })}
    </div>
  )
}
