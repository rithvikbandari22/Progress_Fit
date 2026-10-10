import { supabase } from '../../lib/supabase'
import type { UserProfile, UpdateProfileInput } from './types'

/**
 * Service functions for profile operations against the `users` table
 * and Supabase Auth metadata.
 *
 * All operations strictly enforce Supabase Row Level Security (RLS).
 */

export async function fetchUserProfile(
  userId: string,
  authFallback?: { email?: string; name?: string; created_at?: string }
): Promise<{ data: UserProfile | null; error: string | null }> {
  try {
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .eq('id', userId)
      .maybeSingle()

    if (error) {
      return { data: null, error: error.message }
    }

    if (data) {
      return { data: data as UserProfile, error: null }
    }

    // If the public.users record does not exist yet (e.g. trigger didn't run),
    // self-heal by upserting the initial row from auth details.
    if (authFallback?.email) {
      const fallbackName = authFallback.name ?? ''
      const { data: inserted, error: insertError } = await supabase
        .from('users')
        .upsert({
          id: userId,
          name: fallbackName,
          email: authFallback.email,
        })
        .select()
        .single()

      if (!insertError && inserted) {
        return { data: inserted as UserProfile, error: null }
      }

      // If insert failed due to network or permissions, return in-memory representation
      return {
        data: {
          id: userId,
          name: fallbackName,
          email: authFallback.email,
          created_at: authFallback.created_at ?? new Date().toISOString(),
        },
        error: null,
      }
    }

    return { data: null, error: 'User profile not found.' }
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to fetch user profile.'
    return { data: null, error: message }
  }
}

export async function updateUserProfile(
  userId: string,
  input: UpdateProfileInput,
  authEmail: string
): Promise<{ data: UserProfile | null; error: string | null }> {
  const trimmedName = input.name.trim()

  if (!trimmedName) {
    return { data: null, error: 'Display name cannot be empty.' }
  }

  if (trimmedName.length > 50) {
    return { data: null, error: 'Display name must be 50 characters or less.' }
  }

  try {
    // 1. Try to update existing record first
    const { data: updated, error: updateError } = await supabase
      .from('users')
      .update({ name: trimmedName })
      .eq('id', userId)
      .select()
      .maybeSingle()

    if (updateError) {
      return { data: null, error: updateError.message }
    }

    let persistedProfile = updated as UserProfile | null

    // If no existing row was updated, attempt upsert
    if (!persistedProfile) {
      const { data: inserted, error: insertError } = await supabase
        .from('users')
        .upsert({
          id: userId,
          name: trimmedName,
          email: authEmail,
        })
        .select()
        .single()

      if (insertError) {
        return { data: null, error: insertError.message }
      }
      persistedProfile = inserted as UserProfile
    }

    // 2. Synchronize Supabase Auth user_metadata so app-wide auth state is instantly updated
    const { error: authError } = await supabase.auth.updateUser({
      data: { name: trimmedName },
    })

    if (authError) {
      // Non-blocking warning: DB row was already successfully updated
      console.warn('Failed to update auth metadata:', authError.message)
    }

    return { data: persistedProfile, error: null }
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to update profile.'
    return { data: null, error: message }
  }
}
