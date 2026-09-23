import { Outlet } from 'react-router-dom'
import { Navbar } from './Navbar'

export const AppLayout = () => {
  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col font-sans selection:bg-emerald-500/20 selection:text-emerald-300">
      <Navbar />
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 py-8 sm:px-6">
        <Outlet />
      </main>
      <footer className="border-t border-zinc-900 py-6 text-center text-xs text-zinc-500">
        <p>ProgressFit &bull; Responsive Workout &amp; Progressive Overload Platform</p>
      </footer>
    </div>
  )
}
