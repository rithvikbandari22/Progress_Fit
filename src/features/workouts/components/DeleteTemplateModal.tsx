import { AlertTriangle, Loader2 } from 'lucide-react'

interface DeleteTemplateModalProps {
  isOpen: boolean
  onClose: () => void
  onConfirm: () => Promise<void>
  templateName: string
  isDeleting: boolean
  error: string | null
}

export const DeleteTemplateModal = ({
  isOpen,
  onClose,
  onConfirm,
  templateName,
  isDeleting,
  error,
}: DeleteTemplateModalProps) => {
  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="w-full max-w-md rounded-2xl border border-zinc-800 bg-zinc-900 p-6 shadow-2xl">
        <div className="flex items-center gap-3 mb-4 text-red-400">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-500/10 border border-red-500/20">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-zinc-100">Delete Workout Template</h2>
            <p className="text-xs text-zinc-400">This action cannot be undone.</p>
          </div>
        </div>

        <p className="text-sm text-zinc-300 leading-relaxed mb-3">
          Are you sure you want to delete <span className="font-semibold text-white">&ldquo;{templateName}&rdquo;</span>?
        </p>
        <p className="text-xs text-zinc-500 leading-relaxed mb-4">
          This will remove the planned routine. Exercises in your exercise library and historical completed workouts will not be deleted.
        </p>

        {error && (
          <div className="mb-4 rounded-lg border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-300 leading-relaxed">
            {error}
          </div>
        )}

        <div className="flex items-center justify-end gap-3 pt-3 border-t border-zinc-800">
          <button
            type="button"
            onClick={onClose}
            disabled={isDeleting}
            className="px-4 py-2 text-sm font-medium text-zinc-300 hover:text-white rounded-lg border border-zinc-800 hover:bg-zinc-800/60 transition disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isDeleting}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-red-600 hover:bg-red-500 rounded-lg shadow-sm transition focus:outline-none focus:ring-2 focus:ring-red-500/40 disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {isDeleting && <Loader2 className="h-4 w-4 animate-spin" />}
            {isDeleting ? 'Deleting…' : 'Delete Template'}
          </button>
        </div>
      </div>
    </div>
  )
}
