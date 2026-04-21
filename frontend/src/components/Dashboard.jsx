//Dashboard.jsx
import { useCallback, useEffect, useMemo, useState } from "react"
import { Link } from "react-router-dom"
import { api } from "../lib/api"

const RECOMMENDATION_PAGE_SIZE = 6

function StatCard({ title, value, caption }) {
  return (
    <div className="card flex flex-col gap-1">
      <span className="text-sm text-[color-mix(in_oklab,var(--color-fg),transparent_40%)] uppercase tracking-wide">
        {title}
      </span>
      <span className="text-2xl font-semibold">{value}</span>
      {caption && (
        <span className="text-xs text-[color-mix(in_oklab,var(--color-fg),transparent_45%)]">
          {caption}
        </span>
      )}
    </div>
  )
}

function SkillConfidence({ skill, confidence }) {
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-sm font-medium">
        <span>{skill}</span>
        <span>{confidence}%</span>
      </div>
      <div className="h-2 rounded-full bg-[color-mix(in_oklab,var(--color-fg),transparent_90%)]">
        <div
          className="h-full rounded-full bg-[var(--color-primary)] transition-all"
          style={{ width: `${confidence}%` }}
        />
      </div>
    </div>
  )
}

function FocusPill({ item }) {
  return (
    <span className="inline-flex items-center gap-2 rounded-full border px-3 py-1 text-sm">
      <span className="font-medium">{item.name}</span>
      <span className="text-xs text-[color-mix(in_oklab,var(--color-fg),transparent_45%)]">
        {(item.weight * 100).toFixed(0)}% focus
      </span>
    </span>
  )
}

function StarIcon({ filled }) {
  return (
    <svg
      viewBox="0 0 20 20"
      fill={filled ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth="1.5"
      className="h-5 w-5"
      aria-hidden="true"
    >
      <path
        d="M10 2.5 12.472 7.4l5.028.73-3.64 3.55.86 5.01L10 14.9l-4.72 2.79.86-5.01L2.5 8.13l5.028-.73z"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function CourseCard({ course, onFeedback, onProgress }) {
  const [rating, setRating] = useState(course.user_rating ?? 5)
  const [comment, setComment] = useState("")
  const [submitStatus, setSubmitStatus] = useState("idle")
  const [courseStatus, setCourseStatus] = useState(course.progress_status ?? "not_started")
  const [progressSaving, setProgressSaving] = useState(false)
  const [hoverRating, setHoverRating] = useState(null)

  useEffect(() => {
    setRating(course.user_rating ?? 5)
    setCourseStatus(course.progress_status ?? "not_started")
    setHoverRating(null)
  }, [course.course_id, course.user_rating, course.progress_status])

  const badgeClass =
    course.type === "free"
      ? "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-200"
      : "bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-200"

  async function handleSubmit(e) {
    e.preventDefault()
    if (submitStatus === "saving") return
    setSubmitStatus("saving")
    try {
      await onFeedback({ course_id: course.course_id, rating: Number(rating), comment })
      setSubmitStatus("saved")
      setComment("")
      setTimeout(() => setSubmitStatus("idle"), 2000)
    } catch {
      setSubmitStatus("error")
      setTimeout(() => setSubmitStatus("idle"), 3000)
    }
  }

  async function handleStatusChange(event) {
    const nextStatus = event.target.value
    const previous = courseStatus
    setCourseStatus(nextStatus)
    if (!onProgress) return
    setProgressSaving(true)
    try {
      await onProgress({ course, status: nextStatus })
    } catch {
      setCourseStatus(previous)
    } finally {
      setProgressSaving(false)
    }
  }

  const rawMatch = course.matching_percentage ?? course.score ?? 0
  const matchPercent = Math.min(100, Math.max(0, Number(rawMatch) || 0))

  const displayRating = hoverRating ?? rating

  return (
    // <div className="card flex flex-col gap-5">
    <div className="card flex flex-col gap-5 p-6 transition-all duration-200 hover:scale-[1.02] hover:shadow-lg hover:bg-[color-mix(in_oklab,var(--color-fg),transparent_96%)]">

      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-xs uppercase tracking-wide text-[color-mix(in_oklab,var(--color-fg),transparent_40%)]">
            <span>#{course.rank || 0}</span>
            <span>{course.source || "AI Curated"}</span>
          </div>
          <h3 className="text-lg font-semibold leading-snug">{course.title}</h3>
          {/* <p className="text-sm text-[color-mix(in_oklab,var(--color-fg),transparent_45%)]">
            {course.snippet}
          </p> */}
        </div>
        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${badgeClass}`}>
          {course.type === "free" ? "Free" : course.price ? `Paid · $${course.price}` : "Paid"}
        </span>
      </div>

      <div>
        <div className="flex items-center justify-between text-sm font-medium">
          <span>AI match confidence</span>
          <span>{matchPercent.toFixed(1)}%</span>
        </div>
        <div className="mt-1 h-2 rounded-full bg-[color-mix(in_oklab,var(--color-fg),transparent_90%)]">
          <div
            className="h-full rounded-full bg-[var(--color-primary)] transition-all"
            style={{ width: `${matchPercent}%` }}
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-2 text-xs text-[color-mix(in_oklab,var(--color-fg),transparent_40%)]">
        <span>{course.level}</span>
        <span>•</span>
        <span>{course.subject}</span>
      </div>

      <div className="flex items-center gap-3">
        <a
          href={course.url}
          target="_blank"
          rel="noreferrer"
          className="btn-primary px-3 py-1 text-sm"
        >
          View course
        </a>
        <label className="flex items-center gap-2 text-xs text-[color-mix(in_oklab,var(--color-fg),transparent_45%)]">
          <span>Status</span>
          <select
            className="rounded border px-2 py-1 text-xs bg-[var(--color-bg)]"
            value={courseStatus}
            onChange={handleStatusChange}
            disabled={progressSaving}
          >
            <option value="not_started">Not started</option>
            <option value="in_progress">In progress</option>
            <option value="completed">Completed</option>
          </select>
        </label>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-2">
        <label className="text-sm font-medium">How relevant was this suggestion?</label>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
          <div
            className="flex items-center gap-1"
            role="radiogroup"
            aria-label="Rate this recommendation"
          >
            {[1, 2, 3, 4, 5].map((value) => {
              const active = value <= displayRating
              return (
                <button
                  key={value}
                  type="button"
                  className={`transition-colors ${
                    active
                      ? "text-yellow-400 hover:text-yellow-300"
                      : "text-[color-mix(in_oklab,var(--color-fg),transparent_80%)] hover:text-yellow-200"
                  }`}
                  onClick={() => setRating(value)}
                  onMouseEnter={() => setHoverRating(value)}
                  onMouseLeave={() => setHoverRating(null)}
                  aria-label={`${value} star${value > 1 ? "s" : ""}`}
                >
                  <StarIcon filled={active} />
                </button>
              )
            })}
          </div>
          <span className="text-xs text-[color-mix(in_oklab,var(--color-fg),transparent_40%)]">
            {rating ? `${rating} out of 5` : "Not rated yet"}
          </span>
          <textarea
            className="flex-1 rounded-md border px-3 py-2 text-sm bg-[var(--color-bg)]"
            rows={2}
            placeholder="Optional feedback to refine future picks"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
          />
          <button
            type="submit"
            className="btn-primary px-4 py-2 text-sm"
            disabled={submitStatus === "saving"}
          >
            {submitStatus === "saving" ? "Saving..." : "Submit"}
          </button>
        </div>
        {submitStatus === "saved" && (
          <span className="text-xs text-green-600">
            Thanks! We'll tune your recommendations.
          </span>
        )}
        {submitStatus === "error" && (
          <span className="text-xs text-red-600">Unable to save feedback right now.</span>
        )}
      </form>
    </div>
  )
}

export default function Dashboard() {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [dashboard, setDashboard] = useState(null)
  const [recommendations, setRecommendations] = useState([])
  const [recommendationsPage, setRecommendationsPage] = useState(1)
  const [recommendationsHasMore, setRecommendationsHasMore] = useState(false)
  const [recommendationsLoading, setRecommendationsLoading] = useState(false)
  const [recommendationsError, setRecommendationsError] = useState("")
  const userId = useMemo(() => localStorage.getItem("user_id"), [])

  const loadDashboard = useCallback(async (withSpinner = true) => {
    if (!userId) return
    if (withSpinner) setLoading(true)
    setError("")
    try {
      const { data } = await api.get(`/dashboard/${userId}`)
      setDashboard(data)
      setRecommendations(data.recommendations ?? [])
      setRecommendationsPage(data.recommendations_page ?? 1)
      setRecommendationsHasMore(Boolean(data.recommendations_has_more))
      setRecommendationsError("")
    } catch (err) {
      setError(err.response?.data?.detail || "Unable to load your dashboard")
    } finally {
      setLoading(false)
    }
  }, [userId])

  useEffect(() => {
    loadDashboard()
  }, [loadDashboard])

  const profile = dashboard?.profile || {}

  const completionPercent = useMemo(() => {
    if (!dashboard?.completion_rate && dashboard?.completion_rate !== 0) return "--"
    return `${Math.round(dashboard.completion_rate * 100)}%`
  }, [dashboard])

  async function handleFeedback(payload) {
    if (!userId) return
    await api.post("/feedback", { ...payload, user_id: userId })
    await loadDashboard(false)
  }


  // Minutes Invested.........
  async function handleProgressUpdate({ course, status }) {
    if (!userId) return
    const estimated = Number(course.estimated_minutes) || 0
    const minutes =
      status === "completed"
        ? estimated || 60
        : status === "in_progress"
        ? Math.max(25, Math.round((estimated || 45) * 0.6))
        : Math.max(15, Math.round((estimated || 30) * 0.4))
    const performance =
      status === "completed" ? 1 : status === "in_progress" ? 0.7 : 0.4
    await api.post("/progress/update", {
      user_id: userId,
      course_id: course.course_id,
      status,
      subject: course.subject,
      title: course.title,
      minutes,
      performance_score: performance,
    })
    await loadDashboard(false)
  }

  const handleNextPage = useCallback(async () => {
    if (!userId) return
    const nextPage = recommendationsPage + 1
    setRecommendationsLoading(true)
    setRecommendationsError("")
    try {
      const { data } = await api.get(`/recommendations/${userId}`, {
        params: { limit: RECOMMENDATION_PAGE_SIZE, page: nextPage },
      })
      setRecommendations(data.items ?? [])
      setRecommendationsPage(data.page ?? nextPage)
      setRecommendationsHasMore(Boolean(data.has_more))
    } catch (err) {
      setRecommendationsError(
        err.response?.data?.detail || "Unable to load more recommendations",
      )
    } finally {
      setRecommendationsLoading(false)
    }
  }, [userId, recommendationsPage])

  const handlePrevPage = useCallback(async () => {
    if (!userId || recommendationsPage <= 1) return
    const prevPage = Math.max(1, recommendationsPage - 1)
    setRecommendationsLoading(true)
    setRecommendationsError("")
    try {
      const { data } = await api.get(`/recommendations/${userId}`, {
        params: { limit: RECOMMENDATION_PAGE_SIZE, page: prevPage },
      })
      setRecommendations(data.items ?? [])
      setRecommendationsPage(data.page ?? prevPage)
      setRecommendationsHasMore(Boolean(data.has_more))
    } catch (err) {
      setRecommendationsError(
        err.response?.data?.detail || "Unable to load more recommendations",
      )
    } finally {
      setRecommendationsLoading(false)
    }
  }, [userId, recommendationsPage])

  if (!userId)
    return (
      <section className="mx-auto max-w-5xl px-4 py-16 text-center">
        <h2 className="text-2xl font-semibold">
          Sign in to see your personalised dashboard
        </h2>
      </section>
    )

  if (loading)
    return (
      <section className="mx-auto max-w-6xl px-4 py-12">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[...Array(6)].map((_, index) => (
            <div
              key={index}
              className="card h-32 animate-pulse bg-[color-mix(in_oklab,var(--color-fg),transparent_95%)]"
            />
          ))}
        </div>
      </section>
    )

  if (error)
    return (
      <section className="mx-auto max-w-4xl px-4 py-12">
        <div className="card border-red-200 bg-red-50 text-red-700">
          <h2 className="text-lg font-semibold">
            We couldn't load your analytics
          </h2>
          <p className="mt-2 text-sm">{error}</p>
          <button onClick={loadDashboard} className="btn-primary mt-4 w-fit">
            Try again
          </button>
        </div>
      </section>
    )

  const stats = [
    {
      title: "Completion rate",
      value: completionPercent,
      caption: "Share of assigned lessons completed this week",
    },
    {
      title: "Active days",
      value: dashboard?.streak_days ?? "--",
      caption: "Current learning streak",
    },
    {
      title: "Lessons finished",
      value: dashboard?.lessons_completed ?? "--",
      caption: "Across the tracked period",
    },
    {
      title: "Minutes invested",
      value: dashboard?.minutes_this_week ?? "--",
      caption: "Total focus time logged",
    },
  ]

  const topRecommendation = recommendations?.[0]
  const topMatchValue = Number(
    topRecommendation?.matching_percentage ?? topRecommendation?.score ?? 0,
  )
  const topMatchLabel = Number.isFinite(topMatchValue)
    ? `${topMatchValue % 1 === 0 ? topMatchValue.toFixed(0) : topMatchValue.toFixed(1)}% match`
    : "0% match"

  return (
    <section className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 py-12">
      <header className="card flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <p className="text-sm text-[color-mix(in_oklab,var(--color-fg),transparent_45%)]">
            Welcome back,
          </p>
          <h1 className="text-3xl font-bold">{profile.name || "Student"}</h1>
          <p className="mt-1 text-sm text-[color-mix(in_oklab,var(--color-fg),transparent_40%)]">
            {profile.email}
          </p>
          {(profile.course_details || profile.branch || profile.academic_year) && (
            <div className="mt-3 grid gap-1 text-sm text-[color-mix(in_oklab,var(--color-fg),transparent_35%)] sm:grid-cols-3">
              {profile.course_details && (
                <div>
                  <span className="font-medium text-[var(--color-fg)]">Course:</span>{" "}
                  {profile.course_details}
                </div>
              )}
              {profile.branch && (
                <div>
                  <span className="font-medium text-[var(--color-fg)]">Branch:</span>{" "}
                  {profile.branch}
                </div>
              )}
              {profile.academic_year && (
                <div>
                  <span className="font-medium text-[var(--color-fg)]">Year:</span>{" "}
                  {profile.academic_year}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="w-full max-w-sm space-y-4">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-[color-mix(in_oklab,var(--color-fg),transparent_40%)]">
            Skill profile
          </h2>
          {profile.skills?.length ? (
            <div className="space-y-3">
              {dashboard.skill_alignment?.map((item) => (
                <SkillConfidence
                  key={item.skill}
                  skill={item.skill}
                  confidence={item.confidence}
                />
              ))}
            </div>
          ) : (
            <p className="text-sm text-[color-mix(in_oklab,var(--color-fg),transparent_45%)]">
              Add your skills in the profile tab to improve AI matching.
            </p>
          )}
        </div>

        <Link to="/profile" className="btn-primary self-start px-4 py-2 text-sm md:self-center">
          Update profile
        </Link>
      </header>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <StatCard key={stat.title} {...stat} />
        ))}
      </section>

      {/* Focus Areas Section — Chart Removed */}
      <section className="grid gap-4">
        <div className="card flex flex-col gap-3">
          <h3 className="text-lg font-semibold">Focus areas</h3>
          <p className="text-sm text-[color-mix(in_oklab,var(--color-fg),transparent_45%)]">
            Topics your study time has been leaning towards this week.
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {dashboard.focus_areas?.length ? (
              dashboard.focus_areas.map((item) => (
                <FocusPill key={item.name} item={item} />
              ))
            ) : (
              <span className="text-sm text-[color-mix(in_oklab,var(--color-fg),transparent_45%)]">
                Add interests to start seeing tailored focus areas.
              </span>
            )}
          </div>
          {dashboard.next_actions?.length > 0 && (
            <div className="mt-4">
              <h4 className="text-sm font-semibold uppercase tracking-wide text-[color-mix(in_oklab,var(--color-fg),transparent_40%)]">
                Next best actions
              </h4>
              <ul className="mt-2 space-y-2 text-sm text-[color-mix(in_oklab,var(--color-fg),transparent_40%)]">
                {dashboard.next_actions.map((action) => (
                  <li
                    key={action}
                    className="rounded-md bg-[color-mix(in_oklab,var(--color-fg),transparent_95%)] px-3 py-2"
                  >
                    {action}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </section>

      {/* AI Course Picks */}
      <section className="space-y-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-2xl font-semibold">AI-powered course picks</h2>
            <p className="text-sm text-[color-mix(in_oklab,var(--color-fg),transparent_45%)]">
              Ranked from highest predicted impact based on your skills and interests.
            </p>
          </div>
          <button onClick={loadDashboard} className="btn-primary self-start px-3 py-2 text-sm">
            Refresh recommendations
          </button>
        </div>

        {recommendations?.length ? (
          <>
            <div className="card border-dashed border-[color-mix(in_oklab,var(--color-fg),transparent_80%)] bg-[color-mix(in_oklab,var(--color-fg),transparent_95%)]">
              <p className="text-sm text-[color-mix(in_oklab,var(--color-fg),transparent_35%)]">
                Top recommendation
              </p>
              <h3 className="mt-1 text-xl font-semibold">
                {topRecommendation.title}
              </h3>
              <div className="mt-2 flex flex-wrap items-center gap-3 text-sm text-[color-mix(in_oklab,var(--color-fg),transparent_45%)]">
                <span>{topRecommendation.source || "AI Curated"}</span>
                <span>•</span>
                <span>{topMatchLabel}</span>
                <a
                  href={topRecommendation.url}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-primary px-3 py-1 text-sm"
                >
                  Start learning
                </a>
              </div>
            </div>

            <div className="grid gap-16 md:grid-cols-2 lg:grid-cols-2">
              {recommendations.map((course) => (
                <CourseCard
                  key={course.course_id}
                  course={course}
                  onFeedback={handleFeedback}
                  onProgress={handleProgressUpdate}
                />
              ))}
            </div>
            <div className="flex flex-col items-center gap-2">
              {recommendationsError && (
                <p className="text-xs text-red-600">{recommendationsError}</p>
              )}
              <div className="flex flex-col items-center gap-2 sm:flex-row">
                <button
                  onClick={handlePrevPage}
                  className="rounded-md border px-4 py-2 text-sm transition-colors hover:bg-[color-mix(in_oklab,var(--color-fg),transparent_92%)]"
                  disabled={recommendationsLoading || recommendationsPage <= 1}
                >
                  {recommendationsLoading ? "Loading..." : "Move to previous page"}
                </button>
                <button
                  onClick={handleNextPage}
                  className="btn-primary px-4 py-2 text-sm"
                  disabled={recommendationsLoading || !recommendationsHasMore}
                >
                  {recommendationsLoading ? "Loading..." : "Move to next page"}
                </button>
              </div>
              <p className="text-xs text-[color-mix(in_oklab,var(--color-fg),transparent_45%)]">
                Page {recommendationsPage}
                {!recommendationsHasMore && !recommendationsLoading ? " · End of results" : ""}
              </p>
            </div>
          </>
        ) : (
          <div className="card text-sm text-[color-mix(in_oklab,var(--color-fg),transparent_45%)]">
            We couldn't find recommendations yet. Update your skills and interests to unlock personalised picks.
          </div>
        )}
      </section>
    </section>
  )
}
