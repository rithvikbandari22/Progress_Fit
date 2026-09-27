-- ============================================================================
-- ProgressFit Auth Profile Trigger Migration
-- File: 002_auth_profile_trigger.sql
-- Description: Automatically provisions a public.users profile row whenever a
--              new user signs up in Supabase Auth (auth.users).
--
-- Features:
--   • Reads id, email, and raw_user_meta_data ->> 'name' from auth.users.
--   • Uses SECURITY DEFINER so the trigger function runs with database owner
--     privileges and can insert into public.users.
--   • Uses SET search_path = '' per Supabase security recommendations to protect
--     against search-path hijacking attacks. All table references are schema-qualified.
--   • Safely rerunnable (idempotent):
--       - CREATE OR REPLACE FUNCTION replaces the handler function without error.
--       - DROP TRIGGER IF EXISTS prevents duplicate trigger creation errors.
--       - ON CONFLICT (id) DO NOTHING prevents duplicate key errors if re-executed.
-- ============================================================================

-- 1. Create or replace the trigger handler function
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  INSERT INTO public.users (id, name, email)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data ->> 'name', ''),
    NEW.email
  )
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$;

-- 2. Drop existing trigger if present to avoid duplication
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

-- 3. Attach the trigger to auth.users
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- ============================================================================
-- END OF MIGRATION
-- ============================================================================
