import { useState, useEffect, useMemo, useCallback } from 'react'
import { Link } from 'react-router-dom'
import {
  Calendar,
  Search,
  X,
  Filter,
  Dumbbell,
  Clock,
  TrendingUp,
  Layers,
  RefreshCw,
  AlertCircle,
  History,
  CheckCircle2,
} from 'lucide-react'
import { useAuth } from '../features/auth/useAuth'
import {
  fetchUserWorkoutHistory,
  WorkoutHistoryCard,
  ExerciseHistoryModal,
  type WorkoutHistoryItem,
  type WorkoutStatus,
  type HistoryDateFilter,
} from '../features/workouts'

function formatTotalDuration(totalSeconds: number): string {
  if (totalSeconds <= 0) return '0h 0m'
  const h = Math.floor(totalSeconds / 3600)
  const m = Math.floor((totalSeconds % 3600) / 60)
  return `${h}h ${m}m`
}

const DAY_MS = 24 * 60 * 60 * 1000
const DATE_FILTER_DAYS: Partial<Record<HistoryDateFilter, number>> = {
  '7days': 7,
  '30days': 30,
  '90days': 90,
}

export const HistoryPage = () => {
  const { user } = useAuth()

  const [workouts, setWorkouts] = useState<WorkoutHistoryItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Search & Filter state
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<WorkoutStatus | 'all'>('all')
  const [dateFilterState, setDateFilterState] = useState<{
    filter: HistoryDateFilter
    cutoff: number | null
  }>({ filter: 'all', cutoff: null })
  const dateFilter = dateFilterState.filter
  const [customStartDate, setCustomStartDate] = useState('')
  const [customEndDate, setCustomEndDate] = useState('')

  const handleDateFilterChange = (nextFilter: HistoryDateFilter) => {
    const days = DATE_FILTER_DAYS[nextFilter]
    setDateFilterState({
      filter: nextFilter,
      cutoff: days != null ? Date.now() - days * DAY_MS : null,
    })
  }

  // Exercise History Modal state
  const [isExerciseHistoryOpen, setIsExerciseHistoryOpen] = useState(false)

  const loadHistory = useCallback(async (userId: string) => {
    setLoading(true)
    setError(null)
    const { data, error: fetchErr } = await fetchUserWorkoutHistory(userId)
    setLoading(false)
    if (fetchErr) {
      setError(fetchErr)
    } else {
      setWorkouts(data || [])
    }
  }, [])

  useEffect(() => {
    if (!user) return
    loadHistory(user.id)
  }, [user, loadHistory])

  // Filtered and searched workouts
  const filteredWorkouts = useMemo(() => {
    return workouts.filter((workout) => {
      // 1. Status Filter
      if (statusFilter !== 'all' && workout.status !== statusFilter) {
        return false
      }

      // 2. Date Filter
      if (dateFilterState.filter !== 'all') {
        const workoutTime = new Date(workout.started_at).getTime()

        if (dateFilterState.filter === 'custom') {
          if (customStartDate) {
            const start = new Date(customStartDate).getTime()
            if (workoutTime < start) return false
          }
          if (customEndDate) {
            const end = new Date(customEndDate).setHours(23, 59, 59, 999)
            if (workoutTime > end) return false
          }
        } else if (dateFilterState.cutoff !== null && workoutTime < dateFilterState.cutoff) {
          return false
        }
      }

      // 3. Search Query (matches workout name OR any performed exercise name)
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim()
        const matchesWorkoutName = workout.name.toLowerCase().includes(q)
        const matchesExercise = workout.exerciseNames.some((name) =>
          name.toLowerCase().includes(q)
        )
        if (!matchesWorkoutName && !matchesExercise) {
          return false
        }
      }

      return true
    })
  }, [workouts, statusFilter, dateFilterState, customStartDate, customEndDate, searchQuery])

  // Global aggregate stats across all loaded workouts
  const stats = useMemo(() => {
    let completedCount = 0
    let totalVolume = 0
    let totalSeconds = 0

    for (const w of workouts) {
      if (w.status === 'completed') {
        completedCount++
        totalVolume += w.totalVolume
        totalSeconds += w.duration || 0
      }
    }

    return {
      totalWorkouts: workouts.length,
      completedCount,
      totalVolume,
      totalDurationFormatted: formatTotalDuration(totalSeconds),
    }
  }, [workouts])

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    statusFilter !== 'all' ||
    dateFilter !== 'all' ||
    customStartDate !== '' ||
    customEndDate !== ''

  const handleResetFilters = () => {
    setSearchQuery('')
    setStatusFilter('all')
    handleDateFilterChange('all')
    setCustomStartDate('')
    setCustomEndDate('')
  }

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-12">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border border-zinc-800 rounded-xl bg-zinc-900/50 p-6 backdrop-blur-sm shadow-sm">
        <div>
          <div className="flex items-center gap-2.5 mb-1.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 shrink-0">
              <Calendar className="h-5 w-5" />
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight text-zinc-100 sm:text-3xl">
              Workout History
            </h1>
          </div>
          <p className="text-sm text-zinc-400 max-w-xl">
            Review past workouts, inspect actual recorded set performance, and explore historical exercise progress.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-center">
          <button
            type="button"
            onClick={() => setIsExerciseHistoryOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-zinc-200 bg-zinc-800 hover:bg-zinc-700/80 border border-zinc-700/70 rounded-lg transition shadow-sm"
          >
            <History className="h-4 w-4 text-emerald-400" />
            Exercise History
          </button>
          <Link
            to="/workouts"
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg shadow-sm transition"
          >
            <Dumbbell className="h-4 w-4" />
            Start Workout
          </Link>
        </div>
      </div>

      {/* Aggregate Overview Metrics (shown if user has any workouts) */}
      {!loading && !error && workouts.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-4 text-center space-y-1">
            <div className="flex items-center justify-center gap-1.5 text-[11px] text-zinc-500 font-semibold uppercase tracking-wider">
              <Layers className="h-3.5 w-3.5 text-emerald-400" />
              <span>Total Sessions</span>
            </div>
            <p className="text-2xl font-extrabold text-zinc-100 font-mono">
              {stats.totalWorkouts}
            </p>
            <p className="text-[11px] text-zinc-500">All logged workouts</p>
          </div>

          <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-4 text-center space-y-1">
            <div className="flex items-center justify-center gap-1.5 text-[11px] text-zinc-500 font-semibold uppercase tracking-wider">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
              <span>Completed</span>
            </div>
            <p className="text-2xl font-extrabold text-zinc-100 font-mono">
              {stats.completedCount}
            </p>
            <p className="text-[11px] text-zinc-500">Finished sessions</p>
          </div>

          <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-4 text-center space-y-1">
            <div className="flex items-center justify-center gap-1.5 text-[11px] text-zinc-500 font-semibold uppercase tracking-wider">
              <TrendingUp className="h-3.5 w-3.5 text-emerald-400" />
              <span>Volume Lifted</span>
            </div>
            <p className="text-2xl font-extrabold text-zinc-100 font-mono">
              {stats.totalVolume > 0 ? stats.totalVolume.toLocaleString() : '—'}
            </p>
            <p className="text-[11px] text-zinc-500">lbs completed</p>
          </div>

          <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-4 text-center space-y-1">
            <div className="flex items-center justify-center gap-1.5 text-[11px] text-zinc-500 font-semibold uppercase tracking-wider">
              <Clock className="h-3.5 w-3.5 text-emerald-400" />
              <span>Total Time</span>
            </div>
            <p className="text-2xl font-extrabold text-zinc-100 font-mono">
              {stats.totalDurationFormatted}
            </p>
            <p className="text-[11px] text-zinc-500">In completed sessions</p>
          </div>
        </div>
      )}

      {/* Search & Filter Toolbar */}
      {!loading && !error && workouts.length > 0 && (
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-4 backdrop-blur-sm space-y-3.5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            {/* Search Input */}
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search workout name or exercise (e.g. Bench Press, Leg Day)..."
                className="w-full pl-9 pr-9 py-2 text-xs rounded-lg border border-zinc-700/80 bg-zinc-800/70 text-zinc-100 placeholder-zinc-500 outline-none transition focus:border-emerald-500/50 focus:ring-1 focus:ring-emerald-500/20"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-0.5 rounded text-zinc-500 hover:text-zinc-200"
                  aria-label="Clear search"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            {/* Filter Selectors */}
            <div className="flex flex-wrap items-center gap-2.5">
              {/* Status Filter */}
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] text-zinc-500 font-medium">Status:</span>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value as WorkoutStatus | 'all')}
                  className="rounded-lg border border-zinc-700/80 bg-zinc-800/80 px-2.5 py-1.5 text-xs text-zinc-200 outline-none focus:border-emerald-500/50"
                  aria-label="Filter by status"
                >
                  <option value="all">All Statuses</option>
                  <option value="completed">Completed</option>
                  <option value="in_progress">In Progress</option>
                  <option value="abandoned">Abandoned</option>
                </select>
              </div>

              {/* Date Filter */}
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] text-zinc-500 font-medium">Date:</span>
                <select
                  value={dateFilter}
                  onChange={(e) => handleDateFilterChange(e.target.value as HistoryDateFilter)}
                  className="rounded-lg border border-zinc-700/80 bg-zinc-800/80 px-2.5 py-1.5 text-xs text-zinc-200 outline-none focus:border-emerald-500/50"
                  aria-label="Filter by date range"
                >
                  <option value="all">All Time</option>
                  <option value="7days">Past 7 Days</option>
                  <option value="30days">Past 30 Days</option>
                  <option value="90days">Past 90 Days</option>
                  <option value="custom">Custom Range</option>
                </select>
              </div>

              {/* Reset Filters button */}
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 transition"
                  title="Clear all filters"
                >
                  <Filter className="h-3 w-3" />
                  <span>Reset</span>
                </button>
              )}
            </div>
          </div>

          {/* Custom Date Range Inputs */}
          {dateFilter === 'custom' && (
            <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-zinc-800/60 text-xs text-zinc-400 animate-in fade-in duration-150">
              <span className="text-[11px] font-semibold text-zinc-400">Custom Date Range:</span>
              <div className="flex items-center gap-1.5">
                <span>From</span>
                <input
                  type="date"
                  value={customStartDate}
                  onChange={(e) => setCustomStartDate(e.target.value)}
                  className="rounded-md border border-zinc-700 bg-zinc-800 px-2 py-1 text-xs text-zinc-200 outline-none focus:border-emerald-500"
                />
              </div>
              <div className="flex items-center gap-1.5">
                <span>To</span>
                <input
                  type="date"
                  value={customEndDate}
                  onChange={(e) => setCustomEndDate(e.target.value)}
                  className="rounded-md border border-zinc-700 bg-zinc-800 px-2 py-1 text-xs text-zinc-200 outline-none focus:border-emerald-500"
                />
              </div>
            </div>
          )}

          {/* Results count */}
          <div className="flex items-center justify-between text-[11px] text-zinc-500 pt-1">
            <span>
              Showing <strong className="text-zinc-300">{filteredWorkouts.length}</strong> of{' '}
              <strong className="text-zinc-300">{workouts.length}</strong>{' '}
              {workouts.length === 1 ? 'workout' : 'workouts'}
            </span>
            {hasActiveFilters && (
              <span className="text-emerald-400">Filters active</span>
            )}
          </div>
        </div>
      )}

      {/* Loading Skeletons */}
      {loading && (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div
              key={idx}
              className="h-36 rounded-xl border border-zinc-800 bg-zinc-900/30 p-5 animate-pulse flex flex-col justify-between"
            >
              <div className="space-y-2">
                <div className="h-4 bg-zinc-800 rounded w-1/3" />
                <div className="h-3 bg-zinc-800/60 rounded w-1/4" />
              </div>
              <div className="h-8 bg-zinc-800/40 rounded w-full" />
            </div>
          ))}
        </div>
      )}

      {/* Error state */}
      {error && !loading && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-5 text-sm text-red-200 flex items-start gap-3">
          <AlertCircle className="h-5 w-5 text-red-400 shrink-0 mt-0.5" />
          <div className="flex-1">
            <h3 className="font-semibold text-red-300">Unable to load workout history</h3>
            <p className="mt-1 text-xs text-red-300/80">{error}</p>
            {user && (
              <button
                type="button"
                onClick={() => loadHistory(user.id)}
                className="mt-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-red-500/40 bg-red-500/20 text-xs font-semibold text-red-100 hover:bg-red-500/30 transition"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Retry
              </button>
            )}
          </div>
        </div>
      )}

      {/* Empty State: No Workouts Recorded Ever */}
      {!loading && !error && workouts.length === 0 && (
        <div className="rounded-xl border border-dashed border-zinc-800 bg-zinc-900/30 p-12 text-center space-y-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-zinc-800/80 text-zinc-400 mx-auto border border-zinc-700/50">
            <Calendar className="h-7 w-7 text-emerald-400" />
          </div>
          <div className="max-w-md mx-auto space-y-2">
            <h3 className="text-base font-bold text-zinc-100">No workout history yet</h3>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Every completed or recorded workout session will appear here with detailed actual weights, reps, volume calculations, and exercise logs.
            </p>
          </div>
          <Link
            to="/workouts"
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg shadow-sm transition"
          >
            <Dumbbell className="h-4 w-4" />
            Start Your First Workout
          </Link>
        </div>
      )}

      {/* Empty State: Workouts exist, but no matches for active filters */}
      {!loading && !error && workouts.length > 0 && filteredWorkouts.length === 0 && (
        <div className="rounded-xl border border-dashed border-zinc-800 bg-zinc-900/30 p-10 text-center space-y-3">
          <Search className="h-8 w-8 text-zinc-500 mx-auto" />
          <h3 className="text-sm font-bold text-zinc-200">No matching workouts</h3>
          <p className="text-xs text-zinc-400 max-w-sm mx-auto">
            No workouts match your current search query or filter selection.
          </p>
          <button
            type="button"
            onClick={handleResetFilters}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-zinc-200 bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 rounded-lg transition"
          >
            <Filter className="h-3 w-3" />
            Reset All Filters
          </button>
        </div>
      )}

      {/* Workouts History List */}
      {!loading && !error && filteredWorkouts.length > 0 && (
        <div className="space-y-3.5">
          {filteredWorkouts.map((workout) => (
            <WorkoutHistoryCard key={workout.id} workout={workout} />
          ))}
        </div>
      )}

      {/* Exercise Performance History Modal */}
      <ExerciseHistoryModal
        isOpen={isExerciseHistoryOpen}
        onClose={() => setIsExerciseHistoryOpen(false)}
      />
    </div>
  )
}
