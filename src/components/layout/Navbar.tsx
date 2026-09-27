import { NavLink } from 'react-router-dom'
import { Dumbbell, Home, Calendar, TrendingUp, User, LogOut, Loader2, BookOpen } from 'lucide-react'
import { useAuth } from '../../features/auth/useAuth'

const navLinks = [
  { to: '/home', label: 'Home', icon: Home },
  { to: '/workouts', label: 'Workouts', icon: Dumbbell },
  { to: '/exercises', label: 'Exercises', icon: BookOpen },
  { to: '/history', label: 'History', icon: Calendar },
  { to: '/progress', label: 'Progress', icon: TrendingUp },
  { to: '/profile', label: 'Profile', icon: User },
]

export const Navbar = () => {
  const { user, signOut, loading } = useAuth()

  const handleSignOut = async () => {
    await signOut()
  }

  // Extract display name from user metadata or email
  const displayName = user?.user_metadata?.name as string | undefined
  const displayEmail = user?.email

  return (
    <header className="sticky top-0 z-50 border-b border-zinc-800 bg-zinc-950/80 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
        {/* Brand */}
        <NavLink to="/home" className="flex items-center gap-2.5 group">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 group-hover:border-emerald-500/40 transition">
            <Dumbbell className="h-5 w-5" />
          </div>
          <span className="text-lg font-bold tracking-tight text-zinc-100 group-hover:text-emerald-400 transition">
            ProgressFit
          </span>
        </NavLink>

        {/* Primary Navigation Links */}
        <nav className="hidden md:flex items-center gap-1">
          {navLinks.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `flex items-center gap-2 px-3 py-1.5 text-sm font-medium rounded-md transition ${
                  isActive
                    ? 'bg-zinc-800 text-zinc-100 shadow-sm'
                    : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900'
                }`
              }
            >
              <Icon className="h-4 w-4" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        {/* User / Auth section */}
        <div className="flex items-center gap-3">
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin text-zinc-500" />
          ) : user ? (
            <div className="flex items-center gap-3">
              <div className="hidden sm:block text-right">
                <p className="text-sm font-medium text-zinc-200 leading-tight">
                  {displayName || 'User'}
                </p>
                <p className="text-xs text-zinc-500 leading-tight">
                  {displayEmail}
                </p>
              </div>
              <button
                onClick={handleSignOut}
                className="flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium rounded-md border border-zinc-800 bg-zinc-900 text-zinc-300 hover:text-red-400 hover:border-red-500/30 hover:bg-red-500/10 transition"
                aria-label="Sign out"
              >
                <LogOut className="h-4 w-4" />
                <span className="hidden sm:inline">Sign Out</span>
              </button>
            </div>
          ) : null}
        </div>
      </div>

      {/* Mobile Navigation bar */}
      <div className="flex md:hidden border-t border-zinc-800/80 overflow-x-auto px-2 py-1 justify-around">
        {navLinks.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `flex flex-col items-center py-1.5 px-2 text-xs rounded transition ${
                isActive ? 'text-emerald-400 font-semibold' : 'text-zinc-400 hover:text-zinc-200'
              }`
            }
          >
            <Icon className="h-4 w-4 mb-0.5" />
            <span>{label}</span>
          </NavLink>
        ))}
      </div>
    </header>
  )
}
