"use client"

import { useEffect, useMemo, useState } from "react"
import { useNavigate } from "react-router-dom"
import { api } from "../lib/api"
import BackButton from "../components/BackButton.jsx"

const SKILL_LEVELS = [
  { value: "beginner", label: "Beginner" },
  { value: "intermediate", label: "Intermediate" },
  { value: "advanced", label: "Advanced" },
]

function toInterestsString(list = []) {
  return list.join(", ")
}

function parseInterests(input = "") {
  return input
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean)
}

function toSkillsString(list = []) {
  return list.join(", ")
}

function parseSkills(input = "") {
  return input
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean)
}

export default function UserProfileForm() {
  const nav = useNavigate()
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState("")
  const [message, setMessage] = useState("")
  const [name, setName] = useState("")
  const [skillLevel, setSkillLevel] = useState("beginner")
  const [interests, setInterests] = useState("")
  const [skills, setSkills] = useState("")
  const [courseDetails, setCourseDetails] = useState("")
  const [branch, setBranch] = useState("")
  const [academicYear, setAcademicYear] = useState("")

  useEffect(() => {
    async function fetchProfile() {
      try {
        const { data } = await api.get("/auth/me")
        setName(data.name || "")
        setSkillLevel(data.skill_level || "beginner")
        setInterests(toInterestsString(data.interests))
        setSkills(toSkillsString(data.skills))
        setCourseDetails(data.course_details || "")
        setBranch(data.branch || "")
        setAcademicYear(data.academic_year || "")
      } catch (err) {
        if (err.response?.status === 401) {
          localStorage.removeItem("token")
          localStorage.removeItem("user")
          localStorage.removeItem("user_id")
          nav("/login")
        } else {
          setError("Unable to load profile")
        }
      } finally {
        setLoading(false)
      }
    }
    fetchProfile()
  }, [nav])

  const canSubmit = useMemo(() => {
    return (
      name.trim().length > 0 &&
      courseDetails.trim().length > 0 &&
      branch.trim().length > 0 &&
      academicYear.trim().length > 0
    )
  }, [name, courseDetails, branch, academicYear])

  async function handleSubmit(e) {
    e.preventDefault()
    if (!canSubmit || saving) return
    setSaving(true)
    setError("")
    setMessage("")
    try {
      const payload = {
        name,
        interests: parseInterests(interests),
        skills: parseSkills(skills),
        skill_level: skillLevel,
        course_details: courseDetails.trim(),
        branch: branch.trim(),
        academic_year: academicYear.trim(),
      }
      const { data } = await api.put("/auth/profile", payload)
      localStorage.setItem("user", JSON.stringify(data))
      localStorage.setItem("user_id", data.id)
      window.dispatchEvent(new Event("storage"))
      setMessage("Profile updated")
      setTimeout(() => nav("/dashboard"), 800)
    } catch (err) {
      setError(err.response?.data?.detail || "Unable to save profile")
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <section className="mx-auto max-w-lg px-4 py-12">
        <p className="text-sm text-[color-mix(in_oklab,var(--color-fg),transparent_35%)]">Loading profile...</p>
      </section>
    )
  }

  return (
    <section className="mx-auto max-w-lg px-4 py-12 space-y-6">
      <BackButton fallback="/dashboard" />
      <div>
        <h1 className="text-2xl font-bold">Personalize your learning</h1>
        <p className="mt-2 text-sm text-[color-mix(in_oklab,var(--color-fg),transparent_35%)]">
          Tell us what you want to learn so we can tailor your dashboard.
        </p>
      </div>
      <form className="space-y-4" onSubmit={handleSubmit}>
        <div>
          <label className="block text-sm">Full name</label>
          <input
            className="mt-1 w-full rounded-md border px-3 py-2 bg-[var(--color-bg)]"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label className="block text-sm">Course details</label>
            <input
              className="mt-1 w-full rounded-md border px-3 py-2 bg-[var(--color-bg)]"
              value={courseDetails}
              onChange={(e) => setCourseDetails(e.target.value)}
              placeholder="e.g. B.Sc Computer Science"
              required
            />
          </div>
          <div>
            <label className="block text-sm">Branch / Specialization</label>
            <input
              className="mt-1 w-full rounded-md border px-3 py-2 bg-[var(--color-bg)]"
              value={branch}
              onChange={(e) => setBranch(e.target.value)}
              placeholder="e.g. Data Science"
              required
            />
          </div>
        </div>
        <div>
          <label className="block text-sm">Current academic year</label>
          <input
            className="mt-1 w-full rounded-md border px-3 py-2 bg-[var(--color-bg)]"
            value={academicYear}
            onChange={(e) => setAcademicYear(e.target.value)}
            placeholder="e.g. Final Year"
            required
          />
        </div>

        <div>
          <label className="block text-sm">Your skills</label>
          <textarea
            className="mt-1 w-full rounded-md border px-3 py-2 bg-[var(--color-bg)]"
            rows={3}
            placeholder="Tell us the tools, languages or frameworks you already use"
            value={skills}
            onChange={(e) => setSkills(e.target.value)}
          />
          <p className="text-xs mt-1 text-[color-mix(in_oklab,var(--color-fg),transparent_35%)]">
            e.g. python, sql, tableau, tensorflow
          </p>
        </div>
        <div>
          <label className="block text-sm">Skill Level</label>
          <select
            className="mt-1 w-full rounded-md border px-3 py-2 bg-[var(--color-bg)]"
            value={skillLevel}
            onChange={(e) => setSkillLevel(e.target.value)}
          >
            {SKILL_LEVELS.map((level) => (
              <option key={level.value} value={level.value}>
                {level.label}
              </option>
            ))}
          </select>
        </div>        
        <div>
          <label className="block text-sm">Learning interests</label>
          <textarea
            className="mt-1 w-full rounded-md border px-3 py-2 bg-[var(--color-bg)]"
            rows={3}
            placeholder="e.g. machine learning, product design, leadership"
            value={interests}
            onChange={(e) => setInterests(e.target.value)}
          />
          <p className="text-xs mt-1 text-[color-mix(in_oklab,var(--color-fg),transparent_35%)]">
            Separate each interest with a comma.
          </p>
        </div>
        
        {error && <div className="text-red-600 text-sm">{error}</div>}
        {message && <div className="text-green-600 text-sm">{message}</div>}
        <button className="btn-primary" type="submit" disabled={!canSubmit || saving}>
          {saving ? "Saving..." : "Save preferences"}
        </button>
      </form>
    </section>
  )
}
