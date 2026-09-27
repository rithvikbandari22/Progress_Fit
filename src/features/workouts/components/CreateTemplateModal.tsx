import { useState, type FormEvent } from 'react'
import { X, Loader2, Dumbbell } from 'lucide-react'
import type { CreateTemplateInput } from '../types'

interface CreateTemplateModalProps {
  isOpen: boolean
  onClose: () => void
  onSubmit: (input: CreateTemplateInput) => Promise<{ success: boolean; error?: string; templateId?: string }>
}

const CreateTemplateDialog = ({
  onClose,
  onSubmit,
}: {
  onClose: () => void
  onSubmit: (input: CreateTemplateInput) => Promise<{ success: boolean; error?: string; templateId?: string }>
}) => {
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)

    const trimmedName = name.trim()
    if (!trimmedName) {
      setError('Please provide a workout template name.')
      return
    }

    setIsSubmitting(true)
    const result = await onSubmit({
      name: trimmedName,
      description: description.trim() || null,
    })
    setIsSubmitting(false)

    if (!result.success) {
      setError(result.error || 'Failed to create template. Please try again.')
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
              <Dumbbell className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-zinc-100">
                Create Workout Template
              </h2>
              <p className="text-xs text-zinc-400">
                Plan a reusable routine with exercises and rep ranges.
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
            <label htmlFor="template-name" className="block text-xs font-semibold uppercase tracking-wider text-zinc-300">
              Template Name <span className="text-emerald-400">*</span>
            </label>
            <input
              id="template-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Push Day, Upper Body, Leg Day"
              disabled={isSubmitting}
              autoFocus
              className="w-full rounded-lg border border-zinc-700 bg-zinc-800/70 px-3.5 py-2.5 text-sm text-zinc-100 placeholder-zinc-500 outline-none transition focus:border-emerald-500/50 focus:ring-2 focus:ring-emerald-500/20 disabled:opacity-50"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="template-description" className="block text-xs font-semibold uppercase tracking-wider text-zinc-300">
              Description <span className="text-xs text-zinc-500 font-normal lowercase">(optional)</span>
            </label>
            <textarea
              id="template-description"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g. Chest, shoulders, and triceps focus. Target 60 minutes."
              disabled={isSubmitting}
              className="w-full rounded-lg border border-zinc-700 bg-zinc-800/70 px-3.5 py-2.5 text-sm text-zinc-100 placeholder-zinc-500 outline-none transition focus:border-emerald-500/50 focus:ring-2 focus:ring-emerald-500/20 disabled:opacity-50 resize-none"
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
              {isSubmitting ? 'Creating…' : 'Continue to Builder'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export const CreateTemplateModal = ({
  isOpen,
  onClose,
  onSubmit,
}: CreateTemplateModalProps) => {
  if (!isOpen) return null

  return <CreateTemplateDialog onClose={onClose} onSubmit={onSubmit} />
}
