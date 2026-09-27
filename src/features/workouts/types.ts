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
