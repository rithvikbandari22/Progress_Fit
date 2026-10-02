import { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import {
  CheckCircle2,
  XCircle,
  Clock,
  Dumbbell,
  TrendingUp,
  ArrowLeft,
  Loader2,
  AlertCircle,
  Activity,
} from 'lucide-react'
import { useAuth } from '../features/auth/useAuth'
import { fetchWorkoutSummary } from '../features/workouts/workoutService'
import type { WorkoutSummaryData } from '../features/workouts/types'

function formatDuration(totalSeconds: number): string {
  if (totalSeconds <= 0) return '0m'
  const h = Math.floor(totalSeconds / 3600)
  const m = Math.floor((totalSeconds % 3600) / 60)
  if (h > 0) return `${h}h ${m}m`
  return `${m}m`
}

export const WorkoutSummaryPage = () => {
  const { id } = useParams<{ id: string }>()
  const { user } = useAuth()

  const [summary, setSummary] = useState<WorkoutSummaryData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!id || !user) return
    let ignore = false

    fetchWorkoutSummary(id, user.id).then(({ data, error: err }) => {
      if (ignore) return
      setLoading(false)
      if (err || !data) {
        setError(err || 'Workout not found.')
      } else {
        setSummary(data)
      }
    })

    return () => { ignore = true }
  }, [id, user])

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-zinc-400 gap-3">
        <Loader2 className="h-8 w-8 animate-spin text-emerald-400" />
        <p className="text-sm">Loading summary…</p>
      </div>
    )
  }

  if (error || !summary) {
    return (
      <div className="max-w-xl mx-auto py-16 space-y-4 text-center">
        <AlertCircle className="h-10 w-10 text-red-400 mx-auto" />
        <p className="text-sm text-red-300">{error || 'Workout not found.'}</p>
        <Link
          to="/workouts"
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg bg-zinc-800 text-zinc-200 hover:bg-zinc-700 transition"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Workouts
        </Link>
      </div>
    )
  }

  const { workout, exercises, totalCompletedSets, totalVolume } = summary
  const isAbandoned = workout.status === 'abandoned'

  return (
    <div className="space-y-6 max-w-3xl mx-auto pb-12">
      {/* Header */}
      <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-6 backdrop-blur-sm text-center space-y-3">
        <div className="flex justify-center">
          {isAbandoned ? (
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-red-500/10 text-red-400 border border-red-500/20">
              <XCircle className="h-7 w-7" />
            </div>
          ) : (
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              <CheckCircle2 className="h-7 w-7" />
            </div>
          )}
        </div>

        <h1 className="text-2xl font-extrabold tracking-tight text-zinc-100">
          {isAbandoned ? 'Workout Abandoned' : 'Workout Complete!'}
        </h1>

        <p className="text-lg font-bold text-zinc-200">{workout.name}</p>

        {/* Status Badge */}
        <div className="flex justify-center">
          <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border ${
            isAbandoned
              ? 'border-red-500/30 bg-red-500/10 text-red-400'
              : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400'
          }`}>
            {isAbandoned ? (
              <><XCircle className="h-3 w-3" /> Abandoned</>
            ) : (
              <><CheckCircle2 className="h-3 w-3" /> Completed</>
            )}
          </span>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-3 gap-3">
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-4 text-center space-y-1.5">
          <Clock className="h-5 w-5 text-emerald-400 mx-auto" />
          <p className="text-xl font-bold text-zinc-100 font-mono">
            {formatDuration(workout.duration || 0)}
          </p>
          <p className="text-[11px] text-zinc-500 uppercase font-semibold tracking-wider">Duration</p>
        </div>

        <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-4 text-center space-y-1.5">
          <Activity className="h-5 w-5 text-emerald-400 mx-auto" />
          <p className="text-xl font-bold text-zinc-100 font-mono">
            {totalCompletedSets}
          </p>
          <p className="text-[11px] text-zinc-500 uppercase font-semibold tracking-wider">Sets Done</p>
        </div>

        <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-4 text-center space-y-1.5">
          <TrendingUp className="h-5 w-5 text-emerald-400 mx-auto" />
          <p className="text-xl font-bold text-zinc-100 font-mono">
            {totalVolume > 0 ? totalVolume.toLocaleString() : '—'}
          </p>
          <p className="text-[11px] text-zinc-500 uppercase font-semibold tracking-wider">Volume (lbs)</p>
        </div>
      </div>

      {/* Exercise Breakdown */}
      <div className="space-y-3">
        <h2 className="text-sm font-bold text-zinc-200 flex items-center gap-2">
          <Dumbbell className="h-4 w-4 text-emerald-400" />
          Exercise Breakdown
        </h2>

        {exercises.length === 0 ? (
          <div className="rounded-xl border border-dashed border-zinc-800 bg-zinc-900/30 p-8 text-center">
            <p className="text-xs text-zinc-500">No exercises were performed in this workout.</p>
          </div>
        ) : (
          exercises.map((ex) => (
            <div
              key={ex.exerciseId}
              className="rounded-xl border border-zinc-800/80 bg-zinc-900/40 p-4 space-y-2.5"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-bold text-zinc-100">{ex.exerciseName}</p>
                  <p className="text-[11px] text-emerald-400 font-medium">{ex.category}</p>
                </div>
                <div className="text-right">
                  <p className="text-xs font-semibold text-zinc-300">
                    {ex.completedSets.length} {ex.completedSets.length === 1 ? 'set' : 'sets'}
                  </p>
                  {ex.exerciseVolume > 0 && (
                    <p className="text-[11px] text-zinc-500">
                      {ex.exerciseVolume.toLocaleString()} lbs vol
                    </p>
                  )}
                </div>
              </div>

              {/* Set details */}
              {ex.completedSets.length > 0 && (
                <div className="space-y-1">
                  {ex.completedSets.map((s, idx) => (
                    <div
                      key={s.id || idx}
                      className="flex items-center gap-3 text-xs text-zinc-300 bg-zinc-800/40 rounded-lg px-3 py-1.5"
                    >
                      <span className="font-mono text-zinc-500 w-5 text-center">{s.set_number}</span>
                      <span className={`text-[10px] font-medium px-1.5 py-0.5 rounded ${
                        s.set_type === 'warmup' ? 'text-amber-400 bg-amber-500/10' :
                        s.set_type === 'drop' ? 'text-blue-400 bg-blue-500/10' :
                        s.set_type === 'failure' ? 'text-red-400 bg-red-500/10' :
                        'text-zinc-400 bg-zinc-700/40'
                      }`}>
                        {s.set_type}
                      </span>
                      <span className="text-zinc-200 font-medium">
                        {s.weight != null ? `${s.weight} lbs` : '—'}
                      </span>
                      <span className="text-zinc-500">×</span>
                      <span className="text-zinc-200 font-medium">
                        {s.reps != null ? `${s.reps} reps` : '—'}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))
        )}
      </div>

      {/* Navigation */}
      <div className="flex flex-wrap items-center justify-center gap-3 pt-3 border-t border-zinc-800/60">
        <Link
          to="/workouts"
          className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold rounded-xl bg-zinc-800 text-zinc-200 hover:bg-zinc-700 transition"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Workouts
        </Link>
        <Link
          to="/history"
          className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20 transition"
        >
          View in History
        </Link>
      </div>
    </div>
  )
}
