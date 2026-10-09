import type { WorkoutHistoryItem, WorkoutTemplate } from '../workouts/types'

export interface WeeklyStats {
  completedWorkouts: number
  completedSets: number
  totalVolume: number
  improvedExercisesCount: number
  weekStartDate: string
  weekEndDate: string
}

export type HighlightMetricType = 'weight' | 'reps' | '1rm' | 'volume'

export interface ProgressHighlightItem {
  exerciseId: string
  exerciseName: string
  metricType: HighlightMetricType
  title: string
  detail: string
  previousPerformance: string
  currentPerformance: string
  workoutName: string
  date: string
}

export type RecordMetricType = 'max_weight' | 'max_reps' | 'max_estimated_1rm' | 'max_volume'

export interface RecentPersonalRecordItem {
  id: string
  exerciseId: string
  exerciseName: string
  recordType: RecordMetricType
  label: string
  value: string
  repsOrWeightSubtext: string
  workoutName: string
  date: string
}

export interface DashboardData {
  weeklyStats: WeeklyStats
  recentWorkout: WorkoutHistoryItem | null
  highlights: ProgressHighlightItem[]
  recentRecords: RecentPersonalRecordItem[]
  templates: WorkoutTemplate[]
}
