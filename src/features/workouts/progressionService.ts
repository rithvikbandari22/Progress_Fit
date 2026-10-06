import { supabase } from '../../lib/supabase'

/**
 * Phase 8 — Progressive Overload Engine
 *
 * Core double progression algorithm:
 * 1. Find the most recent COMPLETED workout containing this exact exercise (by exercise_id).
 * 2. Extract completed sets from that performance.
 * 3. Each set is evaluated INDEPENDENTLY against the target rep range [repMin, repMax]:
 *    - If previous reps >= repMax: increase weight by exercise increment, reset reps to repMin (basis: 'increase')
 *      Example (8–12): 30×12 → (30 + increment)×8
 *    - If repMin <= previous reps < repMax: maintain weight, advance reps by +1 (basis: 'maintain')
 *      Example (8–12): 30×8 → 30×9, 30×9 → 30×10, 30×10 → 30×11, 30×11 → 30×12
 *    - If previous reps < repMin: maintain weight, consolidate previous reps (basis: 'recovery')
 *      Example (8–12): 30×6 → 30×6
 * 4. First-time exercises (no previous completed performance):
 *    - Return suggestions with null weight & null reps (basis: 'first_time')
 *    - NEVER invent a starting weight or reps
 * 5. Suggested vs Actual values:
 *    - Suggestions appear only as placeholders/guidance
 *    - User overrides and actual entered values are stored in the database
 *    - Actual completed performances become the historical basis for future progressions
 */

// ─── Rep Ranges Constants ───────────────────────────────────────────────────

export interface LockedRepRange {
  label: string
  min: number
  max: number
}

/** Standard locked rep ranges supported throughout ProgressFit */
export const LOCKED_REP_RANGES: readonly LockedRepRange[] = [
  { label: '4–6', min: 4, max: 6 },
  { label: '6–8', min: 6, max: 8 },
  { label: '8–12', min: 8, max: 12 },
  { label: '10–15', min: 10, max: 15 },
  { label: '12–15', min: 12, max: 15 },
] as const

export const DEFAULT_REP_MIN = 8
export const DEFAULT_REP_MAX = 12

// ─── Types ───────────────────────────────────────────────────────────────────

export interface PreviousSetPerformance {
  set_number: number
  weight: number | null
  reps: number | null
  set_type: string
  completed: boolean
}

export interface PreviousExercisePerformance {
  workoutId: string
  workoutName: string
  workoutDate: string
  sets: PreviousSetPerformance[]
  completedSets: PreviousSetPerformance[]
}

export interface SetSuggestion {
  set_number: number
  suggestedWeight: number | null
  suggestedReps: number | null
  basis: 'increase' | 'maintain' | 'recovery' | 'first_time'
}

export interface ExerciseProgression {
  exerciseId: string
  previous: PreviousExercisePerformance | null
  suggestions: SetSuggestion[]
}

export interface ExerciseIncrementConfig {
  name?: string
  muscle_group?: string
  equipment?: string | null
  progression_increment?: number | null
}

// ─── Configuration ────────────────────────────────────────────────────────────

/** Default weight increment when progressing weight */
export const DEFAULT_WEIGHT_INCREMENT = 5 // lbs

/** Smaller increment for isolation / smaller muscle groups */
export const SMALL_WEIGHT_INCREMENT = 2.5 // lbs

/** Muscle groups that use smaller micro-loading increments */
const SMALL_INCREMENT_GROUPS = new Set([
  'Biceps',
  'Triceps',
  'Shoulders',
  'Forearms',
  'Calves',
  'Abs',
  'Core',
])

/**
 * Determines weight increment based on exercise configuration or muscle group.
 * Priority:
 * 1. Explicit progression_increment if set (> 0)
 * 2. Exercise-name-based micro-loading heuristics (lateral raises, curls, face pulls)
 * 3. Equipment-based heuristics (dumbbell isolation)
 * 4. Muscle group classification
 * 5. Default increment (5 lbs)
 */
export function getWeightIncrement(
  configOrMuscleGroup?: ExerciseIncrementConfig | string | null
): number {
  if (!configOrMuscleGroup) return DEFAULT_WEIGHT_INCREMENT

  if (typeof configOrMuscleGroup === 'object') {
    if (
      configOrMuscleGroup.progression_increment != null &&
      Number.isFinite(configOrMuscleGroup.progression_increment) &&
      configOrMuscleGroup.progression_increment > 0
    ) {
      return configOrMuscleGroup.progression_increment
    }

    const { name, muscle_group, equipment } = configOrMuscleGroup

    if (name) {
      const lower = name.toLowerCase()
      if (
        lower.includes('lateral raise') ||
        lower.includes('rear delt') ||
        lower.includes('face pull') ||
        lower.includes('curl') ||
        lower.includes('tricep') ||
        lower.includes('extension') ||
        lower.includes('calf') ||
        lower.includes('wrist')
      ) {
        return SMALL_WEIGHT_INCREMENT
      }
    }

    if (equipment === 'Dumbbell' && muscle_group && ['Shoulders', 'Biceps', 'Triceps'].includes(muscle_group)) {
      return SMALL_WEIGHT_INCREMENT
    }

    if (muscle_group && SMALL_INCREMENT_GROUPS.has(muscle_group)) {
      return SMALL_WEIGHT_INCREMENT
    }

    return DEFAULT_WEIGHT_INCREMENT
  }

  if (SMALL_INCREMENT_GROUPS.has(configOrMuscleGroup)) {
    return SMALL_WEIGHT_INCREMENT
  }

  return DEFAULT_WEIGHT_INCREMENT
}

// ─── Data Fetching ────────────────────────────────────────────────────────────

interface DbWorkoutExerciseQueryRow {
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
  }> | null
}

function mapSets(rawSets: DbWorkoutExerciseQueryRow['sets']): {
  allSets: PreviousSetPerformance[]
  completedSets: PreviousSetPerformance[]
} {
  const allSets: PreviousSetPerformance[] = (rawSets || [])
    .slice()
    .sort((a, b) => a.set_number - b.set_number)
    .map((s) => ({
      set_number: s.set_number,
      weight: s.weight != null ? Number(s.weight) : null,
      reps: s.reps != null ? Number(s.reps) : null,
      set_type: s.set_type,
      completed: Boolean(s.completed),
    }))

  const completedSets = allSets.filter((s) => s.completed)
  return { allSets, completedSets }
}

/**
 * Fetches the most recent COMPLETED workout performance of a specific exercise
 * for the given user. Only considers completed workouts with completed sets.
 * Searches across all historical workouts regardless of workout/template name.
 */
export async function fetchPreviousPerformance(
  exerciseId: string,
  userId: string
): Promise<{ data: PreviousExercisePerformance | null; error: string | null }> {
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
        completed
      )
    `)
    .eq('exercise_id', exerciseId)
    .eq('workout.user_id', userId)
    .eq('workout.status', 'completed')

  if (error) {
    return { data: null, error: error.message }
  }

  const rows = (data as unknown as DbWorkoutExerciseQueryRow[]) || []
  if (rows.length === 0) {
    return { data: null, error: null }
  }

  // Sort chronologically descending by workout started_at (or created_at)
  const sorted = rows.slice().sort((a, b) => {
    const timeA = new Date(a.workout?.started_at || a.created_at).getTime()
    const timeB = new Date(b.workout?.started_at || b.created_at).getTime()
    return timeB - timeA
  })

  // Prefer the most recent completed performance that actually has completed sets
  let target = sorted.find((r) => (r.sets || []).some((s) => s.completed))
  if (!target) {
    target = sorted[0]
  }

  const workoutObj = target.workout
  if (!workoutObj) {
    return { data: null, error: null }
  }

  const { allSets, completedSets } = mapSets(target.sets)

  return {
    data: {
      workoutId: workoutObj.id,
      workoutName: workoutObj.name,
      workoutDate: workoutObj.started_at,
      sets: allSets,
      completedSets,
    },
    error: null,
  }
}

/**
 * Fetches previous performance for multiple exercises in one batch.
 * Returns a Map keyed by exact exercise_id.
 */
export async function fetchPreviousPerformanceBatch(
  exerciseIds: string[],
  userId: string
): Promise<{ data: Map<string, PreviousExercisePerformance>; error: string | null }> {
  const resultMap = new Map<string, PreviousExercisePerformance>()

  if (exerciseIds.length === 0) {
    return { data: resultMap, error: null }
  }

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
        completed
      )
    `)
    .in('exercise_id', exerciseIds)
    .eq('workout.user_id', userId)
    .eq('workout.status', 'completed')

  if (error) {
    return { data: resultMap, error: error.message }
  }

  const rows = (data as unknown as DbWorkoutExerciseQueryRow[]) || []
  if (rows.length === 0) {
    return { data: resultMap, error: null }
  }

  // Sort chronologically descending
  const sorted = rows.slice().sort((a, b) => {
    const timeA = new Date(a.workout?.started_at || a.created_at).getTime()
    const timeB = new Date(b.workout?.started_at || b.created_at).getTime()
    return timeB - timeA
  })

  // Group by exercise_id and pick the most recent with completed sets
  for (const row of sorted) {
    const exId = row.exercise_id
    if (resultMap.has(exId)) {
      // If the already stored instance had 0 completed sets but this older one has completed sets, we can upgrade
      const existing = resultMap.get(exId)!
      if (existing.completedSets.length === 0 && (row.sets || []).some((s) => s.completed) && row.workout) {
        const { allSets, completedSets } = mapSets(row.sets)
        resultMap.set(exId, {
          workoutId: row.workout.id,
          workoutName: row.workout.name,
          workoutDate: row.workout.started_at,
          sets: allSets,
          completedSets,
        })
      }
      continue
    }

    if (!row.workout) continue

    const { allSets, completedSets } = mapSets(row.sets)
    resultMap.set(exId, {
      workoutId: row.workout.id,
      workoutName: row.workout.name,
      workoutDate: row.workout.started_at,
      sets: allSets,
      completedSets,
    })
  }

  return { data: resultMap, error: null }
}

// ─── Set-Independent Double Progression Algorithm ─────────────────────────────

/**
 * Rounds a weight to the nearest increment safely (prevents NaN / division by zero).
 */
export function roundToNearest(value: number, increment: number): number {
  if (!Number.isFinite(value)) return 0
  if (!Number.isFinite(increment) || increment <= 0) return Math.round(value * 2) / 2
  return Math.round(value / increment) * increment
}

/**
 * Generates an independent progressive overload suggestion for a single set.
 *
 * Double progression logic for target range [repMin, repMax]:
 * - Previous reps >= repMax:
 *     weight = prevWeight + increment, reps = repMin, basis = 'increase'
 *     (e.g., 30×12 → 35×8)
 * - repMin <= Previous reps < repMax:
 *     weight = prevWeight, reps = prevReps + 1, basis = 'maintain'
 *     (e.g., 30×8 → 30×9, 30×9 → 30×10, 30×10 → 30×11, 30×11 → 30×12)
 * - Previous reps < repMin:
 *     weight = prevWeight, reps = prevReps, basis = 'recovery'
 *     (e.g., 30×6 → 30×6)
 * - First-time set (no previous completed set):
 *     If exercise has previous history, adopts last completed set weight at repMin.
 *     If exercise was never completed, returns null weight & null reps ('first_time').
 */
export function generateSetSuggestion(
  setNumber: number,
  previousSet: PreviousSetPerformance | null | undefined,
  fallbackSet: PreviousSetPerformance | null | undefined,
  repMin: number,
  repMax: number,
  increment: number
): SetSuggestion {
  // Normalize rep range safely
  const safeMin = Math.max(1, repMin || DEFAULT_REP_MIN)
  const safeMax = Math.max(safeMin, repMax || DEFAULT_REP_MAX)
  const safeIncrement = increment > 0 ? increment : DEFAULT_WEIGHT_INCREMENT

  // Case 1: Direct previous performance exists for this set
  if (previousSet && previousSet.completed) {
    const prevWeight = previousSet.weight
    const prevReps = previousSet.reps

    // Null safety: incomplete numerical data in previous set
    if (prevWeight == null || prevReps == null || prevReps <= 0) {
      return {
        set_number: setNumber,
        suggestedWeight: prevWeight ?? null,
        suggestedReps: safeMin,
        basis: 'maintain',
      }
    }

    // Double progression step 2: User reached or exceeded the top of the rep range
    if (prevReps >= safeMax) {
      const newWeight = roundToNearest(prevWeight + safeIncrement, safeIncrement)
      return {
        set_number: setNumber,
        suggestedWeight: newWeight,
        suggestedReps: safeMin,
        basis: 'increase',
      }
    }

    // Double progression step 1: User is within the rep range -> add 1 rep at same weight
    if (prevReps >= safeMin) {
      return {
        set_number: setNumber,
        suggestedWeight: prevWeight,
        suggestedReps: prevReps + 1,
        basis: 'maintain',
      }
    }

    // User was below rep range -> consolidate at same weight and reps
    return {
      set_number: setNumber,
      suggestedWeight: prevWeight,
      suggestedReps: prevReps,
      basis: 'recovery',
    }
  }

  // Case 2: No exact match for this set number, but exercise was previously performed (e.g. set 4 added)
  if (fallbackSet && fallbackSet.completed && fallbackSet.weight != null) {
    return {
      set_number: setNumber,
      suggestedWeight: fallbackSet.weight,
      suggestedReps: safeMin,
      basis: 'maintain',
    }
  }

  // Case 3: First-time exercise — no previous completed performance
  return {
    set_number: setNumber,
    suggestedWeight: null,
    suggestedReps: null,
    basis: 'first_time',
  }
}

/**
 * Generates progressive overload suggestions for all sets in a workout exercise.
 * Each set is evaluated INDEPENDENTLY.
 */
export function generateProgressionSuggestions(
  previous: PreviousExercisePerformance | null,
  currentSetCount: number,
  repMin?: number,
  repMax?: number,
  exerciseOrMuscleGroup?: ExerciseIncrementConfig | string | null
): SetSuggestion[] {
  const safeMin = Math.max(1, repMin ?? DEFAULT_REP_MIN)
  const safeMax = Math.max(safeMin, repMax ?? DEFAULT_REP_MAX)
  const increment = getWeightIncrement(exerciseOrMuscleGroup)
  const count = Math.max(1, currentSetCount)

  const suggestions: SetSuggestion[] = []

  // If exercise was never completed before
  if (!previous || previous.completedSets.length === 0) {
    for (let i = 1; i <= count; i++) {
      suggestions.push({
        set_number: i,
        suggestedWeight: null,
        suggestedReps: null,
        basis: 'first_time',
      })
    }
    return suggestions
  }

  // Prefer normal completed sets for matching
  const normalCompletedSets = previous.completedSets.filter((s) => s.set_type === 'normal')
  const availableSets = normalCompletedSets.length > 0 ? normalCompletedSets : previous.completedSets
  const fallbackSet = availableSets[availableSets.length - 1] ?? null

  for (let i = 1; i <= count; i++) {
    // Find matching previous set for this exact set number
    const prevSet = availableSets.find((s) => s.set_number === i)
    const suggestion = generateSetSuggestion(
      i,
      prevSet,
      fallbackSet,
      safeMin,
      safeMax,
      increment
    )
    suggestions.push(suggestion)
  }

  return suggestions
}
