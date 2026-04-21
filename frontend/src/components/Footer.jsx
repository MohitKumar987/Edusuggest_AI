export default function Footer() {
  return (
    <footer className="mt-12 border-t border-[color-mix(in_oklab,var(--color-fg),transparent_85%)]">
      <div className="mx-auto max-w-6xl px-4 py-6 text-sm flex items-center justify-between">
        <span>© {new Date().getFullYear()} AI Learning</span>
        <span className="text-[color-mix(in_oklab,var(--color-fg),transparent_35%)]">Built with FastAPI + React</span>
      </div>
    </footer>
  )
}
