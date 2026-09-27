import { Link } from 'react-router-dom'
import { Dumbbell, Calendar, TrendingUp, User, BookOpen } from 'lucide-react'
import { useAuth } from '../features/auth/useAuth'

export const HomePage = () => {
  const { user } = useAuth()
  const displayName = (user?.user_metadata?.name as string | undefined) || 'there'

  return (
    <div className="space-y-8 max-w-4xl mx-auto">
      {/* Header section */}
      <div className="border border-zinc-800 rounded-xl bg-zinc-900/50 p-6 md:p-8 backdrop-blur-sm">
        <h1 className="text-3xl font-extrabold tracking-tight text-zinc-100 sm:text-4xl">
          Welcome back, {displayName}
        </h1>
        <p className="mt-3 text-base text-zinc-400 leading-relaxed max-w-2xl">
          Track your workouts, monitor your progress, and achieve your fitness goals with ProgressFit.
        </p>
      </div>

      {/* Quick Navigation Grid */}
      <div className="space-y-4">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-zinc-400">
          Quick Access
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <Link
            to="/workouts"
            className="group block p-5 rounded-lg border border-zinc-800 bg-zinc-900/40 hover:border-emerald-500/30 hover:bg-zinc-900/80 transition"
          >
            <div className="flex items-center gap-3 mb-2 text-emerald-400 group-hover:text-emerald-300">
              <Dumbbell className="h-5 w-5" />
              <span className="font-semibold text-zinc-200 group-hover:text-white">Workouts</span>
            </div>
            <p className="text-xs text-zinc-400">
              Start a new workout session or manage your templates.
            </p>
          </Link>

          <Link
            to="/exercises"
            className="group block p-5 rounded-lg border border-zinc-800 bg-zinc-900/40 hover:border-emerald-500/30 hover:bg-zinc-900/80 transition"
          >
            <div className="flex items-center gap-3 mb-2 text-emerald-400 group-hover:text-emerald-300">
              <BookOpen className="h-5 w-5" />
              <span className="font-semibold text-zinc-200 group-hover:text-white">Exercises</span>
            </div>
            <p className="text-xs text-zinc-400">
              Browse standard movements or create custom exercises.
            </p>
          </Link>

          <Link
            to="/history"
            className="group block p-5 rounded-lg border border-zinc-800 bg-zinc-900/40 hover:border-blue-500/30 hover:bg-zinc-900/80 transition"
          >
            <div className="flex items-center gap-3 mb-2 text-blue-400 group-hover:text-blue-300">
              <Calendar className="h-5 w-5" />
              <span className="font-semibold text-zinc-200 group-hover:text-white">History</span>
            </div>
            <p className="text-xs text-zinc-400">
              View your completed workouts and session history.
            </p>
          </Link>

          <Link
            to="/progress"
            className="group block p-5 rounded-lg border border-zinc-800 bg-zinc-900/40 hover:border-purple-500/30 hover:bg-zinc-900/80 transition"
          >
            <div className="flex items-center gap-3 mb-2 text-purple-400 group-hover:text-purple-300">
              <TrendingUp className="h-5 w-5" />
              <span className="font-semibold text-zinc-200 group-hover:text-white">Progress</span>
            </div>
            <p className="text-xs text-zinc-400">
              Track your progressive overload and personal records.
            </p>
          </Link>

          <Link
            to="/profile"
            className="group block p-5 rounded-lg border border-zinc-800 bg-zinc-900/40 hover:border-amber-500/30 hover:bg-zinc-900/80 transition"
          >
            <div className="flex items-center gap-3 mb-2 text-amber-400 group-hover:text-amber-300">
              <User className="h-5 w-5" />
              <span className="font-semibold text-zinc-200 group-hover:text-white">Profile</span>
            </div>
            <p className="text-xs text-zinc-400">
              Manage your account settings and preferences.
            </p>
          </Link>
        </div>
      </div>
    </div>
  )
}
