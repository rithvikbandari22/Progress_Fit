import { Dumbbell, Copy, Pencil, Trash2, Play, Loader2 } from 'lucide-react'
import type { WorkoutTemplate } from '../types'

interface TemplateCardProps {
  template: WorkoutTemplate
  onEdit: (template: WorkoutTemplate) => void
  onDuplicate: (template: WorkoutTemplate) => void
  onDelete: (template: WorkoutTemplate) => void
  onStart?: (template: WorkoutTemplate) => void
  isStarting?: boolean
}

export const TemplateCard = ({
  template,
  onEdit,
  onDuplicate,
  onDelete,
  onStart,
  isStarting,
}: TemplateCardProps) => {
  const exercises = template.template_exercises || []
  const exerciseCount = exercises.length

  // Preview up to 3 exercises
  const previewExercises = exercises.slice(0, 3)
  const remainingCount = exerciseCount - previewExercises.length

  return (
    <div className="flex flex-col justify-between rounded-xl border border-zinc-800/90 bg-zinc-900/40 p-5 backdrop-blur-sm transition duration-200 hover:border-zinc-700/80 hover:bg-zinc-900/70 shadow-sm">
      <div>
        {/* Header */}
        <div className="flex items-start justify-between gap-3 mb-2">
          <h3 className="text-base font-bold text-zinc-100 tracking-tight leading-snug">
            {template.name}
          </h3>
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-0.5 text-xs font-semibold text-emerald-400 shrink-0">
            <Dumbbell className="h-3 w-3" />
            {exerciseCount} {exerciseCount === 1 ? 'exercise' : 'exercises'}
          </span>
        </div>

        {/* Description */}
        {template.description && (
          <p className="text-xs text-zinc-400 line-clamp-2 mb-3 leading-relaxed">
            {template.description}
          </p>
        )}

        {/* Exercise Preview List */}
        {exerciseCount > 0 ? (
          <div className="space-y-1.5 mb-4">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
              Exercises
            </div>
            <div className="space-y-1">
              {previewExercises.map((te, idx) => (
                <div
                  key={te.id || `${te.exercise_id}-${idx}`}
                  className="flex items-center justify-between text-xs text-zinc-300 bg-zinc-800/50 rounded px-2 py-1"
                >
                  <span className="truncate max-w-[200px]">
                    <span className="text-zinc-500 font-mono mr-1.5">{idx + 1}.</span>
                    {te.exercise?.name || 'Exercise'}
                  </span>
                  <span className="text-zinc-400 text-[11px] shrink-0 font-medium">
                    {te.target_sets} × {te.rep_min}–{te.rep_max}
                  </span>
                </div>
              ))}
              {remainingCount > 0 && (
                <div className="text-[11px] text-zinc-500 pl-2">
                  +{remainingCount} more {remainingCount === 1 ? 'exercise' : 'exercises'}…
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="rounded-lg border border-dashed border-zinc-800 bg-zinc-950/30 p-3 text-center text-xs text-zinc-500 mb-4">
            No exercises added yet
          </div>
        )}
      </div>

      {/* Footer Actions */}
      <div className="pt-3 border-t border-zinc-800/80 mt-1 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2">
        {/* Start Workout */}
        <button
          type="button"
          onClick={() => onStart?.(template)}
          disabled={isStarting || exerciseCount === 0}
          title={exerciseCount === 0 ? 'Add exercises to this template first' : `Start ${template.name}`}
          className={`inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition shadow-sm ${
            exerciseCount === 0
              ? 'border border-zinc-800 bg-zinc-800/40 text-zinc-500 cursor-not-allowed opacity-60'
              : 'bg-emerald-600/90 text-white hover:bg-emerald-500'
          }`}
        >
          {isStarting ? (
            <Loader2 className="h-3 w-3 animate-spin" />
          ) : (
            <Play className="h-3 w-3" />
          )}
          <span>Start</span>
        </button>

        {/* Management Actions */}
        <div className="flex items-center justify-end gap-1.5">
          <button
            type="button"
            onClick={() => onDuplicate(template)}
            className="p-1.5 text-xs font-medium rounded-md border border-zinc-800 bg-zinc-800/50 text-zinc-400 hover:text-zinc-200 hover:bg-zinc-700/60 transition"
            title="Duplicate template"
            aria-label={`Duplicate ${template.name}`}
          >
            <Copy className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onDelete(template)}
            className="p-1.5 text-xs font-medium rounded-md border border-zinc-800 bg-zinc-800/50 text-zinc-400 hover:text-red-400 hover:border-red-500/30 hover:bg-red-500/10 transition"
            title="Delete template"
            aria-label={`Delete ${template.name}`}
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onEdit(template)}
            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-md bg-emerald-600/90 text-white hover:bg-emerald-500 transition shadow-sm"
          >
            <Pencil className="h-3.5 w-3.5" />
            <span>Edit</span>
          </button>
        </div>
      </div>
    </div>
  )
}
