import { useState, useEffect, useMemo, useCallback } from 'react'
import { Plus, Dumbbell, AlertCircle, RefreshCw, CheckCircle2 } from 'lucide-react'
import { useAuth } from '../features/auth/useAuth'
import {
  fetchExercises,
  createCustomExercise,
  updateCustomExercise,
  deleteCustomExercise,
  ExerciseCard,
  ExerciseFormModal,
  DeleteConfirmModal,
  ExerciseFilters,
  type Exercise,
  type ExerciseFilterType,
} from '../features/exercises'

export const ExercisesPage = () => {
  const { user } = useAuth()

  const [exercises, setExercises] = useState<Exercise[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Filters state
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedMuscle, setSelectedMuscle] = useState('')
  const [selectedEquipment, setSelectedEquipment] = useState('')
  const [selectedType, setSelectedType] = useState<ExerciseFilterType>('all')

  // Modals state
  const [isFormModalOpen, setIsFormModalOpen] = useState(false)
  const [editingExercise, setEditingExercise] = useState<Exercise | null>(null)

  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false)
  const [deletingExercise, setDeletingExercise] = useState<Exercise | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)

  // Feedback notification
  const [notification, setNotification] = useState<{ message: string; type: 'success' | 'error' } | null>(null)

  const showNotification = useCallback((message: string, type: 'success' | 'error' = 'success') => {
    setNotification({ message, type })
    setTimeout(() => {
      setNotification((current) => (current?.message === message ? null : current))
    }, 4000)
  }, [])

  useEffect(() => {
    let ignore = false
    fetchExercises().then(({ data, error: fetchErr }) => {
      if (ignore) return
      setLoading(false)
      if (fetchErr) {
        setError(fetchErr)
      } else {
        setExercises(data || [])
      }
    })
    return () => {
      ignore = true
    }
  }, [])

  const handleRetry = async () => {
    setLoading(true)
    setError(null)
    const { data, error: fetchErr } = await fetchExercises()
    setLoading(false)
    if (fetchErr) {
      setError(fetchErr)
    } else {
      setExercises(data || [])
    }
  }

  // Filtered exercises
  const filteredExercises = useMemo(() => {
    return exercises.filter((ex) => {
      // Name search
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase().trim()
        if (!ex.name.toLowerCase().includes(query)) {
          return false
        }
      }

      // Muscle group filter
      if (selectedMuscle && ex.muscle_group !== selectedMuscle) {
        return false
      }

      // Equipment filter
      if (selectedEquipment && ex.equipment !== selectedEquipment) {
        return false
      }

      // Type filter
      if (selectedType === 'standard' && ex.is_custom) {
        return false
      }
      if (selectedType === 'custom' && !ex.is_custom) {
        return false
      }

      return true
    })
  }, [exercises, searchQuery, selectedMuscle, selectedEquipment, selectedType])

  const hasActiveFilters = Boolean(
    searchQuery.trim() || selectedMuscle || selectedEquipment || selectedType !== 'all'
  )

  const handleResetFilters = () => {
    setSearchQuery('')
    setSelectedMuscle('')
    setSelectedEquipment('')
    setSelectedType('all')
  }

  // Handle Form Submit (Create or Update)
  const handleFormSubmit = async (input: {
    name: string
    muscle_group: string
    equipment: string | null
  }): Promise<{ success: boolean; error?: string }> => {
    if (!user) {
      return { success: false, error: 'You must be signed in to manage exercises.' }
    }

    if (editingExercise) {
      const { data, error: updateErr } = await updateCustomExercise(
        editingExercise.id,
        input,
        user.id
      )
      if (updateErr) {
        return { success: false, error: updateErr }
      }
      if (data) {
        setExercises((prev) =>
          prev
            .map((ex) => (ex.id === data.id ? data : ex))
            .sort((a, b) => a.name.localeCompare(b.name))
        )
        showNotification(`Exercise "${data.name}" updated successfully.`)
      }
    } else {
      const { data, error: createErr } = await createCustomExercise(input, user.id)
      if (createErr) {
        return { success: false, error: createErr }
      }
      if (data) {
        setExercises((prev) =>
          [...prev, data].sort((a, b) => a.name.localeCompare(b.name))
        )
        showNotification(`Custom exercise "${data.name}" created successfully.`)
      }
    }

    return { success: true }
  }

  // Handle Open Create Modal
  const handleOpenCreateModal = () => {
    setEditingExercise(null)
    setIsFormModalOpen(true)
  }

  // Handle Open Edit Modal
  const handleOpenEditModal = (exercise: Exercise) => {
    setEditingExercise(exercise)
    setIsFormModalOpen(true)
  }

  // Handle Open Delete Modal
  const handleOpenDeleteModal = (exercise: Exercise) => {
    setDeletingExercise(exercise)
    setDeleteError(null)
    setIsDeleteModalOpen(true)
  }

  // Handle Confirm Delete
  const handleConfirmDelete = async () => {
    if (!deletingExercise || !user) return

    setIsDeleting(true)
    setDeleteError(null)
    const { error: delErr } = await deleteCustomExercise(deletingExercise.id, user.id)
    setIsDeleting(false)

    if (delErr) {
      setDeleteError(delErr)
      return
    }

    const removedName = deletingExercise.name
    setExercises((prev) => prev.filter((ex) => ex.id !== deletingExercise.id))
    setIsDeleteModalOpen(false)
    setDeletingExercise(null)
    showNotification(`Exercise "${removedName}" deleted.`)
  }

  // Summary counts
  const customCount = useMemo(() => exercises.filter((e) => e.is_custom).length, [exercises])
  const standardCount = useMemo(() => exercises.filter((e) => !e.is_custom).length, [exercises])

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-12">
      {/* Toast Notification */}
      {notification && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-zinc-900/95 px-4 py-3 text-sm text-zinc-100 shadow-2xl backdrop-blur-md animate-in slide-in-from-bottom-3 duration-200">
          <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          <span>{notification.message}</span>
        </div>
      )}

      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border border-zinc-800 rounded-xl bg-zinc-900/50 p-6 backdrop-blur-sm shadow-sm">
        <div>
          <div className="flex items-center gap-2.5 mb-1.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              <Dumbbell className="h-4 w-4" />
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight text-zinc-100 sm:text-3xl">
              Exercise Library
            </h1>
          </div>
          <p className="text-sm text-zinc-400 max-w-xl">
            Browse standard movements, search by muscle group and equipment, or create custom exercises tailored to your training.
          </p>
          <div className="flex items-center gap-4 mt-3 text-xs text-zinc-400">
            <span>
              Total: <strong className="text-zinc-200">{exercises.length}</strong>
            </span>
            <span>•</span>
            <span>
              Standard: <strong className="text-zinc-200">{standardCount}</strong>
            </span>
            <span>•</span>
            <span>
              Custom: <strong className="text-amber-400">{customCount}</strong>
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={handleOpenCreateModal}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg shadow-sm transition focus:outline-none focus:ring-2 focus:ring-emerald-500/40 self-start sm:self-center shrink-0"
        >
          <Plus className="h-4 w-4" />
          Add Custom Exercise
        </button>
      </div>

      {/* Filters Toolbar */}
      <ExerciseFilters
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        selectedMuscle={selectedMuscle}
        onMuscleChange={setSelectedMuscle}
        selectedEquipment={selectedEquipment}
        onEquipmentChange={setSelectedEquipment}
        selectedType={selectedType}
        onTypeChange={setSelectedType}
        onResetFilters={handleResetFilters}
        hasActiveFilters={hasActiveFilters}
        totalCount={exercises.length}
        filteredCount={filteredExercises.length}
      />

      {/* Error state */}
      {error && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-5 text-sm text-red-200 flex items-start gap-3">
          <AlertCircle className="h-5 w-5 text-red-400 shrink-0 mt-0.5" />
          <div className="flex-1">
            <h3 className="font-semibold text-red-300">Unable to load exercises</h3>
            <p className="mt-1 text-xs text-red-300/80">{error}</p>
            <button
              type="button"
              onClick={handleRetry}
              className="mt-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-red-500/40 bg-red-500/20 text-xs font-semibold text-red-100 hover:bg-red-500/30 transition"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Retry
            </button>
          </div>
        </div>
      )}

      {/* Loading state */}
      {loading && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="h-36 rounded-xl border border-zinc-800 bg-zinc-900/30 p-5 animate-pulse flex flex-col justify-between"
            >
              <div className="space-y-2">
                <div className="h-4 bg-zinc-800 rounded w-3/4" />
                <div className="h-3 bg-zinc-800/60 rounded w-1/2" />
              </div>
              <div className="flex gap-2">
                <div className="h-6 w-16 bg-zinc-800 rounded" />
                <div className="h-6 w-20 bg-zinc-800 rounded" />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Empty states */}
      {!loading && !error && filteredExercises.length === 0 && (
        <div className="rounded-xl border border-dashed border-zinc-800 bg-zinc-900/30 p-12 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-zinc-800/80 text-zinc-400 mx-auto mb-4 border border-zinc-700/50">
            <Dumbbell className="h-6 w-6" />
          </div>
          {exercises.length === 0 ? (
            <div className="max-w-md mx-auto space-y-3">
              <h3 className="text-base font-semibold text-zinc-100">No exercises found</h3>
              <p className="text-xs text-zinc-400 leading-relaxed">
                The exercises database table is currently empty. Run the standard exercise library migration (
                <code className="text-emerald-400 bg-zinc-800 px-1 py-0.5 rounded">003_exercise_library.sql</code>) in the Supabase SQL Editor, or create your first custom exercise now.
              </p>
              <button
                type="button"
                onClick={handleOpenCreateModal}
                className="mt-2 inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg shadow-sm transition"
              >
                <Plus className="h-4 w-4" />
                Add Custom Exercise
              </button>
            </div>
          ) : (
            <div className="max-w-md mx-auto space-y-3">
              <h3 className="text-base font-semibold text-zinc-100">No matching exercises</h3>
              <p className="text-xs text-zinc-400">
                No exercises matched your current search and filter criteria.
              </p>
              <button
                type="button"
                onClick={handleResetFilters}
                className="mt-2 inline-flex items-center gap-2 px-3.5 py-1.5 text-xs font-semibold text-zinc-200 bg-zinc-800 hover:bg-zinc-700 rounded-lg border border-zinc-700 transition"
              >
                Reset All Filters
              </button>
            </div>
          )}
        </div>
      )}

      {/* Exercise Grid */}
      {!loading && !error && filteredExercises.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredExercises.map((exercise) => (
            <ExerciseCard
              key={exercise.id}
              exercise={exercise}
              currentUserId={user?.id}
              onEdit={handleOpenEditModal}
              onDelete={handleOpenDeleteModal}
            />
          ))}
        </div>
      )}

      {/* Create / Edit Modal */}
      <ExerciseFormModal
        isOpen={isFormModalOpen}
        onClose={() => {
          setIsFormModalOpen(false)
          setEditingExercise(null)
        }}
        onSubmit={handleFormSubmit}
        initialData={editingExercise}
      />

      {/* Delete Confirmation Modal */}
      <DeleteConfirmModal
        isOpen={isDeleteModalOpen}
        onClose={() => {
          setIsDeleteModalOpen(false)
          setDeletingExercise(null)
          setDeleteError(null)
        }}
        onConfirm={handleConfirmDelete}
        exerciseName={deletingExercise?.name || ''}
        isDeleting={isDeleting}
        error={deleteError}
      />
    </div>
  )
}
