/**
 * Application environment configuration.
 * Safely accesses and exposes Vite environment variables.
 * Supabase client initialization is intentionally deferred to future tasks.
 */

export interface AppEnv {
  supabaseUrl: string
  supabaseAnonKey: string
  isDev: boolean
  isProd: boolean
}

export const env: AppEnv = {
  supabaseUrl: import.meta.env.VITE_SUPABASE_URL ?? '',
  supabaseAnonKey: import.meta.env.VITE_SUPABASE_ANON_KEY ?? '',
  isDev: import.meta.env.DEV,
  isProd: import.meta.env.PROD,
}
