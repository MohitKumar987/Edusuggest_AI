"use client"

import { useState } from "react"
import { useNavigate, Link } from "react-router-dom"
import { api } from "../lib/api"
import BackButton from "../components/BackButton.jsx"

export default function ForgotPassword() {
  const nav = useNavigate()
  const [email, setEmail] = useState("")
  const [newPassword, setNewPassword] = useState("")
  const [message, setMessage] = useState("")
  const [error, setError] = useState("")

  async function handleSubmit(e) {
    e.preventDefault()
    setMessage("")
    setError("")
    try {
      const { data } = await api.put("/auth/forgot-password", {
        email,
        new_password: newPassword,
      })
      setMessage(data.message)
      setTimeout(() => nav("/login"), 1000)
    } catch (err) {
      setError(err.response?.data?.detail || "Something went wrong")
    }
  }

  return (
    <section className="mx-auto max-w-md px-4 py-12 space-y-6">
      <BackButton />
      <div>
        <h1 className="text-2xl font-bold">Reset Your Password</h1>
      </div>
      <form className="space-y-4" onSubmit={handleSubmit}>
        <div>
          <label className="block text-sm">Email</label>
          <input
            type="email"
            className="mt-1 w-full rounded-md border px-3 py-2 bg-[var(--color-bg)]"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>
        <div>
          <label className="block text-sm">New Password</label>
          <input
            type="password"
            className="mt-1 w-full rounded-md border px-3 py-2 bg-[var(--color-bg)]"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            required
          />
        </div>
        {error && <div className="text-red-600 text-sm">{error}</div>}
        {message && <div className="text-green-600 text-sm">{message}</div>}
        <button className="btn-primary w-full" type="submit">
          Reset Password
        </button>
      </form>
      <p className="mt-4 text-sm">
        Remembered your password?{" "}
        <Link to="/login" className="underline">
          Login
        </Link>
      </p>
    </section>
  )
}
