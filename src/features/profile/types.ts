/**
 * Types for the user profile feature.
 * Matches the public.users database schema.
 */

export interface UserProfile {
  id: string
  name: string
  email: string
  created_at: string
}

export interface UpdateProfileInput {
  name: string
}
