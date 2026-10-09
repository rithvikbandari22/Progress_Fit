import { supabase } from '../../lib/supabase'
import type { WorkoutSet } from '../workouts/types'
import type {
  ProgressMetric,
  ProgressTimePeriod,
  ProgressStatus,
  ExerciseSessionData,
  ChartDataPoint,
  SummaryStatistics,
  PersonalRecords,
} from './types'

/**
 * Phase 9 — Progress Analytics Service
 *
 * All analytics are derived strictly from ACTUAL COMPLETED PERFORMANCE.
 * Rules:
 * - Only workouts with status = 'completed' are queried.
 * - Only sets with completed = true are counted.
 * - Template targets, suggested targets, and placeholders are NEVER included.
 */

// ─── 1RM Calculation (Epley Formula) ─────────────────────────────────────────

/**
 * Calculates Estimated 1RM using the Epley formula:
 *   estimated1RM = weight * (1 + reps / 30)
 *
 * Returns rounded to 1 decimal place, or null if weight/reps are invalid.
 * NOTE: Clearly labeled as "Estimated 1RM", not an actual tested 1RM.
 */
export function calculateEstimated1RM(weight: number | null, reps: number | null): number | null {
  if (weight == null || weight <= 0 || reps == null || reps <= 0) {
    return null
  }
  const val = weight * (1 + reps / 30)
  return Math.round(val * 10) / 10
}

// ─── Formatting Helpers ──────────────────────────────────────────────────────

export function formatChartDate(dateStr: string): string {
  try {
    const d = new Date(dateStr)
    if (isNaN(d.getTime())) return dateStr
    return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
  } catch {
    return dateStr
  }
}

export function formatFullDate(dateStr: string): string {
  try {
    const d = new Date(dateStr)
    if (isNaN(d.getTime())) return dateStr
    return d.toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    })
  } catch {
    return dateStr
  }
}

// ─── Raw Data Fetching ────────────────────────────────────────────────────────

interface RawDbSessionRow {
  id: string
  exercise_id: string
  created_at: string
  workout: {
    id: string
    user_id: string
    name: string
    started_at: string
    completed_at: string | null
    status: string
  } | null
  sets: Array<{
    id: string
    set_number: number
    weight: number | null
    reps: number | null
    set_type: string
    completed: boolean
    created_at: string
  }> | null
}

/**
 * Fetches all completed sessions for an exact exercise_id for the authenticated user.
 * Returns sessions sorted chronologically ASCENDING (oldest to newest).
 */
export async function fetchExerciseCompletedSessions(
  exerciseId: string,
  userId: string
): Promise<{ data: ExerciseSessionData[]; error: string | null }> {
  // Query workout_exercises joined with workouts!inner (completed status only)
  const { data, error } = await supabase
    .from('workout_exercises')
    .select(`
      id,
      exercise_id,
      created_at,
      workout:workouts!inner (
        id,
        user_id,
        name,
        started_at,
        completed_at,
        status
      ),
      sets (
        id,
        set_number,
        weight,
        reps,
        set_type,
        completed,
        created_at
      )
    `)
    .eq('exercise_id', exerciseId)
    .eq('workout.user_id', userId)
    .eq('workout.status', 'completed')

  if (error) {
    return { data: [], error: error.message }
  }

  const rows = (data as unknown as RawDbSessionRow[]) || []
  if (rows.length === 0) {
    return { data: [], error: null }
  }

  const sessions: ExerciseSessionData[] = []

  for (const row of rows) {
    if (!row.workout) continue

    // Filter strictly to completed sets with positive reps
    const rawSets = row.sets || []
    const completedSets: WorkoutSet[] = rawSets
      .filter((s) => s.completed && s.reps != null && s.reps > 0)
      .sort((a, b) => a.set_number - b.set_number)
      .map((s) => ({
        id: s.id,
        workout_exercise_id: row.id,
        set_number: s.set_number,
        weight: s.weight != null ? Number(s.weight) : null,
        reps: s.reps != null ? Number(s.reps) : null,
        set_type: (s.set_type as WorkoutSet['set_type']) || 'normal',
        completed: true,
        created_at: s.created_at,
      }))

    // If no sets were completed in this session, skip it
    if (completedSets.length === 0) continue

    // Aggregations within this session:
    // 1. Best weight: highest completed weight
    const weights = completedSets
      .map((s) => s.weight)
      .filter((w): w is number => w != null && w > 0)
    const bestWeight = weights.length > 0 ? Math.max(...weights) : null

    // 2. Best reps: highest completed reps
    const repsList = completedSets
      .map((s) => s.reps)
      .filter((r): r is number => r != null && r > 0)
    const bestReps = repsList.length > 0 ? Math.max(...repsList) : null

    // 3. Total volume: sum of (weight * reps) for all completed sets
    const totalVolume = completedSets.reduce((sum, s) => {
      if (s.weight != null && s.weight > 0 && s.reps != null && s.reps > 0) {
        return sum + s.weight * s.reps
      }
      return sum
    }, 0)

    // 4. Best Estimated 1RM: highest estimated 1RM among completed sets
    const e1rms = completedSets
      .map((s) => calculateEstimated1RM(s.weight, s.reps))
      .filter((v): v is number => v != null && v > 0)
    const bestEstimated1RM = e1rms.length > 0 ? Math.max(...e1rms) : null

    // Best set description for tooltip context
    let bestSetSummary = '—'
    if (bestWeight != null && bestReps != null) {
      // Find the set with highest weight, or highest volume
      const bestSet = [...completedSets].sort((a, b) => {
        const volA = (a.weight || 0) * (a.reps || 0)
        const volB = (b.weight || 0) * (b.reps || 0)
        return volB - volA
      })[0]
      if (bestSet) {
        bestSetSummary = `${bestSet.weight ?? 0} lbs × ${bestSet.reps} reps`
      }
    } else if (bestReps != null) {
      bestSetSummary = `${bestReps} reps`
    }

    sessions.push({
      workoutId: row.workout.id,
      workoutExerciseId: row.id,
      workoutName: row.workout.name || 'Workout',
      workoutDate: row.workout.started_at,
      completedSets,
      bestWeight,
      bestReps,
      totalVolume,
      bestEstimated1RM,
      bestSetSummary,
    })
  }

  // Sort chronologically ASCENDING (oldest to newest) for chart progression
  sessions.sort((a, b) => new Date(a.workoutDate).getTime() - new Date(b.workoutDate).getTime())

  return { data: sessions, error: null }
}

// ─── Time Period Filtering ───────────────────────────────────────────────────

/**
 * Filters completed sessions by the selected time period.
 * Preserves chronological order (oldest to newest).
 */
export function filterSessionsByPeriod(
  sessions: ExerciseSessionData[],
  period: ProgressTimePeriod
): ExerciseSessionData[] {
  if (sessions.length === 0) return []

  switch (period) {
    case 'last3':
      return sessions.slice(-3)
    case 'last5':
      return sessions.slice(-5)
    case 'last8':
      return sessions.slice(-8)
    case 'last2w': {
      const cutoff = Date.now() - 14 * 24 * 60 * 60 * 1000
      return sessions.filter((s) => new Date(s.workoutDate).getTime() >= cutoff)
    }
    case 'last4w': {
      const cutoff = Date.now() - 28 * 24 * 60 * 60 * 1000
      return sessions.filter((s) => new Date(s.workoutDate).getTime() >= cutoff)
    }
    case 'last3m': {
      const cutoff = Date.now() - 90 * 24 * 60 * 60 * 1000
      return sessions.filter((s) => new Date(s.workoutDate).getTime() >= cutoff)
    }
    case 'all':
    default:
      return sessions
  }
}

// ─── Chart Data Aggregation ──────────────────────────────────────────────────

/**
 * Transforms session data into chart data points according to the selected metric.
 * Aggregation rules per workout session:
 * - Weight: Best (highest) completed weight in that workout.
 * - Reps: Best (highest) completed reps in that workout.
 * - Volume: Total volume of all completed sets in that workout.
 * - Estimated 1RM: Highest estimated 1RM among completed sets in that workout.
 */
export function generateChartData(
  sessions: ExerciseSessionData[],
  metric: ProgressMetric
): ChartDataPoint[] {
  return sessions.map((session) => {
    let value = 0
    let formattedValue = '0'

    switch (metric) {
      case 'weight':
        value = session.bestWeight ?? 0
        formattedValue = `${value} lbs`
        break
      case 'reps':
        value = session.bestReps ?? 0
        formattedValue = `${value} reps`
        break
      case 'volume':
        value = session.totalVolume
        formattedValue = `${Math.round(value).toLocaleString()} lbs`
        break
      case 'estimated1rm':
        value = session.bestEstimated1RM ?? 0
        formattedValue = `${value} lbs`
        break
    }

    return {
      workoutId: session.workoutId,
      workoutName: session.workoutName,
      date: session.workoutDate,
      displayDate: formatChartDate(session.workoutDate),
      value,
      metric,
      bestSetSummary: session.bestSetSummary,
      totalCompletedSets: session.completedSets.length,
      formattedValue,
    }
  })
}

// ─── Summary Statistics ──────────────────────────────────────────────────────

/**
 * Calculates summary statistics for the filtered sessions.
 */
export function calculateSummaryStatistics(
  filteredSessions: ExerciseSessionData[],
  metric: ProgressMetric
): SummaryStatistics {
  if (filteredSessions.length === 0) {
    return {
      firstPerformance: null,
      latestPerformance: null,
      bestWeight: null,
      bestReps: null,
      bestVolume: null,
      weightChange: null,
      status: 'not_enough_data',
    }
  }

  const firstSession = filteredSessions[0]
  const latestSession = filteredSessions[filteredSessions.length - 1]

  const firstPerformance = {
    date: firstSession.workoutDate,
    workoutName: firstSession.workoutName,
    bestWeight: firstSession.bestWeight,
    bestReps: firstSession.bestReps,
    volume: firstSession.totalVolume,
  }

  const latestPerformance = {
    date: latestSession.workoutDate,
    workoutName: latestSession.workoutName,
    bestWeight: latestSession.bestWeight,
    bestReps: latestSession.bestReps,
    volume: latestSession.totalVolume,
  }

  // Best Weight across filtered period
  const allWeights = filteredSessions
    .flatMap((s) => s.completedSets.map((cs) => cs.weight))
    .filter((w): w is number => w != null && w > 0)
  const bestWeight = allWeights.length > 0 ? Math.max(...allWeights) : null

  // Best Reps across filtered period
  const allReps = filteredSessions
    .flatMap((s) => s.completedSets.map((cs) => cs.reps))
    .filter((r): r is number => r != null && r > 0)
  const bestReps = allReps.length > 0 ? Math.max(...allReps) : null

  // Best single set volume (weight * reps) across filtered period
  const setVolumes = filteredSessions
    .flatMap((s) =>
      s.completedSets.map((cs) =>
        cs.weight != null && cs.weight > 0 && cs.reps != null && cs.reps > 0
          ? cs.weight * cs.reps
          : 0
      )
    )
    .filter((v) => v > 0)
  const bestVolume = setVolumes.length > 0 ? Math.max(...setVolumes) : null

  // Weight Change: Latest relevant best weight minus First relevant best weight
  let weightChange: number | null = null
  if (
    filteredSessions.length >= 2 &&
    latestSession.bestWeight != null &&
    firstSession.bestWeight != null
  ) {
    weightChange = Math.round((latestSession.bestWeight - firstSession.bestWeight) * 10) / 10
  }

  const status = determineProgressStatus(filteredSessions, metric)

  return {
    firstPerformance,
    latestPerformance,
    bestWeight,
    bestReps,
    bestVolume,
    weightChange,
    status,
  }
}

// ─── Progress Status ─────────────────────────────────────────────────────────

/**
 * Determines progress status based on actual completed performances:
 * - Compares latest completed session with the immediately preceding session for the selected metric.
 * - 'improving': latest > previous
 * - 'maintaining': latest === previous
 * - 'declining': latest < previous
 * - 'not_enough_data': fewer than 2 sessions in period
 */
export function determineProgressStatus(
  sessions: ExerciseSessionData[],
  metric: ProgressMetric
): ProgressStatus {
  if (sessions.length < 2) {
    return 'not_enough_data'
  }

  const prev = sessions[sessions.length - 2]
  const curr = sessions[sessions.length - 1]

  let prevVal = 0
  let currVal = 0

  switch (metric) {
    case 'weight':
      prevVal = prev.bestWeight ?? 0
      currVal = curr.bestWeight ?? 0
      break
    case 'reps':
      prevVal = prev.bestReps ?? 0
      currVal = curr.bestReps ?? 0
      break
    case 'volume':
      prevVal = prev.totalVolume
      currVal = curr.totalVolume
      break
    case 'estimated1rm':
      prevVal = prev.bestEstimated1RM ?? 0
      currVal = curr.bestEstimated1RM ?? 0
      break
  }

  if (currVal > prevVal) return 'improving'
  if (currVal < prevVal) return 'declining'
  return 'maintaining'
}

// ─── Personal Records ────────────────────────────────────────────────────────

/**
 * Calculates all-time personal records for the exercise.
 * Scanned across ALL completed sets from all completed sessions.
 */
export function calculatePersonalRecords(
  allSessions: ExerciseSessionData[]
): PersonalRecords {
  let maxWeightRecord: PersonalRecords['maxWeight'] = null
  let maxRepsRecord: PersonalRecords['maxReps'] = null
  let maxSetVolumeRecord: PersonalRecords['maxSetVolume'] = null
  let maxEstimated1RMRecord: PersonalRecords['maxEstimated1RM'] = null

  for (const session of allSessions) {
    for (const set of session.completedSets) {
      const w = set.weight
      const r = set.reps

      // 1. Max Weight
      if (w != null && w > 0) {
        if (!maxWeightRecord || w > maxWeightRecord.value) {
          maxWeightRecord = {
            value: w,
            reps: r,
            date: session.workoutDate,
            workoutName: session.workoutName,
          }
        }
      }

      // 2. Max Reps
      if (r != null && r > 0) {
        if (!maxRepsRecord || r > maxRepsRecord.value) {
          maxRepsRecord = {
            value: r,
            weight: w,
            date: session.workoutDate,
            workoutName: session.workoutName,
          }
        }
      }

      // 3. Max Set Volume
      if (w != null && w > 0 && r != null && r > 0) {
        const vol = w * r
        if (!maxSetVolumeRecord || vol > maxSetVolumeRecord.value) {
          maxSetVolumeRecord = {
            value: vol,
            weight: w,
            reps: r,
            date: session.workoutDate,
            workoutName: session.workoutName,
          }
        }

        // 4. Max Estimated 1RM
        const e1rm = calculateEstimated1RM(w, r)
        if (e1rm != null && (!maxEstimated1RMRecord || e1rm > maxEstimated1RMRecord.value)) {
          maxEstimated1RMRecord = {
            value: e1rm,
            weight: w,
            reps: r,
            date: session.workoutDate,
            workoutName: session.workoutName,
          }
        }
      }
    }
  }

  return {
    maxWeight: maxWeightRecord,
    maxReps: maxRepsRecord,
    maxSetVolume: maxSetVolumeRecord,
    maxEstimated1RM: maxEstimated1RMRecord,
  }
}
