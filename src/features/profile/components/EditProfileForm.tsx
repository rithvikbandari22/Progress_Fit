import { useState, type FormEvent } from 'react'
import { User, Mail, Lock, Save, X, Loader2, AlertCircle } from 'lucide-react'
import type { UserProfile, UpdateProfileInput } from '../types'

interface EditProfileFormProps {
  profile: UserProfile
  onSave: (input: UpdateProfileInput) => Promise<{ success: boolean; error?: string }>
  onCancel: () => void
  isSaving: boolean
}

export const EditProfileForm = ({
  profile,
  onSave,
  onCancel,
  isSaving,
}: EditProfileFormProps) => {
  const [name, setName] = useState(profile.name ?? '')
  const [validationError, setValidationError] = useState<string | null>(null)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setValidationError(null)

    const trimmed = name.trim()
    if (!trimmed) {
      setValidationError('Display name cannot be empty.')
      return
    }

    if (trimmed.length > 50) {
      setValidationError('Display name must be 50 characters or less.')
      return
    }

    const result = await onSave({ name: trimmed })
    if (!result.success && result.error) {
      setValidationError(result.error)
    }
  }

  const charCount = name.trim().length

  return (
    <div className="rounded-2xl border border-emerald-500/30 bg-zinc-900/60 p-6 sm:p-8 backdrop-blur-sm shadow-xl animate-in fade-in duration-200">
      <div className="flex items-center justify-between pb-5 border-b border-zinc-800">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-zinc-100 flex items-center gap-2">
            <User className="h-5 w-5 text-emerald-400" />
            Edit Profile
          </h2>
          <p className="text-xs text-zinc-400 mt-0.5">
            Update your public display name across ProgressFit.
          </p>
        </div>
        <button
          type="button"
          onClick={onCancel}
          disabled={isSaving}
          className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800 transition disabled:opacity-50 cursor-pointer"
          aria-label="Cancel editing"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="mt-6 space-y-6">
        {/* Validation error banner */}
        {validationError && (
          <div className="rounded-xl border border-red-500/30 bg-red-950/40 p-3.5 flex items-start gap-2.5 text-xs text-red-200 animate-in fade-in duration-150">
            <AlertCircle className="h-4 w-4 text-red-400 shrink-0 mt-0.5" />
            <div className="flex-1 font-medium">{validationError}</div>
          </div>
        )}

        {/* Display Name Field */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label
              htmlFor="displayName"
              className="block text-xs font-semibold uppercase tracking-wider text-zinc-300"
            >
              Display Name <span className="text-emerald-400">*</span>
            </label>
            <span
              className={`text-xs ${
                charCount > 50 ? 'text-red-400 font-semibold' : 'text-zinc-500'
              }`}
            >
              {charCount} / 50
            </span>
          </div>
          <div className="relative">
            <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-zinc-500">
              <User className="h-4 w-4" />
            </div>
            <input
              id="displayName"
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value)
                if (validationError) setValidationError(null)
              }}
              placeholder="e.g. Alex Henderson"
              disabled={isSaving}
              maxLength={60}
              className="w-full rounded-xl border border-zinc-700 bg-zinc-950/80 pl-10 pr-4 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-600 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 transition disabled:opacity-50"
              autoFocus
              required
            />
          </div>
          <p className="text-xs text-zinc-500">
            Your display name is shown on greetings, active workouts, and workout summaries.
          </p>
        </div>

        {/* Email Address Field (Read-only) */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label
              htmlFor="emailAddress"
              className="block text-xs font-semibold uppercase tracking-wider text-zinc-400"
            >
              Email Address
            </label>
            <span className="inline-flex items-center gap-1 text-[11px] text-zinc-500">
              <Lock className="h-3 w-3" /> Read-only
            </span>
          </div>
          <div className="relative">
            <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-zinc-600">
              <Mail className="h-4 w-4" />
            </div>
            <input
              id="emailAddress"
              type="email"
              value={profile.email}
              readOnly
              disabled
              className="w-full rounded-xl border border-zinc-800 bg-zinc-950/40 pl-10 pr-10 py-2.5 text-sm text-zinc-400 cursor-not-allowed select-none"
            />
            <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3.5 text-zinc-600">
              <Lock className="h-4 w-4" />
            </div>
          </div>
          <p className="text-xs text-zinc-500">
            Email address is tied to your authentication account and cannot be changed here.
          </p>
        </div>

        {/* Form Action Buttons */}
        <div className="flex flex-col-reverse sm:flex-row items-center justify-end gap-3 pt-4 border-t border-zinc-800">
          <button
            type="button"
            onClick={onCancel}
            disabled={isSaving}
            className="w-full sm:w-auto px-4 py-2.5 rounded-xl border border-zinc-800 bg-zinc-900 text-sm font-semibold text-zinc-300 hover:text-white hover:bg-zinc-800 transition disabled:opacity-50 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSaving || !name.trim()}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-sm font-semibold text-zinc-950 transition focus:outline-none focus:ring-2 focus:ring-emerald-400/40 disabled:opacity-50 disabled:cursor-not-allowed shadow-sm cursor-pointer"
          >
            {isSaving ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Saving Changes…</span>
              </>
            ) : (
              <>
                <Save className="h-4 w-4" />
                <span>Save Changes</span>
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  )
}
