import { useState, useEffect, useMemo } from 'react'
import { X, Search, Plus, Check, Dumbbell, Sparkles, Loader2, AlertCircle } from 'lucide-react'
import { fetchExercises, MUSCLE_GROUPS, type Exercise } from '../../exercises'

interface ExerciseSelectorModalProps {
  isOpen: boolean
  onClose: () => void
  onAddExercise: (exercise: Exercise) => void
  selectedExerciseIds: Set<string>
}

const ExerciseSelectorDialog = ({
  onClose,
  onAddExercise,
  selectedExerciseIds,
}: {
  onClose: () => void
  onAddExercise: (exercise: Exercise) => void
  selectedExerciseIds: Set<string>
}) => {
  const [exercises, setExercises] = useState<Exercise[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedMuscle, setSelectedMuscle] = useState('')

  useEffect(() => {
    let ignore = false
    fetchExercises().then(({ data, error: err }) => {
      if (ignore) return
      setLoading(false)
      if (err) {
        setError(err)
      } else {
        setExercises(data || [])
      }
    })
    return () => {
      ignore = true
    }
  }, [])

  const filteredExercises = useMemo(() => {
    return exercises.filter((ex) => {
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase().trim()
        if (!ex.name.toLowerCase().includes(query)) return false
      }
      if (selectedMuscle && ex.muscle_group !== selectedMuscle) {
        return false
      }
      return true
    })
  }, [exercises, searchQuery, selectedMuscle])

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="w-full max-w-2xl max-h-[85vh] flex flex-col rounded-2xl border border-zinc-800 bg-zinc-900 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-zinc-800">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              <Dumbbell className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-zinc-100">Add Exercise to Template</h2>
              <p className="text-xs text-zinc-400">Select exercises from your library</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800 transition"
            aria-label="Close dialog"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Filters bar */}
        <div className="p-4 border-b border-zinc-800 bg-zinc-900/50 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search exercises by name…"
              autoFocus
              className="w-full rounded-lg border border-zinc-700/80 bg-zinc-800/60 pl-10 pr-4 py-2 text-sm text-zinc-100 placeholder-zinc-500 outline-none transition focus:border-emerald-500/50 focus:ring-2 focus:ring-emerald-500/20"
            />
          </div>

          <select
            value={selectedMuscle}
            onChange={(e) => setSelectedMuscle(e.target.value)}
            className="rounded-lg border border-zinc-700/80 bg-zinc-800/60 px-3 py-2 text-xs font-medium text-zinc-200 outline-none transition hover:border-zinc-600 focus:border-emerald-500/50 focus:ring-2 focus:ring-emerald-500/20 shrink-0"
            aria-label="Filter by muscle group"
          >
            <option value="" className="bg-zinc-900 text-zinc-200">
              All Muscle Groups
            </option>
            {MUSCLE_GROUPS.map((group) => (
              <option key={group} value={group} className="bg-zinc-900 text-zinc-200">
                {group}
              </option>
            ))}
          </select>
        </div>

        {/* List of exercises */}
        <div className="flex-1 overflow-y-auto p-4 space-y-2">
          {loading && (
            <div className="flex flex-col items-center justify-center py-12 text-zinc-400 gap-2">
              <Loader2 className="h-6 w-6 animate-spin text-emerald-400" />
              <p className="text-xs">Loading exercise library…</p>
            </div>
          )}

          {error && (
            <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-xs text-red-300 flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {!loading && !error && filteredExercises.length === 0 && (
            <div className="py-12 text-center text-xs text-zinc-500">
              No exercises match your search or filter criteria.
            </div>
          )}

          {!loading &&
            !error &&
            filteredExercises.map((exercise) => {
              const isAlreadyAdded = selectedExerciseIds.has(exercise.id)

              return (
                <div
                  key={exercise.id}
                  className={`flex items-center justify-between p-3 rounded-xl border transition ${
                    isAlreadyAdded
                      ? 'border-zinc-800/60 bg-zinc-900/30 opacity-70'
                      : 'border-zinc-800/80 bg-zinc-800/30 hover:border-zinc-700 hover:bg-zinc-800/60'
                  }`}
                >
                  <div className="flex flex-col gap-1 min-w-0 pr-3">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-zinc-200 truncate">
                        {exercise.name}
                      </span>
                      {exercise.is_custom && (
                        <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-500/10 border border-amber-500/20 px-2 py-0.2 text-[10px] font-medium text-amber-400 shrink-0">
                          <Sparkles className="h-2.5 w-2.5" />
                          Custom
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 text-xs text-zinc-400">
                      <span className="text-emerald-400 text-[11px] font-medium">
                        {exercise.muscle_group}
                      </span>
                      {exercise.equipment && (
                        <>
                          <span className="text-zinc-600">•</span>
                          <span className="text-[11px] text-zinc-400">{exercise.equipment}</span>
                        </>
                      )}
                    </div>
                  </div>

                  {isAlreadyAdded ? (
                    <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-zinc-700/60 bg-zinc-800/50 text-xs font-medium text-zinc-400 shrink-0">
                      <Check className="h-3.5 w-3.5 text-emerald-400" />
                      Added
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onAddExercise(exercise)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white shadow-sm transition shrink-0"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add
                    </button>
                  )}
                </div>
              )
            })}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-zinc-800 flex items-center justify-between bg-zinc-900/80">
          <span className="text-xs text-zinc-500">
            {selectedExerciseIds.size} {selectedExerciseIds.size === 1 ? 'exercise' : 'exercises'} currently in template
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold rounded-lg bg-zinc-800 text-zinc-200 hover:bg-zinc-700 transition"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  )
}

export const ExerciseSelectorModal = ({
  isOpen,
  onClose,
  onAddExercise,
  selectedExerciseIds,
}: ExerciseSelectorModalProps) => {
  if (!isOpen) return null

  return (
    <ExerciseSelectorDialog
      onClose={onClose}
      onAddExercise={onAddExercise}
      selectedExerciseIds={selectedExerciseIds}
    />
  )
}
