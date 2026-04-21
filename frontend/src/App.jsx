"use client"

import { useEffect, useState } from "react"
import { Routes, Route, Navigate, useNavigate } from "react-router-dom"
import Home from "./pages/Home.jsx"
import Login from "./pages/Login.jsx"
import Register from "./pages/Register.jsx"
import UserProfileForm from "./pages/UserProfileForm.jsx"
import Navbar from "./components/Navbar.jsx"
import Footer from "./components/Footer.jsx"
import ForgotPassword from "./pages/ForgotPassword.jsx"
import DashboardPage from "./pages/DashboardPage.jsx"
import AdminDashboardPage from "./pages/AdminDashboardPage.jsx"

function useDarkMode() {
  const [dark, setDark] = useState(() => localStorage.getItem("theme") === "dark")
  useEffect(() => {
    const root = document.documentElement
    if (dark) {
      root.classList.add("dark")
      localStorage.setItem("theme", "dark")
    } else {
      root.classList.remove("dark")
      localStorage.setItem("theme", "light")
    }
  }, [dark])
  return { dark, setDark }
}

function ProtectedRoute({ children }) {
  const nav = useNavigate()
  const token = localStorage.getItem("token")
  useEffect(() => {
    if (!token) nav("/login")
  }, [token, nav])
  return token ? children : null
}

function AdminRoute({ children }) {
  const nav = useNavigate()
  const token = localStorage.getItem("token")
  const rawUser = localStorage.getItem("user")
  let role = ""
  try {
    role = rawUser ? JSON.parse(rawUser)?.role : ""
  } catch {
    role = ""
  }

  useEffect(() => {
    if (!token) {
      nav("/login")
      return
    }
    if (role !== "admin") {
      nav("/dashboard")
    }
  }, [token, role, nav])

  return token && role === "admin" ? children : null
}

export default function App() {
  const { dark, setDark } = useDarkMode()
  return (
    <div className="min-h-full flex flex-col bg-[var(--color-bg)] text-[var(--color-fg)]">
      <Navbar dark={dark} onToggle={() => setDark(!dark)} />
      <main className="flex-1">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <UserProfileForm />
              </ProtectedRoute>
            }
          />
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <DashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin"
            element={
              <AdminRoute>
                <AdminDashboardPage />
              </AdminRoute>
            }
          />
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </main>
      <Footer />
    </div>
  )
}
