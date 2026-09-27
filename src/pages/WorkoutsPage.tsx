import { Link } from 'react-router-dom'
import { Dumbbell, ArrowLeft, BookOpen } from 'lucide-react'

export const WorkoutsPage = () => {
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
        <span className="text-sm text-zinc-300">Workouts</span>
      </div>

      <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-8 backdrop-blur-sm">
        <div className="flex items-center justify-between gap-4 mb-4 flex-wrap">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              <Dumbbell className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-zinc-100">Workouts</h1>
              <p className="text-xs text-zinc-400">Route: <code className="text-emerald-400">/workouts</code></p>
            </div>
          </div>

          <Link
            to="/exercises"
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-emerald-400 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/20 rounded-lg transition"
          >
            <BookOpen className="h-4 w-4" />
            Exercise Library
          </Link>
        </div>

        <div className="rounded-lg border border-dashed border-zinc-800 bg-zinc-950/40 p-8 text-center">
          <p className="text-sm text-zinc-300 font-medium">Workouts Module Placeholder</p>
          <p className="mt-1 text-xs text-zinc-500 max-w-md mx-auto">
            Workout routines, live tracking, sets/reps logging, and rest timer features will be added here in upcoming tasks.
          </p>
        </div>
      </div>
    </div>
  )
}
