-- ============================================================================
-- ProgressFit Workout Templates Migration
-- File: 004_workout_templates.sql
-- Description: Creates the workout_templates and template_exercises tables,
--              sets up constraints, indexes, Row Level Security (RLS) policies,
--              and grants table-level privileges to authenticated users.
--
-- Safety & Idempotency:
--   • Tables use CREATE TABLE IF NOT EXISTS.
--   • Indexes use CREATE INDEX IF NOT EXISTS.
--   • Constraints are safely verified/added to handle re-execution.
--   • Policies use DROP POLICY IF EXISTS before CREATE POLICY.
-- ============================================================================

-- ============================================================================
-- 1. workout_templates table
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.workout_templates (
  id          UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID        NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  name        TEXT        NOT NULL,
  description TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================================
-- 2. template_exercises table
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.template_exercises (
  id             UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  template_id    UUID        NOT NULL REFERENCES public.workout_templates(id) ON DELETE CASCADE,
  exercise_id    UUID        NOT NULL REFERENCES public.exercises(id) ON DELETE RESTRICT,
  exercise_order INTEGER     NOT NULL,
  target_sets    INTEGER     NOT NULL DEFAULT 3,
  rep_min        INTEGER     NOT NULL DEFAULT 8,
  rep_max        INTEGER     NOT NULL DEFAULT 12,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),

  CONSTRAINT template_exercises_target_sets_positive CHECK (target_sets > 0),
  CONSTRAINT template_exercises_rep_min_positive     CHECK (rep_min > 0),
  CONSTRAINT template_exercises_rep_max_gte_min      CHECK (rep_max >= rep_min),
  CONSTRAINT template_exercises_order_non_negative   CHECK (exercise_order >= 0),
  CONSTRAINT template_exercises_template_exercise_unique UNIQUE (template_id, exercise_id)
);

-- Ensure column defaults & constraints if table previously existed without them
ALTER TABLE public.template_exercises
  ALTER COLUMN target_sets SET DEFAULT 3,
  ALTER COLUMN rep_min SET DEFAULT 8,
  ALTER COLUMN rep_max SET DEFAULT 12;

DO $$
BEGIN
  -- Drop older order_positive constraint if present to allow exercise_order >= 0
  IF EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'template_exercises_order_positive'
  ) THEN
    ALTER TABLE public.template_exercises DROP CONSTRAINT template_exercises_order_positive;
  END IF;

  -- Ensure exercise_order >= 0 constraint exists
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'template_exercises_order_non_negative'
  ) THEN
    ALTER TABLE public.template_exercises
      ADD CONSTRAINT template_exercises_order_non_negative CHECK (exercise_order >= 0);
  END IF;

  -- Ensure unique constraint on (template_id, exercise_id) exists
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'template_exercises_template_exercise_unique'
  ) THEN
    ALTER TABLE public.template_exercises
      ADD CONSTRAINT template_exercises_template_exercise_unique UNIQUE (template_id, exercise_id);
  END IF;
END $$;

-- ============================================================================
-- 3. Indexes
-- ============================================================================
CREATE INDEX IF NOT EXISTS idx_workout_templates_user_id
  ON public.workout_templates (user_id);

CREATE INDEX IF NOT EXISTS idx_template_exercises_template_id
  ON public.template_exercises (template_id);

CREATE INDEX IF NOT EXISTS idx_template_exercises_exercise_id
  ON public.template_exercises (exercise_id);

-- ============================================================================
-- 4. Enable Row Level Security (RLS)
-- ============================================================================
ALTER TABLE public.workout_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.template_exercises ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- 5. RLS Policies for workout_templates
-- ============================================================================
DROP POLICY IF EXISTS workout_templates_select_own ON public.workout_templates;
CREATE POLICY workout_templates_select_own ON public.workout_templates
  FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS workout_templates_insert_own ON public.workout_templates;
CREATE POLICY workout_templates_insert_own ON public.workout_templates
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS workout_templates_update_own ON public.workout_templates;
CREATE POLICY workout_templates_update_own ON public.workout_templates
  FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS workout_templates_delete_own ON public.workout_templates;
CREATE POLICY workout_templates_delete_own ON public.workout_templates
  FOR DELETE
  USING (auth.uid() = user_id);

-- ============================================================================
-- 6. RLS Policies for template_exercises
-- ============================================================================
DROP POLICY IF EXISTS template_exercises_select_own ON public.template_exercises;
CREATE POLICY template_exercises_select_own ON public.template_exercises
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.workout_templates wt
      WHERE wt.id = template_exercises.template_id
        AND wt.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS template_exercises_insert_own ON public.template_exercises;
CREATE POLICY template_exercises_insert_own ON public.template_exercises
  FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.workout_templates wt
      WHERE wt.id = template_exercises.template_id
        AND wt.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS template_exercises_update_own ON public.template_exercises;
CREATE POLICY template_exercises_update_own ON public.template_exercises
  FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.workout_templates wt
      WHERE wt.id = template_exercises.template_id
        AND wt.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.workout_templates wt
      WHERE wt.id = template_exercises.template_id
        AND wt.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS template_exercises_delete_own ON public.template_exercises;
CREATE POLICY template_exercises_delete_own ON public.template_exercises
  FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM public.workout_templates wt
      WHERE wt.id = template_exercises.template_id
        AND wt.user_id = auth.uid()
    )
  );

-- ============================================================================
-- 7. Grant Table Privileges
-- ============================================================================
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.workout_templates TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.template_exercises TO authenticated;

-- ============================================================================
-- END OF MIGRATION
-- ============================================================================
