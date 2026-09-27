/**
 * Exercise domain models and input interfaces.
 * Maps directly to the Supabase `exercises` PostgreSQL table.
 */

export interface Exercise {
  id: string
  name: string
  muscle_group: string
  equipment: string | null
  is_custom: boolean
  created_by: string | null
  created_at: string
}

export interface CreateExerciseInput {
  name: string
  muscle_group: string
  equipment?: string | null
}

export interface UpdateExerciseInput {
  name: string
  muscle_group: string
  equipment?: string | null
}

export type ExerciseFilterType = 'all' | 'standard' | 'custom'
