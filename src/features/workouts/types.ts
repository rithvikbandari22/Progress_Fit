import type { Exercise } from '../exercises'
/**
 * Domain models for workout templates and template exercises.
 * Maps to `workout_templates` and `template_exercises` PostgreSQL tables.
 */
export interface TemplateExercise {
  id: string
  template_id: string
  exercise_id: string
  exercise_order: number
  target_sets: number
  rep_min: number
  rep_max: number
  created_at: string
}
export interface TemplateExerciseWithDetails extends TemplateExercise {
  exercise?: Exercise
}
export interface WorkoutTemplate {
  id: string
  user_id: string
  name: string
  description: string | null
  created_at: string
  updated_at: string
  template_exercises?: TemplateExerciseWithDetails[]
}
export interface CreateTemplateInput {
  name: string
  description?: string | null
}
export interface UpdateTemplateInput {
  name: string
  description?: string | null
}
export interface SaveTemplateExerciseItem {
  id?: string
  exercise_id: string
  exercise_order: number
  target_sets: number
  rep_min: number
  rep_max: number
  exercise?: Exercise
}
/**
 * Phase 6 — Active Workout Domain Models
 * Maps to `workouts`, `workout_exercises`, and `sets` PostgreSQL tables.
 */
export type WorkoutStatus = 'in_progress' | 'completed' | 'abandoned'
export type SetType = 'normal' | 'warmup' | 'drop' | 'failure'
export interface WorkoutSet {
  id: string
  workout_exercise_id: string
  set_number: number
  weight: number | null
  reps: number | null
  set_type: SetType
  completed: boolean
  created_at: string
}
export interface WorkoutExercise {
  id: string
  workout_id: string
  exercise_id: string
  exercise_order: number
  created_at: string
  exercise?: Exercise
  sets?: WorkoutSet[]
  // Optional template target hints for display during workout
  target_sets?: number
  rep_min?: number
  rep_max?: number
}
export interface Workout {
  id: string
  user_id: string
  template_id: string | null
  name: string
  started_at: string
  completed_at: string | null
  duration: number | null // in seconds
  status: WorkoutStatus
  created_at: string
  workout_exercises?: WorkoutExercise[]
}
export interface UpdateSetInput {
  weight?: number | null
  reps?: number | null
  set_type?: SetType
  completed?: boolean
}
export interface ExerciseSummaryItem {
  exerciseId: string
  exerciseName: string
  category: string
  completedSets: WorkoutSet[]
  exerciseVolume: number
}
export interface WorkoutSummaryData {
  workout: Workout
  exercises: ExerciseSummaryItem[]
  totalCompletedSets: number
  totalVolume: number
  durationMinutes: number
}
/**
 * Phase 7 — Workout History Domain Models
 */
export interface WorkoutHistoryItem extends Workout {
  exerciseCount: number
  totalSetsCount: number
  completedSetsCount: number
  totalVolume: number
  exerciseNames: string[]
}
export type HistoryDateFilter = 'all' | '7days' | '30days' | '90days' | 'custom'
export interface WorkoutHistoryFilters {
  searchQuery?: string
  status?: WorkoutStatus | 'all'
  dateRange?: HistoryDateFilter
  startDate?: string
  endDate?: string
}
export interface ExercisePerformanceInstance {
  workoutExerciseId: string
  workoutId: string
  workoutName: string
  workoutDate: string
  workoutStatus: WorkoutStatus
  sets: WorkoutSet[]
  completedSetsCount: number
  totalVolume: number
}
export interface ExerciseHistoryData {
  exercise: Exercise
  performances: ExercisePerformanceInstance[]
  totalPerformances: number
}
/**
 * Phase 8 — Progressive Overload Types
 * Re-exported from progressionService for convenience.
 */
export type {
  PreviousExercisePerformance,
  SetSuggestion,
  ExerciseProgression,
  LockedRepRange,
  ExerciseIncrementConfig,
} from './progressionService'

export {
  LOCKED_REP_RANGES,
  DEFAULT_REP_MIN,
  DEFAULT_REP_MAX,
  DEFAULT_WEIGHT_INCREMENT,
  SMALL_WEIGHT_INCREMENT,
} from './progressionService'

/**
 * Map of exercise_id → ExerciseProgression
 * Used to pass progression data through the Active Workout UI.
 */
export type ProgressionMap = Map<string, import('./progressionService').ExerciseProgression>
