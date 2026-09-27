import { useState, type FormEvent } from 'react'
import { X, Loader2, Sparkles } from 'lucide-react'
import { MUSCLE_GROUPS, EQUIPMENT_TYPES } from '../constants'
import type { Exercise } from '../types'

interface ExerciseFormModalProps {
  isOpen: boolean
  onClose: () => void
  onSubmit: (input: { name: string; muscle_group: string; equipment: string | null }) => Promise<{ success: boolean; error?: string }>
  initialData?: Exercise | null
}

const ExerciseFormDialog = ({
  onClose,
  onSubmit,
  initialData,
}: {
  onClose: () => void
  onSubmit: (input: { name: string; muscle_group: string; equipment: string | null }) => Promise<{ success: boolean; error?: string }>
  initialData?: Exercise | null
}) => {
  const isEditing = Boolean(initialData)

  const [name, setName] = useState(initialData?.name ?? '')
  const [muscleGroup, setMuscleGroup] = useState<string>(initialData?.muscle_group ?? MUSCLE_GROUPS[0])
  const [equipment, setEquipment] = useState<string>(initialData?.equipment || EQUIPMENT_TYPES[0])
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)

    const trimmedName = name.trim()
    if (!trimmedName) {
      setError('Please provide an exercise name.')
      return
    }

    if (!muscleGroup.trim()) {
      setError('Please select a primary muscle group.')
      return
    }

    setIsSubmitting(true)
    const result = await onSubmit({
      name: trimmedName,
      muscle_group: muscleGroup.trim(),
      equipment: equipment ? equipment.trim() : null,
    })
    setIsSubmitting(false)

    if (!result.success) {
      setError(result.error || 'Failed to save exercise. Please try again.')
      return
    }

    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="w-full max-w-lg rounded-2xl border border-zinc-800 bg-zinc-900 p-6 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-zinc-800 mb-5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-500/10 text-amber-400 border border-amber-500/20">
              <Sparkles className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-zinc-100">
                {isEditing ? 'Edit Custom Exercise' : 'Create Custom Exercise'}
              </h2>
              <p className="text-xs text-zinc-400">
                {isEditing
                  ? 'Update details for your custom exercise.'
                  : 'Add a new exercise to your personal library.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800 transition disabled:opacity-50"
            aria-label="Close dialog"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Error message */}
        {error && (
          <div className="mb-4 rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-xs text-red-300">
            {error}
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Name */}
          <div className="space-y-1.5">
            <label htmlFor="exercise-name" className="block text-xs font-semibold uppercase tracking-wider text-zinc-300">
              Exercise Name <span className="text-emerald-400">*</span>
            </label>
            <input
              id="exercise-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Bulgarian Split Squat"
              disabled={isSubmitting}
              autoFocus
              className="w-full rounded-lg border border-zinc-700 bg-zinc-800/70 px-3.5 py-2.5 text-sm text-zinc-100 placeholder-zinc-500 outline-none transition focus:border-emerald-500/50 focus:ring-2 focus:ring-emerald-500/20 disabled:opacity-50"
            />
          </div>

          {/* Muscle Group */}
          <div className="space-y-1.5">
            <label htmlFor="exercise-muscle-group" className="block text-xs font-semibold uppercase tracking-wider text-zinc-300">
              Primary Muscle Group <span className="text-emerald-400">*</span>
            </label>
            <select
              id="exercise-muscle-group"
              value={muscleGroup}
              onChange={(e) => setMuscleGroup(e.target.value)}
              disabled={isSubmitting}
              className="w-full rounded-lg border border-zinc-700 bg-zinc-800/70 px-3.5 py-2.5 text-sm text-zinc-100 outline-none transition focus:border-emerald-500/50 focus:ring-2 focus:ring-emerald-500/20 disabled:opacity-50"
            >
              {MUSCLE_GROUPS.map((group) => (
                <option key={group} value={group} className="bg-zinc-900 text-zinc-100">
                  {group}
                </option>
              ))}
            </select>
          </div>

          {/* Equipment */}
          <div className="space-y-1.5">
            <label htmlFor="exercise-equipment" className="block text-xs font-semibold uppercase tracking-wider text-zinc-300">
              Equipment
            </label>
            <select
              id="exercise-equipment"
              value={equipment}
              onChange={(e) => setEquipment(e.target.value)}
              disabled={isSubmitting}
              className="w-full rounded-lg border border-zinc-700 bg-zinc-800/70 px-3.5 py-2.5 text-sm text-zinc-100 outline-none transition focus:border-emerald-500/50 focus:ring-2 focus:ring-emerald-500/20 disabled:opacity-50"
            >
              {EQUIPMENT_TYPES.map((eq) => (
                <option key={eq} value={eq} className="bg-zinc-900 text-zinc-100">
                  {eq}
                </option>
              ))}
            </select>
          </div>

          {/* Buttons */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-zinc-800">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2 text-sm font-medium text-zinc-300 hover:text-white rounded-lg border border-zinc-800 hover:bg-zinc-800/60 transition disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg shadow-sm transition focus:outline-none focus:ring-2 focus:ring-emerald-500/40 disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
              {isSubmitting ? 'Saving…' : isEditing ? 'Update Exercise' : 'Create Exercise'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export const ExerciseFormModal = ({
  isOpen,
  onClose,
  onSubmit,
  initialData,
}: ExerciseFormModalProps) => {
  if (!isOpen) return null

  return (
    <ExerciseFormDialog
      key={initialData?.id ?? 'create'}
      onClose={onClose}
      onSubmit={onSubmit}
      initialData={initialData}
    />
  )
}
