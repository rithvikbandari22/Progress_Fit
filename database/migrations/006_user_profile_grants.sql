-- ============================================================================
-- ProgressFit User Profile Grants & RLS Verification Migration
-- File: 006_user_profile_grants.sql
-- Description: Grants table-level privileges on public.users to the authenticated
--              role so users can read and update their own profile.
--              Ensures Row Level Security (RLS) policies strictly enforce user
--              isolation (auth.uid() = id).
--
-- Safety & Idempotency:
--   • RLS is confirmed active.
--   • Policies use DROP POLICY IF EXISTS before CREATE POLICY.
--   • Grants only minimum required privileges (SELECT, INSERT, UPDATE) to authenticated.
--   • No privileges granted to anon.
-- ============================================================================

-- 1. Ensure Row Level Security is enabled on public.users
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;

-- 2. Ensure user-isolated RLS policies on public.users
DROP POLICY IF EXISTS users_select_own ON public.users;
CREATE POLICY users_select_own ON public.users
  FOR SELECT
  USING (auth.uid() = id);

DROP POLICY IF EXISTS users_update_own ON public.users;
CREATE POLICY users_update_own ON public.users
  FOR UPDATE
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS users_insert_own ON public.users;
CREATE POLICY users_insert_own ON public.users
  FOR INSERT
  WITH CHECK (auth.uid() = id);

-- 3. Grant minimum required table privileges to authenticated users
GRANT SELECT, INSERT, UPDATE ON TABLE public.users TO authenticated;

-- ============================================================================
-- END OF MIGRATION
-- ============================================================================
