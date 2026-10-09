import { useState, useEffect, useMemo } from 'react'
import { Link } from 'react-router-dom'
import {
  TrendingUp,
  ArrowLeft,
  ChevronDown,
  Search,
  Dumbbell,
  Loader2,
  AlertCircle,
  X,
} from 'lucide-react'
import { useAuth } from '../features/auth/useAuth'
import { fetchExercises, type Exercise } from '../features/exercises'
import {
  fetchExerciseCompletedSessions,
  filterSessionsByPeriod,
  generateChartData,
  calculateSummaryStatistics,
  calculatePersonalRecords,
  ProgressLineChart,
  MetricSelector,
  TimePeriodSelector,
  ProgressStatusBadge,
  SummaryStatsCard,
  PersonalRecordsCard,
  ExerciseHistoryList,
  type ProgressMetric,
  type ProgressTimePeriod,
  type ExerciseSessionData,
  METRIC_OPTIONS,
} from '../features/progress'

export const ProgressPage = () => {
  const { user } = useAuth()

  // Exercise selection state
  const [exercises, setExercises] = useState<Exercise[]>([])
  const [selectedExercise, setSelectedExercise] = useState<Exercise | null>(null)
  const [exercisesLoading, setExercisesLoading] = useState(true)
  const [exerciseSelectorOpen, setExerciseSelectorOpen] = useState(false)
  const [exerciseSearchQuery, setExerciseSearchQuery] = useState('')

  // Analytics controls
  const [selectedMetric, setSelectedMetric] = useState<ProgressMetric>('weight')
  const [selectedPeriod, setSelectedPeriod] = useState<ProgressTimePeriod>('all')

  // Raw sessions data for the selected exercise
  const [allSessions, setAllSessions] = useState<ExerciseSessionData[]>([])
  const [sessionsLoading, setSessionsLoading] = useState(false)
  const [sessionsError, setSessionsError] = useState<string | null>(null)

  // 1. Fetch available exercises on mount
  useEffect(() => {
    let ignore = false
    setExercisesLoading(true)

    fetchExercises().then(({ data, error }) => {
      if (ignore) return
      setExercisesLoading(false)
      if (!error && data && data.length > 0) {
        setExercises(data)
        // Default to first exercise (e.g. Barbell Bench Press) if none selected
        setSelectedExercise((prev) => prev ?? data[0])
      }
    })

    return () => {
      ignore = true
    }
  }, [])

  // 2. Fetch completed sessions whenever selectedExercise or user changes
  useEffect(() => {
    if (!selectedExercise || !user) {
      setAllSessions([])
      return
    }

    let ignore = false
    setSessionsLoading(true)
    setSessionsError(null)

    fetchExerciseCompletedSessions(selectedExercise.id, user.id).then(({ data, error }) => {
      if (ignore) return
      setSessionsLoading(false)
      if (error) {
        setSessionsError(error)
        setAllSessions([])
      } else {
        setAllSessions(data)
      }
    })

    return () => {
      ignore = true
    }
  }, [selectedExercise, user])

  // 3. Filter sessions by time period (chronological ascending)
  const filteredSessions = useMemo(() => {
    return filterSessionsByPeriod(allSessions, selectedPeriod)
  }, [allSessions, selectedPeriod])

  // 4. Generate chart data for the selected metric
  const chartData = useMemo(() => {
    return generateChartData(filteredSessions, selectedMetric)
  }, [filteredSessions, selectedMetric])

  // 5. Calculate summary statistics for filtered period
  const summaryStats = useMemo(() => {
    return calculateSummaryStatistics(filteredSessions, selectedMetric)
  }, [filteredSessions, selectedMetric])

  // 6. Calculate all-time personal records for the exercise
  const personalRecords = useMemo(() => {
    return calculatePersonalRecords(allSessions)
  }, [allSessions])

  // Filtered exercises for selector modal/dropdown
  const filteredExerciseList = useMemo(() => {
    const q = exerciseSearchQuery.trim().toLowerCase()
    if (!q) return exercises
    return exercises.filter(
      (ex) =>
        ex.name.toLowerCase().includes(q) ||
        ex.muscle_group.toLowerCase().includes(q) ||
        (ex.equipment && ex.equipment.toLowerCase().includes(q))
    )
  }, [exercises, exerciseSearchQuery])

  const currentMetricOption = METRIC_OPTIONS.find((m) => m.value === selectedMetric) || METRIC_OPTIONS[0]

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-16">
      {/* Navigation Breadcrumb */}
      <div className="flex items-center gap-3">
        <Link
          to="/home"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-400 hover:text-zinc-200 transition"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Home
        </Link>
        <span className="text-zinc-600">/</span>
        <span className="text-xs font-semibold text-emerald-400">Progress</span>
      </div>

      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 shadow-sm shadow-emerald-950/50">
            <TrendingUp className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-2xl font-black tracking-tight text-zinc-100">
              Progress &amp; Analytics
            </h1>
            <p className="text-xs text-zinc-400 mt-0.5">
              Exercise-specific progressive overload &amp; performance trends
            </p>
          </div>
        </div>

        {/* Status Badge */}
        {selectedExercise && !sessionsLoading && (
          <div className="self-start sm:self-center">
            <ProgressStatusBadge
              status={summaryStats.status}
              metricLabel={currentMetricOption.label}
            />
          </div>
        )}
      </div>

      {/* Exercise Selector Bar */}
      <div className="rounded-xl border border-zinc-800/80 bg-zinc-900/40 p-4 backdrop-blur-sm relative">
        <label className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-400 mb-2">
          Selected Exercise
        </label>

        <button
          type="button"
          onClick={() => setExerciseSelectorOpen(true)}
          disabled={exercisesLoading}
          className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg border border-zinc-700/80 bg-zinc-800/60 hover:bg-zinc-800 hover:border-emerald-500/40 text-left transition group"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <Dumbbell className="h-4 w-4 text-emerald-400 shrink-0" />
            <div className="min-w-0">
              <span className="text-sm font-bold text-zinc-100 truncate block">
                {selectedExercise ? selectedExercise.name : 'Select an exercise…'}
              </span>
              {selectedExercise && (
                <div className="flex items-center gap-2 text-[11px] text-zinc-400 mt-0.5">
                  <span className="text-emerald-400/90 font-medium">
                    {selectedExercise.muscle_group}
                  </span>
                  {selectedExercise.equipment && (
                    <>
                      <span className="text-zinc-600">•</span>
                      <span>{selectedExercise.equipment}</span>
                    </>
                  )}
                  {selectedExercise.is_custom && (
                    <>
                      <span className="text-zinc-600">•</span>
                      <span className="text-[10px] text-purple-400 font-semibold bg-purple-500/10 px-1.5 py-0.2 rounded border border-purple-500/20">
                        Custom
                      </span>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 text-zinc-400 group-hover:text-zinc-200 transition shrink-0">
            <span className="text-xs font-semibold hidden sm:inline">Change</span>
            <ChevronDown className="h-4 w-4" />
          </div>
        </button>

        {/* Exercise Selector Modal / Dialog */}
        {exerciseSelectorOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/80 backdrop-blur-sm animate-in fade-in duration-150">
            <div className="w-full max-w-lg max-h-[80vh] flex flex-col rounded-2xl border border-zinc-800 bg-zinc-900 shadow-2xl overflow-hidden">
              {/* Modal Header */}
              <div className="flex items-center justify-between p-4 border-b border-zinc-800">
                <div className="flex items-center gap-2">
                  <Dumbbell className="h-4 w-4 text-emerald-400" />
                  <h3 className="text-sm font-bold text-zinc-100">Select Exercise</h3>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setExerciseSelectorOpen(false)
                    setExerciseSearchQuery('')
                  }}
                  className="p-1 rounded-md text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800 transition"
                  aria-label="Close"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Search input */}
              <div className="p-3 border-b border-zinc-800 bg-zinc-900/60">
                <div className="relative flex items-center">
                  <Search className="absolute left-3 h-3.5 w-3.5 text-zinc-500" />
                  <input
                    type="text"
                    value={exerciseSearchQuery}
                    onChange={(e) => setExerciseSearchQuery(e.target.value)}
                    placeholder="Search by name, muscle group, equipment…"
                    className="w-full pl-8.5 pr-3 py-1.5 text-xs rounded-lg border border-zinc-700/80 bg-zinc-800/80 text-zinc-100 placeholder-zinc-500 outline-none focus:border-emerald-500/50 focus:ring-1 focus:ring-emerald-500/20"
                    autoFocus
                  />
                </div>
              </div>

              {/* Exercises List */}
              <div className="overflow-y-auto p-2 space-y-1 divide-y divide-zinc-800/40">
                {filteredExerciseList.length === 0 ? (
                  <div className="p-6 text-center text-xs text-zinc-500">
                    No exercises found matching "{exerciseSearchQuery}"
                  </div>
                ) : (
                  filteredExerciseList.map((ex) => {
                    const isSelected = selectedExercise?.id === ex.id
                    return (
                      <button
                        key={ex.id}
                        type="button"
                        onClick={() => {
                          setSelectedExercise(ex)
                          setExerciseSelectorOpen(false)
                          setExerciseSearchQuery('')
                        }}
                        className={`w-full flex items-center justify-between p-2.5 rounded-lg text-left transition ${
                          isSelected
                            ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                            : 'hover:bg-zinc-800/60 text-zinc-200'
                        }`}
                      >
                        <div className="min-w-0">
                          <span className="text-xs font-bold truncate block">
                            {ex.name}
                          </span>
                          <span className="text-[11px] text-zinc-400 flex items-center gap-1.5 mt-0.5">
                            <span className="text-emerald-400/80">{ex.muscle_group}</span>
                            {ex.equipment && (
                              <>
                                <span className="text-zinc-600">•</span>
                                <span>{ex.equipment}</span>
                              </>
                            )}
                          </span>
                        </div>
                        {ex.is_custom && (
                          <span className="text-[9px] font-semibold text-purple-400 bg-purple-500/10 px-1.5 py-0.5 rounded border border-purple-500/20">
                            Custom
                          </span>
                        )}
                      </button>
                    )
                  })
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Analytics Controls (Metric Selector & Time Period) */}
      <div className="space-y-3">
        <MetricSelector
          selectedMetric={selectedMetric}
          onSelectMetric={setSelectedMetric}
        />
        <TimePeriodSelector
          selectedPeriod={selectedPeriod}
          onSelectPeriod={setSelectedPeriod}
        />
      </div>

      {/* Loading state for sessions */}
      {sessionsLoading && (
        <div className="rounded-xl border border-zinc-800/80 bg-zinc-900/40 p-12 text-center backdrop-blur-sm">
          <Loader2 className="h-6 w-6 text-emerald-400 animate-spin mx-auto mb-2" />
          <p className="text-xs text-zinc-400 font-medium">
            Loading performance analytics…
          </p>
        </div>
      )}

      {/* Error state */}
      {sessionsError && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-xs text-red-300 flex items-center gap-2">
          <AlertCircle className="h-4 w-4 shrink-0 text-red-400" />
          <span>Failed to load exercise analytics: {sessionsError}</span>
        </div>
      )}

      {/* Main Content Area */}
      {!sessionsLoading && !sessionsError && (
        <>
          {/* Main Line Chart */}
          <ProgressLineChart
            data={chartData}
            metric={selectedMetric}
            unit={currentMetricOption.unit}
            exerciseName={selectedExercise?.name}
          />

          {/* Summary Statistics Card */}
          <SummaryStatsCard stats={summaryStats} />

          {/* Personal Records Card */}
          <PersonalRecordsCard records={personalRecords} />

          {/* Exercise History List */}
          <ExerciseHistoryList sessions={filteredSessions} />
        </>
      )}
    </div>
  )
}
