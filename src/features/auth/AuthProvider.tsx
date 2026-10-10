import { useState, useEffect, useCallback, type ReactNode } from 'react'
import { supabase } from '../../lib/supabase'
import { AuthContext } from './AuthContext'
import type { Session, User } from '@supabase/supabase-js'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // Resolve the initial session on mount
    supabase.auth.getSession().then(({ data: { session: currentSession } }) => {
      setSession(currentSession)
      setUser(currentSession?.user ?? null)
      setLoading(false)
    })

    // Listen for auth state changes (login, logout, token refresh)
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession)
      setUser(newSession?.user ?? null)
      setLoading(false)
    })

    return () => {
      subscription.unsubscribe()
    }
  }, [])

  const signUp = useCallback(
    async ({ name, email, password }: { name: string; email: string; password: string }): Promise<{ error: string | null }> => {
      // Create the Supabase Auth user with name in metadata.
      // The database trigger automatically creates the public.users record.
      const { data, error: authError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            name,
          },
        },
      })

      if (authError) {
        // Map common Supabase auth errors to user-friendly messages
        if (authError.message.toLowerCase().includes('already registered')) {
          return { error: 'An account with this email already exists.' }
        }
        return { error: authError.message }
      }

      // If Supabase email enumeration protection is active, an existing user may return empty identities
      if (data?.user?.identities && data.user.identities.length === 0) {
        return { error: 'An account with this email already exists.' }
      }

      return { error: null }
    },
    []
  )

  const signIn = useCallback(
    async ({ email, password }: { email: string; password: string }): Promise<{ error: string | null }> => {
      const { error } = await supabase.auth.signInWithPassword({ email, password })

      if (error) {
        if (error.message.toLowerCase().includes('invalid login credentials')) {
          return { error: 'Invalid email or password.' }
        }
        return { error: error.message }
      }

      return { error: null }
    },
    []
  )

  const signOut = useCallback(async () => {
    await supabase.auth.signOut()
    setSession(null)
    setUser(null)
  }, [])

  const refreshUser = useCallback(async () => {
    const {
      data: { user: currentUser },
    } = await supabase.auth.getUser()
    if (currentUser) {
      setUser(currentUser)
    }
  }, [])

  return (
    <AuthContext.Provider value={{ user, session, loading, signUp, signIn, signOut, refreshUser }}>
      {children}
    </AuthContext.Provider>
  )
}
