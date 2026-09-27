import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from './useAuth'
import { Loader2 } from 'lucide-react'

/**
 * Wraps routes that require authentication.
 * While the session is being resolved, shows a loading spinner.
 * If unauthenticated, redirects to /login.
 */
export function ProtectedRoute() {
  const { session, loading } = useAuth()

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-zinc-950">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-emerald-400" />
          <p className="text-sm text-zinc-400">Loading…</p>
        </div>
      </div>
    )
  }

  if (!session) {
    return <Navigate to="/login" replace />
  }

  return <Outlet />
}
