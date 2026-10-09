import type { Exercise } from '../exercises/types'
import type { WorkoutSet } from '../workouts/types'

/**
 * Phase 9 — Progress Analytics Domain Types
 */

export type ProgressMetric = 'weight' | 'reps' | 'volume' | 'estimated1rm'

export interface MetricOption {
  value: ProgressMetric
  label: string
  unit: string
  description: string
}

export const METRIC_OPTIONS: readonly MetricOption[] = [
  { value: 'weight', label: 'Weight', unit: 'lbs', description: 'Best weight lifted per session' },
  { value: 'reps', label: 'Reps', unit: 'reps', description: 'Highest reps achieved per session' },
  { value: 'volume', label: 'Volume', unit: 'lbs', description: 'Total volume (weight × reps) per session' },
  { value: 'estimated1rm', label: 'Estimated 1RM', unit: 'lbs', description: 'Highest calculated 1RM (Epley formula)' },
] as const

export type ProgressTimePeriod =
  | 'last3'
  | 'last5'
  | 'last8'
  | 'last2w'
  | 'last4w'
  | 'last3m'
  | 'all'

export interface TimePeriodOption {
  value: ProgressTimePeriod
  label: string
}

export const TIME_PERIOD_OPTIONS: readonly TimePeriodOption[] = [
  { value: 'last3', label: 'Last 3 workouts' },
  { value: 'last5', label: 'Last 5 workouts' },
  { value: 'last8', label: 'Last 8 workouts' },
  { value: 'last2w', label: 'Last 2 weeks' },
  { value: 'last4w', label: 'Last 4 weeks' },
  { value: 'last3m', label: 'Last 3 months' },
  { value: 'all', label: 'All time' },
] as const

export type ProgressStatus = 'improving' | 'maintaining' | 'declining' | 'not_enough_data'

/**
 * Clean completed workout session performance for a specific exercise.
 * Only completed sets from completed workouts are stored here.
 */
export interface ExerciseSessionData {
  workoutId: string
  workoutExerciseId: string
  workoutName: string
  workoutDate: string
  completedSets: WorkoutSet[]
  bestWeight: number | null
  bestReps: number | null
  totalVolume: number
  bestEstimated1RM: number | null
  bestSetSummary: string
}

/**
 * A data point for charting.
 */
export interface ChartDataPoint {
  workoutId: string
  workoutName: string
  date: string
  displayDate: string
  value: number
  metric: ProgressMetric
  bestSetSummary: string
  totalCompletedSets: number
  formattedValue: string
}

/**
 * Summary statistics for the selected exercise and time period.
 */
export interface SummaryStatistics {
  firstPerformance: {
    date: string
    workoutName: string
    bestWeight: number | null
    bestReps: number | null
    volume: number
  } | null
  latestPerformance: {
    date: string
    workoutName: string
    bestWeight: number | null
    bestReps: number | null
    volume: number
  } | null
  bestWeight: number | null
  bestReps: number | null
  bestVolume: number | null // Highest single set volume (weight × reps)
  weightChange: number | null // Latest best weight minus first best weight
  status: ProgressStatus
}

/**
 * All-time Personal Records (PRs) for the selected exercise.
 * Calculated dynamically from all completed sets.
 */
export interface PersonalRecords {
  maxWeight: {
    value: number
    reps: number | null
    date: string
    workoutName: string
  } | null
  maxReps: {
    value: number
    weight: number | null
    date: string
    workoutName: string
  } | null
  maxSetVolume: {
    value: number
    weight: number | null
    reps: number | null
    date: string
    workoutName: string
  } | null
  maxEstimated1RM: {
    value: number
    weight: number | null
    reps: number | null
    date: string
    workoutName: string
  } | null
}

/**
 * Consolidated analytics payload for the UI.
 */
export interface ExerciseProgressAnalytics {
  exercise: Exercise
  allSessions: ExerciseSessionData[]
  filteredSessions: ExerciseSessionData[]
  chartData: ChartDataPoint[]
  summaryStats: SummaryStatistics
  personalRecords: PersonalRecords
}
