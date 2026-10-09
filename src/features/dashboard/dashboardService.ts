import { fetchUserWorkoutHistory } from '../workouts/workoutService'
import { fetchUserTemplates } from '../workouts/templateService'
import { calculateEstimated1RM } from '../progress/progressService'
import type { WorkoutHistoryItem, WorkoutSet } from '../workouts/types'
import type {
  DashboardData,
  WeeklyStats,
  ProgressHighlightItem,
  RecentPersonalRecordItem,
} from './types'

/**
 * Returns the Monday-start calendar week range for a given reference date
 * in the user's local timezone.
 */
export function getCalendarWeekRange(referenceDate = new Date()): { start: Date; end: Date } {
  const d = new Date(referenceDate)
  // Local day: 0 is Sun, 1 is Mon, 2 is Tue, ... 6 is Sat
  const day = d.getDay()
  const diffToMonday = (day === 0 ? -6 : 1) - day

  const start = new Date(d)
  start.setDate(d.getDate() + diffToMonday)
  start.setHours(0, 0, 0, 0)

  const end = new Date(start)
  end.setDate(start.getDate() + 6)
  end.setHours(23, 59, 59, 999)

  return { start, end }
}

/**
 * Formats a Date object to a readable short string: "Mon, Oct 5"
 */
export function formatWeekDate(d: Date): string {
  try {
    return d.toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
    })
  } catch {
    return d.toISOString().split('T')[0]
  }
}

interface ExerciseSessionSummary {
  workoutId: string
  workoutName: string
  date: string
  bestWeight: number | null
  bestRepsAtTopWeight: number | null
  bestRepsOverall: number | null
  totalVolume: number
  bestEstimated1RM: number | null
}

/**
 * Extracts completed session metrics for an exercise from a single workout.
 */
function extractExerciseSession(
  exerciseId: string,
  workout: WorkoutHistoryItem
): ExerciseSessionSummary | null {
  const matchingExercise = workout.workout_exercises?.find((we) => we.exercise_id === exerciseId)
  if (!matchingExercise) return null

  // Filter strictly to completed sets
  const completedSets = (matchingExercise.sets || []).filter(
    (s: WorkoutSet) => s.completed && s.reps != null && s.reps > 0
  )

  if (completedSets.length === 0) return null

  // 1. Best weight
  const weights = completedSets
    .map((s) => s.weight)
    .filter((w): w is number => w != null && w > 0)
  const bestWeight = weights.length > 0 ? Math.max(...weights) : null

  // 2. Best reps at top weight
  let bestRepsAtTopWeight: number | null = null
  if (bestWeight != null) {
    const topWeightSets = completedSets.filter((s) => s.weight === bestWeight)
    const topReps = topWeightSets.map((s) => s.reps || 0)
    bestRepsAtTopWeight = topReps.length > 0 ? Math.max(...topReps) : null
  }

  // 3. Best reps overall
  const allReps = completedSets.map((s) => s.reps || 0)
  const bestRepsOverall = allReps.length > 0 ? Math.max(...allReps) : null

  // 4. Total volume (actual weight * actual reps)
  const totalVolume = completedSets.reduce((sum, s) => {
    if (s.weight != null && s.weight > 0 && s.reps != null && s.reps > 0) {
      return sum + Number(s.weight) * Number(s.reps)
    }
    return sum
  }, 0)

  // 5. Best estimated 1RM
  const e1rms = completedSets
    .map((s) => calculateEstimated1RM(s.weight, s.reps))
    .filter((v): v is number => v != null && v > 0)
  const bestEstimated1RM = e1rms.length > 0 ? Math.max(...e1rms) : null

  return {
    workoutId: workout.id,
    workoutName: workout.name || 'Workout',
    date: workout.completed_at || workout.started_at,
    bestWeight,
    bestRepsAtTopWeight,
    bestRepsOverall,
    totalVolume,
    bestEstimated1RM,
  }
}

/**
 * Computes weekly statistics for the current calendar week.
 * Only completed workouts count.
 * Volume and sets only count completed sets with valid numeric values.
 */
export function computeWeeklyStats(
  workouts: WorkoutHistoryItem[],
  weekStart: Date,
  weekEnd: Date
): WeeklyStats {
  const startTime = weekStart.getTime()
  const endTime = weekEnd.getTime()

  // 1. Filter completed workouts within the week
  const weeklyWorkouts = workouts.filter((w) => {
    if (w.status !== 'completed') return false
    const dateStr = w.completed_at || w.started_at
    const workoutTime = new Date(dateStr).getTime()
    return !isNaN(workoutTime) && workoutTime >= startTime && workoutTime <= endTime
  })

  // 2. Aggregate completed sets and total volume
  let completedSets = 0
  let totalVolume = 0

  for (const w of weeklyWorkouts) {
    for (const we of w.workout_exercises || []) {
      for (const s of we.sets || []) {
        if (s.completed) {
          completedSets++
          if (s.weight != null && s.reps != null) {
            const wVal = Number(s.weight)
            const rVal = Number(s.reps)
            if (!isNaN(wVal) && !isNaN(rVal) && wVal > 0 && rVal > 0) {
              totalVolume += wVal * rVal
            }
          }
        }
      }
    }
  }

  // 3. Deterministically determine improved exercises
  // All completed workouts across history sorted chronologically ascending
  const allCompletedWorkouts = [...workouts]
    .filter((w) => w.status === 'completed')
    .sort((a, b) => {
      const timeA = new Date(a.completed_at || a.started_at).getTime()
      const timeB = new Date(b.completed_at || b.started_at).getTime()
      return timeA - timeB
    })

  // Distinct exercise IDs performed during this week with completed sets
  const weeklyExerciseIds = new Set<string>()
  for (const w of weeklyWorkouts) {
    for (const we of w.workout_exercises || []) {
      const hasCompleted = (we.sets || []).some((s) => s.completed && s.reps != null && s.reps > 0)
      if (hasCompleted) {
        weeklyExerciseIds.add(we.exercise_id)
      }
    }
  }

  let improvedExercisesCount = 0

  for (const exerciseId of weeklyExerciseIds) {
    // Extract history of sessions for this exercise in chronological order
    const sessions: ExerciseSessionSummary[] = []
    for (const w of allCompletedWorkouts) {
      const session = extractExerciseSession(exerciseId, w)
      if (session) {
        sessions.push(session)
      }
    }

    if (sessions.length < 2) {
      // Need at least one prior session to establish a comparison
      continue
    }

    // Find latest session this week and immediately preceding session
    const sessionsThisWeek = sessions.filter((s) => {
      const t = new Date(s.date).getTime()
      return t >= startTime && t <= endTime
    })

    if (sessionsThisWeek.length === 0) continue

    const currentSession = sessionsThisWeek[sessionsThisWeek.length - 1]
    const currentIndex = sessions.indexOf(currentSession)
    if (currentIndex <= 0) continue

    const previousSession = sessions[currentIndex - 1]

    // Deterministic improvement criteria:
    // 1. Weight increased
    const weightImproved =
      currentSession.bestWeight != null &&
      previousSession.bestWeight != null &&
      currentSession.bestWeight > previousSession.bestWeight

    // 2. Reps increased at top weight
    const repsImprovedAtSameWeight =
      currentSession.bestWeight != null &&
      previousSession.bestWeight != null &&
      currentSession.bestWeight === previousSession.bestWeight &&
      currentSession.bestRepsAtTopWeight != null &&
      previousSession.bestRepsAtTopWeight != null &&
      currentSession.bestRepsAtTopWeight > previousSession.bestRepsAtTopWeight

    // 3. Bodyweight reps increased
    const bodyweightRepsImproved =
      currentSession.bestWeight == null &&
      previousSession.bestWeight == null &&
      currentSession.bestRepsOverall != null &&
      previousSession.bestRepsOverall != null &&
      currentSession.bestRepsOverall > previousSession.bestRepsOverall

    // 4. Estimated 1RM increased
    const e1rmImproved =
      currentSession.bestEstimated1RM != null &&
      previousSession.bestEstimated1RM != null &&
      currentSession.bestEstimated1RM > previousSession.bestEstimated1RM

    if (weightImproved || repsImprovedAtSameWeight || bodyweightRepsImproved || e1rmImproved) {
      improvedExercisesCount++
    }
  }

  return {
    completedWorkouts: weeklyWorkouts.length,
    completedSets,
    totalVolume: Math.round(totalVolume),
    improvedExercisesCount,
    weekStartDate: formatWeekDate(weekStart),
    weekEndDate: formatWeekDate(weekEnd),
  }
}

/**
 * Computes meaningful progress highlights from recent completed workouts.
 * Never fabricates insights; returns empty if data is insufficient.
 */
export function computeProgressHighlights(workouts: WorkoutHistoryItem[]): ProgressHighlightItem[] {
  const completedWorkouts = [...workouts]
    .filter((w) => w.status === 'completed')
    .sort((a, b) => {
      const timeA = new Date(a.completed_at || a.started_at).getTime()
      const timeB = new Date(b.completed_at || b.started_at).getTime()
      return timeA - timeB
    })

  if (completedWorkouts.length < 2) {
    return []
  }

  // Collect all unique exercises performed across history
  const exerciseMap = new Map<string, string>() // id -> name
  for (const w of completedWorkouts) {
    for (const we of w.workout_exercises || []) {
      if (we.exercise?.name) {
        exerciseMap.set(we.exercise_id, we.exercise.name)
      }
    }
  }

  const highlights: ProgressHighlightItem[] = []
  const processedExerciseIds = new Set<string>()

  // Inspect recent workouts from newest to oldest
  const reversedWorkouts = [...completedWorkouts].reverse()

  for (const recentWorkout of reversedWorkouts) {
    if (highlights.length >= 3) break

    for (const we of recentWorkout.workout_exercises || []) {
      if (highlights.length >= 3) break
      if (processedExerciseIds.has(we.exercise_id)) continue

      const exerciseName = we.exercise?.name || 'Exercise'

      // Extract all sessions for this exercise chronologically
      const sessions: ExerciseSessionSummary[] = []
      for (const w of completedWorkouts) {
        const s = extractExerciseSession(we.exercise_id, w)
        if (s) sessions.push(s)
      }

      if (sessions.length < 2) continue

      const currentSession = sessions[sessions.length - 1]
      const previousSession = sessions[sessions.length - 2]

      // Check if current session belongs to this recent workout
      if (currentSession.workoutId !== recentWorkout.id) continue

      // Check for improvement
      if (
        currentSession.bestWeight != null &&
        previousSession.bestWeight != null &&
        currentSession.bestWeight > previousSession.bestWeight
      ) {
        const diff = Math.round((currentSession.bestWeight - previousSession.bestWeight) * 10) / 10
        highlights.push({
          exerciseId: we.exercise_id,
          exerciseName,
          metricType: 'weight',
          title: `Weight increased by +${diff} lbs`,
          detail: `${previousSession.bestWeight} lbs → ${currentSession.bestWeight} lbs`,
          previousPerformance: `${previousSession.bestWeight} lbs (${previousSession.workoutName})`,
          currentPerformance: `${currentSession.bestWeight} lbs (${currentSession.workoutName})`,
          workoutName: currentSession.workoutName,
          date: currentSession.date,
        })
        processedExerciseIds.add(we.exercise_id)
        continue
      }

      if (
        currentSession.bestWeight != null &&
        previousSession.bestWeight != null &&
        currentSession.bestWeight === previousSession.bestWeight &&
        currentSession.bestRepsAtTopWeight != null &&
        previousSession.bestRepsAtTopWeight != null &&
        currentSession.bestRepsAtTopWeight > previousSession.bestRepsAtTopWeight
      ) {
        const diff = currentSession.bestRepsAtTopWeight - previousSession.bestRepsAtTopWeight
        highlights.push({
          exerciseId: we.exercise_id,
          exerciseName,
          metricType: 'reps',
          title: `Reps increased by +${diff} at top weight`,
          detail: `${currentSession.bestWeight} lbs × ${previousSession.bestRepsAtTopWeight} → ${currentSession.bestWeight} lbs × ${currentSession.bestRepsAtTopWeight} reps`,
          previousPerformance: `${currentSession.bestWeight} lbs × ${previousSession.bestRepsAtTopWeight}`,
          currentPerformance: `${currentSession.bestWeight} lbs × ${currentSession.bestRepsAtTopWeight}`,
          workoutName: currentSession.workoutName,
          date: currentSession.date,
        })
        processedExerciseIds.add(we.exercise_id)
        continue
      }

      if (
        currentSession.bestEstimated1RM != null &&
        previousSession.bestEstimated1RM != null &&
        currentSession.bestEstimated1RM > previousSession.bestEstimated1RM
      ) {
        const diff =
          Math.round((currentSession.bestEstimated1RM - previousSession.bestEstimated1RM) * 10) / 10
        highlights.push({
          exerciseId: we.exercise_id,
          exerciseName,
          metricType: '1rm',
          title: `Estimated 1RM increased by +${diff} lbs`,
          detail: `${previousSession.bestEstimated1RM} lbs → ${currentSession.bestEstimated1RM} lbs e1RM`,
          previousPerformance: `${previousSession.bestEstimated1RM} lbs e1RM`,
          currentPerformance: `${currentSession.bestEstimated1RM} lbs e1RM`,
          workoutName: currentSession.workoutName,
          date: currentSession.date,
        })
        processedExerciseIds.add(we.exercise_id)
        continue
      }
    }
  }

  return highlights
}

/**
 * Calculates recent personal records across all exercises.
 * Evaluates strictly actual completed sets from completed workouts.
 * Returns the most recent all-time records achieved.
 */
export function computeRecentPersonalRecords(
  workouts: WorkoutHistoryItem[]
): RecentPersonalRecordItem[] {
  const completedWorkouts = [...workouts]
    .filter((w) => w.status === 'completed')
    .sort((a, b) => {
      const timeA = new Date(a.completed_at || a.started_at).getTime()
      const timeB = new Date(b.completed_at || b.started_at).getTime()
      return timeA - timeB
    })

  if (completedWorkouts.length === 0) return []

  // Track all-time records per exercise
  const exerciseRecords = new Map<
    string,
    {
      exerciseName: string
      maxWeight: { value: number; reps: number | null; date: string; workoutName: string } | null
      maxReps: { value: number; weight: number | null; date: string; workoutName: string } | null
      maxEstimated1RM: { value: number; weight: number | null; reps: number | null; date: string; workoutName: string } | null
    }
  >()

  for (const w of completedWorkouts) {
    const workoutDate = w.completed_at || w.started_at
    const workoutName = w.name || 'Workout'

    for (const we of w.workout_exercises || []) {
      const exerciseId = we.exercise_id
      const exerciseName = we.exercise?.name || 'Exercise'

      let recordState = exerciseRecords.get(exerciseId)
      if (!recordState) {
        recordState = {
          exerciseName,
          maxWeight: null,
          maxReps: null,
          maxEstimated1RM: null,
        }
        exerciseRecords.set(exerciseId, recordState)
      }

      for (const s of we.sets || []) {
        if (!s.completed || s.reps == null || s.reps <= 0) continue

        const weight = s.weight != null ? Number(s.weight) : null
        const reps = Number(s.reps)

        // 1. Max Weight
        if (weight != null && weight > 0) {
          if (!recordState.maxWeight || weight > recordState.maxWeight.value) {
            recordState.maxWeight = {
              value: weight,
              reps,
              date: workoutDate,
              workoutName,
            }
          }
        }

        // 2. Max Reps
        if (reps > 0) {
          if (!recordState.maxReps || reps > recordState.maxReps.value) {
            recordState.maxReps = {
              value: reps,
              weight,
              date: workoutDate,
              workoutName,
            }
          }
        }

        // 3. Max Estimated 1RM
        if (weight != null && weight > 0 && reps > 0) {
          const e1rm = calculateEstimated1RM(weight, reps)
          if (e1rm != null && (!recordState.maxEstimated1RM || e1rm > recordState.maxEstimated1RM.value)) {
            recordState.maxEstimated1RM = {
              value: e1rm,
              weight,
              reps,
              date: workoutDate,
              workoutName,
            }
          }
        }
      }
    }
  }

  // Flatten records into an array
  const prList: RecentPersonalRecordItem[] = []

  for (const [exerciseId, rec] of exerciseRecords.entries()) {
    if (rec.maxWeight) {
      prList.push({
        id: `${exerciseId}-weight`,
        exerciseId,
        exerciseName: rec.exerciseName,
        recordType: 'max_weight',
        label: 'Max Weight',
        value: `${rec.maxWeight.value} lbs`,
        repsOrWeightSubtext: rec.maxWeight.reps
          ? `for ${rec.maxWeight.reps} ${rec.maxWeight.reps === 1 ? 'rep' : 'reps'}`
          : '',
        workoutName: rec.maxWeight.workoutName,
        date: rec.maxWeight.date,
      })
    }

    if (rec.maxEstimated1RM) {
      prList.push({
        id: `${exerciseId}-1rm`,
        exerciseId,
        exerciseName: rec.exerciseName,
        recordType: 'max_estimated_1rm',
        label: 'Estimated 1RM',
        value: `${rec.maxEstimated1RM.value} lbs`,
        repsOrWeightSubtext:
          rec.maxEstimated1RM.weight && rec.maxEstimated1RM.reps
            ? `from ${rec.maxEstimated1RM.weight} lbs × ${rec.maxEstimated1RM.reps}`
            : '',
        workoutName: rec.maxEstimated1RM.workoutName,
        date: rec.maxEstimated1RM.date,
      })
    }

    if (rec.maxReps && (!rec.maxWeight || rec.maxReps.value > 15)) {
      prList.push({
        id: `${exerciseId}-reps`,
        exerciseId,
        exerciseName: rec.exerciseName,
        recordType: 'max_reps',
        label: 'Max Reps',
        value: `${rec.maxReps.value} reps`,
        repsOrWeightSubtext: rec.maxReps.weight ? `@ ${rec.maxReps.weight} lbs` : 'bodyweight',
        workoutName: rec.maxReps.workoutName,
        date: rec.maxReps.date,
      })
    }
  }

  // Sort newest first by date achieved
  prList.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())

  // Return top 4 most recent records
  return prList.slice(0, 4)
}

/**
 * Main dashboard data aggregator.
 * Executes parallel scoped queries using existing services and computes
 * derived statistics deterministically.
 */
export async function fetchDashboardData(
  userId: string
): Promise<{ data: DashboardData | null; error: string | null }> {
  try {
    const [historyRes, templatesRes] = await Promise.all([
      fetchUserWorkoutHistory(userId),
      fetchUserTemplates(userId),
    ])

    if (historyRes.error) {
      return { data: null, error: historyRes.error }
    }
    if (templatesRes.error) {
      return { data: null, error: templatesRes.error }
    }

    const workouts = historyRes.data || []
    const templates = templatesRes.data || []

    // 1. Most recent completed workout (newest first in history)
    const recentWorkout = workouts.find((w) => w.status === 'completed') || null

    // 2. Current calendar week range & statistics
    const { start: weekStart, end: weekEnd } = getCalendarWeekRange()
    const weeklyStats = computeWeeklyStats(workouts, weekStart, weekEnd)

    // 3. Meaningful progress highlights
    const highlights = computeProgressHighlights(workouts)

    // 4. Recent Personal Records
    const recentRecords = computeRecentPersonalRecords(workouts)

    return {
      data: {
        weeklyStats,
        recentWorkout,
        highlights,
        recentRecords,
        templates,
      },
      error: null,
    }
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Failed to load dashboard data.'
    return { data: null, error: msg }
  }
}
