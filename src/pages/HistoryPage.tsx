import { Link } from 'react-router-dom'
import { Calendar, ArrowLeft } from 'lucide-react'

export const HistoryPage = () => {
  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <Link
          to="/home"
          className="inline-flex items-center gap-1 text-sm text-zinc-400 hover:text-zinc-200 transition"
        >
          <ArrowLeft className="h-4 w-4" />
          Home
        </Link>
        <span className="text-zinc-600">/</span>
        <span className="text-sm text-zinc-300">History</span>
      </div>

      <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-8 backdrop-blur-sm">
        <div className="flex items-center gap-3 mb-4">
          <div className="p-2.5 rounded-lg bg-blue-500/10 text-blue-400 border border-blue-500/20">
            <Calendar className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-zinc-100">Workout History</h1>
            <p className="text-xs text-zinc-400">Route: <code className="text-blue-400">/history</code></p>
          </div>
        </div>

        <div className="rounded-lg border border-dashed border-zinc-800 bg-zinc-950/40 p-8 text-center">
          <p className="text-sm text-zinc-300 font-medium">History Module Placeholder</p>
          <p className="mt-1 text-xs text-zinc-500 max-w-md mx-auto">
            Calendar view of past sessions, completed volume logs, and workout notes will be available here.
          </p>
        </div>
      </div>
    </div>
  )
}
