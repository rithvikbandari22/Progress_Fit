/**
 * Application environment configuration.
 * Safely accesses and exposes strongly typed Vite environment variables.
 */

export interface AppEnv {
  supabaseUrl: string
  supabasePublishableKey: string
  supabaseAnonKey: string
  isDev: boolean
  isProd: boolean
}

export const env: AppEnv = {
  supabaseUrl: import.meta.env?.VITE_SUPABASE_URL ?? '',
  supabasePublishableKey:
    import.meta.env?.VITE_SUPABASE_PUBLISHABLE_KEY ??
    import.meta.env?.VITE_SUPABASE_ANON_KEY ??
    '',
  supabaseAnonKey:
    import.meta.env?.VITE_SUPABASE_PUBLISHABLE_KEY ??
    import.meta.env?.VITE_SUPABASE_ANON_KEY ??
    '',
  isDev: Boolean(import.meta.env?.DEV),
  isProd: Boolean(import.meta.env?.PROD),
}
