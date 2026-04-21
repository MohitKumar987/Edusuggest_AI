"use client"

import { useEffect, useState } from "react"
import { Link, useNavigate } from "react-router-dom"

function readUser() {
  try {
    const raw = localStorage.getItem("user")
    return raw ? JSON.parse(raw) : null
  } catch (err) {
    return null
  }
}

export default function Navbar({ dark, onToggle }) {
  const navigate = useNavigate()
  const [token, setToken] = useState(() => localStorage.getItem("token"))
  const [user, setUser] = useState(() => readUser())

  useEffect(() => {
    const handleStorage = () => {
      setToken(localStorage.getItem("token"))
      setUser(readUser())
    }
    window.addEventListener("storage", handleStorage)
    return () => window.removeEventListener("storage", handleStorage)
  }, [])

  function logout() {
    localStorage.removeItem("token")
    localStorage.removeItem("user_id")
    localStorage.removeItem("user")
    setToken(null)
    setUser(null)
    window.dispatchEvent(new Event("storage"))
    navigate("/login")
  }
  return (
    <header className="border-b border-[color-mix(in_oklab,var(--color-fg),transparent_85%)]">
      <div className="mx-auto max-w-6xl px-4 py-3 flex items-center justify-between">
        <Link to="/" className="font-semibold text-lg">
          AI Learning
        </Link>
        <nav className="flex items-center gap-3">
          <Link className="hover:underline" to="/">
            Home
          </Link>
          {token && user?.role !== "admin" && (
            <Link className="hover:underline" to="/dashboard">
              Dashboard
            </Link>
          )}
          {token && user?.role === "admin" && (
            <Link className="hover:underline" to="/admin">
              Admin
            </Link>
          )}
          {token && user?.role !== "admin" && (
            <Link className="hover:underline" to="/profile">
              Preferences
            </Link>
          )}
          {!token && (
            <Link className="hover:underline" to="/login">
              Login
            </Link>
          )}
          {!token && (
            <Link
              className="rounded-md border px-3 py-1 text-sm hover:bg-[color-mix(in_oklab,var(--color-fg),transparent_92%)]"
              to="/login?admin=true"
            >
              Admin Login
            </Link>
          )}
          {!token && (
            <Link className="hover:underline" to="/register">
              Register
            </Link>
          )}
          {token && (
            <span className="text-sm text-[color-mix(in_oklab,var(--color-fg),transparent_35%)]">
              {user?.name ? `Hi, ${user.name.split(" ")[0]}` : "Dashboard"}
            </span>
          )}
          {token && (
            <button className="hover:underline" onClick={logout}>
              Logout
            </button>
          )}
          <button aria-label="Toggle dark mode" className="rounded-md px-3 py-1 border" onClick={onToggle}>
            {dark ? "Light" : "Dark"}
          </button>
        </nav>
      </div>
    </header>
  )
}
