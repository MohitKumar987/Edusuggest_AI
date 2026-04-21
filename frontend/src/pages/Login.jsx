"use client"

import { useState } from "react"
import { useNavigate, Link, useSearchParams } from "react-router-dom"
import { api } from "../lib/api"
import BackButton from "../components/BackButton.jsx"

export default function Login() {
  const nav = useNavigate()
  const [searchParams] = useSearchParams()
  const isAdminMode = searchParams.get("admin") === "true"
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState("")

  async function onSubmit(e) {
    e.preventDefault()
    setError("")
    try {
      const { data } = await api.post("/auth/login", { email, password })
      // Store user session
      localStorage.setItem("token", data.access_token)
      localStorage.setItem("user_id", data.user.id)
      localStorage.setItem("user", JSON.stringify(data.user))
      window.dispatchEvent(new Event("storage"))

      if (data.user.role === "admin") {
        nav("/admin")
        return
      }

      // Navigate based on profile completeness
      if (
        !data.user.interests?.length ||
        !data.user.course_details ||
        !data.user.branch ||
        !data.user.academic_year
      ) {
        nav("/profile")
      } else {
        nav("/dashboard")
      }
    } catch (err) {
      setError(err.response?.data?.detail || "Invalid credentials")
    }
  }

  return (
    <section className="mx-auto max-w-md px-4 py-12 space-y-6">
      <BackButton />
      <div>
        <h1 className="text-2xl font-bold">{isAdminMode ? "Login as admin" : "Welcome back"}</h1>
      </div>
      <form className="space-y-4" onSubmit={onSubmit}>
        <div>
          <label className="block text-sm">Email</label>
          <input
            className="mt-1 w-full rounded-md border px-3 py-2 bg-[var(--color-bg)]"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>

        <div>
          <label className="block text-sm">Password</label>
          <input
            className="mt-1 w-full rounded-md border px-3 py-2 bg-[var(--color-bg)]"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>

        {error && <div className="text-red-600 text-sm">{error}</div>}

        <button className="btn-primary w-full" type="submit">
          Login
        </button>

        <p className="mt-3 text-sm text-center">
          <Link to="/forgot-password" className="underline">
            Forgot Password?
          </Link>
        </p>

        {!isAdminMode && (
          <p className="mt-4 text-sm text-center">
            No account?{" "}
            <Link to="/register" className="underline">
              Register
            </Link>
          </p>
        )}
      </form>
    </section>
  )
}
