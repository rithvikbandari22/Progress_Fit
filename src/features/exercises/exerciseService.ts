import { supabase } from '../../lib/supabase'
import type { Exercise, CreateExerciseInput, UpdateExerciseInput } from './types'

/**
 * Service functions for CRUD operations on the `exercises` table.
 * All database operations strictly adhere to Supabase Row Level Security (RLS).
 */

export async function fetchExercises(): Promise<{ data: Exercise[] | null; error: string | null }> {
  const { data, error } = await supabase
    .from('exercises')
    .select('*')
    .order('name', { ascending: true })

  if (error) {
    return { data: null, error: error.message }
  }

  return { data: data as Exercise[], error: null }
}

export async function createCustomExercise(
  input: CreateExerciseInput,
  userId: string
): Promise<{ data: Exercise | null; error: string | null }> {
  const trimmedName = input.name.trim()
  const trimmedMuscleGroup = input.muscle_group.trim()
  const trimmedEquipment = input.equipment?.trim() || null

  if (!trimmedName) {
    return { data: null, error: 'Exercise name is required.' }
  }

  if (!trimmedMuscleGroup) {
    return { data: null, error: 'Primary muscle group is required.' }
  }

  const { data, error } = await supabase
    .from('exercises')
    .insert({
      name: trimmedName,
      muscle_group: trimmedMuscleGroup,
      equipment: trimmedEquipment,
      is_custom: true,
      created_by: userId,
    })
    .select()
    .single()

  if (error) {
    return { data: null, error: error.message }
  }

  return { data: data as Exercise, error: null }
}

export async function updateCustomExercise(
  id: string,
  input: UpdateExerciseInput,
  userId: string
): Promise<{ data: Exercise | null; error: string | null }> {
  const trimmedName = input.name.trim()
  const trimmedMuscleGroup = input.muscle_group.trim()
  const trimmedEquipment = input.equipment?.trim() || null

  if (!trimmedName) {
    return { data: null, error: 'Exercise name is required.' }
  }

  if (!trimmedMuscleGroup) {
    return { data: null, error: 'Primary muscle group is required.' }
  }

  const { data, error } = await supabase
    .from('exercises')
    .update({
      name: trimmedName,
      muscle_group: trimmedMuscleGroup,
      equipment: trimmedEquipment,
    })
    .eq('id', id)
    .eq('created_by', userId)
    .eq('is_custom', true)
    .select()
    .single()

  if (error) {
    return { data: null, error: error.message }
  }

  return { data: data as Exercise, error: null }
}

export async function deleteCustomExercise(
  id: string,
  userId: string
): Promise<{ error: string | null }> {
  const { error } = await supabase
    .from('exercises')
    .delete()
    .eq('id', id)
    .eq('created_by', userId)
    .eq('is_custom', true)

  if (error) {
    // 23503 is PostgreSQL's foreign_key_violation code
    if (error.code === '23503') {
      return {
        error:
          'This exercise cannot be deleted because it is referenced by existing workout or template records.',
      }
    }
    return { error: error.message }
  }

  return { error: null }
}
