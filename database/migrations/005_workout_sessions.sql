-- ============================================================================
-- ProgressFit Workout Sessions Migration
-- File: 005_workout_sessions.sql
-- Description: Creates the workouts, workout_exercises, and sets tables,
--              sets up constraints, indexes, Row Level Security (RLS) policies,
--              and grants table-level privileges to authenticated users.
--
-- Safety & Idempotency:
--   • Tables use CREATE TABLE IF NOT EXISTS.
--   • Column types, nullability, and defaults are safely aligned via ALTER TABLE.
--   • Indexes use CREATE INDEX IF NOT EXISTS.
--   • Constraints are safely verified/added/replaced to handle re-execution.
--   • Policies use DROP POLICY IF EXISTS before CREATE POLICY.
--   • Grants are idempotent.
-- ============================================================================

-- ============================================================================
-- 1. workouts table
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.workouts (
  id           UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      UUID        NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  template_id  UUID        REFERENCES public.workout_templates(id) ON DELETE SET NULL,
  name         TEXT        NOT NULL,
  started_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  completed_at TIMESTAMPTZ,
  duration     INTEGER,
  status       TEXT        NOT NULL DEFAULT 'in_progress',
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),

  CONSTRAINT workouts_duration_non_negative CHECK (duration IS NULL OR duration >= 0),
  CONSTRAINT workouts_status_valid CHECK (
    status IN ('in_progress', 'completed', 'abandoned')
  )
);

-- Ensure column defaults & constraints if table was previously created
ALTER TABLE public.workouts
  ALTER COLUMN status SET DEFAULT 'in_progress',
  ALTER COLUMN started_at SET DEFAULT now(),
  ALTER COLUMN created_at SET DEFAULT now();

DO $$
BEGIN
  -- Re-apply status constraint to ensure in_progress, completed, abandoned
  IF EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'workouts_status_valid'
  ) THEN
    ALTER TABLE public.workouts DROP CONSTRAINT workouts_status_valid;
  END IF;

  ALTER TABLE public.workouts
    ADD CONSTRAINT workouts_status_valid CHECK (
      status IN ('in_progress', 'completed', 'abandoned')
    );
END $$;

-- ============================================================================
-- 2. workout_exercises table
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.workout_exercises (
  id             UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  workout_id     UUID        NOT NULL REFERENCES public.workouts(id) ON DELETE CASCADE,
  exercise_id    UUID        NOT NULL REFERENCES public.exercises(id) ON DELETE RESTRICT,
  exercise_order INTEGER     NOT NULL,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),

  CONSTRAINT workout_exercises_order_non_negative CHECK (exercise_order >= 0),
  CONSTRAINT workout_exercises_workout_exercise_unique UNIQUE (workout_id, exercise_id)
);

DO $$
BEGIN
  -- Drop older order_positive constraint if present to allow exercise_order >= 0
  IF EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'workout_exercises_order_positive'
  ) THEN
    ALTER TABLE public.workout_exercises DROP CONSTRAINT workout_exercises_order_positive;
  END IF;

  -- Ensure exercise_order >= 0 constraint exists
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'workout_exercises_order_non_negative'
  ) THEN
    ALTER TABLE public.workout_exercises
      ADD CONSTRAINT workout_exercises_order_non_negative CHECK (exercise_order >= 0);
  END IF;

  -- Ensure unique constraint on (workout_id, exercise_id) exists
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'workout_exercises_workout_exercise_unique'
  ) THEN
    ALTER TABLE public.workout_exercises
      ADD CONSTRAINT workout_exercises_workout_exercise_unique UNIQUE (workout_id, exercise_id);
  END IF;
END $$;

-- ============================================================================
-- 3. sets table
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.sets (
  id                  UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  workout_exercise_id UUID        NOT NULL REFERENCES public.workout_exercises(id) ON DELETE CASCADE,
  set_number          INTEGER     NOT NULL,
  weight              NUMERIC,
  reps                INTEGER,
  set_type            TEXT        NOT NULL DEFAULT 'normal',
  completed           BOOLEAN     NOT NULL DEFAULT false,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),

  CONSTRAINT sets_set_number_positive CHECK (set_number > 0),
  CONSTRAINT sets_weight_non_negative CHECK (weight IS NULL OR weight >= 0),
  CONSTRAINT sets_reps_positive       CHECK (reps IS NULL OR reps > 0),
  CONSTRAINT sets_type_valid CHECK (
    set_type IN ('normal', 'warmup', 'drop', 'failure')
  )
);

-- Ensure nullable weight and reps, and default set_type
ALTER TABLE public.sets
  ALTER COLUMN weight DROP NOT NULL,
  ALTER COLUMN reps DROP NOT NULL,
  ALTER COLUMN set_type SET DEFAULT 'normal',
  ALTER COLUMN completed SET DEFAULT false;

DO $$
BEGIN
  -- Drop old sets_type_valid constraint if present (e.g. from 001 which used 'drop_set')
  IF EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'sets_type_valid'
  ) THEN
    ALTER TABLE public.sets DROP CONSTRAINT sets_type_valid;
  END IF;

  ALTER TABLE public.sets
    ADD CONSTRAINT sets_type_valid CHECK (
      set_type IN ('normal', 'warmup', 'drop', 'failure')
    );

  -- Drop old reps constraint if it required >= 0 instead of > 0 when provided
  IF EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'sets_reps_non_negative'
  ) THEN
    ALTER TABLE public.sets DROP CONSTRAINT sets_reps_non_negative;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'sets_reps_positive'
  ) THEN
    ALTER TABLE public.sets
      ADD CONSTRAINT sets_reps_positive CHECK (reps IS NULL OR reps > 0);
  END IF;

  -- Ensure sets_weight_non_negative allows NULL
  IF EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'sets_weight_non_negative'
  ) THEN
    ALTER TABLE public.sets DROP CONSTRAINT sets_weight_non_negative;
  END IF;

  ALTER TABLE public.sets
    ADD CONSTRAINT sets_weight_non_negative CHECK (weight IS NULL OR weight >= 0);

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'sets_set_number_positive'
  ) THEN
    ALTER TABLE public.sets
      ADD CONSTRAINT sets_set_number_positive CHECK (set_number > 0);
  END IF;
END $$;

-- ============================================================================
-- 4. Indexes
-- ============================================================================
CREATE INDEX IF NOT EXISTS idx_workouts_user_id
  ON public.workouts (user_id);

CREATE INDEX IF NOT EXISTS idx_workouts_template_id
  ON public.workouts (template_id);

CREATE INDEX IF NOT EXISTS idx_workouts_status
  ON public.workouts (status);

CREATE INDEX IF NOT EXISTS idx_workout_exercises_workout_id
  ON public.workout_exercises (workout_id);

CREATE INDEX IF NOT EXISTS idx_workout_exercises_exercise_id
  ON public.workout_exercises (exercise_id);

CREATE INDEX IF NOT EXISTS idx_sets_workout_exercise_id
  ON public.sets (workout_exercise_id);

-- ============================================================================
-- 5. Enable Row Level Security (RLS)
-- ============================================================================
ALTER TABLE public.workouts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workout_exercises ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sets ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- 6. RLS Policies for workouts
-- ============================================================================
DROP POLICY IF EXISTS workouts_select_own ON public.workouts;
CREATE POLICY workouts_select_own ON public.workouts
  FOR SELECT
  USING (user_id = auth.uid());

DROP POLICY IF EXISTS workouts_insert_own ON public.workouts;
CREATE POLICY workouts_insert_own ON public.workouts
  FOR INSERT
  WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS workouts_update_own ON public.workouts;
CREATE POLICY workouts_update_own ON public.workouts
  FOR UPDATE
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS workouts_delete_own ON public.workouts;
CREATE POLICY workouts_delete_own ON public.workouts
  FOR DELETE
  USING (user_id = auth.uid());

-- ============================================================================
-- 7. RLS Policies for workout_exercises
-- ============================================================================
DROP POLICY IF EXISTS workout_exercises_select_own ON public.workout_exercises;
CREATE POLICY workout_exercises_select_own ON public.workout_exercises
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.workouts w
      WHERE w.id = workout_exercises.workout_id
        AND w.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS workout_exercises_insert_own ON public.workout_exercises;
CREATE POLICY workout_exercises_insert_own ON public.workout_exercises
  FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.workouts w
      WHERE w.id = workout_exercises.workout_id
        AND w.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS workout_exercises_update_own ON public.workout_exercises;
CREATE POLICY workout_exercises_update_own ON public.workout_exercises
  FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.workouts w
      WHERE w.id = workout_exercises.workout_id
        AND w.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.workouts w
      WHERE w.id = workout_exercises.workout_id
        AND w.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS workout_exercises_delete_own ON public.workout_exercises;
CREATE POLICY workout_exercises_delete_own ON public.workout_exercises
  FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM public.workouts w
      WHERE w.id = workout_exercises.workout_id
        AND w.user_id = auth.uid()
    )
  );

-- ============================================================================
-- 8. RLS Policies for sets
-- ============================================================================
DROP POLICY IF EXISTS sets_select_own ON public.sets;
CREATE POLICY sets_select_own ON public.sets
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.workout_exercises we
      JOIN public.workouts w ON w.id = we.workout_id
      WHERE we.id = sets.workout_exercise_id
        AND w.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS sets_insert_own ON public.sets;
CREATE POLICY sets_insert_own ON public.sets
  FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.workout_exercises we
      JOIN public.workouts w ON w.id = we.workout_id
      WHERE we.id = sets.workout_exercise_id
        AND w.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS sets_update_own ON public.sets;
CREATE POLICY sets_update_own ON public.sets
  FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.workout_exercises we
      JOIN public.workouts w ON w.id = we.workout_id
      WHERE we.id = sets.workout_exercise_id
        AND w.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.workout_exercises we
      JOIN public.workouts w ON w.id = we.workout_id
      WHERE we.id = sets.workout_exercise_id
        AND w.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS sets_delete_own ON public.sets;
CREATE POLICY sets_delete_own ON public.sets
  FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM public.workout_exercises we
      JOIN public.workouts w ON w.id = we.workout_id
      WHERE we.id = sets.workout_exercise_id
        AND w.user_id = auth.uid()
    )
  );

-- ============================================================================
-- 9. Grant Table Privileges
-- ============================================================================
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.workouts TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.workout_exercises TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.sets TO authenticated;

-- ============================================================================
-- END OF MIGRATION
-- ============================================================================
