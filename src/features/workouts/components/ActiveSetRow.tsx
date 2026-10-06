import { useState, useRef, useEffect, type ChangeEvent } from 'react'
import { Check, Trash2 } from 'lucide-react'
import type { WorkoutSet, SetType, UpdateSetInput } from '../types'
import type { SetSuggestion } from '../progressionService'

const SET_TYPE_OPTIONS: { value: SetType; label: string; color: string }[] = [
  { value: 'normal', label: 'Normal', color: 'text-zinc-300' },
  { value: 'warmup', label: 'Warm-up', color: 'text-amber-400' },
  { value: 'drop', label: 'Drop', color: 'text-blue-400' },
  { value: 'failure', label: 'Failure', color: 'text-red-400' },
]

interface ActiveSetRowProps {
  set: WorkoutSet
  onUpdate: (setId: string, updates: UpdateSetInput) => void
  onDelete: (setId: string) => void
  disabled?: boolean
  suggestion?: SetSuggestion | null
}

export const ActiveSetRow = ({ set, onUpdate, onDelete, disabled, suggestion }: ActiveSetRowProps) => {
  // Use refs for debounced saves (to avoid spamming the API on every keystroke)
  const weightTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const repsTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Local state for inputs
  const [localWeight, setLocalWeight] = useState(set.weight?.toString() ?? '')
  const [localReps, setLocalReps] = useState(set.reps?.toString() ?? '')

  // Sync from prop if it changes externally
  useEffect(() => {
    setLocalWeight(set.weight?.toString() ?? '')
    setLocalReps(set.reps?.toString() ?? '')
  }, [set.weight, set.reps])

  const handleWeightChange = (e: ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value
    setLocalWeight(val)

    if (weightTimerRef.current) clearTimeout(weightTimerRef.current)
    weightTimerRef.current = setTimeout(() => {
      const parsed = val.trim() === '' ? null : parseFloat(val)
      if (parsed !== null && (isNaN(parsed) || parsed < 0)) return
      onUpdate(set.id, { weight: parsed })
    }, 500)
  }

  const handleRepsChange = (e: ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value
    setLocalReps(val)

    if (repsTimerRef.current) clearTimeout(repsTimerRef.current)
    repsTimerRef.current = setTimeout(() => {
      const parsed = val.trim() === '' ? null : parseInt(val, 10)
      if (parsed !== null && (isNaN(parsed) || parsed < 1)) return
      onUpdate(set.id, { reps: parsed })
    }, 500)
  }

  const handleSetTypeChange = (e: ChangeEvent<HTMLSelectElement>) => {
    onUpdate(set.id, { set_type: e.target.value as SetType })
  }

  const handleToggleComplete = () => {
    onUpdate(set.id, { completed: !set.completed })
  }

  const typeOption = SET_TYPE_OPTIONS.find((o) => o.value === set.set_type) || SET_TYPE_OPTIONS[0]

  const [confirmDelete, setConfirmDelete] = useState(false)

  const handleDeleteClick = () => {
    if (set.completed || (localWeight && localWeight.trim() !== '') || (localReps && localReps.trim() !== '')) {
      setConfirmDelete(true)
    } else {
      onDelete(set.id)
    }
  }

  return (
    <div
      className={`flex items-center gap-2 sm:gap-3 rounded-lg px-2.5 py-2 transition ${
        set.completed
          ? 'bg-emerald-500/5 border border-emerald-500/20'
          : 'bg-zinc-800/30 border border-zinc-800/60'
      }`}
    >
      {/* Set Number */}
      <span className="text-xs font-mono text-zinc-500 w-5 text-center shrink-0">
        {set.set_number}
      </span>

      {/* Set Type */}
      <select
        value={set.set_type}
        onChange={handleSetTypeChange}
        disabled={disabled}
        className={`rounded-md border border-zinc-700/60 bg-zinc-800/60 px-1.5 py-1 text-[11px] font-medium outline-none transition focus:border-emerald-500/50 shrink-0 w-[72px] ${typeOption.color}`}
        aria-label={`Set ${set.set_number} type`}
      >
        {SET_TYPE_OPTIONS.map((opt) => (
          <option key={opt.value} value={opt.value} className="bg-zinc-900 text-zinc-200">
            {opt.label}
          </option>
        ))}
      </select>

      {/* Weight */}
      <div className="flex items-center gap-1">
        <input
          type="number"
          inputMode="decimal"
          min="0"
          step="0.5"
          value={localWeight}
          onChange={handleWeightChange}
          disabled={disabled}
          placeholder={suggestion?.suggestedWeight != null ? String(suggestion.suggestedWeight) : '—'}
          className={`w-16 sm:w-20 rounded-md border border-zinc-700/60 bg-zinc-800/60 px-2 py-1 text-xs text-center text-zinc-100 outline-none transition focus:border-emerald-500/50 focus:ring-1 focus:ring-emerald-500/20 ${
            suggestion?.suggestedWeight != null ? 'placeholder-emerald-500/40' : 'placeholder-zinc-600'
          }`}
          aria-label={`Set ${set.set_number} weight`}
        />
        <span className="text-[10px] text-zinc-500">lbs</span>
      </div>

      {/* Reps */}
      <div className="flex items-center gap-1">
        <input
          type="number"
          inputMode="numeric"
          min="1"
          step="1"
          value={localReps}
          onChange={handleRepsChange}
          disabled={disabled}
          placeholder={suggestion?.suggestedReps != null ? String(suggestion.suggestedReps) : '—'}
          className={`w-12 sm:w-16 rounded-md border border-zinc-700/60 bg-zinc-800/60 px-2 py-1 text-xs text-center text-zinc-100 outline-none transition focus:border-emerald-500/50 focus:ring-1 focus:ring-emerald-500/20 ${
            suggestion?.suggestedReps != null ? 'placeholder-emerald-500/40' : 'placeholder-zinc-600'
          }`}
          aria-label={`Set ${set.set_number} reps`}
        />
        <span className="text-[10px] text-zinc-500">reps</span>
      </div>

      {/* Complete Checkbox */}
      <button
        type="button"
        onClick={handleToggleComplete}
        disabled={disabled}
        className={`flex h-7 w-7 items-center justify-center rounded-md border transition shrink-0 ${
          set.completed
            ? 'border-emerald-500/40 bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500/30'
            : 'border-zinc-700/60 bg-zinc-800/40 text-zinc-500 hover:text-emerald-400 hover:border-emerald-500/30'
        }`}
        title={set.completed ? 'Mark incomplete' : 'Mark complete'}
        aria-label={`Set ${set.set_number} ${set.completed ? 'completed' : 'not completed'}`}
      >
        <Check className="h-3.5 w-3.5" />
      </button>

      {/* Delete / Confirm Delete */}
      {confirmDelete ? (
        <div className="flex items-center gap-1 shrink-0 bg-red-950/80 border border-red-500/40 rounded-md px-1.5 py-0.5 text-[10px]">
          <span className="text-red-300">Del?</span>
          <button
            type="button"
            onClick={() => {
              setConfirmDelete(false)
              onDelete(set.id)
            }}
            className="font-bold text-red-400 hover:text-red-200 px-1 py-0.5 rounded hover:bg-red-900/50"
          >
            Yes
          </button>
          <button
            type="button"
            onClick={() => setConfirmDelete(false)}
            className="text-zinc-400 hover:text-zinc-200 px-1 py-0.5 rounded hover:bg-zinc-800"
          >
            No
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={handleDeleteClick}
          disabled={disabled}
          className="p-1 rounded-md text-zinc-600 hover:text-red-400 transition shrink-0"
          title="Remove set"
          aria-label={`Remove set ${set.set_number}`}
        >
          <Trash2 className="h-3 w-3" />
        </button>
      )}
    </div>
  )
}
