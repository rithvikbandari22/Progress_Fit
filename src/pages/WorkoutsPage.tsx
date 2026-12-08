import { useState, useEffect, useCallback } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import {
  Plus,
  Dumbbell,
  BookOpen,
  AlertCircle,
  RefreshCw,
  CheckCircle2,
  Calendar,
  Play,
} from 'lucide-react'
import { useAuth } from '../features/auth/useAuth'
import {
  fetchUserTemplates,
  createTemplate,
  duplicateTemplate,
  deleteTemplate,
  createWorkoutFromTemplate,
  createEmptyWorkout,
  fetchActiveWorkoutForUser,
  TemplateCard,
  CreateTemplateModal,
  DeleteTemplateModal,
  StartEmptyWorkoutModal,
  type WorkoutTemplate,
  type CreateTemplateInput,
  type Workout,
} from '../features/workouts'

export const WorkoutsPage = () => {
  const { user } = useAuth()
  const navigate = useNavigate()

  const [templates, setTemplates] = useState<WorkoutTemplate[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [activeWorkout, setActiveWorkout] = useState<Workout | null>(null)
  const [activeWorkoutLoading, setActiveWorkoutLoading] = useState(true)
  const [startingTemplateId, setStartingTemplateId] = useState<string | null>(null)

  // Modals state
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)
  const [isEmptyWorkoutModalOpen, setIsEmptyWorkoutModalOpen] = useState(false)
  const [deletingTemplate, setDeletingTemplate] = useState<WorkoutTemplate | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)

  // Notifications
  const [notification, setNotification] = useState<{ message: string; type: 'success' | 'error' } | null>(null)
  const showNotification = useCallback((message: string, type: 'success' | 'error' = 'success') => {
    setNotification({ message, type })
    setTimeout(() => {
      setNotification((curr) => (curr?.message === message ? null : curr))
    }, 4000)
  }, [])

  // Initial load
  useEffect(() => {
    if (!user) return

    let ignore = false
    fetchUserTemplates(user.id).then(({ data, error: fetchErr }) => {
      if (ignore) return
      setLoading(false)
      if (fetchErr) {
        setError(fetchErr)
      } else {
        setTemplates(data || [])
      }
    })

    // Check for any ongoing active workout
    fetchActiveWorkoutForUser(user.id).then(({ data }) => {
      if (ignore) return
      setActiveWorkout(data)
      setActiveWorkoutLoading(false)
    })

    return () => {
      ignore = true
    }
  }, [user])

  const handleRetry = async () => {
    if (!user) return
    setLoading(true)
    setError(null)
    const { data, error: fetchErr } = await fetchUserTemplates(user.id)
    setLoading(false)
    if (fetchErr) {
      setError(fetchErr)
    } else {
      setTemplates(data || [])
    }
  }

  // Create Template handler
  const handleCreateSubmit = async (
    input: CreateTemplateInput
  ): Promise<{ success: boolean; error?: string; templateId?: string }> => {
    if (!user) return { success: false, error: 'User not signed in.' }

    const { data, error: createErr } = await createTemplate(input, user.id)
    if (createErr || !data) {
      return { success: false, error: createErr || 'Failed to create template.' }
    }

    // Navigate straight to the template builder
    navigate(`/workouts/templates/${data.id}`)
    return { success: true, templateId: data.id }
  }

  // Edit Template handler
  const handleEdit = (template: WorkoutTemplate) => {
    navigate(`/workouts/templates/${template.id}`)
  }

  // Duplicate Template handler
  const handleDuplicate = async (template: WorkoutTemplate) => {
    if (!user) return
    const { data, error: dupErr } = await duplicateTemplate(template.id, user.id)
    if (dupErr || !data) {
      showNotification(`Failed to duplicate: ${dupErr || 'Unknown error'}`, 'error')
      return
    }

    setTemplates((prev) => [data, ...prev])
    showNotification(`Duplicated "${template.name}" as "${data.name}".`)
  }

  // Start Workout from Template
  const handleStartWorkout = async (template: WorkoutTemplate) => {
    if (!user) return
    // If an active workout already exists, resume it instead of creating a duplicate
    if (activeWorkout) {
      navigate(`/workouts/active/${activeWorkout.id}`)
      return
    }
    setStartingTemplateId(template.id)
    const { data, error: startErr } = await createWorkoutFromTemplate(template.id, user.id)
    setStartingTemplateId(null)
    if (startErr || !data) {
      showNotification(startErr || 'Failed to start workout.', 'error')
      return
    }
    navigate(`/workouts/active/${data.id}`)
  }

  // Start Empty Workout handler
  const handleStartEmptyWorkout = async (name: string): Promise<{ success: boolean; error?: string }> => {
    if (!user) return { success: false, error: 'User not signed in.' }
    // If an active workout already exists, resume it instead of creating a duplicate
    if (activeWorkout) {
      navigate(`/workouts/active/${activeWorkout.id}`)
      return { success: true }
    }
    const { data, error: startErr } = await createEmptyWorkout(name, user.id)
    if (startErr || !data) {
      return { success: false, error: startErr || 'Failed to start workout.' }
    }
    navigate(`/workouts/active/${data.id}`)
    return { success: true }
  }

  // Delete Template confirmation
  const handleConfirmDelete = async () => {
    if (!deletingTemplate || !user) return

    setIsDeleting(true)
    setDeleteError(null)
    const { error: delErr } = await deleteTemplate(deletingTemplate.id, user.id)
    setIsDeleting(false)

    if (delErr) {
      setDeleteError(delErr)
      return
    }

    const removedName = deletingTemplate.name
    setTemplates((prev) => prev.filter((t) => t.id !== deletingTemplate.id))
    setDeletingTemplate(null)
    showNotification(`Deleted template "${removedName}".`)
  }

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-12">
      {/* Toast Notification */}
      {notification && (
        <div
          className={`fixed bottom-6 right-6 z-50 flex items-center gap-2 rounded-xl border px-4 py-3 text-sm shadow-2xl backdrop-blur-md animate-in slide-in-from-bottom-3 duration-200 ${
            notification.type === 'error'
              ? 'border-red-500/30 bg-red-950/90 text-red-200'
              : 'border-emerald-500/30 bg-zinc-900/95 text-zinc-100'
          }`}
        >
          {notification.type === 'error' ? (
            <AlertCircle className="h-4 w-4 text-red-400" />
          ) : (
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          )}
          <span>{notification.message}</span>
        </div>
      )}

      {/* Ongoing Active Workout Recovery Banner */}
      {activeWorkout && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-emerald-500/40 bg-emerald-950/40 p-4 backdrop-blur-sm shadow-sm animate-in fade-in duration-200">
          <div className="flex items-center gap-3">
            <span className="relative flex h-3 w-3">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500" />
            </span>
            <div>
              <p className="text-sm font-bold text-zinc-100">
                Active Workout in Progress: <span className="text-emerald-400">{activeWorkout.name}</span>
              </p>
              <p className="text-xs text-zinc-400">
                You have an ongoing workout session.
              </p>
            </div>
          </div>
          <Link
            to={`/workouts/active/${activeWorkout.id}`}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-bold rounded-lg bg-emerald-600 text-white hover:bg-emerald-500 transition shadow-sm shrink-0"
          >
            <Play className="h-3.5 w-3.5 fill-current" />
            Resume Workout
          </Link>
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
              Workout Templates
            </h1>
          </div>
          <p className="text-sm text-zinc-400 max-w-xl">
            Design reusable workout routines with planned exercises, target sets, and rep ranges.
          </p>
          <div className="flex items-center gap-3 mt-3 text-xs text-zinc-400">
            <span>
              Total Templates: <strong className="text-zinc-200">{templates.length}</strong>
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-center">
          <Link
            to="/exercises"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-zinc-300 bg-zinc-800/80 hover:bg-zinc-700/80 border border-zinc-700/60 rounded-lg transition"
          >
            <BookOpen className="h-3.5 w-3.5 text-emerald-400" />
            Exercise Library
          </Link>
          <button
            type="button"
            onClick={() => setIsEmptyWorkoutModalOpen(true)}
            disabled={activeWorkoutLoading}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-zinc-200 bg-zinc-800/90 hover:bg-zinc-700/90 border border-zinc-700/70 rounded-lg transition disabled:opacity-50 disabled:pointer-events-none"
          >
            <Play className="h-3.5 w-3.5 text-emerald-400" />
            Start Empty Workout
          </button>
          <button
            type="button"
            onClick={() => setIsCreateModalOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg shadow-sm transition focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
          >
            <Plus className="h-3.5 w-3.5" />
            New Template
          </button>
        </div>
      </div>

      {/* Error state */}
      {error && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-5 text-sm text-red-200 flex items-start gap-3">
          <AlertCircle className="h-5 w-5 text-red-400 shrink-0 mt-0.5" />
          <div className="flex-1">
            <h3 className="font-semibold text-red-300">Unable to load workout templates</h3>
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
          {Array.from({ length: 3 }).map((_, idx) => (
            <div
              key={idx}
              className="h-44 rounded-xl border border-zinc-800 bg-zinc-900/30 p-5 animate-pulse flex flex-col justify-between"
            >
              <div className="space-y-2">
                <div className="h-4 bg-zinc-800 rounded w-2/3" />
                <div className="h-3 bg-zinc-800/60 rounded w-full" />
              </div>
              <div className="h-8 bg-zinc-800/40 rounded w-full" />
            </div>
          ))}
        </div>
      )}

      {/* Empty state */}
      {!loading && !error && templates.length === 0 && (
        <div className="rounded-xl border border-dashed border-zinc-800 bg-zinc-900/30 p-12 text-center space-y-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-zinc-800/80 text-zinc-400 mx-auto border border-zinc-700/50">
            <Calendar className="h-7 w-7 text-emerald-400" />
          </div>
          <div className="max-w-md mx-auto space-y-2">
            <h3 className="text-base font-bold text-zinc-100">No workout templates yet</h3>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Create your first workout routine (e.g. &ldquo;Push Day&rdquo;, &ldquo;Upper Body&rdquo;, or &ldquo;Leg Day&rdquo;) to plan exercises and target rep ranges, or start a freeform workout.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => setIsEmptyWorkoutModalOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-zinc-200 bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 rounded-lg shadow-sm transition"
            >
              <Play className="h-4 w-4 text-emerald-400" />
              Start Empty Workout
            </button>
            <button
              type="button"
              onClick={() => setIsCreateModalOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg shadow-sm transition"
            >
              <Plus className="h-4 w-4" />
              Create Your First Template
            </button>
          </div>
        </div>
      )}

      {/* Templates Grid */}
      {!loading && !error && templates.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {templates.map((template) => (
            <TemplateCard
              key={template.id}
              template={template}
              onStart={handleStartWorkout}
              isStarting={startingTemplateId === template.id}
              onEdit={handleEdit}
              onDuplicate={handleDuplicate}
              onDelete={setDeletingTemplate}
            />
          ))}
        </div>
      )}

      {/* Create Template Modal */}
      <CreateTemplateModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onSubmit={handleCreateSubmit}
      />

      {/* Start Empty Workout Modal */}
      <StartEmptyWorkoutModal
        isOpen={isEmptyWorkoutModalOpen}
        onClose={() => setIsEmptyWorkoutModalOpen(false)}
        onSubmit={handleStartEmptyWorkout}
      />

      {/* Delete Confirmation Modal */}
      <DeleteTemplateModal
        isOpen={Boolean(deletingTemplate)}
        onClose={() => {
          setDeletingTemplate(null)
          setDeleteError(null)
        }}
        onConfirm={handleConfirmDelete}
        templateName={deletingTemplate?.name || ''}
        isDeleting={isDeleting}
        error={deleteError}
      />
    </div>
  )
}
