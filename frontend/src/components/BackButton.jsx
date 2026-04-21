"use client"

import { useCallback } from "react"
import { useNavigate } from "react-router-dom"

export default function BackButton({ fallback = "/", children }) {
  const navigate = useNavigate()

  const handleClick = useCallback(() => {
    if (window.history.length > 1) {
      navigate(-1)
    } else {
      navigate(fallback)
    }
  }, [fallback, navigate])

  return (
    <button
      type="button"
      onClick={handleClick}
      className="inline-flex items-center gap-2 text-sm font-medium text-[var(--color-primary)] hover:underline"
    >
      <span aria-hidden="true">←</span>
      {children || "Back"}
    </button>
  )
}
