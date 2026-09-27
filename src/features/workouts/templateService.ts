import { supabase } from '../../lib/supabase'
import type {
  WorkoutTemplate,
  CreateTemplateInput,
  UpdateTemplateInput,
  SaveTemplateExerciseItem,
} from './types'

/**
 * Service functions for managing Workout Templates and Template Exercises.
 * All queries are strictly protected by Row Level Security (RLS).
 */

export async function fetchUserTemplates(
  userId: string
): Promise<{ data: WorkoutTemplate[] | null; error: string | null }> {
  const { data, error } = await supabase
    .from('workout_templates')
    .select(`
      *,
      template_exercises (
        *,
        exercise:exercises (*)
      )
    `)
    .eq('user_id', userId)
    .order('updated_at', { ascending: false })

  if (error) {
    return { data: null, error: error.message }
  }

  // Sort exercises inside each template by exercise_order
  const templates: WorkoutTemplate[] = (data || []).map((template) => {
    const sortedExercises = (template.template_exercises || []).sort(
      (a: { exercise_order: number }, b: { exercise_order: number }) => a.exercise_order - b.exercise_order
    )
    return {
      ...template,
      template_exercises: sortedExercises,
    }
  })

  return { data: templates, error: null }
}

export async function fetchTemplateById(
  templateId: string,
  userId: string
): Promise<{ data: WorkoutTemplate | null; error: string | null }> {
  const { data, error } = await supabase
    .from('workout_templates')
    .select(`
      *,
      template_exercises (
        *,
        exercise:exercises (*)
      )
    `)
    .eq('id', templateId)
    .eq('user_id', userId)
    .single()

  if (error) {
    return { data: null, error: error.message }
  }

  if (data?.template_exercises) {
    data.template_exercises.sort(
      (a: { exercise_order: number }, b: { exercise_order: number }) => a.exercise_order - b.exercise_order
    )
  }

  return { data: data as WorkoutTemplate, error: null }
}

export async function createTemplate(
  input: CreateTemplateInput,
  userId: string
): Promise<{ data: WorkoutTemplate | null; error: string | null }> {
  const trimmedName = input.name.trim()
  if (!trimmedName) {
    return { data: null, error: 'Workout template name is required.' }
  }

  const { data, error } = await supabase
    .from('workout_templates')
    .insert({
      name: trimmedName,
      description: input.description?.trim() || null,
      user_id: userId,
    })
    .select()
    .single()

  if (error) {
    return { data: null, error: error.message }
  }

  return {
    data: {
      ...(data as WorkoutTemplate),
      template_exercises: [],
    },
    error: null,
  }
}

export async function updateTemplate(
  templateId: string,
  input: UpdateTemplateInput,
  userId: string
): Promise<{ data: WorkoutTemplate | null; error: string | null }> {
  const trimmedName = input.name.trim()
  if (!trimmedName) {
    return { data: null, error: 'Workout template name is required.' }
  }

  const { data, error } = await supabase
    .from('workout_templates')
    .update({
      name: trimmedName,
      description: input.description?.trim() || null,
      updated_at: new Date().toISOString(),
    })
    .eq('id', templateId)
    .eq('user_id', userId)
    .select()
    .single()

  if (error) {
    return { data: null, error: error.message }
  }

  return { data: data as WorkoutTemplate, error: null }
}

export async function saveTemplateExercises(
  templateId: string,
  exercises: SaveTemplateExerciseItem[],
  userId: string
): Promise<{ error: string | null }> {
  // Validate ranges before making any database updates
  for (let i = 0; i < exercises.length; i++) {
    const item = exercises[i]
    if (item.target_sets < 1) {
      return { error: `Exercise #${i + 1}: Target sets must be at least 1.` }
    }
    if (item.rep_min < 1) {
      return { error: `Exercise #${i + 1}: Minimum reps must be at least 1.` }
    }
    if (item.rep_max < item.rep_min) {
      return {
        error: `Exercise #${i + 1}: Maximum reps (${item.rep_max}) cannot be less than minimum reps (${item.rep_min}).`,
      }
    }
  }

  // 1. Delete all existing template_exercises for this template
  const { error: deleteError } = await supabase
    .from('template_exercises')
    .delete()
    .eq('template_id', templateId)

  if (deleteError) {
    return { error: deleteError.message }
  }

  // 2. Insert new rows if exercises are present
  if (exercises.length > 0) {
    const rowsToInsert = exercises.map((item, index) => ({
      template_id: templateId,
      exercise_id: item.exercise_id,
      exercise_order: index + 1,
      target_sets: Math.floor(item.target_sets),
      rep_min: Math.floor(item.rep_min),
      rep_max: Math.floor(item.rep_max),
    }))

    const { error: insertError } = await supabase
      .from('template_exercises')
      .insert(rowsToInsert)

    if (insertError) {
      return { error: insertError.message }
    }
  }

  // 3. Touch updated_at on the template
  await supabase
    .from('workout_templates')
    .update({ updated_at: new Date().toISOString() })
    .eq('id', templateId)
    .eq('user_id', userId)

  return { error: null }
}

export async function duplicateTemplate(
  templateId: string,
  userId: string
): Promise<{ data: WorkoutTemplate | null; error: string | null }> {
  // 1. Fetch original
  const { data: original, error: fetchErr } = await fetchTemplateById(templateId, userId)
  if (fetchErr || !original) {
    return { data: null, error: fetchErr || 'Original template not found.' }
  }

  // 2. Insert new template with duplicate name
  const newName = `${original.name} Copy`
  const { data: newTemplate, error: createErr } = await supabase
    .from('workout_templates')
    .insert({
      name: newName,
      description: original.description,
      user_id: userId,
    })
    .select()
    .single()

  if (createErr || !newTemplate) {
    return { data: null, error: createErr?.message || 'Failed to duplicate template.' }
  }

  // 3. Copy template exercises
  const originalExercises = original.template_exercises || []
  if (originalExercises.length > 0) {
    const exerciseRows = originalExercises.map((ex, idx) => ({
      template_id: newTemplate.id,
      exercise_id: ex.exercise_id,
      exercise_order: idx + 1,
      target_sets: ex.target_sets,
      rep_min: ex.rep_min,
      rep_max: ex.rep_max,
    }))

    const { error: copyExercisesErr } = await supabase
      .from('template_exercises')
      .insert(exerciseRows)

    if (copyExercisesErr) {
      return { data: null, error: copyExercisesErr.message }
    }
  }

  // Return the newly duplicated template
  return fetchTemplateById(newTemplate.id, userId)
}

export async function deleteTemplate(
  templateId: string,
  userId: string
): Promise<{ error: string | null }> {
  const { error } = await supabase
    .from('workout_templates')
    .delete()
    .eq('id', templateId)
    .eq('user_id', userId)

  if (error) {
    return { error: error.message }
  }

  return { error: null }
}
