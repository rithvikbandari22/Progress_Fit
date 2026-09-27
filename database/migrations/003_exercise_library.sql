-- ============================================================================
-- ProgressFit Exercise Library Migration
-- File: 003_exercise_library.sql
-- Description: Seeds the standard exercise library with 58 practical starter
--              exercises across major muscle groups and equipment variants.
--              Also ensures table-level privileges are granted to authenticated users.
--
-- Safety & Idempotency:
--   • Standard exercises have is_custom = false and created_by = NULL.
--   • Safely rerunnable: Uses WHERE NOT EXISTS (matching name and is_custom = false)
--     so re-executing this script will NOT create duplicate exercises.
--   • Respects existing RLS policies on the exercises table.
-- ============================================================================

-- 1. Ensure table permissions for authenticated users (enforced by RLS)
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.exercises TO authenticated;
GRANT SELECT ON TABLE public.exercises TO anon;

-- 2. Seed standard starter exercises
INSERT INTO public.exercises (name, muscle_group, equipment, is_custom, created_by)
SELECT v.name, v.muscle_group, v.equipment, false, NULL
FROM (VALUES
  -- --------------------------------------------------------------------------
  -- CHEST
  -- --------------------------------------------------------------------------
  ('Barbell Bench Press', 'Chest', 'Barbell'),
  ('Dumbbell Bench Press', 'Chest', 'Dumbbell'),
  ('Incline Barbell Bench Press', 'Chest', 'Barbell'),
  ('Incline Dumbbell Press', 'Chest', 'Dumbbell'),
  ('Decline Barbell Bench Press', 'Chest', 'Barbell'),
  ('Smith Machine Bench Press', 'Chest', 'Smith Machine'),
  ('Smith Machine Incline Press', 'Chest', 'Smith Machine'),
  ('Cable Chest Flye', 'Chest', 'Cable'),
  ('Pec Deck Flye', 'Chest', 'Machine'),
  ('Chest Press Machine', 'Chest', 'Machine'),
  ('Push-up', 'Chest', 'Bodyweight'),
  ('Chest Dips', 'Chest', 'Bodyweight'),

  -- --------------------------------------------------------------------------
  -- BACK
  -- --------------------------------------------------------------------------
  ('Barbell Deadlift', 'Back', 'Barbell'),
  ('Barbell Bent Over Row', 'Back', 'Barbell'),
  ('Dumbbell Single Arm Row', 'Back', 'Dumbbell'),
  ('Lat Pulldown', 'Back', 'Cable'),
  ('Seated Cable Row', 'Back', 'Cable'),
  ('T-Bar Row', 'Back', 'Machine'),
  ('Pull-up', 'Back', 'Bodyweight'),
  ('Chin-up', 'Back', 'Bodyweight'),
  ('Face Pull', 'Back', 'Cable'),
  ('Back Extension', 'Back', 'Bodyweight'),

  -- --------------------------------------------------------------------------
  -- SHOULDERS
  -- --------------------------------------------------------------------------
  ('Barbell Overhead Press', 'Shoulders', 'Barbell'),
  ('Dumbbell Shoulder Press', 'Shoulders', 'Dumbbell'),
  ('Smith Machine Shoulder Press', 'Shoulders', 'Smith Machine'),
  ('Dumbbell Lateral Raise', 'Shoulders', 'Dumbbell'),
  ('Cable Lateral Raise', 'Shoulders', 'Cable'),
  ('Dumbbell Front Raise', 'Shoulders', 'Dumbbell'),
  ('Reverse Pec Deck', 'Shoulders', 'Machine'),
  ('Arnold Press', 'Shoulders', 'Dumbbell'),

  -- --------------------------------------------------------------------------
  -- BICEPS
  -- --------------------------------------------------------------------------
  ('Barbell Bicep Curl', 'Biceps', 'Barbell'),
  ('Dumbbell Bicep Curl', 'Biceps', 'Dumbbell'),
  ('Incline Dumbbell Curl', 'Biceps', 'Dumbbell'),
  ('Hammer Curl', 'Biceps', 'Dumbbell'),
  ('Cable Bicep Curl', 'Biceps', 'Cable'),
  ('Preacher Curl Machine', 'Biceps', 'Machine'),

  -- --------------------------------------------------------------------------
  -- TRICEPS
  -- --------------------------------------------------------------------------
  ('Cable Triceps Pushdown', 'Triceps', 'Cable'),
  ('Skull Crusher', 'Triceps', 'Barbell'),
  ('Overhead Dumbbell Tricep Extension', 'Triceps', 'Dumbbell'),
  ('Overhead Cable Tricep Extension', 'Triceps', 'Cable'),
  ('Close Grip Barbell Bench Press', 'Triceps', 'Barbell'),
  ('Tricep Dips', 'Triceps', 'Bodyweight'),

  -- --------------------------------------------------------------------------
  -- LEGS
  -- --------------------------------------------------------------------------
  ('Barbell Back Squat', 'Legs', 'Barbell'),
  ('Barbell Front Squat', 'Legs', 'Barbell'),
  ('Leg Press', 'Legs', 'Machine'),
  ('Romanian Deadlift', 'Legs', 'Barbell'),
  ('Dumbbell Romanian Deadlift', 'Legs', 'Dumbbell'),
  ('Leg Extension', 'Legs', 'Machine'),
  ('Leg Curl', 'Legs', 'Machine'),
  ('Bulgarian Split Squat', 'Legs', 'Dumbbell'),
  ('Standing Calf Raise', 'Legs', 'Machine'),
  ('Seated Calf Raise', 'Legs', 'Machine'),
  ('Walking Lunge', 'Legs', 'Dumbbell'),

  -- --------------------------------------------------------------------------
  -- CORE
  -- --------------------------------------------------------------------------
  ('Hanging Leg Raise', 'Core', 'Bodyweight'),
  ('Cable Crunch', 'Core', 'Cable'),
  ('Plank', 'Core', 'Bodyweight'),
  ('Ab Wheel Rollout', 'Core', 'Bodyweight'),
  ('Russian Twist', 'Core', 'Bodyweight')
) AS v(name, muscle_group, equipment)
WHERE NOT EXISTS (
  SELECT 1 FROM public.exercises ex
  WHERE ex.name = v.name
    AND ex.is_custom = false
);

-- ============================================================================
-- END OF MIGRATION
-- ============================================================================
