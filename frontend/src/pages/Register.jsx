"use client"

import { useState } from "react"
import { useNavigate, Link } from "react-router-dom"
import { api } from "../lib/api"
import BackButton from "../components/BackButton.jsx"

const SKILL_LEVELS = [
  { value: "beginner", label: "Beginner" },
  { value: "intermediate", label: "Intermediate" },
  { value: "advanced", label: "Advanced" },
]

export default function Register() {
  const nav = useNavigate()
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [skillLevel, setSkillLevel] = useState("beginner")
  const [interests, setInterests] = useState("")
  const [skills, setSkills] = useState("")
  const [courseDetails, setCourseDetails] = useState("")
  const [branch, setBranch] = useState("")
  const [academicYear, setAcademicYear] = useState("")
  const [error, setError] = useState("")
  const [ok, setOk] = useState("")

  async function onSubmit(e) {
    e.preventDefault()
    setError("")
    setOk("")
    const interestsList = interests
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean)
    try {
      await api.post("/auth/register", {
        name,
        email,
        password,
        skill_level: skillLevel,
        interests: interestsList,
        skills: skills
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean),
        course_details: courseDetails.trim() || null,
        branch: branch.trim() || null,
        academic_year: academicYear.trim() || null,
      })
      setOk("Account created. You can now login.")
      setTimeout(() => nav("/login"), 800)
    } catch (err) {
      setError(err.response?.data?.detail || "Email already exists")
    }
  }

  return (
    <section className="mx-auto max-w-md px-4 py-12 space-y-6">
      <BackButton />
      <div>
        <h1 className="text-2xl font-bold">Create your account</h1>
      </div>
      <form className="space-y-4" onSubmit={onSubmit}>
        <div>
          <label className="block text-sm">Full name</label>
          <input
            className="mt-1 w-full rounded-md border px-3 py-2 bg-[var(--color-bg)]"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        </div>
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
        <div>
          <label className="block text-sm">Your skills</label>
          <input
            className="mt-1 w-full rounded-md border px-3 py-2 bg-[var(--color-bg)]"
            type="text"
            placeholder="e.g. python, sql, statistics"
            value={skills}
            onChange={(e) => setSkills(e.target.value)}
          />
          <p className="text-xs mt-1 text-[color-mix(in_oklab,var(--color-fg),transparent_35%)]">
            List the skills you already know to personalize your AI matching.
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
          <label className="block text-sm">Course details</label>
          <input
            className="mt-1 w-full rounded-md border px-3 py-2 bg-[var(--color-bg)]"
            type="text"
            placeholder="e.g. B.Tech Computer Science"
            value={courseDetails}
            onChange={(e) => setCourseDetails(e.target.value)}
            required
          />
        </div>
        <div>
          <label className="block text-sm">Branch / Specialization</label>
          <input
            className="mt-1 w-full rounded-md border px-3 py-2 bg-[var(--color-bg)]"
            type="text"
            placeholder="e.g. Artificial Intelligence"
            value={branch}
            onChange={(e) => setBranch(e.target.value)}
            required
          />
        </div>
        <div>
          <label className="block text-sm">Current academic year</label>
          <input
            className="mt-1 w-full rounded-md border px-3 py-2 bg-[var(--color-bg)]"
            type="text"
            placeholder="e.g. 3rd Year"
            value={academicYear}
            onChange={(e) => setAcademicYear(e.target.value)}
            required
          />
        </div>
                      
        <div>
          <label className="block text-sm">Learning interests</label>
          <input
            className="mt-1 w-full rounded-md border px-3 py-2 bg-[var(--color-bg)]"
            type="text"
            placeholder="e.g. python, data science, ai"
            value={interests}
            onChange={(e) => setInterests(e.target.value)}
          />
          <p className="text-xs mt-1 text-[color-mix(in_oklab,var(--color-fg),transparent_35%)]">
            Separate interests with commas.
          </p>
        </div>
        {/* <div>
          <label className="block text-sm">Your skills</label>
          <input
            className="mt-1 w-full rounded-md border px-3 py-2 bg-[var(--color-bg)]"
            type="text"
            placeholder="e.g. python, sql, statistics"
            value={skills}
            onChange={(e) => setSkills(e.target.value)}
          />
          <p className="text-xs mt-1 text-[color-mix(in_oklab,var(--color-fg),transparent_35%)]">
            List the skills you already know to personalize your AI matching.
          </p>
        </div> */}
        {error && <div className="text-red-600 text-sm">{error}</div>}
        {ok && <div className="text-green-700 text-sm">{ok}</div>}
        <button className="btn-primary w-full" type="submit">
          Register
        </button>
      </form>
      <p className="mt-4 text-sm">
        Already have an account?{" "}
        <Link to="/login" className="underline">
          Login
        </Link>
      </p>
    </section>
  )
}
