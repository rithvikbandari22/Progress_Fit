import { useState, useEffect, useMemo } from 'react'
import { useParams, Link } from 'react-router-dom'
import {
  ArrowLeft,
  Calendar,
  Clock,
  Dumbbell,
  Layers,
  TrendingUp,
  CheckCircle2,
  XCircle,
  Play,
  Loader2,
  AlertCircle,
  History,
  Check,
} from 'lucide-react'
import { useAuth } from '../features/auth/useAuth'
import {
  fetchWorkoutById,
  calculateWorkoutTotals,
  type Workout,
} from '../features/workouts'
import { ExerciseHistoryModal } from '../features/workouts/components/ExerciseHistoryModal'

function formatDuration(totalSeconds: number | null): string {
  if (!totalSeconds || totalSeconds <= 0) return '0m'
  const h = Math.floor(totalSeconds / 3600)
  const m = Math.floor((totalSeconds % 3600) / 60)
  if (h > 0) return `${h}h ${m}m`
  return `${m}m`
}

function formatFullDateTime(isoString: string | null): string {
  if (!isoString) return '—'
  try {
    const d = new Date(isoString)
    return d.toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    })
  } catch {
    return isoString
  }
}

export const WorkoutDetailPage = () => {
  const { id } = useParams<{ id: string }>()
  const { user } = useAuth()

  const [workout, setWorkout] = useState<Workout | null>(null)
  const [loading, setLoading] = useState(Boolean(id && user))
  const [error, setError] = useState<string | null>(null)

  // Exercise history modal state
  const [historyModalExerciseId, setHistoryModalExerciseId] = useState<string | null>(null)

  useEffect(() => {
    if (!id || !user) return

    let ignore = false

    const loadWorkout = async () => {
      setLoading(true)
      setError(null)
      setWorkout(null)
      try {
        const { data, error: err } = await fetchWorkoutById(id, user.id)
        if (ignore) return
        if (err || !data) {
          setError(err || 'Workout not found or access denied.')
        } else {
          setWorkout(data)
        }
      } catch (err) {
        if (ignore) return
        setError(
          err instanceof Error && err.message
            ? err.message
            : 'Failed to load workout details.'
        )
      } finally {
        if (!ignore) {
          setLoading(false)
        }
      }
    }

    void loadWorkout()

    return () => {
      ignore = true
      setLoading(false)
    }
  }, [id, user])

  const totals = useMemo(() => {
    if (!workout) return { totalExercises: 0, totalSets: 0, completedSets: 0, totalVolume: 0 }
    return calculateWorkoutTotals(workout)
  }, [workout])

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-zinc-400 gap-3">
        <Loader2 className="h-8 w-8 animate-spin text-emerald-400" />
        <p className="text-sm">Loading workout details…</p>
      </div>
    )
  }

  if (error || !workout) {
    return (
      <div className="max-w-xl mx-auto py-16 space-y-4 text-center">
        <AlertCircle className="h-10 w-10 text-red-400 mx-auto" />
        <p className="text-sm text-red-300">{error || 'Workout not found.'}</p>
        <Link
          to="/history"
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg bg-zinc-800 text-zinc-200 hover:bg-zinc-700 transition"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to History
        </Link>
      </div>
    )
  }

  const isCompleted = workout.status === 'completed'
  const isAbandoned = workout.status === 'abandoned'
  const isInProgress = workout.status === 'in_progress'
  const exercises = workout.workout_exercises || []

  return (
    <div className="space-y-6 max-w-4xl mx-auto pb-12">
      {/* Back button */}
      <div>
        <Link
          to="/history"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-400 hover:text-zinc-100 transition"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Workout History</span>
        </Link>
      </div>

      {/* In Progress Notice */}
      {isInProgress && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-amber-500/40 bg-amber-950/40 p-4 backdrop-blur-sm shadow-sm animate-in fade-in duration-200">
          <div className="flex items-center gap-3">
            <span className="relative flex h-3 w-3">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-3 w-3 bg-amber-500" />
            </span>
            <div>
              <p className="text-sm font-bold text-zinc-100">
                This workout session is currently active
              </p>
              <p className="text-xs text-zinc-400">
                You can continue recording sets or complete this session in the active workout tracker.
              </p>
            </div>
          </div>
          <Link
            to={`/workouts/active/${workout.id}`}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-bold rounded-lg bg-emerald-600 text-white hover:bg-emerald-500 transition shadow-sm shrink-0"
          >
            <Play className="h-3.5 w-3.5 fill-current" />
            Resume Workout
          </Link>
        </div>
      )}

      {/* Main Header Card */}
      <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-6 backdrop-blur-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2.5 mb-1.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 shrink-0">
                <Dumbbell className="h-5 w-5" />
              </div>
              <h1 className="text-2xl font-extrabold tracking-tight text-zinc-100 sm:text-3xl">
                {workout.name}
              </h1>
            </div>
            {workout.template_id && (
              <p className="text-xs text-zinc-500">Performed from saved workout template</p>
            )}
          </div>

          <div className="flex items-center gap-2 self-start shrink-0">
            {isCompleted && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border border-emerald-500/30 bg-emerald-500/10 text-emerald-400">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Completed
              </span>
            )}
            {isAbandoned && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border border-red-500/30 bg-red-500/10 text-red-400">
                <XCircle className="h-3.5 w-3.5" />
                Abandoned
              </span>
            )}
            {isInProgress && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border border-amber-500/30 bg-amber-500/10 text-amber-400">
                <Play className="h-3.5 w-3.5 fill-current" />
                In Progress
              </span>
            )}
          </div>
        </div>

        {/* Timestamps */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-zinc-400 pt-2 border-t border-zinc-800/80">
          <div className="flex items-center gap-2">
            <Calendar className="h-3.5 w-3.5 text-zinc-500 shrink-0" />
            <span>Started: <strong className="text-zinc-200">{formatFullDateTime(workout.started_at)}</strong></span>
          </div>
          <div className="flex items-center gap-2">
            <Clock className="h-3.5 w-3.5 text-zinc-500 shrink-0" />
            <span>
              {isCompleted ? 'Finished: ' : 'Completed at: '}
              <strong className="text-zinc-200">
                {workout.completed_at ? formatFullDateTime(workout.completed_at) : (isInProgress ? 'Still in progress' : '—')}
              </strong>
            </span>
          </div>
        </div>
      </div>

      {/* Metrics Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-4 text-center space-y-1.5">
          <Clock className="h-5 w-5 text-emerald-400 mx-auto" />
          <p className="text-xl font-bold text-zinc-100 font-mono">
            {formatDuration(workout.duration)}
          </p>
          <p className="text-[11px] text-zinc-500 uppercase font-semibold tracking-wider">Duration</p>
        </div>

        <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-4 text-center space-y-1.5">
          <Dumbbell className="h-5 w-5 text-emerald-400 mx-auto" />
          <p className="text-xl font-bold text-zinc-100 font-mono">
            {totals.totalExercises}
          </p>
          <p className="text-[11px] text-zinc-500 uppercase font-semibold tracking-wider">Exercises</p>
        </div>

        <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-4 text-center space-y-1.5">
          <Layers className="h-5 w-5 text-emerald-400 mx-auto" />
          <p className="text-xl font-bold text-zinc-100 font-mono">
            {totals.completedSets}/{totals.totalSets}
          </p>
          <p className="text-[11px] text-zinc-500 uppercase font-semibold tracking-wider">Sets Completed</p>
        </div>

        <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-4 text-center space-y-1.5">
          <TrendingUp className="h-5 w-5 text-emerald-400 mx-auto" />
          <p className="text-xl font-bold text-zinc-100 font-mono">
            {totals.totalVolume > 0 ? totals.totalVolume.toLocaleString() : '—'}
          </p>
          <p className="text-[11px] text-zinc-500 uppercase font-semibold tracking-wider">Total Volume (lbs)</p>
        </div>
      </div>

      {/* Exercises & Performed Sets Detail */}
      <div className="space-y-4">
        <h2 className="text-base font-bold text-zinc-100 flex items-center gap-2">
          <Dumbbell className="h-4 w-4 text-emerald-400" />
          <span>Recorded Exercise Performance</span>
        </h2>

        {exercises.length === 0 ? (
          <div className="rounded-xl border border-dashed border-zinc-800 bg-zinc-900/30 p-8 text-center">
            <p className="text-xs text-zinc-500">No exercises were logged in this workout.</p>
          </div>
        ) : (
          exercises.map((we, index) => {
            const exercise = we.exercise
            const sets = we.sets || []
            const completedSets = sets.filter((s) => s.completed)
            let exerciseVolume = 0
            for (const s of completedSets) {
              if (s.weight && s.reps && s.weight > 0 && s.reps > 0) {
                exerciseVolume += Number(s.weight) * Number(s.reps)
              }
            }

            return (
              <div
                key={we.id}
                className="rounded-xl border border-zinc-800/80 bg-zinc-900/40 p-5 space-y-4"
              >
                {/* Exercise Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-zinc-800/60 pb-3">
                  <div className="flex items-center gap-3">
                    <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-zinc-800 text-xs font-mono font-bold text-zinc-400">
                      {index + 1}
                    </span>
                    <div>
                      <h3 className="text-base font-bold text-zinc-100">
                        {exercise?.name || 'Exercise'}
                      </h3>
                      <div className="flex items-center gap-2 mt-0.5">
                        {exercise?.muscle_group && (
                          <span className="text-[11px] font-medium text-emerald-400">
                            {exercise.muscle_group}
                          </span>
                        )}
                        {exercise?.equipment && (
                          <>
                            <span className="text-zinc-600">•</span>
                            <span className="text-[11px] text-zinc-400">
                              {exercise.equipment}
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 self-start sm:self-auto">
                    <div className="text-right text-xs">
                      <span className="text-zinc-300 font-semibold">
                        {completedSets.length}/{sets.length} sets
                      </span>
                      {exerciseVolume > 0 && (
                        <p className="text-[11px] text-zinc-500">
                          {exerciseVolume.toLocaleString()} lbs volume
                        </p>
                      )}
                    </div>

                    {/* View Exercise History button */}
                    <button
                      type="button"
                      onClick={() => setHistoryModalExerciseId(we.exercise_id)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-zinc-700/80 bg-zinc-800/80 text-zinc-200 hover:text-white hover:bg-zinc-700/80 transition shadow-sm"
                      title={`View full historical performance of ${exercise?.name}`}
                    >
                      <History className="h-3.5 w-3.5 text-emerald-400" />
                      <span>History</span>
                    </button>
                  </div>
                </div>

                {/* Performed Sets Table */}
                {sets.length === 0 ? (
                  <p className="text-xs text-zinc-500 italic">No sets recorded for this exercise.</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-zinc-800/80 text-[10px] uppercase font-semibold text-zinc-500 tracking-wider">
                          <th className="py-2 px-2.5 w-10 text-center">Set</th>
                          <th className="py-2 px-3">Type</th>
                          <th className="py-2 px-3 text-center">Weight</th>
                          <th className="py-2 px-3 text-center">Reps</th>
                          <th className="py-2 px-3 text-center">Volume</th>
                          <th className="py-2 px-3 text-center w-12">Done</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-800/40">
                        {sets.map((s) => {
                          const setVolume =
                            s.completed && s.weight && s.reps && s.weight > 0 && s.reps > 0
                              ? Number(s.weight) * Number(s.reps)
                              : 0

                          return (
                            <tr
                              key={s.id}
                              className={s.completed ? 'bg-zinc-800/20' : 'bg-transparent'}
                            >
                              <td className="py-2.5 px-2.5 text-center font-mono text-zinc-400 font-semibold">
                                {s.set_number}
                              </td>
                              <td className="py-2.5 px-3">
                                <span className={`text-[10px] font-medium px-2 py-0.5 rounded capitalize ${
                                  s.set_type === 'warmup' ? 'text-amber-400 bg-amber-500/10' :
                                  s.set_type === 'drop' ? 'text-blue-400 bg-blue-500/10' :
                                  s.set_type === 'failure' ? 'text-red-400 bg-red-500/10' :
                                  'text-zinc-300 bg-zinc-800'
                                }`}>
                                  {s.set_type}
                                </span>
                              </td>
                              <td className="py-2.5 px-3 text-center font-semibold text-zinc-100">
                                {s.weight != null ? `${s.weight} lbs` : '—'}
                              </td>
                              <td className="py-2.5 px-3 text-center font-semibold text-zinc-100">
                                {s.reps != null ? `${s.reps} reps` : '—'}
                              </td>
                              <td className="py-2.5 px-3 text-center font-mono text-zinc-400">
                                {setVolume > 0 ? `${setVolume.toLocaleString()} lbs` : '—'}
                              </td>
                              <td className="py-2.5 px-3 text-center">
                                <span className={`inline-flex h-5 w-5 items-center justify-center rounded-md ${
                                  s.completed
                                    ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                                    : 'bg-zinc-800/40 text-zinc-600 border border-zinc-700/40'
                                }`}>
                                  <Check className="h-3 w-3" />
                                </span>
                              </td>
                            </tr>
                          )
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )
          })
        )}
      </div>

      {/* Exercise History Modal */}
      <ExerciseHistoryModal
        isOpen={Boolean(historyModalExerciseId)}
        onClose={() => setHistoryModalExerciseId(null)}
        initialExerciseId={historyModalExerciseId}
      />
    </div>
  )
}
