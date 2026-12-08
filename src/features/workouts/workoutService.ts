import { supabase } from '../../lib/supabase'
import type {
  Workout,
  WorkoutExercise,
  WorkoutSet,
  UpdateSetInput,
  WorkoutSummaryData,
  ExerciseSummaryItem,
  WorkoutHistoryItem,
  ExerciseHistoryData,
  ExercisePerformanceInstance,
} from './types'
/**
 * Service functions for managing Active Workout Sessions, Workout Exercises, and Sets.
 * All operations use the authenticated Supabase client and are bounded by PostgreSQL RLS.
 */
/**
 * Starts a new workout from an existing workout template.
 * Copies template exercises into workout_exercises and creates initial target set rows.
 */
export async function createWorkoutFromTemplate(
  templateId: string,
  userId: string
): Promise<{ data: Workout | null; error: string | null }> {
  // 1. Fetch template with its planned exercises
  const { data: template, error: templateErr } = await supabase
    .from('workout_templates')
    .select(`
      id,
      name,
      template_exercises (
        id,
        exercise_id,
        exercise_order,
        target_sets,
        rep_min,
        rep_max,
        exercise:exercises (*)
      )
    `)
    .eq('id', templateId)
    .eq('user_id', userId)
    .single()
  if (templateErr || !template) {
    return { data: null, error: templateErr?.message || 'Workout template not found.' }
  }
  // 2. Create the workout session
  const startedAt = new Date().toISOString()
  const { data: workoutRow, error: workoutErr } = await supabase
    .from('workouts')
    .insert({
      user_id: userId,
      template_id: template.id,
      name: template.name,
      status: 'in_progress',
      started_at: startedAt,
    })
    .select()
    .single()
  if (workoutErr || !workoutRow) {
    return { data: null, error: workoutErr?.message || 'Failed to start workout.' }
  }
  // 3. Copy template exercises into workout_exercises
  const plannedExercises = (template.template_exercises || []).sort(
    (a: { exercise_order: number }, b: { exercise_order: number }) => a.exercise_order - b.exercise_order
  )
  if (plannedExercises.length > 0) {
    for (const te of plannedExercises) {
      const { data: weRow, error: weErr } = await supabase
        .from('workout_exercises')
        .insert({
          workout_id: workoutRow.id,
          exercise_id: te.exercise_id,
          exercise_order: te.exercise_order,
        })
        .select()
        .single()
      if (weErr || !weRow) {
        continue
      }
      // 4. Create ONE initial empty set (set 1) for this exercise
      // Template targets (target_sets, rep_min, rep_max) are informational guidance only
      const { error: setErr } = await supabase.from('sets').insert({
        workout_exercise_id: weRow.id,
        set_number: 1,
        set_type: 'normal',
        completed: false,
        weight: null,
        reps: null,
      })
      if (setErr) {
        console.error('Failed to create initial set:', setErr)
      }
    }
  }
  // 5. Fetch and return complete workout
  return fetchWorkoutById(workoutRow.id, userId)
}
/**
 * Starts a new empty/free-form workout session without a template.
 */
export async function createEmptyWorkout(
  name: string,
  userId: string
): Promise<{ data: Workout | null; error: string | null }> {
  const cleanName = name.trim() || 'Quick Workout'
  const { data: workoutRow, error } = await supabase
    .from('workouts')
    .insert({
      user_id: userId,
      template_id: null,
      name: cleanName,
      status: 'in_progress',
      started_at: new Date().toISOString(),
    })
    .select()
    .single()
  if (error || !workoutRow) {
    return { data: null, error: error?.message || 'Failed to start workout.' }
  }
  return {
    data: {
      ...workoutRow,
      workout_exercises: [],
    },
    error: null,
  }
}
/**
 * Fetches an active workout session with all exercises, sets, and exercise catalog info.
 */
export async function fetchWorkoutById(
  workoutId: string,
  userId: string
): Promise<{ data: Workout | null; error: string | null }> {
  const { data, error } = await supabase
    .from('workouts')
    .select(`
      *,
      template:workout_templates (
        id,
        name,
        template_exercises (
          exercise_id,
          target_sets,
          rep_min,
          rep_max
        )
      ),
      workout_exercises (
        *,
        exercise:exercises (*),
        sets (*)
      )
    `)
    .eq('id', workoutId)
    .eq('user_id', userId)
    .single()
  if (error || !data) {
    return { data: null, error: error?.message || 'Workout not found.' }
  }
  // Map template targets if available
  const templateTargetsMap = new Map<string, { target_sets: number; rep_min: number; rep_max: number }>()
  if (data.template?.template_exercises) {
    for (const te of data.template.template_exercises) {
      templateTargetsMap.set(te.exercise_id, {
        target_sets: te.target_sets,
        rep_min: te.rep_min,
        rep_max: te.rep_max,
      })
    }
  }
  // Sort exercises and their sets
  const sortedWorkoutExercises: WorkoutExercise[] = (data.workout_exercises || [])
    .map((we: WorkoutExercise) => {
      const targetHint = templateTargetsMap.get(we.exercise_id)
      const sortedSets = (we.sets || []).sort((a: WorkoutSet, b: WorkoutSet) => a.set_number - b.set_number)
      return {
        ...we,
        target_sets: targetHint?.target_sets,
        rep_min: targetHint?.rep_min,
        rep_max: targetHint?.rep_max,
        sets: sortedSets,
      }
    })
    .sort((a: WorkoutExercise, b: WorkoutExercise) => a.exercise_order - b.exercise_order)
  const workout: Workout = {
    ...data,
    workout_exercises: sortedWorkoutExercises,
  }
  return { data: workout, error: null }
}
/**
 * Checks for any active 'in_progress' workout for the user.
 */
export async function fetchActiveWorkoutForUser(
  userId: string
): Promise<{ data: Workout | null; error: string | null }> {
  const { data, error } = await supabase
    .from('workouts')
    .select('*')
    .eq('user_id', userId)
    .eq('status', 'in_progress')
    .order('started_at', { ascending: false })
    .limit(1)
    .maybeSingle()
  if (error) {
    return { data: null, error: error.message }
  }
  return { data, error: null }
}
/**
 * Adds an exercise to an active workout session.
 * Prevents adding the same exercise twice to the same workout.
 */
export async function addExerciseToWorkout(
  workoutId: string,
  exerciseId: string,
  exerciseOrder: number
): Promise<{ data: WorkoutExercise | null; error: string | null }> {
  // Check if exercise already exists in this workout
  const { data: existing, error: checkErr } = await supabase
    .from('workout_exercises')
    .select('id')
    .eq('workout_id', workoutId)
    .eq('exercise_id', exerciseId)
    .maybeSingle()
  if (checkErr) {
    return { data: null, error: checkErr.message }
  }
  if (existing) {
    return { data: null, error: 'This exercise is already part of the workout.' }
  }
  // 1. Insert workout_exercise row
  const { data: weRow, error: insertErr } = await supabase
    .from('workout_exercises')
    .insert({
      workout_id: workoutId,
      exercise_id: exerciseId,
      exercise_order: exerciseOrder,
    })
    .select(`
      *,
      exercise:exercises (*)
    `)
    .single()
  if (insertErr || !weRow) {
    return { data: null, error: insertErr?.message || 'Failed to add exercise to workout.' }
  }
  // 2. Add an initial empty set (set 1)
  const { data: initialSet, error: setErr } = await supabase
    .from('sets')
    .insert({
      workout_exercise_id: weRow.id,
      set_number: 1,
      set_type: 'normal',
      completed: false,
      weight: null,
      reps: null,
    })
    .select()
    .single()
  if (setErr) {
    return { data: null, error: setErr.message }
  }
  return {
    data: {
      ...weRow,
      sets: [initialSet],
    },
    error: null,
  }
}
/**
 * Removes an exercise from an active workout session.
 * Cascades deletion to its sets in the database.
 */
export async function removeExerciseFromWorkout(
  workoutExerciseId: string
): Promise<{ error: string | null }> {
  const { error } = await supabase
    .from('workout_exercises')
    .delete()
    .eq('id', workoutExerciseId)
  if (error) {
    return { error: error.message }
  }
  return { error: null }
}
/**
 * Adds an additional set to a workout exercise.
 */
export async function addSetToExercise(
  workoutExerciseId: string,
  nextSetNumber: number
): Promise<{ data: WorkoutSet | null; error: string | null }> {
  const { data, error } = await supabase
    .from('sets')
    .insert({
      workout_exercise_id: workoutExerciseId,
      set_number: nextSetNumber,
      set_type: 'normal',
      completed: false,
      weight: null,
      reps: null,
    })
    .select()
    .single()
  if (error) {
    return { data: null, error: error.message }
  }
  return { data, error: null }
}
/**
 * Updates a set (weight, reps, set_type, completed).
 */
export async function updateSet(
  setId: string,
  updates: UpdateSetInput
): Promise<{ data: WorkoutSet | null; error: string | null }> {
  const payload: Record<string, unknown> = {}
  if (updates.weight !== undefined) payload.weight = updates.weight
  if (updates.reps !== undefined) payload.reps = updates.reps
  if (updates.set_type !== undefined) payload.set_type = updates.set_type
  if (updates.completed !== undefined) payload.completed = updates.completed
  const { data, error } = await supabase
    .from('sets')
    .update(payload)
    .eq('id', setId)
    .select()
    .single()
  if (error) {
    return { data: null, error: error.message }
  }
  return { data, error: null }
}
/**
 * Deletes a set and re-sequences remaining sets for that exercise.
 */
export async function deleteSet(
  setId: string,
  workoutExerciseId?: string
): Promise<{ error: string | null }> {
  // If workoutExerciseId wasn't passed, find it first
  let targetExerciseId = workoutExerciseId
  if (!targetExerciseId) {
    const { data: setRecord } = await supabase
      .from('sets')
      .select('workout_exercise_id')
      .eq('id', setId)
      .maybeSingle()
    targetExerciseId = setRecord?.workout_exercise_id
  }
  const { error } = await supabase
    .from('sets')
    .delete()
    .eq('id', setId)
  if (error) {
    return { error: error.message }
  }
  // Resequence remaining sets so set_number stays 1, 2, 3...
  if (targetExerciseId) {
    const { data: remainingSets } = await supabase
      .from('sets')
      .select('id, set_number')
      .eq('workout_exercise_id', targetExerciseId)
      .order('set_number', { ascending: true })
    if (remainingSets && remainingSets.length > 0) {
      for (let i = 0; i < remainingSets.length; i++) {
        const expectedNum = i + 1
        if (remainingSets[i].set_number !== expectedNum) {
          await supabase
            .from('sets')
            .update({ set_number: expectedNum })
            .eq('id', remainingSets[i].id)
        }
      }
    }
  }
  return { error: null }
}
/**
 * Calculates workout duration in whole seconds between two ISO timestamps.
 * Returns 0 for any missing, invalid, or future start timestamp so the
 * database integer column never receives NaN, Infinity, or a negative value.
 * Note: Math.max(0, NaN) === NaN, so Number.isFinite is required here.
 */
function safeDurationSeconds(startedAt: string | null | undefined, completedAt: string): number {
  const startMs = new Date(startedAt ?? '').getTime()
  const endMs = new Date(completedAt).getTime()
  if (!Number.isFinite(startMs) || !Number.isFinite(endMs)) return 0
  return Math.max(0, Math.floor((endMs - startMs) / 1000))
}
/**
 * Finishes an active workout:
 * Sets status = 'completed', completed_at = now, duration = calculated seconds.
 */
export async function finishWorkout(
  workoutId: string,
  userId: string,
  startedAt: string
): Promise<{ data: Workout | null; error: string | null }> {
  const completedAt = new Date().toISOString()
  const durationSeconds = safeDurationSeconds(startedAt, completedAt)
  const { data, error } = await supabase
    .from('workouts')
    .update({
      status: 'completed',
      completed_at: completedAt,
      duration: durationSeconds,
    })
    .eq('id', workoutId)
    .eq('user_id', userId)
    .select()
    .single()
  if (error) {
    return { data: null, error: error.message }
  }
  return { data, error: null }
}
/**
 * Abandons an active workout:
 * Sets status = 'abandoned', completed_at = now, duration = calculated seconds.
 * Preserves workout data for historical record.
 */
export async function abandonWorkout(
  workoutId: string,
  userId: string,
  startedAt: string
): Promise<{ data: Workout | null; error: string | null }> {
  const completedAt = new Date().toISOString()
  const durationSeconds = safeDurationSeconds(startedAt, completedAt)
  const { data, error } = await supabase
    .from('workouts')
    .update({
      status: 'abandoned',
      completed_at: completedAt,
      duration: durationSeconds,
    })
    .eq('id', workoutId)
    .eq('user_id', userId)
    .select()
    .single()
  if (error) {
    return { data: null, error: error.message }
  }
  return { data, error: null }
}
/**
 * Fetches data for the Workout Summary page:
 * Totals completed sets, total volume (weight × reps of completed sets),
 * duration, and per-exercise completed performance.
 */
export async function fetchWorkoutSummary(
  workoutId: string,
  userId: string
): Promise<{ data: WorkoutSummaryData | null; error: string | null }> {
  const { data: workout, error } = await fetchWorkoutById(workoutId, userId)
  if (error || !workout) {
    return { data: null, error: error || 'Workout not found.' }
  }
  let totalCompletedSets = 0
  let totalVolume = 0
  const exercises: ExerciseSummaryItem[] = (workout.workout_exercises || []).map((we) => {
    const completedSets = (we.sets || []).filter((s) => s.completed)
    let exerciseVolume = 0
    for (const s of completedSets) {
      if (s.weight && s.weight > 0 && s.reps && s.reps > 0) {
        exerciseVolume += Number(s.weight) * Number(s.reps)
      }
    }
    totalCompletedSets += completedSets.length
    totalVolume += exerciseVolume
    return {
      exerciseId: we.exercise_id,
      exerciseName: we.exercise?.name || 'Exercise',
      category: we.exercise?.muscle_group || 'General',
      completedSets,
      exerciseVolume,
    }
  })
  const durationMinutes = Math.round((workout.duration || 0) / 60)
  return {
    data: {
      workout,
      exercises,
      totalCompletedSets,
      totalVolume,
      durationMinutes,
    },
    error: null,
  }
}
/**
 * Phase 7 — Workout History Helpers & Service Functions
 */
/**
 * Safely calculates volume for a collection of sets.
 * Only completed sets with valid positive weight and reps contribute to volume.
 */
export function calculateCompletedVolume(sets: WorkoutSet[]): number {
  let volume = 0
  for (const s of sets) {
    if (s.completed && s.weight != null && s.reps != null) {
      const w = Number(s.weight)
      const r = Number(s.reps)
      if (!isNaN(w) && !isNaN(r) && w > 0 && r > 0) {
        volume += w * r
      }
    }
  }
  return volume
}
/**
 * Computes high-level totals for an entire workout session.
 */
export function calculateWorkoutTotals(workout: Workout): {
  totalExercises: number
  totalSets: number
  completedSets: number
  totalVolume: number
} {
  const exercises = workout.workout_exercises || []
  let totalSets = 0
  let completedSets = 0
  let totalVolume = 0
  for (const we of exercises) {
    for (const s of we.sets || []) {
      totalSets++
      if (s.completed) {
        completedSets++
        if (s.weight != null && s.reps != null) {
          const w = Number(s.weight)
          const r = Number(s.reps)
          if (!isNaN(w) && !isNaN(r) && w > 0 && r > 0) {
            totalVolume += w * r
          }
        }
      }
    }
  }
  return {
    totalExercises: exercises.length,
    totalSets,
    completedSets,
    totalVolume,
  }
}
/**
 * Fetches all workout history for the current authenticated user.
 * Ordered newest first (started_at DESC).
 * Includes workout exercises, exercise catalog details, and all sets.
 */
export async function fetchUserWorkoutHistory(
  userId: string
): Promise<{ data: WorkoutHistoryItem[] | null; error: string | null }> {
  const { data, error } = await supabase
    .from('workouts')
    .select(`
      *,
      workout_exercises (
        id,
        exercise_id,
        exercise_order,
        created_at,
        exercise:exercises (
          id,
          name,
          muscle_group,
          equipment
        ),
        sets (*)
      )
    `)
    .eq('user_id', userId)
    .order('started_at', { ascending: false })
  if (error || !data) {
    return { data: null, error: error?.message || 'Failed to fetch workout history.' }
  }
  const historyItems: WorkoutHistoryItem[] = data.map((w) => {
    const exercises: WorkoutExercise[] = (w.workout_exercises || []).sort(
      (a: WorkoutExercise, b: WorkoutExercise) => a.exercise_order - b.exercise_order
    )
    let totalSetsCount = 0
    let completedSetsCount = 0
    let totalVolume = 0
    const exerciseNames: string[] = []
    for (const we of exercises) {
      if (we.exercise?.name && !exerciseNames.includes(we.exercise.name)) {
        exerciseNames.push(we.exercise.name)
      }
      const sortedSets = (we.sets || []).sort(
        (a: WorkoutSet, b: WorkoutSet) => a.set_number - b.set_number
      )
      we.sets = sortedSets
      for (const s of sortedSets) {
        totalSetsCount++
        if (s.completed) {
          completedSetsCount++
          if (s.weight != null && s.reps != null) {
            const wNum = Number(s.weight)
            const rNum = Number(s.reps)
            if (!isNaN(wNum) && !isNaN(rNum) && wNum > 0 && rNum > 0) {
              totalVolume += wNum * rNum
            }
          }
        }
      }
    }
    return {
      ...w,
      workout_exercises: exercises,
      exerciseCount: exercises.length,
      totalSetsCount,
      completedSetsCount,
      totalVolume,
      exerciseNames,
    }
  })
  return { data: historyItems, error: null }
}
/**
 * Fetches the historical performance of a specific exercise across all user workouts.
 * Keyed strictly by exercise_id.
 * Ordered newest performance first.
 */
export async function fetchExerciseHistory(
  exerciseId: string,
  userId: string
): Promise<{ data: ExerciseHistoryData | null; error: string | null }> {
  // 1. Fetch the exercise metadata
  const { data: exerciseData, error: exErr } = await supabase
    .from('exercises')
    .select('*')
    .eq('id', exerciseId)
    .single()
  if (exErr || !exerciseData) {
    return { data: null, error: exErr?.message || 'Exercise not found.' }
  }
  // 2. Fetch workout_exercises instances with workout and sets
  const { data: weInstances, error: weErr } = await supabase
    .from('workout_exercises')
    .select(`
      id,
      workout_id,
      exercise_id,
      exercise_order,
      created_at,
      workout:workouts!inner (
        id,
        user_id,
        name,
        started_at,
        completed_at,
        status,
        duration
      ),
      sets (*)
    `)
    .eq('exercise_id', exerciseId)
    .eq('workout.user_id', userId)
  if (weErr) {
    return { data: null, error: weErr.message }
  }
  // 3. Map and sort instances by workout started_at DESC
  const performances: ExercisePerformanceInstance[] = (weInstances || [])
    .filter((inst) => inst.workout != null)
    .map((inst) => {
      // Cast the joined workout object
      const workoutObj = (inst.workout as unknown) as Workout
      const sortedSets = (inst.sets || []).sort(
        (a: WorkoutSet, b: WorkoutSet) => a.set_number - b.set_number
      )
      const completedSets = sortedSets.filter((s: WorkoutSet) => s.completed)
      const instanceVolume = calculateCompletedVolume(completedSets)
      return {
        workoutExerciseId: inst.id,
        workoutId: workoutObj.id,
        workoutName: workoutObj.name,
        workoutDate: workoutObj.started_at,
        workoutStatus: workoutObj.status,
        sets: sortedSets,
        completedSetsCount: completedSets.length,
        totalVolume: instanceVolume,
      }
    })
    .sort((a, b) => new Date(b.workoutDate).getTime() - new Date(a.workoutDate).getTime())
  return {
    data: {
      exercise: exerciseData,
      performances,
      totalPerformances: performances.length,
    },
    error: null,
  }
}
