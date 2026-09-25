import { createClient } from '@supabase/supabase-js'
import type { SupabaseClient } from '@supabase/supabase-js'
import { env } from '../config/env'

/**
 * Reusable Supabase client utility.
 * Connected via Vite environment variables (VITE_SUPABASE_URL, VITE_SUPABASE_PUBLISHABLE_KEY).
 * Credentials are never hardcoded. Safe fallbacks are provided to ensure the application
 * can boot and bundle cleanly even when credentials are in placeholder mode.
 */
const supabaseUrl = env.supabaseUrl || 'https://placeholder.supabase.co'
const supabasePublishableKey =
  env.supabasePublishableKey || 'placeholder-publishable-key'

export const isSupabaseConfigured = Boolean(
  env.supabaseUrl &&
    env.supabasePublishableKey &&
    !env.supabaseUrl.includes('your-project-id') &&
    !env.supabasePublishableKey.includes('placeholder')
)

export const supabase: SupabaseClient = createClient(
  supabaseUrl,
  supabasePublishableKey,
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  }
)

export type { SupabaseClient }
export default supabase
