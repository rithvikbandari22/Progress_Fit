import { useState, type FormEvent } from 'react'
import { X, Loader2, Play } from 'lucide-react'

interface StartEmptyWorkoutModalProps {
  isOpen: boolean
  onClose: () => void
  onSubmit: (name: string) => Promise<{ success: boolean; error?: string }>
}

const StartEmptyWorkoutDialog = ({
  onClose,
  onSubmit,
}: {
  onClose: () => void
  onSubmit: (name: string) => Promise<{ success: boolean; error?: string }>
}) => {
  const [name, setName] = useState('Quick Workout')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)

    const trimmedName = name.trim() || 'Quick Workout'

    setIsSubmitting(true)
    const result = await onSubmit(trimmedName)
    setIsSubmitting(false)

    if (!result.success) {
      setError(result.error || 'Failed to start workout. Please try again.')
      return
    }

    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="w-full max-w-md rounded-2xl border border-zinc-800 bg-zinc-900 p-6 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-zinc-800 mb-5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              <Play className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-zinc-100">
                Start Empty Workout
              </h2>
              <p className="text-xs text-zinc-400">
                Log exercises freely without using a template.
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

        {/* Error banner */}
        {error && (
          <div className="mb-4 rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-xs text-red-300">
            {error}
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="empty-workout-name" className="block text-xs font-semibold uppercase tracking-wider text-zinc-300">
              Workout Name
            </label>
            <input
              id="empty-workout-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Quick Workout, Upper Body, Night Session"
              disabled={isSubmitting}
              autoFocus
              className="w-full rounded-lg border border-zinc-700 bg-zinc-800/70 px-3.5 py-2.5 text-sm text-zinc-100 placeholder-zinc-500 outline-none transition focus:border-emerald-500/50 focus:ring-2 focus:ring-emerald-500/20 disabled:opacity-50"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-zinc-800">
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
              {isSubmitting ? 'Starting…' : 'Start Workout'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export const StartEmptyWorkoutModal = ({
  isOpen,
  onClose,
  onSubmit,
}: StartEmptyWorkoutModalProps) => {
  if (!isOpen) return null

  return <StartEmptyWorkoutDialog onClose={onClose} onSubmit={onSubmit} />
}
