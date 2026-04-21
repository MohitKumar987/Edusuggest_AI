import { useCallback, useEffect, useMemo, useState } from "react"
import { api } from "../lib/api"

function formatDate(value) {
  if (!value) return "--"
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return "--"
  return date.toLocaleString()
}

function UserMeta({ label, value }) {
  return (
    <div className="rounded-md border border-[color-mix(in_oklab,var(--color-fg),transparent_86%)] bg-[color-mix(in_oklab,var(--color-bg),var(--color-fg)_2%)] px-3 py-2 text-sm">
      <span className="font-medium text-[var(--color-fg)]">{label}: </span>
      <span className="text-[color-mix(in_oklab,var(--color-fg),transparent_32%)]">
        {value || "--"}
      </span>
    </div>
  )
}

function StatCard({ label, value, hint }) {
  return (
    <div className="rounded-xl border border-[color-mix(in_oklab,var(--color-fg),transparent_84%)] bg-[color-mix(in_oklab,var(--color-bg),var(--color-fg)_2%)] p-4">
      <p className="text-xs uppercase tracking-wide text-[color-mix(in_oklab,var(--color-fg),transparent_40%)]">
        {label}
      </p>
      <p className="mt-1 text-2xl font-semibold">{value}</p>
      {hint ? (
        <p className="mt-1 text-xs text-[color-mix(in_oklab,var(--color-fg),transparent_42%)]">{hint}</p>
      ) : null}
    </div>
  )
}

const DEFAULT_FILTERS = {
  name: "",
  joinedWithin: "all",
}

export default function AdminDashboard() {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [users, setUsers] = useState([])
  const [totalUsers, setTotalUsers] = useState(0)
  const [platformUsers, setPlatformUsers] = useState(0)
  const [usersLastWeek, setUsersLastWeek] = useState(0)
  const [usersLastMonth, setUsersLastMonth] = useState(0)
  const [nameFilter, setNameFilter] = useState(DEFAULT_FILTERS.name)
  const [joinedFilter, setJoinedFilter] = useState(DEFAULT_FILTERS.joinedWithin)
  const [appliedFilters, setAppliedFilters] = useState(DEFAULT_FILTERS)

  const currentUser = useMemo(() => {
    try {
      const raw = localStorage.getItem("user")
      return raw ? JSON.parse(raw) : null
    } catch {
      return null
    }
  }, [])

  const loadUsers = useCallback(async (filters = DEFAULT_FILTERS) => {
    setLoading(true)
    setError("")

    try {
      const params = {
        joined_within: filters.joinedWithin || "all",
      }
      const trimmedName = filters.name.trim()
      if (trimmedName) {
        params.name = trimmedName
      }

      const { data } = await api.get("/admin/users", { params })
      setUsers(data.users || [])
      setTotalUsers(data.total_users || 0)
      setPlatformUsers(data.total_platform_users || 0)
      setUsersLastWeek(data.users_last_week || 0)
      setUsersLastMonth(data.users_last_month || 0)
      setAppliedFilters({
        name: data.applied_filters?.name ?? trimmedName,
        joinedWithin: data.applied_filters?.joined_within ?? (filters.joinedWithin || "all"),
      })
    } catch (err) {
      setError(err.response?.data?.detail || "Unable to load admin dashboard")
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (currentUser?.role === "admin") {
      loadUsers(DEFAULT_FILTERS)
    } else {
      setLoading(false)
    }
  }, [loadUsers, currentUser])

  const handleApplyFilters = () => {
    loadUsers({
      name: nameFilter,
      joinedWithin: joinedFilter,
    })
  }

  const handleClearFilters = () => {
    setNameFilter(DEFAULT_FILTERS.name)
    setJoinedFilter(DEFAULT_FILTERS.joinedWithin)
    loadUsers(DEFAULT_FILTERS)
  }

  const hasActiveFilters = Boolean(appliedFilters.name) || appliedFilters.joinedWithin !== "all"

  if (currentUser?.role !== "admin") {
    return (
      <section className="mx-auto max-w-4xl px-4 py-12">
        <div className="card border-red-200 bg-red-50 text-red-700">
          <h2 className="text-lg font-semibold">Admin access required</h2>
          <p className="mt-2 text-sm">
            This page is only available for admin accounts.
          </p>
        </div>
      </section>
    )
  }

  if (loading) {
    return (
      <section className="mx-auto max-w-7xl px-4 py-12">
        <p className="rounded-xl border border-[color-mix(in_oklab,var(--color-fg),transparent_85%)] bg-[color-mix(in_oklab,var(--color-bg),var(--color-fg)_2%)] px-4 py-3 text-sm text-[color-mix(in_oklab,var(--color-fg),transparent_35%)]">
          Loading admin data...
        </p>
      </section>
    )
  }

  if (error) {
    return (
      <section className="mx-auto max-w-7xl px-4 py-12">
        <div className="card border-red-200 bg-red-50 text-red-700">
          <h2 className="text-lg font-semibold">Unable to load admin dashboard</h2>
          <p className="mt-2 text-sm">{error}</p>
          <button onClick={() => loadUsers(appliedFilters)} className="btn-primary mt-4 w-fit">
            Try again
          </button>
        </div>
      </section>
    )
  }

  return (
    <section className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-10">
      <header
        className="rounded-2xl border border-[color-mix(in_oklab,var(--color-fg),transparent_84%)] p-6"
        style={{
          background:
            "linear-gradient(120deg, color-mix(in oklab, var(--color-primary), transparent 84%), color-mix(in oklab, var(--color-accent), transparent 88%), var(--color-bg))",
        }}
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Admin Dashboard</h1>
            <p className="mt-1 text-sm text-[color-mix(in_oklab,var(--color-fg),transparent_35%)]">
              View learner profiles, progress activity, and feedback in one place.
            </p>
          </div>
          <button onClick={() => loadUsers(appliedFilters)} className="btn-primary w-fit px-4 py-2 text-sm">
            Refresh
          </button>
        </div>
      </header>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total Users" value={platformUsers} hint="All registered learners" />
        <StatCard label="Filtered Results" value={totalUsers} hint={hasActiveFilters ? "After filter applied" : "No filter applied"} />
        <StatCard label="Joined Last 7 Days" value={usersLastWeek} />
        <StatCard label="Joined Last 30 Days" value={usersLastMonth} />
      </div>

      <section className="rounded-2xl border border-[color-mix(in_oklab,var(--color-fg),transparent_84%)] bg-[color-mix(in_oklab,var(--color-bg),var(--color-fg)_1%)] p-5">
        <div className="grid gap-3 md:grid-cols-[2fr_1fr_auto_auto] md:items-end">
          <label className="text-sm">
            <span className="mb-1 block font-medium">Search by user name</span>
            <input
              type="text"
              value={nameFilter}
              onChange={(event) => setNameFilter(event.target.value)}
              placeholder="Type user name..."
              className="w-full rounded-md border border-[color-mix(in_oklab,var(--color-fg),transparent_82%)] bg-[var(--color-bg)] px-3 py-2 text-sm outline-none focus:border-[var(--color-primary)]"
            />
          </label>

          <label className="text-sm">
            <span className="mb-1 block font-medium">Joined</span>
            <select
              value={joinedFilter}
              onChange={(event) => setJoinedFilter(event.target.value)}
              className="w-full rounded-md border border-[color-mix(in_oklab,var(--color-fg),transparent_82%)] bg-[var(--color-bg)] px-3 py-2 text-sm outline-none focus:border-[var(--color-primary)]"
            >
              <option value="all">All Time</option>
              <option value="week">Last Week</option>
              <option value="month">Last Month</option>
            </select>
          </label>

          <button onClick={handleApplyFilters} className="btn-primary h-[42px] px-4 text-sm">
            Apply Filter
          </button>

          <button
            onClick={handleClearFilters}
            className="h-[42px] rounded-md border border-[color-mix(in_oklab,var(--color-fg),transparent_75%)] px-4 text-sm"
          >
            Clear
          </button>
        </div>

        {hasActiveFilters ? (
          <p className="mt-3 text-xs text-[color-mix(in_oklab,var(--color-fg),transparent_42%)]">
            Active filter: {appliedFilters.name ? `name "${appliedFilters.name}"` : "all names"},{" "}
            {appliedFilters.joinedWithin === "all"
              ? "all join dates"
              : appliedFilters.joinedWithin === "week"
                ? "joined in last 7 days"
                : "joined in last 30 days"}
          </p>
        ) : null}
      </section>

      {users.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[color-mix(in_oklab,var(--color-fg),transparent_78%)] p-6 text-sm text-[color-mix(in_oklab,var(--color-fg),transparent_35%)]">
          No users found for current filters.
        </div>
      ) : (
        <div className="grid gap-5">
          {users.map((user) => (
            <article
              key={user.id}
              className="rounded-2xl border border-[color-mix(in_oklab,var(--color-fg),transparent_85%)] bg-[var(--color-bg)] p-5 shadow-[0_8px_24px_color-mix(in_oklab,var(--color-fg),transparent_92%)]"
            >
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="text-xl font-semibold">{user.name || "Unnamed user"}</h2>
                  <p className="text-sm text-[color-mix(in_oklab,var(--color-fg),transparent_38%)]">{user.email || "--"}</p>
                </div>
                <span className="w-fit rounded-full border border-[color-mix(in_oklab,var(--color-primary),transparent_40%)] bg-[color-mix(in_oklab,var(--color-primary),transparent_86%)] px-3 py-1 text-xs uppercase tracking-wide text-[var(--color-fg)]">
                  {user.role || "student"}
                </span>
              </div>

              <div className="mt-4 grid gap-2 md:grid-cols-2 xl:grid-cols-3">
                <UserMeta label="Skill level" value={user.skill_level} />
                <UserMeta label="Course" value={user.course_details} />
                <UserMeta label="Branch" value={user.branch} />
                <UserMeta label="Academic year" value={user.academic_year} />
                <UserMeta label="Joined" value={formatDate(user.created_at)} />
                <UserMeta label="Updated" value={formatDate(user.updated_at)} />
              </div>

              <div className="mt-5 space-y-2">
                <h3 className="text-base font-semibold">Watched / tracked courses</h3>
                {user.watched_courses?.length ? (
                  <div className="overflow-x-auto rounded-lg border border-[color-mix(in_oklab,var(--color-fg),transparent_84%)]">
                    <table className="min-w-full text-left text-sm">
                      <thead className="bg-[color-mix(in_oklab,var(--color-fg),transparent_94%)]">
                        <tr>
                          <th className="px-3 py-2">Course</th>
                          <th className="px-3 py-2">Status</th>
                          <th className="px-3 py-2">Minutes</th>
                          <th className="px-3 py-2">Updated</th>
                        </tr>
                      </thead>
                      <tbody>
                        {user.watched_courses.map((course, index) => (
                          <tr
                            key={`${user.id}-${course.course_id || index}-${index}`}
                            className="border-t border-[color-mix(in_oklab,var(--color-fg),transparent_90%)]"
                          >
                            <td className="px-3 py-2">{course.title || course.course_id || "--"}</td>
                            <td className="px-3 py-2">{course.status || "--"}</td>
                            <td className="px-3 py-2">{course.minutes ?? 0}</td>
                            <td className="px-3 py-2">{formatDate(course.updated_at)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="text-sm text-[color-mix(in_oklab,var(--color-fg),transparent_35%)]">
                    No progress entries yet.
                  </p>
                )}
              </div>

              <div className="mt-5 space-y-2">
                <h3 className="text-base font-semibold">Feedback</h3>
                {user.feedback?.length ? (
                  <div className="grid gap-2">
                    {user.feedback.map((item, index) => (
                      <div
                        key={`${user.id}-feedback-${item.course_id || index}-${index}`}
                        className="rounded-md border border-[color-mix(in_oklab,var(--color-fg),transparent_85%)] bg-[color-mix(in_oklab,var(--color-bg),var(--color-fg)_2%)] px-3 py-2 text-sm"
                      >
                        <div className="font-medium">
                          {item.course_id || "Unknown course"} - {item.rating || "--"}/5
                        </div>
                        <div className="text-[color-mix(in_oklab,var(--color-fg),transparent_35%)]">
                          {item.comment || "No comment"}
                        </div>
                        <div className="text-xs text-[color-mix(in_oklab,var(--color-fg),transparent_45%)]">
                          {formatDate(item.created_at)}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-[color-mix(in_oklab,var(--color-fg),transparent_35%)]">
                    No feedback submitted yet.
                  </p>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  )
}
