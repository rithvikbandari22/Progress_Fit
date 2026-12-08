import { useState, useEffect, useCallback, useMemo, useRef } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import {
  Timer,
  Plus,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Loader2,
  AlertCircle,
  Dumbbell,
  ArrowLeft,
  TrendingUp,
} from 'lucide-react'
import { useAuth } from '../features/auth/useAuth'
import {
  fetchWorkoutById,
  addExerciseToWorkout,
  addSetToExercise,
  updateSet,
  deleteSet,
  removeExerciseFromWorkout,
  finishWorkout,
  abandonWorkout,
} from '../features/workouts/workoutService'
import {
  fetchPreviousPerformanceBatch,
  fetchPreviousPerformance,
  generateProgressionSuggestions,
} from '../features/workouts/progressionService'
import type { ExerciseProgression } from '../features/workouts/progressionService'
import { ExerciseSelectorModal } from '../features/workouts/components/ExerciseSelectorModal'
import { ActiveExerciseCard } from '../features/workouts/components/ActiveExerciseCard'
import type { Workout, WorkoutExercise, UpdateSetInput } from '../features/workouts/types'

function formatElapsed(seconds: number): string {
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  const s = seconds % 60
  if (h > 0) {
    return `${h}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`
  }
  return `${m}:${s.toString().padStart(2, '0')}`
}

export const ActiveWorkoutPage = () => {
  const { id } = useParams<{ id: string }>()
  const { user } = useAuth()
  const navigate = useNavigate()

  const [workout, setWorkout] = useState<Workout | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [elapsed, setElapsed] = useState(0)

  // Modal states
  const [showExerciseSelector, setShowExerciseSelector] = useState(false)
  const [showFinishConfirm, setShowFinishConfirm] = useState(false)
  const [showAbandonConfirm, setShowAbandonConfirm] = useState(false)
  const [actionLoading, setActionLoading] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)
  // Ref-based guard: prevents concurrent finish/abandon calls before React
  // re-renders (setState is async, so the state value alone is not enough).
  const actionInFlightRef = useRef(false)

  // Phase 8: Progressive Overload State
  const [progressionMap, setProgressionMap] = useState<Map<string, ExerciseProgression>>(new Map())
  const [progressionLoading, setProgressionLoading] = useState(false)

  // Load workout
  useEffect(() => {
    if (!id || !user) return
    let ignore = false

    fetchWorkoutById(id, user.id).then(({ data, error: err }) => {
      if (ignore) return
      setLoading(false)
      if (err || !data) {
        setError(err || 'Workout not found.')
      } else {
        setWorkout(data)
      }
    })

    return () => { ignore = true }
  }, [id, user])

  // Phase 8: Load progression data once workout is loaded
  useEffect(() => {
    if (!workout || !user || workout.status !== 'in_progress') return
    const exercises = workout.workout_exercises || []
    if (exercises.length === 0) return

    let ignore = false
    setProgressionLoading(true)

    const exerciseIds = exercises.map((we) => we.exercise_id)

    fetchPreviousPerformanceBatch(exerciseIds, user.id).then(({ data: perfMap }) => {
      if (ignore) return

      const newProgressionMap = new Map<string, ExerciseProgression>()

      for (const we of exercises) {
        const previous = perfMap.get(we.exercise_id) ?? null
        const setCount = (we.sets || []).length || 1

        // Determine rep range — use template targets or defaults
        const repMin = we.rep_min ?? 8
        const repMax = we.rep_max ?? 12

        const suggestions = generateProgressionSuggestions(
          previous,
          setCount,
          repMin,
          repMax,
          we.exercise
        )

        newProgressionMap.set(we.exercise_id, {
          exerciseId: we.exercise_id,
          previous,
          suggestions,
        })
      }

      setProgressionMap(newProgressionMap)
      setProgressionLoading(false)
    })

    return () => { ignore = true }
    // Only run when workout is first loaded — not on every workout state change
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workout?.id, user?.id])

  // Elapsed timer derived from started_at (survives refresh)
  useEffect(() => {
    if (!workout?.started_at || workout.status !== 'in_progress') return

    const startMs = new Date(workout.started_at).getTime()

    const tick = () => {
      const now = Date.now()
      setElapsed(Math.max(0, Math.floor((now - startMs) / 1000)))
    }
    tick()

    const interval = setInterval(tick, 1000)
    return () => clearInterval(interval)
  }, [workout?.started_at, workout?.status])

  // Selected exercise IDs (for duplicate prevention in selector)
  const selectedExerciseIds = useMemo(() => {
    const ids = new Set<string>()
    for (const we of workout?.workout_exercises || []) {
      ids.add(we.exercise_id)
    }
    return ids
  }, [workout?.workout_exercises])

  const incompleteSetsCount = useMemo(() => {
    let count = 0
    for (const we of workout?.workout_exercises || []) {
      for (const s of we.sets || []) {
        if (!s.completed) count++
      }
    }
    return count
  }, [workout?.workout_exercises])

  // --- Handlers ---

  const handleAddExercise = useCallback(async (exercise: { id: string; muscle_group?: string }) => {
    if (!workout || !id || !user) return
    const nextOrder = (workout.workout_exercises || []).length

    const { data, error: err } = await addExerciseToWorkout(id, exercise.id, nextOrder)
    if (err) {
      setActionError(err)
      return
    }
    if (data) {
      setWorkout((prev) => {
        if (!prev) return prev
        return {
          ...prev,
          workout_exercises: [...(prev.workout_exercises || []), data],
        }
      })

      // Fetch progression for the newly added exercise
      fetchPreviousPerformance(exercise.id, user.id).then(({ data: previous }) => {
        const setCount = (data.sets || []).length || 1
        const repMin = data.rep_min ?? 8
        const repMax = data.rep_max ?? 12

        const suggestions = generateProgressionSuggestions(
          previous,
          setCount,
          repMin,
          repMax,
          exercise
        )

        setProgressionMap((prev) => {
          const next = new Map(prev)
          next.set(exercise.id, {
            exerciseId: exercise.id,
            previous,
            suggestions,
          })
          return next
        })
      })
    }
  }, [workout, id, user])

  const handleRemoveExercise = useCallback(async (workoutExerciseId: string) => {
    const { error: err } = await removeExerciseFromWorkout(workoutExerciseId)
    if (err) {
      setActionError(err)
      return
    }
    setWorkout((prev) => {
      if (!prev) return prev
      return {
        ...prev,
        workout_exercises: (prev.workout_exercises || []).filter((we) => we.id !== workoutExerciseId),
      }
    })
  }, [])

  const handleAddSet = useCallback(async (workoutExerciseId: string, nextSetNumber: number) => {
    const { data, error: err } = await addSetToExercise(workoutExerciseId, nextSetNumber)
    if (err) {
      setActionError(err)
      return
    }
    if (data) {
      setWorkout((prev) => {
        if (!prev) return prev
        return {
          ...prev,
          workout_exercises: (prev.workout_exercises || []).map((we) =>
            we.id === workoutExerciseId
              ? { ...we, sets: [...(we.sets || []), data] }
              : we
          ),
        }
      })

      // Update suggestions count for this exercise's progression
      setProgressionMap((prevMap) => {
        // Find which exercise this workout_exercise belongs to
        const we = workout?.workout_exercises?.find((w) => w.id === workoutExerciseId)
        if (!we) return prevMap

        const existing = prevMap.get(we.exercise_id)
        if (!existing) return prevMap

        const newSetCount = nextSetNumber // Since we just added this set number
        const repMin = we.rep_min ?? 8
        const repMax = we.rep_max ?? 12

        const newSuggestions = generateProgressionSuggestions(
          existing.previous,
          newSetCount,
          repMin,
          repMax,
          we.exercise
        )

        const next = new Map(prevMap)
        next.set(we.exercise_id, {
          ...existing,
          suggestions: newSuggestions,
        })
        return next
      })
    }
  }, [workout?.workout_exercises])

  const handleUpdateSet = useCallback(async (setId: string, updates: UpdateSetInput) => {
    const { data, error: err } = await updateSet(setId, updates)
    if (err) {
      setActionError(err)
      return
    }
    if (data) {
      setWorkout((prev) => {
        if (!prev) return prev
        return {
          ...prev,
          workout_exercises: (prev.workout_exercises || []).map((we) => ({
            ...we,
            sets: (we.sets || []).map((s) => (s.id === setId ? data : s)),
          })),
        }
      })
    }
  }, [])

  const handleDeleteSet = useCallback(async (setId: string, workoutExerciseId?: string) => {
    const { error: err } = await deleteSet(setId, workoutExerciseId)
    if (err) {
      setActionError(err)
      return
    }
    setWorkout((prev) => {
      if (!prev) return prev
      return {
        ...prev,
        workout_exercises: (prev.workout_exercises || []).map((we) => {
          if (workoutExerciseId && we.id !== workoutExerciseId) return we
          const remaining = (we.sets || []).filter((s) => s.id !== setId)
          return {
            ...we,
            sets: remaining.map((s, idx) => ({ ...s, set_number: idx + 1 })),
          }
        }),
      }
    })
  }, [])

  const handleFinish = async () => {
    if (!workout || !user) return
    // Synchronous guard — blocks a second call before React re-renders
    if (actionInFlightRef.current) return
    actionInFlightRef.current = true
    setActionLoading(true)
    setActionError(null)

    try {
      const { error: err } = await finishWorkout(workout.id, user.id, workout.started_at)
      if (err) {
        setActionError(err)
        return
      }
      navigate(`/workouts/summary/${workout.id}`, { replace: true })
    } finally {
      actionInFlightRef.current = false
      setActionLoading(false)
    }
  }

  const handleAbandon = async () => {
    if (!workout || !user) return
    // Synchronous guard — blocks a second call before React re-renders
    if (actionInFlightRef.current) return
    actionInFlightRef.current = true
    setActionLoading(true)
    setActionError(null)

    try {
      const { error: err } = await abandonWorkout(workout.id, user.id, workout.started_at)
      if (err) {
        setActionError(err)
        return
      }
      navigate('/workouts', { replace: true })
    } finally {
      actionInFlightRef.current = false
      setActionLoading(false)
    }
  }

  // --- Render states ---

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-zinc-400 gap-3">
        <Loader2 className="h-8 w-8 animate-spin text-emerald-400" />
        <p className="text-sm">Loading workout…</p>
      </div>
    )
  }

  if (error || !workout) {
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

  // Workout already finished or abandoned — redirect to summary or back
  if (workout.status === 'completed') {
    return (
      <div className="max-w-xl mx-auto py-16 space-y-4 text-center">
        <CheckCircle2 className="h-10 w-10 text-emerald-400 mx-auto" />
        <h2 className="text-lg font-bold text-zinc-100">Workout Completed</h2>
        <p className="text-xs text-zinc-400">This workout has already been finished.</p>
        <div className="flex items-center justify-center gap-3">
          <Link
            to={`/workouts/summary/${workout.id}`}
            className="px-4 py-2 text-xs font-semibold rounded-lg bg-emerald-600 text-white hover:bg-emerald-500 transition"
          >
            View Summary
          </Link>
          <Link
            to="/workouts"
            className="px-4 py-2 text-xs font-semibold rounded-lg bg-zinc-800 text-zinc-200 hover:bg-zinc-700 transition"
          >
            Back to Workouts
          </Link>
        </div>
      </div>
    )
  }

  if (workout.status === 'abandoned') {
    return (
      <div className="max-w-xl mx-auto py-16 space-y-4 text-center">
        <XCircle className="h-10 w-10 text-red-400 mx-auto" />
        <h2 className="text-lg font-bold text-zinc-100">Workout Abandoned</h2>
        <p className="text-xs text-zinc-400">This workout session was previously abandoned.</p>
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

  const exercises: WorkoutExercise[] = workout.workout_exercises || []

  // Count how many exercises have progression data
  const progressionCount = Array.from(progressionMap.values()).filter(
    (p) => p.previous != null && p.suggestions.length > 0 && p.suggestions[0].basis !== 'first_time'
  ).length

  return (
    <div className="space-y-5 max-w-3xl mx-auto pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border border-zinc-800 rounded-xl bg-zinc-900/50 p-5 backdrop-blur-sm">
        <div>
          <div className="flex items-center gap-2.5 mb-1">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              <Dumbbell className="h-4 w-4" />
            </div>
            <h1 className="text-xl font-extrabold tracking-tight text-zinc-100">
              {workout.name}
            </h1>
          </div>
          <div className="flex items-center gap-2 mt-0.5">
            {workout.template_id && (
              <p className="text-[11px] text-zinc-500">Started from template</p>
            )}
            {/* Progression indicator */}
            {progressionCount > 0 && !progressionLoading && (
              <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-full">
                <TrendingUp className="h-2.5 w-2.5" />
                {progressionCount} {progressionCount === 1 ? 'exercise' : 'exercises'} with targets
              </span>
            )}
            {progressionLoading && (
              <span className="inline-flex items-center gap-1 text-[10px] text-zinc-500">
                <Loader2 className="h-2.5 w-2.5 animate-spin" />
                Loading targets…
              </span>
            )}
          </div>
        </div>

        {/* Timer */}
        <div className="flex items-center gap-2 rounded-xl border border-emerald-500/20 bg-emerald-500/5 px-4 py-2.5 shrink-0">
          <Timer className="h-4 w-4 text-emerald-400" />
          <span className="text-lg font-bold font-mono text-emerald-400 tracking-wider">
            {formatElapsed(elapsed)}
          </span>
        </div>
      </div>

      {/* Action Error Toast */}
      {actionError && (
        <div className="flex items-center gap-2 rounded-xl border border-red-500/30 bg-red-950/80 px-4 py-3 text-xs text-red-200">
          <AlertCircle className="h-4 w-4 text-red-400 shrink-0" />
          <span>{actionError}</span>
          <button
            type="button"
            onClick={() => setActionError(null)}
            className="ml-auto text-red-400 hover:text-red-300"
          >
            ×
          </button>
        </div>
      )}

      {/* Exercise Cards */}
      {exercises.length === 0 ? (
        <div className="rounded-xl border border-dashed border-zinc-800 bg-zinc-900/30 p-10 text-center space-y-3">
          <Dumbbell className="h-8 w-8 text-zinc-500 mx-auto" />
          <p className="text-sm font-medium text-zinc-300">No exercises yet</p>
          <p className="text-xs text-zinc-500">Add exercises from your library to start logging sets.</p>
          <button
            type="button"
            onClick={() => setShowExerciseSelector(true)}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg shadow-sm transition"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Exercise
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {exercises.map((we) => (
            <ActiveExerciseCard
              key={we.id}
              workoutExercise={we}
              onAddSet={handleAddSet}
              onUpdateSet={handleUpdateSet}
              onDeleteSet={handleDeleteSet}
              onRemoveExercise={handleRemoveExercise}
              disabled={actionLoading}
              progression={progressionMap.get(we.exercise_id) ?? null}
            />
          ))}
        </div>
      )}

      {/* Add Exercise Button (when exercises exist) */}
      {exercises.length > 0 && (
        <button
          type="button"
          onClick={() => setShowExerciseSelector(true)}
          className="w-full flex items-center justify-center gap-2 py-3 rounded-xl border border-dashed border-zinc-700/60 bg-zinc-900/30 text-sm font-medium text-zinc-400 hover:text-zinc-200 hover:border-zinc-600 transition"
        >
          <Plus className="h-4 w-4" />
          Add Exercise
        </button>
      )}

      {/* Footer Actions */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-3 border-t border-zinc-800/60">
        <button
          type="button"
          onClick={() => setShowAbandonConfirm(true)}
          disabled={actionLoading}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-xl border border-red-500/30 bg-red-500/10 text-red-300 hover:bg-red-500/20 transition"
        >
          <XCircle className="h-4 w-4" />
          Abandon Workout
        </button>

        <button
          type="button"
          onClick={() => setShowFinishConfirm(true)}
          disabled={actionLoading}
          className="inline-flex items-center justify-center gap-2 px-6 py-2.5 text-xs font-bold rounded-xl bg-emerald-600 text-white hover:bg-emerald-500 shadow-md transition"
        >
          {actionLoading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <CheckCircle2 className="h-4 w-4" />
          )}
          Finish Workout
        </button>
      </div>

      {/* Finish Confirmation Dialog */}
      {showFinishConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/80 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-2xl border border-zinc-800 bg-zinc-900 p-6 shadow-2xl space-y-4">
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="h-6 w-6 text-emerald-400" />
              <h3 className="text-base font-bold text-zinc-100">Finish Workout?</h3>
            </div>

            {incompleteSetsCount > 0 && (
              <div className="flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200">
                <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0 mt-0.5" />
                <span>
                  You have <strong>{incompleteSetsCount}</strong> incomplete{' '}
                  {incompleteSetsCount === 1 ? 'set' : 'sets'}. They will be saved but marked as
                  incomplete.
                </span>
              </div>
            )}

            <p className="text-xs text-zinc-400">
              Your workout will be saved with a duration of{' '}
              <strong className="text-zinc-200">{formatElapsed(elapsed)}</strong>.
            </p>

            {actionError && (
              <p className="text-xs text-red-400">{actionError}</p>
            )}

            <div className="flex items-center justify-end gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => { setShowFinishConfirm(false); setActionError(null) }}
                disabled={actionLoading}
                className="px-4 py-2 text-xs font-semibold rounded-lg bg-zinc-800 text-zinc-200 hover:bg-zinc-700 transition"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleFinish}
                disabled={actionLoading}
                className="inline-flex items-center gap-2 px-5 py-2 text-xs font-bold rounded-lg bg-emerald-600 text-white hover:bg-emerald-500 transition shadow-sm"
              >
                {actionLoading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Finish
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Abandon Confirmation Dialog */}
      {showAbandonConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/80 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-2xl border border-zinc-800 bg-zinc-900 p-6 shadow-2xl space-y-4">
            <div className="flex items-center gap-2.5">
              <XCircle className="h-6 w-6 text-red-400" />
              <h3 className="text-base font-bold text-zinc-100">Abandon Workout?</h3>
            </div>

            <p className="text-xs text-zinc-400">
              This workout will be marked as abandoned. Your set data will be preserved for your
              records, but it won't count as a completed session.
            </p>

            {actionError && (
              <p className="text-xs text-red-400">{actionError}</p>
            )}

            <div className="flex items-center justify-end gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => { setShowAbandonConfirm(false); setActionError(null) }}
                disabled={actionLoading}
                className="px-4 py-2 text-xs font-semibold rounded-lg bg-zinc-800 text-zinc-200 hover:bg-zinc-700 transition"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleAbandon}
                disabled={actionLoading}
                className="inline-flex items-center gap-2 px-5 py-2 text-xs font-bold rounded-lg bg-red-600 text-white hover:bg-red-500 transition shadow-sm"
              >
                {actionLoading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Abandon
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Exercise Selector Modal */}
      <ExerciseSelectorModal
        isOpen={showExerciseSelector}
        onClose={() => setShowExerciseSelector(false)}
        onAddExercise={handleAddExercise}
        selectedExerciseIds={selectedExerciseIds}
      />
    </div>
  )
}
