-- ============================================================================
-- ProgressFit Core Schema Migration
-- File: 001_core_schema.sql
-- Description: Creates the 7 foundational tables for ProgressFit.
-- Safe to run on a fresh Supabase project. Fully idempotent:
--   • Tables use CREATE TABLE IF NOT EXISTS.
--   • Policies use DROP POLICY IF EXISTS before CREATE POLICY.
--   • Indexes use CREATE INDEX IF NOT EXISTS.
-- ============================================================================

-- Enable the pgcrypto extension for gen_random_uuid() (usually already enabled
-- on Supabase, but included for safety on fresh projects).
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ============================================================================
-- 1. users  (public profile table — linked to Supabase Auth)
-- ============================================================================
-- This table stores public profile data only.
-- Authentication credentials (passwords, tokens) are NEVER stored here.
-- Supabase Auth manages authentication via auth.users.
--
-- public.users.id IS the authenticated user's auth.users.id.
-- The foreign key to auth.users(id) enforces this 1:1 relationship.
-- A row is created here during signup (e.g. via a database trigger or
-- application code) using the UUID provided by Supabase Auth — there is
-- intentionally no DEFAULT gen_random_uuid() on this column.
-- ============================================================================
CREATE TABLE IF NOT EXISTS users (
  id         UUID        PRIMARY KEY REFERENCES auth.users (id) ON DELETE CASCADE,
  name       TEXT        NOT NULL,
  email      TEXT        NOT NULL,
  created_at TIMESTAMPTZ NOT NULL    DEFAULT now(),

  CONSTRAINT users_email_unique UNIQUE (email)
);

ALTER TABLE users ENABLE ROW LEVEL SECURITY;

-- Policy: users can read only their own row.
DROP POLICY IF EXISTS users_select_own ON users;
CREATE POLICY users_select_own ON users
  FOR SELECT
  USING (auth.uid() = id);

-- Policy: users can update only their own row.
DROP POLICY IF EXISTS users_update_own ON users;
CREATE POLICY users_update_own ON users
  FOR UPDATE
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- Policy: users can insert their own row (during onboarding/signup trigger).
DROP POLICY IF EXISTS users_insert_own ON users;
CREATE POLICY users_insert_own ON users
  FOR INSERT
  WITH CHECK (auth.uid() = id);

-- Policy: users can delete their own row.
DROP POLICY IF EXISTS users_delete_own ON users;
CREATE POLICY users_delete_own ON users
  FOR DELETE
  USING (auth.uid() = id);


-- ============================================================================
-- 2. exercises
-- ============================================================================
-- Standard exercises: created_by IS NULL.
-- Custom exercises:   created_by references the owning user.
-- ============================================================================
CREATE TABLE IF NOT EXISTS exercises (
  id           UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  name         TEXT        NOT NULL,
  muscle_group TEXT        NOT NULL,
  equipment    TEXT,
  is_custom    BOOLEAN     NOT NULL    DEFAULT false,
  created_by   UUID                    REFERENCES users (id) ON DELETE SET NULL,
  created_at   TIMESTAMPTZ NOT NULL    DEFAULT now()
);

ALTER TABLE exercises ENABLE ROW LEVEL SECURITY;

-- Policy: users can read standard exercises (created_by IS NULL)
-- AND their own custom exercises.
DROP POLICY IF EXISTS exercises_select ON exercises;
CREATE POLICY exercises_select ON exercises
  FOR SELECT
  USING (
    created_by IS NULL
    OR created_by = auth.uid()
  );

-- Policy: users can insert only custom exercises owned by themselves.
DROP POLICY IF EXISTS exercises_insert_own ON exercises;
CREATE POLICY exercises_insert_own ON exercises
  FOR INSERT
  WITH CHECK (
    is_custom = true
    AND created_by = auth.uid()
  );

-- Policy: users can update only their own custom exercises.
DROP POLICY IF EXISTS exercises_update_own ON exercises;
CREATE POLICY exercises_update_own ON exercises
  FOR UPDATE
  USING (
    is_custom = true
    AND created_by = auth.uid()
  )
  WITH CHECK (
    is_custom = true
    AND created_by = auth.uid()
  );

-- Policy: users can delete only their own custom exercises.
DROP POLICY IF EXISTS exercises_delete_own ON exercises;
CREATE POLICY exercises_delete_own ON exercises
  FOR DELETE
  USING (
    is_custom = true
    AND created_by = auth.uid()
  );


-- ============================================================================
-- 3. workout_templates
-- ============================================================================
-- A reusable workout plan (not an actual workout session).
-- ============================================================================
CREATE TABLE IF NOT EXISTS workout_templates (
  id          UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID        NOT NULL    REFERENCES users (id) ON DELETE CASCADE,
  name        TEXT        NOT NULL,
  description TEXT,
  created_at  TIMESTAMPTZ NOT NULL    DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL    DEFAULT now()
);

ALTER TABLE workout_templates ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS workout_templates_select_own ON workout_templates;
CREATE POLICY workout_templates_select_own ON workout_templates
  FOR SELECT
  USING (user_id = auth.uid());

DROP POLICY IF EXISTS workout_templates_insert_own ON workout_templates;
CREATE POLICY workout_templates_insert_own ON workout_templates
  FOR INSERT
  WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS workout_templates_update_own ON workout_templates;
CREATE POLICY workout_templates_update_own ON workout_templates
  FOR UPDATE
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS workout_templates_delete_own ON workout_templates;
CREATE POLICY workout_templates_delete_own ON workout_templates
  FOR DELETE
  USING (user_id = auth.uid());


-- ============================================================================
-- 4. template_exercises
-- ============================================================================
-- Planned/default configuration within a template.
-- Weight is NOT stored here (only target sets and rep ranges).
-- ============================================================================
CREATE TABLE IF NOT EXISTS template_exercises (
  id             UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  template_id    UUID        NOT NULL    REFERENCES workout_templates (id) ON DELETE CASCADE,
  exercise_id    UUID        NOT NULL    REFERENCES exercises (id) ON DELETE RESTRICT,
  exercise_order INTEGER     NOT NULL,
  target_sets    INTEGER     NOT NULL,
  rep_min        INTEGER     NOT NULL,
  rep_max        INTEGER     NOT NULL,
  created_at     TIMESTAMPTZ NOT NULL    DEFAULT now(),

  CONSTRAINT template_exercises_order_positive    CHECK (exercise_order > 0),
  CONSTRAINT template_exercises_target_sets_positive CHECK (target_sets > 0),
  CONSTRAINT template_exercises_rep_min_positive  CHECK (rep_min > 0),
  CONSTRAINT template_exercises_rep_max_gte_min   CHECK (rep_max >= rep_min)
);

ALTER TABLE template_exercises ENABLE ROW LEVEL SECURITY;

-- Policy: users can access template_exercises belonging to their own templates.
DROP POLICY IF EXISTS template_exercises_select_own ON template_exercises;
CREATE POLICY template_exercises_select_own ON template_exercises
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM workout_templates wt
      WHERE wt.id = template_exercises.template_id
        AND wt.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS template_exercises_insert_own ON template_exercises;
CREATE POLICY template_exercises_insert_own ON template_exercises
  FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM workout_templates wt
      WHERE wt.id = template_exercises.template_id
        AND wt.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS template_exercises_update_own ON template_exercises;
CREATE POLICY template_exercises_update_own ON template_exercises
  FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM workout_templates wt
      WHERE wt.id = template_exercises.template_id
        AND wt.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM workout_templates wt
      WHERE wt.id = template_exercises.template_id
        AND wt.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS template_exercises_delete_own ON template_exercises;
CREATE POLICY template_exercises_delete_own ON template_exercises
  FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM workout_templates wt
      WHERE wt.id = template_exercises.template_id
        AND wt.user_id = auth.uid()
    )
  );


-- ============================================================================
-- 5. workouts
-- ============================================================================
-- An actual workout session. May be free-form (template_id = NULL).
-- Deleting a template must NOT delete historical workouts → ON DELETE SET NULL.
-- ============================================================================
CREATE TABLE IF NOT EXISTS workouts (
  id           UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      UUID        NOT NULL    REFERENCES users (id) ON DELETE CASCADE,
  template_id  UUID                    REFERENCES workout_templates (id) ON DELETE SET NULL,
  name         TEXT        NOT NULL,
  started_at   TIMESTAMPTZ NOT NULL    DEFAULT now(),
  completed_at TIMESTAMPTZ,
  duration     INTEGER,
  status       TEXT        NOT NULL,
  created_at   TIMESTAMPTZ NOT NULL    DEFAULT now(),

  CONSTRAINT workouts_duration_non_negative CHECK (duration >= 0),
  CONSTRAINT workouts_status_valid CHECK (
    status IN ('in_progress', 'completed', 'abandoned')
  )
);

ALTER TABLE workouts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS workouts_select_own ON workouts;
CREATE POLICY workouts_select_own ON workouts
  FOR SELECT
  USING (user_id = auth.uid());

DROP POLICY IF EXISTS workouts_insert_own ON workouts;
CREATE POLICY workouts_insert_own ON workouts
  FOR INSERT
  WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS workouts_update_own ON workouts;
CREATE POLICY workouts_update_own ON workouts
  FOR UPDATE
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS workouts_delete_own ON workouts;
CREATE POLICY workouts_delete_own ON workouts
  FOR DELETE
  USING (user_id = auth.uid());


-- ============================================================================
-- 6. workout_exercises
-- ============================================================================
-- Exercises actually performed in a workout session.
-- Independent of later template changes.
-- Deleting a workout cascades to its workout_exercises.
-- Cannot delete an exercise if referenced here → ON DELETE RESTRICT.
-- ============================================================================
CREATE TABLE IF NOT EXISTS workout_exercises (
  id             UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  workout_id     UUID        NOT NULL    REFERENCES workouts (id) ON DELETE CASCADE,
  exercise_id    UUID        NOT NULL    REFERENCES exercises (id) ON DELETE RESTRICT,
  exercise_order INTEGER     NOT NULL,
  created_at     TIMESTAMPTZ NOT NULL    DEFAULT now(),

  CONSTRAINT workout_exercises_order_positive CHECK (exercise_order > 0)
);

ALTER TABLE workout_exercises ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS workout_exercises_select_own ON workout_exercises;
CREATE POLICY workout_exercises_select_own ON workout_exercises
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM workouts w
      WHERE w.id = workout_exercises.workout_id
        AND w.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS workout_exercises_insert_own ON workout_exercises;
CREATE POLICY workout_exercises_insert_own ON workout_exercises
  FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM workouts w
      WHERE w.id = workout_exercises.workout_id
        AND w.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS workout_exercises_update_own ON workout_exercises;
CREATE POLICY workout_exercises_update_own ON workout_exercises
  FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM workouts w
      WHERE w.id = workout_exercises.workout_id
        AND w.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM workouts w
      WHERE w.id = workout_exercises.workout_id
        AND w.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS workout_exercises_delete_own ON workout_exercises;
CREATE POLICY workout_exercises_delete_own ON workout_exercises
  FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM workouts w
      WHERE w.id = workout_exercises.workout_id
        AND w.user_id = auth.uid()
    )
  );


-- ============================================================================
-- 7. sets
-- ============================================================================
-- Individual sets within a workout exercise.
-- Deleting a workout_exercise cascades to its sets.
-- ============================================================================
CREATE TABLE IF NOT EXISTS sets (
  id                  UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  workout_exercise_id UUID        NOT NULL    REFERENCES workout_exercises (id) ON DELETE CASCADE,
  set_number          INTEGER     NOT NULL,
  weight              NUMERIC     NOT NULL    DEFAULT 0,
  reps                INTEGER     NOT NULL,
  set_type            TEXT        NOT NULL    DEFAULT 'normal',
  completed           BOOLEAN     NOT NULL    DEFAULT false,
  created_at          TIMESTAMPTZ NOT NULL    DEFAULT now(),

  CONSTRAINT sets_set_number_positive CHECK (set_number > 0),
  CONSTRAINT sets_weight_non_negative CHECK (weight >= 0),
  CONSTRAINT sets_reps_non_negative   CHECK (reps >= 0),
  CONSTRAINT sets_type_valid CHECK (
    set_type IN ('normal', 'warmup', 'drop_set')
  )
);

ALTER TABLE sets ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS sets_select_own ON sets;
CREATE POLICY sets_select_own ON sets
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM workout_exercises we
      JOIN workouts w ON w.id = we.workout_id
      WHERE we.id = sets.workout_exercise_id
        AND w.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS sets_insert_own ON sets;
CREATE POLICY sets_insert_own ON sets
  FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM workout_exercises we
      JOIN workouts w ON w.id = we.workout_id
      WHERE we.id = sets.workout_exercise_id
        AND w.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS sets_update_own ON sets;
CREATE POLICY sets_update_own ON sets
  FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM workout_exercises we
      JOIN workouts w ON w.id = we.workout_id
      WHERE we.id = sets.workout_exercise_id
        AND w.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM workout_exercises we
      JOIN workouts w ON w.id = we.workout_id
      WHERE we.id = sets.workout_exercise_id
        AND w.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS sets_delete_own ON sets;
CREATE POLICY sets_delete_own ON sets
  FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM workout_exercises we
      JOIN workouts w ON w.id = we.workout_id
      WHERE we.id = sets.workout_exercise_id
        AND w.user_id = auth.uid()
    )
  );


-- ============================================================================
-- INDEXES
-- ============================================================================

-- exercises: search by name, filter by muscle_group, filter by creator
CREATE INDEX IF NOT EXISTS idx_exercises_name         ON exercises (name);
CREATE INDEX IF NOT EXISTS idx_exercises_muscle_group  ON exercises (muscle_group);
CREATE INDEX IF NOT EXISTS idx_exercises_created_by    ON exercises (created_by);

-- workout_templates: list by user
CREATE INDEX IF NOT EXISTS idx_workout_templates_user_id ON workout_templates (user_id);

-- template_exercises: list by template
CREATE INDEX IF NOT EXISTS idx_template_exercises_template_id ON template_exercises (template_id);

-- workouts: list by user sorted by date, filter by status
CREATE INDEX IF NOT EXISTS idx_workouts_user_started   ON workouts (user_id, started_at DESC);
CREATE INDEX IF NOT EXISTS idx_workouts_status         ON workouts (status);

-- workout_exercises: list by workout, find by exercise
CREATE INDEX IF NOT EXISTS idx_workout_exercises_workout_id  ON workout_exercises (workout_id);
CREATE INDEX IF NOT EXISTS idx_workout_exercises_exercise_id ON workout_exercises (exercise_id);

-- sets: list by workout_exercise
CREATE INDEX IF NOT EXISTS idx_sets_workout_exercise_id ON sets (workout_exercise_id);

-- ============================================================================
-- END OF MIGRATION
-- ============================================================================
