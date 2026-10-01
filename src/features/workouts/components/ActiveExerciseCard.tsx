import { useState } from 'react'
import { Plus, Trash2, ChevronDown, ChevronUp, Target } from 'lucide-react'
import type { WorkoutExercise, UpdateSetInput } from '../types'
import { ActiveSetRow } from './ActiveSetRow'

interface ActiveExerciseCardProps {
  workoutExercise: WorkoutExercise
  onAddSet: (workoutExerciseId: string, nextSetNumber: number) => void
  onUpdateSet: (setId: string, updates: UpdateSetInput) => void
  onDeleteSet: (setId: string, workoutExerciseId: string) => void
  onRemoveExercise: (workoutExerciseId: string) => void
  disabled?: boolean
}

export const ActiveExerciseCard = ({
  workoutExercise,
  onAddSet,
  onUpdateSet,
  onDeleteSet,
  onRemoveExercise,
  disabled,
}: ActiveExerciseCardProps) => {
  const [expanded, setExpanded] = useState(true)
  const [showRemoveConfirm, setShowRemoveConfirm] = useState(false)

  const exercise = workoutExercise.exercise
  const sets = workoutExercise.sets || []
  const completedCount = sets.filter((s) => s.completed).length
  const totalSets = sets.length

  const hasTargets = workoutExercise.target_sets != null
  const targetLabel = hasTargets
    ? `Target: ${workoutExercise.target_sets} sets × ${workoutExercise.rep_min}–${workoutExercise.rep_max} reps`
    : null

  const nextSetNumber = totalSets > 0 ? Math.max(...sets.map((s) => s.set_number)) + 1 : 1

  const handleRemoveConfirm = () => {
    onRemoveExercise(workoutExercise.id)
    setShowRemoveConfirm(false)
  }

  return (
    <div className="rounded-xl border border-zinc-800/80 bg-zinc-900/40 backdrop-blur-sm overflow-hidden transition hover:border-zinc-700/80">
      {/* Exercise Header */}
      <button
        type="button"
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center justify-between px-4 py-3 bg-zinc-900/60 hover:bg-zinc-800/60 transition"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex flex-col items-start min-w-0">
            <span className="text-sm font-bold text-zinc-100 truncate max-w-[200px] sm:max-w-[300px]">
              {exercise?.name || 'Exercise'}
            </span>
            <div className="flex items-center gap-2 mt-0.5">
              {exercise?.muscle_group && (
                <span className="text-[11px] font-medium text-emerald-400">
                  {exercise.muscle_group}
                </span>
              )}
              {targetLabel && (
                <>
                  <span className="text-zinc-600">•</span>
                  <span className="inline-flex items-center gap-1 text-[11px] text-zinc-400 font-medium">
                    <Target className="h-3 w-3 text-emerald-400/80" />
                    {targetLabel}
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border ${
            completedCount === totalSets && totalSets > 0
              ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400'
              : 'border-zinc-700/60 bg-zinc-800/40 text-zinc-400'
          }`}>
            {completedCount}/{totalSets}
          </span>
          {expanded ? (
            <ChevronUp className="h-4 w-4 text-zinc-500" />
          ) : (
            <ChevronDown className="h-4 w-4 text-zinc-500" />
          )}
        </div>
      </button>

      {/* Sets List */}
      {expanded && (
        <div className="px-3 pb-3 pt-2 space-y-2">
          {/* Column Headers */}
          {totalSets > 0 && (
            <div className="flex items-center gap-2 sm:gap-3 px-2.5 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
              <span className="w-5 text-center shrink-0">#</span>
              <span className="w-[72px] shrink-0">Type</span>
              <span className="w-16 sm:w-20 text-center">Weight</span>
              <span className="w-1" />
              <span className="w-12 sm:w-16 text-center">Reps</span>
              <span className="w-1" />
              <span className="w-7 shrink-0 text-center">✓</span>
              <span className="shrink-0 w-6" />
            </div>
          )}

          {sets.map((set) => (
            <ActiveSetRow
              key={set.id}
              set={set}
              onUpdate={onUpdateSet}
              onDelete={(setId) => onDeleteSet(setId, workoutExercise.id)}
              disabled={disabled}
            />
          ))}

          {/* Actions */}
          <div className="flex items-center justify-between pt-1">
            <button
              type="button"
              onClick={() => onAddSet(workoutExercise.id, nextSetNumber)}
              disabled={disabled}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-semibold rounded-lg border border-zinc-700/60 bg-zinc-800/40 text-zinc-300 hover:bg-zinc-700/60 hover:text-zinc-100 transition"
            >
              <Plus className="h-3 w-3" />
              Add Set
            </button>

            {showRemoveConfirm ? (
              <div className="flex items-center gap-2">
                <span className="text-[11px] text-red-400">Remove exercise?</span>
                <button
                  type="button"
                  onClick={handleRemoveConfirm}
                  disabled={disabled}
                  className="px-2.5 py-1 text-[11px] font-semibold rounded-md bg-red-500/20 text-red-300 border border-red-500/30 hover:bg-red-500/30 transition"
                >
                  Yes
                </button>
                <button
                  type="button"
                  onClick={() => setShowRemoveConfirm(false)}
                  className="px-2.5 py-1 text-[11px] font-semibold rounded-md bg-zinc-800/60 text-zinc-400 border border-zinc-700/60 hover:bg-zinc-700/60 transition"
                >
                  No
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setShowRemoveConfirm(true)}
                disabled={disabled}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-medium rounded-lg text-zinc-500 hover:text-red-400 hover:bg-red-500/10 transition"
              >
                <Trash2 className="h-3 w-3" />
                Remove
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
