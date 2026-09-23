import { NavLink } from 'react-router-dom'
import { Dumbbell, Home, Calendar, TrendingUp, User, LogIn } from 'lucide-react'

const navLinks = [
  { to: '/home', label: 'Home', icon: Home },
  { to: '/workouts', label: 'Workouts', icon: Dumbbell },
  { to: '/history', label: 'History', icon: Calendar },
  { to: '/progress', label: 'Progress', icon: TrendingUp },
  { to: '/profile', label: 'Profile', icon: User },
]

export const Navbar = () => {
  return (
    <header className="sticky top-0 z-50 border-b border-zinc-800 bg-zinc-950/80 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
        {/* Brand */}
        <NavLink to="/home" className="flex items-center gap-2.5 group">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 group-hover:border-emerald-500/40 transition">
            <Dumbbell className="h-5 w-5" />
          </div>
          <div>
            <span className="text-lg font-bold tracking-tight text-zinc-100 group-hover:text-emerald-400 transition">
              ProgressFit
            </span>
            <span className="ml-2 rounded-full bg-zinc-800 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-zinc-400">
              Scaffold
            </span>
          </div>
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

        {/* Auth / Action Link */}
        <div className="flex items-center gap-3">
          <NavLink
            to="/login"
            className={({ isActive }) =>
              `flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium rounded-md border transition ${
                isActive
                  ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-400'
                  : 'border-zinc-800 bg-zinc-900 text-zinc-300 hover:text-zinc-100 hover:border-zinc-700'
              }`
            }
          >
            <LogIn className="h-4 w-4" />
            <span>Login</span>
          </NavLink>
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
