import { useState, useEffect, useMemo, useCallback } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import {
  ArrowLeft,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Dumbbell,
  Sparkles,
} from 'lucide-react'
import { useAuth } from '../features/auth/useAuth'
import {
  fetchTemplateById,
  createTemplate,
  updateTemplate,
  saveTemplateExercises,
  ExerciseSelectorModal,
  LOCKED_REP_RANGES,
  type SaveTemplateExerciseItem,
} from '../features/workouts'
import type { Exercise } from '../features/exercises'

export const TemplateBuilderPage = () => {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { user } = useAuth()

  const isNew = !id || id === 'new'

  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [items, setItems] = useState<SaveTemplateExerciseItem[]>([])

  const [loading, setLoading] = useState(!isNew)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notification, setNotification] = useState<string | null>(null)

  const [isExerciseModalOpen, setIsExerciseModalOpen] = useState(false)

  const showNotification = (msg: string) => {
    setNotification(msg)
    setTimeout(() => {
      setNotification((current) => (current === msg ? null : current))
    }, 4000)
  }

  // Load existing template if editing
  useEffect(() => {
    if (!id || id === 'new' || !user) return

    let ignore = false
    fetchTemplateById(id, user.id).then(({ data, error: fetchErr }) => {
      if (ignore) return
      setLoading(false)
      if (fetchErr || !data) {
        setError(fetchErr || 'Template not found or access denied.')
      } else {
        setName(data.name)
        setDescription(data.description || '')
        const mappedItems: SaveTemplateExerciseItem[] = (data.template_exercises || []).map(
          (te, idx) => ({
            id: te.id,
            exercise_id: te.exercise_id,
            exercise_order: idx + 1,
            target_sets: te.target_sets || 3,
            rep_min: te.rep_min || 8,
            rep_max: te.rep_max || 12,
            exercise: te.exercise,
          })
        )
        setItems(mappedItems)
      }
    })

    return () => {
      ignore = true
    }
  }, [id, user])

  // Track already selected exercise IDs to prevent duplicates
  const selectedExerciseIds = useMemo(() => {
    return new Set(items.map((i) => i.exercise_id))
  }, [items])

  // Add exercise from selector modal
  const handleAddExercise = useCallback((exercise: Exercise) => {
    setItems((prev) => {
      if (prev.some((item) => item.exercise_id === exercise.id)) {
        return prev
      }
      const newItem: SaveTemplateExerciseItem = {
        exercise_id: exercise.id,
        exercise_order: prev.length + 1,
        target_sets: 3,
        rep_min: 8,
        rep_max: 12,
        exercise,
      }
      return [...prev, newItem]
    })
  }, [])

  // Remove exercise
  const handleRemoveExercise = (index: number) => {
    setItems((prev) => {
      const filtered = prev.filter((_, i) => i !== index)
      return filtered.map((item, idx) => ({
        ...item,
        exercise_order: idx + 1,
      }))
    })
  }

  // Reorder: Move Up
  const handleMoveUp = (index: number) => {
    if (index === 0) return
    setItems((prev) => {
      const newArr = [...prev]
      const temp = newArr[index]
      newArr[index] = newArr[index - 1]
      newArr[index - 1] = temp
      return newArr.map((item, idx) => ({ ...item, exercise_order: idx + 1 }))
    })
  }

  // Reorder: Move Down
  const handleMoveDown = (index: number) => {
    if (index === items.length - 1) return
    setItems((prev) => {
      const newArr = [...prev]
      const temp = newArr[index]
      newArr[index] = newArr[index + 1]
      newArr[index + 1] = temp
      return newArr.map((item, idx) => ({ ...item, exercise_order: idx + 1 }))
    })
  }

  // Change sets/reps
  const handleUpdateItemConfig = (
    index: number,
    field: 'target_sets' | 'rep_min' | 'rep_max',
    val: number
  ) => {
    setItems((prev) => {
      const updated = [...prev]
      updated[index] = {
        ...updated[index],
        [field]: val,
      }
      return updated
    })
  }

  // Save changes
  const handleSave = async () => {
    if (!user) return
    setError(null)

    const trimmedName = name.trim()
    if (!trimmedName) {
      setError('Please provide a workout template name.')
      return
    }

    // Validate sets/reps
    for (let i = 0; i < items.length; i++) {
      const it = items[i]
      if (it.target_sets < 1) {
        setError(`Exercise #${i + 1} (${it.exercise?.name || 'Exercise'}): Target sets must be at least 1.`)
        return
      }
      if (it.rep_min < 1) {
        setError(`Exercise #${i + 1} (${it.exercise?.name || 'Exercise'}): Min reps must be at least 1.`)
        return
      }
      if (it.rep_max < it.rep_min) {
        setError(
          `Exercise #${i + 1} (${it.exercise?.name || 'Exercise'}): Max reps (${it.rep_max}) must be greater than or equal to min reps (${it.rep_min}).`
        )
        return
      }
    }

    setSaving(true)

    if (isNew) {
      // Create new template record
      const { data: newTemplate, error: createErr } = await createTemplate(
        { name: trimmedName, description: description.trim() || null },
        user.id
      )

      if (createErr || !newTemplate) {
        setSaving(false)
        setError(createErr || 'Failed to create template.')
        return
      }

      // Save exercises if any
      if (items.length > 0) {
        const { error: saveExercisesErr } = await saveTemplateExercises(
          newTemplate.id,
          items,
          user.id
        )
        if (saveExercisesErr) {
          setSaving(false)
          setError(saveExercisesErr)
          return
        }
      }

      setSaving(false)
      navigate('/workouts', { replace: true })
    } else {
      // Update template metadata
      const { error: updateErr } = await updateTemplate(
        id!,
        { name: trimmedName, description: description.trim() || null },
        user.id
      )

      if (updateErr) {
        setSaving(false)
        setError(updateErr)
        return
      }

      // Save exercises
      const { error: saveExercisesErr } = await saveTemplateExercises(id!, items, user.id)
      setSaving(false)

      if (saveExercisesErr) {
        setError(saveExercisesErr)
        return
      }

      showNotification('Workout template saved successfully.')
    }
  }

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-zinc-400 gap-3">
        <Loader2 className="h-8 w-8 animate-spin text-emerald-400" />
        <p className="text-sm">Loading template…</p>
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-16">
      {/* Toast */}
      {notification && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-zinc-900/95 px-4 py-3 text-sm text-zinc-100 shadow-2xl backdrop-blur-md animate-in slide-in-from-bottom-3 duration-200">
          <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          <span>{notification}</span>
        </div>
      )}

      {/* Top Navigation */}
      <div className="flex items-center justify-between">
        <Link
          to="/workouts"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-zinc-400 hover:text-zinc-200 transition"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Workouts
        </Link>
        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg shadow-sm transition focus:outline-none focus:ring-2 focus:ring-emerald-500/40 disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {saving && <Loader2 className="h-4 w-4 animate-spin" />}
          {saving ? 'Saving…' : 'Save Template'}
        </button>
      </div>

      {/* Error banner */}
      {error && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-200 flex items-start gap-2.5">
          <AlertCircle className="h-5 w-5 text-red-400 shrink-0 mt-0.5" />
          <div className="flex-1">
            <h4 className="font-semibold text-red-300">Unable to save template</h4>
            <p className="text-xs text-red-300/90 mt-0.5">{error}</p>
          </div>
        </div>
      )}

      {/* Template Info Card */}
      <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-6 backdrop-blur-sm shadow-sm space-y-4">
        <div className="space-y-1.5">
          <label htmlFor="builder-name" className="block text-xs font-semibold uppercase tracking-wider text-zinc-300">
            Workout Template Name <span className="text-emerald-400">*</span>
          </label>
          <input
            id="builder-name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Push Day (Chest & Triceps)"
            className="w-full rounded-lg border border-zinc-700 bg-zinc-800/70 px-4 py-2.5 text-base font-semibold text-zinc-100 placeholder-zinc-500 outline-none transition focus:border-emerald-500/50 focus:ring-2 focus:ring-emerald-500/20"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="builder-desc" className="block text-xs font-semibold uppercase tracking-wider text-zinc-300">
            Description <span className="text-xs text-zinc-500 font-normal lowercase">(optional)</span>
          </label>
          <textarea
            id="builder-desc"
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="e.g. Focus on chest hypertrophy and heavy tricep work."
            className="w-full rounded-lg border border-zinc-700 bg-zinc-800/70 px-3.5 py-2 text-sm text-zinc-100 placeholder-zinc-500 outline-none transition focus:border-emerald-500/50 focus:ring-2 focus:ring-emerald-500/20 resize-none"
          />
        </div>
      </div>

      {/* Exercises Section */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-zinc-100">Exercises in Routine</h2>
            <p className="text-xs text-zinc-400">
              Configure order, target sets, and rep ranges for each exercise.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setIsExerciseModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-emerald-400 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/20 rounded-lg transition"
          >
            <Plus className="h-4 w-4" />
            Add Exercise
          </button>
        </div>

        {items.length === 0 ? (
          <div className="rounded-xl border border-dashed border-zinc-800 bg-zinc-900/30 p-10 text-center space-y-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-zinc-800/80 text-zinc-400 mx-auto border border-zinc-700/50">
              <Dumbbell className="h-6 w-6" />
            </div>
            <h3 className="text-sm font-semibold text-zinc-200">No exercises added yet</h3>
            <p className="text-xs text-zinc-400 max-w-sm mx-auto">
              Add exercises from your exercise library to plan your sets and target rep ranges.
            </p>
            <button
              type="button"
              onClick={() => setIsExerciseModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg shadow-sm transition"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Exercises
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {items.map((item, idx) => (
              <div
                key={item.exercise_id}
                className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-4 backdrop-blur-sm transition hover:border-zinc-700/80 space-y-3 shadow-sm"
              >
                {/* Exercise Title row */}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="flex h-6 w-6 items-center justify-center rounded-md bg-zinc-800 text-xs font-bold text-zinc-300 font-mono shrink-0">
                      {idx + 1}
                    </span>
                    <div className="truncate">
                      <div className="flex items-center gap-2">
                        <h4 className="text-sm font-bold text-zinc-100 truncate">
                          {item.exercise?.name || 'Exercise'}
                        </h4>
                        {item.exercise?.is_custom && (
                          <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-500/10 border border-amber-500/20 px-2 py-0.2 text-[10px] font-medium text-amber-400 shrink-0">
                            <Sparkles className="h-2.5 w-2.5" />
                            Custom
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 text-xs text-zinc-400 mt-0.5">
                        <span className="text-emerald-400 text-[11px] font-medium">
                          {item.exercise?.muscle_group}
                        </span>
                        {item.exercise?.equipment && (
                          <>
                            <span className="text-zinc-600">•</span>
                            <span className="text-[11px] text-zinc-400">{item.exercise?.equipment}</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Move & Remove Controls */}
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleMoveUp(idx)}
                      disabled={idx === 0}
                      className="p-1 rounded-md border border-zinc-800 bg-zinc-800/60 text-zinc-400 hover:text-zinc-100 hover:bg-zinc-700 transition disabled:opacity-30 disabled:cursor-not-allowed"
                      title="Move exercise up"
                      aria-label="Move up"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleMoveDown(idx)}
                      disabled={idx === items.length - 1}
                      className="p-1 rounded-md border border-zinc-800 bg-zinc-800/60 text-zinc-400 hover:text-zinc-100 hover:bg-zinc-700 transition disabled:opacity-30 disabled:cursor-not-allowed"
                      title="Move exercise down"
                      aria-label="Move down"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemoveExercise(idx)}
                      className="p-1 rounded-md border border-zinc-800 bg-zinc-800/60 text-zinc-400 hover:text-red-400 hover:border-red-500/30 hover:bg-red-500/10 transition ml-1"
                      title="Remove exercise"
                      aria-label="Remove exercise"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {/* Rep Range Selector & Configuration */}
                <div className="space-y-3 pt-3 border-t border-zinc-800/70">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                        Rep Range
                      </label>
                      <span className="text-[11px] font-semibold text-emerald-400">
                        {item.rep_min}–{item.rep_max} reps
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {LOCKED_REP_RANGES.map((rng) => {
                        const isSelected = item.rep_min === rng.min && item.rep_max === rng.max
                        return (
                          <button
                            key={rng.label}
                            type="button"
                            onClick={() => {
                              handleUpdateItemConfig(idx, 'rep_min', rng.min)
                              handleUpdateItemConfig(idx, 'rep_max', rng.max)
                            }}
                            className={`px-2.5 py-1 text-xs font-semibold rounded-lg border transition ${
                              isSelected
                                ? 'border-emerald-500/60 bg-emerald-500/15 text-emerald-400 shadow-sm shadow-emerald-950/40'
                                : 'border-zinc-700/60 bg-zinc-800/40 text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/70 hover:border-zinc-600'
                            }`}
                          >
                            {rng.label}
                          </button>
                        )
                      })}
                      {(() => {
                        const isPreset = LOCKED_REP_RANGES.some(
                          (r) => r.min === item.rep_min && r.max === item.rep_max
                        )
                        return (
                          <span
                            className={`px-2.5 py-1 text-xs font-semibold rounded-lg border transition ${
                              !isPreset
                                ? 'border-emerald-500/60 bg-emerald-500/15 text-emerald-400 shadow-sm shadow-emerald-950/40'
                                : 'border-zinc-800 bg-zinc-900/40 text-zinc-500'
                            }`}
                          >
                            Custom
                          </span>
                        )
                      })()}
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-3">
                    <div className="space-y-1">
                      <label className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                        Target Sets
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={20}
                        value={item.target_sets}
                        onChange={(e) =>
                          handleUpdateItemConfig(idx, 'target_sets', Math.max(1, parseInt(e.target.value) || 1))
                        }
                        className="w-full rounded-lg border border-zinc-700/80 bg-zinc-800/60 px-3 py-1.5 text-xs font-semibold text-zinc-100 outline-none transition focus:border-emerald-500/50 focus:ring-1 focus:ring-emerald-500/20 text-center"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                        Min Reps
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={100}
                        value={item.rep_min}
                        onChange={(e) =>
                          handleUpdateItemConfig(idx, 'rep_min', Math.max(1, parseInt(e.target.value) || 1))
                        }
                        className="w-full rounded-lg border border-zinc-700/80 bg-zinc-800/60 px-3 py-1.5 text-xs font-semibold text-zinc-100 outline-none transition focus:border-emerald-500/50 focus:ring-1 focus:ring-emerald-500/20 text-center"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                        Max Reps
                      </label>
                      <input
                        type="number"
                        min={item.rep_min}
                        max={100}
                        value={item.rep_max}
                        onChange={(e) =>
                          handleUpdateItemConfig(idx, 'rep_max', Math.max(1, parseInt(e.target.value) || 1))
                        }
                        className="w-full rounded-lg border border-zinc-700/80 bg-zinc-800/60 px-3 py-1.5 text-xs font-semibold text-zinc-100 outline-none transition focus:border-emerald-500/50 focus:ring-1 focus:ring-emerald-500/20 text-center"
                      />
                    </div>
                  </div>
                </div>
              </div>
            ))}

            <button
              type="button"
              onClick={() => setIsExerciseModalOpen(true)}
              className="w-full py-3 rounded-xl border border-dashed border-zinc-800 hover:border-zinc-700 hover:bg-zinc-800/30 text-xs font-semibold text-zinc-400 hover:text-emerald-400 transition flex items-center justify-center gap-1.5"
            >
              <Plus className="h-4 w-4" />
              Add Another Exercise
            </button>
          </div>
        )}
      </div>

      {/* Exercise Selector Modal */}
      <ExerciseSelectorModal
        isOpen={isExerciseModalOpen}
        onClose={() => setIsExerciseModalOpen(false)}
        onAddExercise={handleAddExercise}
        selectedExerciseIds={selectedExerciseIds}
      />
    </div>
  )
}
