import { Dumbbell, Pencil, Trash2, Sparkles } from 'lucide-react'
import type { Exercise } from '../types'

interface ExerciseCardProps {
  exercise: Exercise
  currentUserId?: string | null
  onEdit: (exercise: Exercise) => void
  onDelete: (exercise: Exercise) => void
}

export const ExerciseCard = ({
  exercise,
  currentUserId,
  onEdit,
  onDelete,
}: ExerciseCardProps) => {
  const isOwner = exercise.is_custom && Boolean(currentUserId && exercise.created_by === currentUserId)

  return (
    <div className="flex flex-col justify-between rounded-xl border border-zinc-800/90 bg-zinc-900/40 p-5 backdrop-blur-sm transition duration-200 hover:border-zinc-700/80 hover:bg-zinc-900/70 shadow-sm">
      <div>
        <div className="flex items-start justify-between gap-3 mb-3">
          <h3 className="text-base font-semibold text-zinc-100 tracking-tight leading-snug">
            {exercise.name}
          </h3>

          {exercise.is_custom ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/10 border border-amber-500/25 px-2.5 py-0.5 text-xs font-medium text-amber-400 shrink-0">
              <Sparkles className="h-3 w-3" />
              Custom
            </span>
          ) : (
            <span className="inline-flex items-center rounded-full bg-zinc-800/80 border border-zinc-700/60 px-2.5 py-0.5 text-xs font-medium text-zinc-400 shrink-0">
              Standard
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 mb-4">
          {/* Muscle Group Badge */}
          <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
            {exercise.muscle_group}
          </span>

          {/* Equipment Badge */}
          {exercise.equipment && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium bg-zinc-800/90 text-zinc-300 border border-zinc-700/50">
              <Dumbbell className="h-3 w-3 text-zinc-400" />
              {exercise.equipment}
            </span>
          )}
        </div>
      </div>

      {/* Action Footer (Only for user's custom exercises) */}
      {isOwner && (
        <div className="flex items-center justify-end gap-2 pt-3 border-t border-zinc-800/80 mt-1">
          <button
            type="button"
            onClick={() => onEdit(exercise)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border border-zinc-700/60 bg-zinc-800/70 text-zinc-300 hover:text-white hover:bg-zinc-700/80 transition"
            aria-label={`Edit ${exercise.name}`}
          >
            <Pencil className="h-3.5 w-3.5" />
            Edit
          </button>
          <button
            type="button"
            onClick={() => onDelete(exercise)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border border-zinc-800 bg-zinc-900/60 text-zinc-400 hover:text-red-400 hover:border-red-500/30 hover:bg-red-500/10 transition"
            aria-label={`Delete ${exercise.name}`}
          >
            <Trash2 className="h-3.5 w-3.5" />
            Delete
          </button>
        </div>
      )}
    </div>
  )
}
