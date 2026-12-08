import { useState, useMemo } from 'react'
import { Plus, Trash2, ChevronDown, ChevronUp, Target, TrendingUp, Clock, Minus, RotateCcw } from 'lucide-react'
import type { WorkoutExercise, UpdateSetInput } from '../types'
import {
  generateProgressionSuggestions,
  type ExerciseProgression,
  type SetSuggestion,
} from '../progressionService'
import { ActiveSetRow } from './ActiveSetRow'

interface ActiveExerciseCardProps {
  workoutExercise: WorkoutExercise
  onAddSet: (workoutExerciseId: string, nextSetNumber: number) => void
  onUpdateSet: (setId: string, updates: UpdateSetInput) => void
  onDeleteSet: (setId: string, workoutExerciseId: string) => void
  onRemoveExercise: (workoutExerciseId: string) => void
  disabled?: boolean
  progression?: ExerciseProgression | null
}

/** Format a date string into a human-readable relative date */
function formatRelativeDate(dateStr?: string | null): string {
  if (!dateStr || typeof dateStr !== 'string' || !dateStr.trim()) {
    return '—'
  }

  const date = new Date(dateStr)
  const timestamp = date.getTime()
  if (Number.isNaN(timestamp)) {
    return '—'
  }

  const diffMs = Date.now() - timestamp
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24))

  if (diffDays <= 0) return 'Today'
  if (diffDays === 1) return 'Yesterday'
  if (diffDays < 7) return `${diffDays}d ago`
  if (diffDays < 30) return `${Math.floor(diffDays / 7)}w ago`
  return `${Math.floor(diffDays / 30)}mo ago`
}

/** Strategy badge styling */
function getStrategyBadge(basis: SetSuggestion['basis']): {
  label: string
  icon: typeof TrendingUp
  bgClass: string
  textClass: string
  borderClass: string
} {
  switch (basis) {
    case 'increase':
      return {
        label: 'Increase Weight',
        icon: TrendingUp,
        bgClass: 'bg-emerald-500/10',
        textClass: 'text-emerald-400',
        borderClass: 'border-emerald-500/20',
      }
    case 'maintain':
      return {
        label: 'Push Reps',
        icon: Target,
        bgClass: 'bg-blue-500/10',
        textClass: 'text-blue-400',
        borderClass: 'border-blue-500/20',
      }
    case 'recovery':
      return {
        label: 'Consolidate',
        icon: RotateCcw,
        bgClass: 'bg-amber-500/10',
        textClass: 'text-amber-400',
        borderClass: 'border-amber-500/20',
      }
    case 'first_time':
      return {
        label: 'First Time',
        icon: Clock,
        bgClass: 'bg-zinc-700/20',
        textClass: 'text-zinc-400',
        borderClass: 'border-zinc-700/40',
      }
  }
}

export const ActiveExerciseCard = ({
  workoutExercise,
  onAddSet,
  onUpdateSet,
  onDeleteSet,
  onRemoveExercise,
  disabled,
  progression,
}: ActiveExerciseCardProps) => {
  const [expanded, setExpanded] = useState(true)
  const [showRemoveConfirm, setShowRemoveConfirm] = useState(false)

  const exercise = workoutExercise.exercise
  const sets = workoutExercise.sets || []
  const completedCount = sets.filter((s) => s.completed).length
  const totalSets = sets.length

  const repMin = workoutExercise.rep_min ?? 8
  const repMax = workoutExercise.rep_max ?? 12

  const hasTargets = workoutExercise.target_sets != null
  const targetLabel = hasTargets
    ? `Target: ${workoutExercise.target_sets} sets × ${repMin}–${repMax} reps`
    : `Target: ${repMin}–${repMax} reps`

  const nextSetNumber = totalSets > 0 ? Math.max(...sets.map((s) => s.set_number)) + 1 : 1

  const handleRemoveConfirm = () => {
    onRemoveExercise(workoutExercise.id)
    setShowRemoveConfirm(false)
  }

  // Progression data
  const previousPerformance = progression?.previous ?? null

  // Derive progression suggestions dynamically for current sets
  const computedSuggestions = useMemo(() => {
    return generateProgressionSuggestions(
      previousPerformance,
      Math.max(sets.length, 1),
      repMin,
      repMax,
      exercise
    )
  }, [previousPerformance, sets.length, repMin, repMax, exercise])

  // Build a lookup for suggestion by set_number
  const suggestionMap = useMemo(() => {
    const map = new Map<number, SetSuggestion>()
    for (const s of computedSuggestions) {
      map.set(s.set_number, s)
    }
    return map
  }, [computedSuggestions])

  // Determine overall card strategy badge based on independent set evaluations
  const badgeBasis: SetSuggestion['basis'] | null = useMemo(() => {
    if (!previousPerformance || computedSuggestions.length === 0) return null
    if (computedSuggestions.every((s) => s.basis === 'first_time')) return null
    if (computedSuggestions.some((s) => s.basis === 'increase')) return 'increase'
    if (computedSuggestions.some((s) => s.basis === 'maintain')) return 'maintain'
    if (computedSuggestions.some((s) => s.basis === 'recovery')) return 'recovery'
    return null
  }, [previousPerformance, computedSuggestions])

  const badge = badgeBasis ? getStrategyBadge(badgeBasis) : null
  const BadgeIcon = badge?.icon ?? Minus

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
            <div className="flex items-center gap-2 mt-0.5 flex-wrap">
              {exercise?.muscle_group && (
                <span className="text-[11px] font-medium text-emerald-400">
                  {exercise.muscle_group}
                </span>
              )}
              <span className="text-zinc-600">•</span>
              <span className="inline-flex items-center gap-1 text-[11px] text-zinc-400 font-medium">
                <Target className="h-3 w-3 text-emerald-400/80" />
                {targetLabel}
              </span>
              {/* Progression Strategy Badge */}
              {badge && (
                <>
                  <span className="text-zinc-600">•</span>
                  <span className={`inline-flex items-center gap-1 text-[10px] font-semibold px-1.5 py-0.5 rounded-full border ${badge.bgClass} ${badge.textClass} ${badge.borderClass}`}>
                    <BadgeIcon className="h-2.5 w-2.5" />
                    {badge.label}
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
          {/* Previous Performance Banner */}
          {previousPerformance && previousPerformance.completedSets.length > 0 && (
            <div className="flex items-start gap-2 rounded-lg border border-zinc-800/60 bg-zinc-800/20 px-3 py-2 mb-1">
              <Clock className="h-3.5 w-3.5 text-zinc-500 mt-0.5 shrink-0" />
              <div className="flex flex-col gap-0.5 min-w-0">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                  Previous · {formatRelativeDate(previousPerformance.workoutDate)}
                </span>
                <div className="flex flex-wrap gap-x-3 gap-y-0.5">
                  {previousPerformance.completedSets.map((ps, idx) => (
                    <span key={idx} className="text-[11px] text-zinc-400 font-mono">
                      {ps.weight != null && ps.weight > 0 ? `${ps.weight}` : '—'}
                      <span className="text-zinc-600"> × </span>
                      {ps.reps != null && ps.reps > 0 ? `${ps.reps}` : '—'}
                      {ps.set_type !== 'normal' && (
                        <span className="text-[9px] text-zinc-500 ml-0.5">({ps.set_type})</span>
                      )}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}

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
              suggestion={suggestionMap.get(set.set_number) ?? null}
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
