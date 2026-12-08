import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import {
  X,
  History,
  Dumbbell,
  Calendar,
  Check,
  TrendingUp,
  Loader2,
  AlertCircle,
  ExternalLink,
} from 'lucide-react'
import { useAuth } from '../../auth/useAuth'
import { fetchExerciseHistory } from '../workoutService'
import { fetchExercises, type Exercise } from '../../exercises'
import type { ExerciseHistoryData } from '../types'

interface ExerciseHistoryModalProps {
  isOpen: boolean
  onClose: () => void
  initialExerciseId?: string | null
}

function formatDate(isoString: string): string {
  try {
    const d = new Date(isoString)
    return d.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    })
  } catch {
    return isoString
  }
}

export const ExerciseHistoryModal = ({
  isOpen,
  onClose,
  initialExerciseId,
}: ExerciseHistoryModalProps) => {
  const { user } = useAuth()

  const [allExercises, setAllExercises] = useState<Exercise[]>([])
  const [exercisesLoading, setExercisesLoading] = useState(false)
  const [exercisesError, setExercisesError] = useState<string | null>(null)
  const [selectedExerciseId, setSelectedExerciseId] = useState<string | null>(initialExerciseId || null)
  const [historyData, setHistoryData] = useState<ExerciseHistoryData | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Sync initialExerciseId when opened or changed
  useEffect(() => {
    if (initialExerciseId) {
      setSelectedExerciseId(initialExerciseId)
    }
  }, [initialExerciseId])

  // Load all exercises catalog once for the switcher dropdown
  useEffect(() => {
    if (!isOpen) return

    let ignore = false

    const loadExercises = async () => {
      setExercisesLoading(true)
      setExercisesError(null)
      try {
        const { data, error: err } = await fetchExercises()
        if (ignore) return
        if (err) {
          setExercisesError(err)
          return
        }
        const exercises = data || []
        setAllExercises(exercises)
        if (exercises.length > 0 && !initialExerciseId) {
          setSelectedExerciseId((prev) => prev || exercises[0].id)
        }
      } catch (err) {
        if (ignore) return
        setExercisesError(
          err instanceof Error && err.message
            ? err.message
            : 'Failed to load exercises.'
        )
      } finally {
        if (!ignore) {
          setExercisesLoading(false)
        }
      }
    }

    void loadExercises()

    return () => {
      ignore = true
      setExercisesLoading(false)
    }
  }, [isOpen, initialExerciseId])

  // Load exercise history whenever selectedExerciseId or user changes
  useEffect(() => {
    if (!isOpen || !selectedExerciseId || !user) return

    let ignore = false

    const loadHistory = async () => {
      setLoading(true)
      setError(null)
      setHistoryData(null)
      try {
        const { data, error: err } = await fetchExerciseHistory(selectedExerciseId, user.id)
        if (ignore) return
        if (err || !data) {
          setError(err || 'Failed to load exercise history.')
        } else {
          setHistoryData(data)
        }
      } catch (err) {
        if (ignore) return
        setError(
          err instanceof Error && err.message
            ? err.message
            : 'Failed to load exercise history.'
        )
      } finally {
        if (!ignore) {
          setLoading(false)
        }
      }
    }

    void loadHistory()

    return () => {
      ignore = true
      setLoading(false)
    }
  }, [isOpen, selectedExerciseId, user])

  if (!isOpen) return null

  const isLoading = loading || (exercisesLoading && !selectedExerciseId)
  const displayError = error || (!selectedExerciseId ? exercisesError : null)

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-zinc-950/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="flex flex-col w-full max-w-2xl max-h-[90vh] rounded-2xl border border-zinc-800 bg-zinc-900 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-4 sm:p-5 border-b border-zinc-800 bg-zinc-900/90 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 shrink-0">
              <History className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-bold text-zinc-100 flex items-center gap-2 truncate">
                Exercise Performance History
              </h2>
              <p className="text-xs text-zinc-400">
                Historical performance across all your workout sessions
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800 transition"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Exercise Switcher & Overview */}
        <div className="p-4 border-b border-zinc-800/80 bg-zinc-950/40 shrink-0 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1 flex-1 min-w-0">
              <label htmlFor="exercise-history-select" className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400 block">
                Select Exercise
              </label>
              <select
                id="exercise-history-select"
                value={selectedExerciseId || ''}
                onChange={(e) => setSelectedExerciseId(e.target.value || null)}
                disabled={allExercises.length === 0}
                className="w-full rounded-lg border border-zinc-700/80 bg-zinc-800/80 px-3 py-1.5 text-xs text-zinc-200 outline-none focus:border-emerald-500/50 disabled:opacity-60"
              >
                {allExercises.length === 0 ? (
                  historyData?.exercise ? (
                    <option value={historyData.exercise.id} className="bg-zinc-900 text-zinc-200">
                      {historyData.exercise.name} ({historyData.exercise.muscle_group})
                    </option>
                  ) : (
                    <option value="" className="bg-zinc-900 text-zinc-400">
                      {exercisesLoading ? 'Loading exercises…' : 'No exercises available'}
                    </option>
                  )
                ) : (
                  allExercises.map((ex) => (
                    <option key={ex.id} value={ex.id} className="bg-zinc-900 text-zinc-200">
                      {ex.name} ({ex.muscle_group})
                    </option>
                  ))
                )}
              </select>
              {exercisesError && selectedExerciseId && (
                <p className="text-[11px] text-red-400">{exercisesError}</p>
              )}
            </div>

            {historyData && (
              <div className="flex items-center gap-2 sm:self-end">
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-1 text-xs font-semibold text-emerald-400">
                  <Dumbbell className="h-3 w-3" />
                  {historyData.totalPerformances}{' '}
                  {historyData.totalPerformances === 1 ? 'session' : 'sessions'}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-zinc-800 border border-zinc-700/60 px-2.5 py-1 text-xs font-medium text-zinc-300">
                  {historyData.exercise.muscle_group}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {isLoading && (
            <div className="flex flex-col items-center justify-center py-16 text-zinc-400 gap-3">
              <Loader2 className="h-7 w-7 animate-spin text-emerald-400" />
              <p className="text-xs">Loading performance history…</p>
            </div>
          )}

          {displayError && !isLoading && (
            <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-xs text-red-200 flex items-start gap-2.5">
              <AlertCircle className="h-4 w-4 text-red-400 shrink-0 mt-0.5" />
              <span>{displayError}</span>
            </div>
          )}

          {!isLoading && !displayError && !historyData && (
            <div className="rounded-xl border border-dashed border-zinc-800 bg-zinc-900/20 p-10 text-center space-y-2">
              <Dumbbell className="h-8 w-8 text-zinc-600 mx-auto" />
              <p className="text-sm font-semibold text-zinc-300">
                {allExercises.length === 0 ? 'No exercises available' : 'No exercise selected'}
              </p>
              <p className="text-xs text-zinc-500 max-w-sm mx-auto">
                {allExercises.length === 0
                  ? 'No exercises were found in your catalog.'
                  : 'Select an exercise above to view its performance history.'}
              </p>
            </div>
          )}

          {!isLoading && !displayError && historyData && historyData.performances.length === 0 && (
            <div className="rounded-xl border border-dashed border-zinc-800 bg-zinc-900/20 p-10 text-center space-y-2">
              <Dumbbell className="h-8 w-8 text-zinc-600 mx-auto" />
              <p className="text-sm font-semibold text-zinc-300">No recorded history</p>
              <p className="text-xs text-zinc-500 max-w-sm mx-auto">
                You haven&apos;t logged any workouts containing{' '}
                <strong className="text-zinc-400">{historyData.exercise.name}</strong> yet.
              </p>
            </div>
          )}

          {!isLoading && !displayError && historyData && historyData.performances.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center justify-between text-[11px] font-semibold text-zinc-400 uppercase tracking-wider px-1">
                <span>Workout Sessions (Newest First)</span>
                <span>{historyData.performances.length} Recorded</span>
              </div>

              {historyData.performances.map((perf) => (
                <div
                  key={perf.workoutExerciseId}
                  className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-4 space-y-3 transition hover:border-zinc-700/80"
                >
                  {/* Workout Header Info */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-zinc-800/60 pb-2.5">
                    <div className="flex items-center gap-2 min-w-0">
                      <Link
                        to={`/history/${perf.workoutId}`}
                        onClick={onClose}
                        className="text-sm font-bold text-zinc-100 hover:text-emerald-400 transition flex items-center gap-1.5 truncate group"
                      >
                        <span className="truncate">{perf.workoutName}</span>
                        <ExternalLink className="h-3 w-3 text-zinc-500 group-hover:text-emerald-400 shrink-0" />
                      </Link>
                      <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border shrink-0 ${
                        perf.workoutStatus === 'completed'
                          ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400'
                          : perf.workoutStatus === 'abandoned'
                          ? 'border-red-500/30 bg-red-500/10 text-red-400'
                          : 'border-amber-500/30 bg-amber-500/10 text-amber-400'
                      }`}>
                        {perf.workoutStatus}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 text-xs text-zinc-400 shrink-0">
                      <Calendar className="h-3.5 w-3.5 text-zinc-500" />
                      <span>{formatDate(perf.workoutDate)}</span>
                      {perf.totalVolume > 0 && (
                        <>
                          <span className="text-zinc-600">•</span>
                          <span className="inline-flex items-center gap-1 text-emerald-400 font-medium">
                            <TrendingUp className="h-3 w-3" />
                            {perf.totalVolume.toLocaleString()} lbs
                          </span>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Sets Log */}
                  <div className="space-y-1.5">
                    {perf.sets.map((s) => (
                      <div
                        key={s.id}
                        className={`flex items-center justify-between text-xs px-2.5 py-1.5 rounded-lg border ${
                          s.completed
                            ? 'border-emerald-500/20 bg-emerald-500/5 text-zinc-200'
                            : 'border-zinc-800/60 bg-zinc-950/30 text-zinc-400'
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <span className="font-mono text-zinc-500 w-5 text-center text-[11px]">
                            #{s.set_number}
                          </span>
                          <span className={`text-[10px] font-medium px-1.5 py-0.5 rounded ${
                            s.set_type === 'warmup' ? 'text-amber-400 bg-amber-500/10' :
                            s.set_type === 'drop' ? 'text-blue-400 bg-blue-500/10' :
                            s.set_type === 'failure' ? 'text-red-400 bg-red-500/10' :
                            'text-zinc-400 bg-zinc-800'
                          }`}>
                            {s.set_type}
                          </span>
                          <span className="font-semibold text-zinc-100">
                            {s.weight != null ? `${s.weight} lbs` : '—'}
                          </span>
                          <span className="text-zinc-500">×</span>
                          <span className="font-semibold text-zinc-100">
                            {s.reps != null ? `${s.reps} reps` : '—'}
                          </span>
                        </div>

                        <div className="flex items-center gap-2">
                          {s.weight && s.reps && s.completed ? (
                            <span className="text-[11px] font-mono text-zinc-400">
                              {(Number(s.weight) * Number(s.reps)).toLocaleString()} lbs
                            </span>
                          ) : null}
                          <span className={`inline-flex items-center justify-center h-4 w-4 rounded-full ${
                            s.completed ? 'bg-emerald-500/20 text-emerald-400' : 'bg-zinc-800 text-zinc-600'
                          }`}>
                            <Check className="h-2.5 w-2.5" />
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-3 sm:p-4 border-t border-zinc-800 bg-zinc-900/90 flex justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold rounded-lg bg-zinc-800 text-zinc-200 hover:bg-zinc-700 transition"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  )
}
