/**
 * Common muscle groups and equipment types used for filtering and exercise creation.
 */

export const MUSCLE_GROUPS = [
  'Chest',
  'Back',
  'Shoulders',
  'Biceps',
  'Triceps',
  'Legs',
  'Core',
] as const

export const EQUIPMENT_TYPES = [
  'Barbell',
  'Dumbbell',
  'Cable',
  'Machine',
  'Bodyweight',
  'Smith Machine',
  'Other',
] as const

export type MuscleGroup = (typeof MUSCLE_GROUPS)[number]
export type EquipmentType = (typeof EQUIPMENT_TYPES)[number]
