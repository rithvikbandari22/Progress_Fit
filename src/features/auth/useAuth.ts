import { useContext } from 'react'
import { AuthContext, type AuthState } from './AuthContext'

/**
 * Convenience hook to access authentication state and methods.
 * Must be used within an AuthProvider.
 */
export function useAuth(): AuthState {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
