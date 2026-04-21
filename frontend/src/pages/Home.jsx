"use client"

import { useEffect, useState } from "react"
import { Link } from "react-router-dom"
import HeroSection from "../components/HeroSection.jsx"
import Features from "../components/Features.jsx"
import HowItWorks from "../components/HowItWorks.jsx"
import CTASection from "../components/CTASection.jsx"

export default function Home() {
  const [authed, setAuthed] = useState(() => !!localStorage.getItem("token"))

  useEffect(() => {
    const handler = () => setAuthed(!!localStorage.getItem("token"))
    handler()
    window.addEventListener("storage", handler)
    return () => window.removeEventListener("storage", handler)
  }, [])

  return (
    <>
      {authed && (
        <div className="bg-[color-mix(in_oklab,var(--color-primary),transparent_90%)] text-[color-mix(in_oklab,var(--color-primary),black_70%)]">
          <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between">
            <span>You\'re signed in. Ready to keep learning?</span>
            <Link
              to="/dashboard"
              className="inline-flex items-center gap-2 text-[var(--color-primary)] underline decoration-[color-mix(in_oklab,var(--color-primary),transparent_40%)]"
            >
              Go to your dashboard →
            </Link>
          </div>
        </div>
      )}
      <HeroSection />
      <Features />
      <HowItWorks />
      <CTASection />
    </>
  )
}
