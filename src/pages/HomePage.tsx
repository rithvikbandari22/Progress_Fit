import { Link } from 'react-router-dom'
import { Dumbbell, Calendar, TrendingUp, User, LogIn, CheckCircle2, ShieldAlert } from 'lucide-react'
import { env } from '../config/env'

export const HomePage = () => {
  return (
    <div className="space-y-8 max-w-4xl mx-auto">
      {/* Header section */}
      <div className="border border-zinc-800 rounded-xl bg-zinc-900/50 p-6 md:p-8 backdrop-blur-sm">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-medium mb-4">
          <CheckCircle2 className="h-3.5 w-3.5" />
          Foundation Scaffold Active
        </div>
        <h1 className="text-3xl font-extrabold tracking-tight text-zinc-100 sm:text-4xl">
          ProgressFit
        </h1>
        <p className="mt-3 text-base text-zinc-400 leading-relaxed max-w-2xl">
          Welcome to the foundation of ProgressFit &mdash; a responsive workout tracking and progressive overload web application. The core project infrastructure, routing, styling, and scalable feature structure are ready.
        </p>
      </div>

      {/* Route Verification Grid */}
      <div className="space-y-4">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-zinc-400">
          Verify Application Routes
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <Link
            to="/workouts"
            className="group block p-5 rounded-lg border border-zinc-800 bg-zinc-900/40 hover:border-zinc-700 hover:bg-zinc-900/80 transition"
          >
            <div className="flex items-center gap-3 mb-2 text-emerald-400 group-hover:text-emerald-300">
              <Dumbbell className="h-5 w-5" />
              <span className="font-semibold text-zinc-200 group-hover:text-white">/workouts</span>
            </div>
            <p className="text-xs text-zinc-400">
              Placeholder route for routine logging and active sessions.
            </p>
          </Link>

          <Link
            to="/history"
            className="group block p-5 rounded-lg border border-zinc-800 bg-zinc-900/40 hover:border-zinc-700 hover:bg-zinc-900/80 transition"
          >
            <div className="flex items-center gap-3 mb-2 text-blue-400 group-hover:text-blue-300">
              <Calendar className="h-5 w-5" />
              <span className="font-semibold text-zinc-200 group-hover:text-white">/history</span>
            </div>
            <p className="text-xs text-zinc-400">
              Placeholder route for session history and completed workouts.
            </p>
          </Link>

          <Link
            to="/progress"
            className="group block p-5 rounded-lg border border-zinc-800 bg-zinc-900/40 hover:border-zinc-700 hover:bg-zinc-900/80 transition"
          >
            <div className="flex items-center gap-3 mb-2 text-purple-400 group-hover:text-purple-300">
              <TrendingUp className="h-5 w-5" />
              <span className="font-semibold text-zinc-200 group-hover:text-white">/progress</span>
            </div>
            <p className="text-xs text-zinc-400">
              Placeholder route for progressive overload charts and PR metrics.
            </p>
          </Link>

          <Link
            to="/profile"
            className="group block p-5 rounded-lg border border-zinc-800 bg-zinc-900/40 hover:border-zinc-700 hover:bg-zinc-900/80 transition"
          >
            <div className="flex items-center gap-3 mb-2 text-amber-400 group-hover:text-amber-300">
              <User className="h-5 w-5" />
              <span className="font-semibold text-zinc-200 group-hover:text-white">/profile</span>
            </div>
            <p className="text-xs text-zinc-400">
              Placeholder route for user profile, settings, and metrics.
            </p>
          </Link>

          <Link
            to="/login"
            className="group block p-5 rounded-lg border border-zinc-800 bg-zinc-900/40 hover:border-zinc-700 hover:bg-zinc-900/80 transition"
          >
            <div className="flex items-center gap-3 mb-2 text-rose-400 group-hover:text-rose-300">
              <LogIn className="h-5 w-5" />
              <span className="font-semibold text-zinc-200 group-hover:text-white">/login</span>
            </div>
            <p className="text-xs text-zinc-400">
              Placeholder route for future authentication screens.
            </p>
          </Link>
        </div>
      </div>

      {/* Technical Status & Integration Guard */}
      <div className="border border-zinc-800/80 rounded-lg bg-zinc-950/60 p-4 flex items-start gap-3 text-xs text-zinc-400">
        <ShieldAlert className="h-4 w-4 text-zinc-500 mt-0.5 shrink-0" />
        <div>
          <span className="font-medium text-zinc-300">Foundation Mode:</span> Supabase environment variable support is configured in{' '}
          <code className="text-zinc-300 bg-zinc-900 px-1 py-0.5 rounded">.env.example</code> &amp;{' '}
          <code className="text-zinc-300 bg-zinc-900 px-1 py-0.5 rounded">src/config/env.ts</code> ({env.supabaseUrl ? 'configured' : 'placeholder mode'}). Backend database and auth connection are intentionally deferred to future milestones.
        </div>
      </div>
    </div>
  )
}
