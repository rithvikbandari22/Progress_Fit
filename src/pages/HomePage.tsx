import { useState, useEffect, useCallback } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import {
  Play,
  Plus,
  AlertCircle,
  CheckCircle2,
  Loader2,
  RefreshCw,
  Flame,
} from 'lucide-react'
import { useAuth } from '../features/auth/useAuth'
import {
  createWorkoutFromTemplate,
  createEmptyWorkout,
  fetchActiveWorkoutForUser,
  StartEmptyWorkoutModal,
  type WorkoutTemplate,
  type Workout,
} from '../features/workouts'
import {
  fetchDashboardData,
  WeeklyStatsCard,
  RecentWorkoutCard,
  ProgressHighlightsCard,
  RecentPRsCard,
  TemplateQuickAccess,
  SelectTemplateModal,
  type DashboardData,
} from '../features/dashboard'

export const HomePage = () => {
  const { user } = useAuth()
  const navigate = useNavigate()

  const [dashboardData, setDashboardData] = useState<DashboardData | null>(null)
  const [activeWorkout, setActiveWorkout] = useState<Workout | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [activeWorkoutLoading, setActiveWorkoutLoading] = useState(true)
  const [startingTemplateId, setStartingTemplateId] = useState<string | null>(null)

  // Modals state
  const [isSelectTemplateOpen, setIsSelectTemplateOpen] = useState(false)
  const [isEmptyWorkoutModalOpen, setIsEmptyWorkoutModalOpen] = useState(false)

  // Toast notification
  const [notification, setNotification] = useState<{
    message: string
    type: 'success' | 'error'
  } | null>(null)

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

    Promise.all([
      fetchDashboardData(user.id),
      fetchActiveWorkoutForUser(user.id),
    ]).then(([dashRes, activeRes]) => {
      if (ignore) return
      setLoading(false)

      if (dashRes.error) {
        setError(dashRes.error)
      } else {
        setDashboardData(dashRes.data)
      }

      if (!activeRes.error && activeRes.data) {
        setActiveWorkout(activeRes.data)
      }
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

    const [dashRes, activeRes] = await Promise.all([
      fetchDashboardData(user.id),
      fetchActiveWorkoutForUser(user.id),
    ])

    setLoading(false)
    if (dashRes.error) {
      setError(dashRes.error)
    } else {
      setDashboardData(dashRes.data)
    }

    if (!activeRes.error && activeRes.data) {
      setActiveWorkout(activeRes.data)
    }
    setActiveWorkoutLoading(false)
  }

  // Start workout from template
  const handleStartTemplate = async (template: WorkoutTemplate) => {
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

  // Start empty workout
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

  // Authenticated display name
  const displayName =
    (user?.user_metadata?.name as string | undefined) ||
    (user?.email ? user.email.split('@')[0] : 'there')

  return (
    <div className="space-y-8 max-w-6xl mx-auto pb-16">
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
                Active Workout Session in Progress
              </p>
              <p className="text-xs text-emerald-300/80">
                &ldquo;{activeWorkout.name}&rdquo; is currently ongoing.
              </p>
            </div>
          </div>
          <Link
            to={`/workouts/active/${activeWorkout.id}`}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-bold rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white transition shadow-sm shrink-0"
          >
            <Play className="h-3.5 w-3.5 fill-current" />
            <span>Resume Workout</span>
          </Link>
        </div>
      )}

      {/* Hero Welcome Header & Quick Actions */}
      <div className="rounded-2xl border border-zinc-800 bg-gradient-to-br from-zinc-900/80 to-zinc-950/80 p-6 md:p-8 backdrop-blur-md shadow-sm space-y-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              <Flame className="h-3.5 w-3.5" />
              <span>Progressive Overload Dashboard</span>
            </div>
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight text-zinc-100">
              Welcome back, {displayName}
            </h1>
            <p className="text-sm text-zinc-400 max-w-xl leading-relaxed">
              Track your workouts, follow structured progressive overload, and celebrate your strength personal records.
            </p>
          </div>

          {/* Quick Action Buttons */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setIsSelectTemplateOpen(true)}
              disabled={activeWorkoutLoading}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-bold rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white transition shadow-md hover:shadow-emerald-900/20 disabled:opacity-50 disabled:pointer-events-none"
            >
              <Play className="h-4 w-4 fill-current" />
              <span>Start Workout</span>
            </button>

            <button
              type="button"
              onClick={() => setIsEmptyWorkoutModalOpen(true)}
              disabled={activeWorkoutLoading}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-xl border border-zinc-800 bg-zinc-900/80 hover:bg-zinc-800 hover:border-zinc-700 text-zinc-200 transition shadow-sm disabled:opacity-50 disabled:pointer-events-none"
            >
              <Plus className="h-4 w-4 text-zinc-400" />
              <span>Start Empty Workout</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Dashboard Content */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 space-y-3">
          <Loader2 className="h-8 w-8 animate-spin text-emerald-400" />
          <p className="text-xs text-zinc-400">Loading your training dashboard...</p>
        </div>
      ) : error ? (
        <div className="rounded-xl border border-red-500/30 bg-red-950/20 p-6 text-center space-y-3">
          <AlertCircle className="h-8 w-8 text-red-400 mx-auto" />
          <p className="text-sm font-semibold text-red-200">{error}</p>
          <button
            type="button"
            onClick={handleRetry}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 transition"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Try Again</span>
          </button>
        </div>
      ) : dashboardData ? (
        <div className="space-y-8">
          {/* Section 1: Weekly Statistics */}
          <WeeklyStatsCard stats={dashboardData.weeklyStats} />

          {/* Section 2: Recent Workout & Template Quick-Access */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-base font-bold text-zinc-100">Recent Workout</h2>
                  <p className="text-xs text-zinc-400">Your latest logged training session</p>
                </div>
                {dashboardData.recentWorkout && (
                  <Link
                    to="/history"
                    className="text-xs font-semibold text-emerald-400 hover:text-emerald-300 transition"
                  >
                    View History &rarr;
                  </Link>
                )}
              </div>
              <RecentWorkoutCard
                workout={dashboardData.recentWorkout}
                onStartWorkoutClick={() => setIsSelectTemplateOpen(true)}
              />
            </div>

            <TemplateQuickAccess
              templates={dashboardData.templates}
              onStartTemplate={handleStartTemplate}
              startingTemplateId={startingTemplateId}
            />
          </div>

          {/* Section 3: Progress Highlights & Recent Personal Records */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
            <ProgressHighlightsCard highlights={dashboardData.highlights} />
            <RecentPRsCard records={dashboardData.recentRecords} />
          </div>
        </div>
      ) : null}

      {/* Select Template Modal (triggered by Primary "Start Workout") */}
      <SelectTemplateModal
        isOpen={isSelectTemplateOpen}
        onClose={() => setIsSelectTemplateOpen(false)}
        templates={dashboardData?.templates || []}
        onSelectTemplate={(template) => {
          setIsSelectTemplateOpen(false)
          handleStartTemplate(template)
        }}
        onStartEmptyWorkout={() => {
          setIsSelectTemplateOpen(false)
          setIsEmptyWorkoutModalOpen(true)
        }}
        startingTemplateId={startingTemplateId}
      />

      {/* Start Empty Workout Modal (triggered by Secondary "Start Empty Workout") */}
      <StartEmptyWorkoutModal
        isOpen={isEmptyWorkoutModalOpen}
        onClose={() => setIsEmptyWorkoutModalOpen(false)}
        onSubmit={handleStartEmptyWorkout}
      />
    </div>
  )
}
