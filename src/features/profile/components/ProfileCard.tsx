import { User, Mail, Calendar, Edit3, ShieldCheck } from 'lucide-react'
import type { UserProfile } from '../types'

interface ProfileCardProps {
  profile: UserProfile
  onEdit: () => void
}

export const ProfileCard = ({ profile, onEdit }: ProfileCardProps) => {
  const memberSinceFormatted = (() => {
    if (!profile.created_at) return 'Recently joined'
    try {
      const date = new Date(profile.created_at)
      if (isNaN(date.getTime())) return 'Recently joined'
      return date.toLocaleDateString('en-US', {
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      })
    } catch {
      return 'Recently joined'
    }
  })()

  const initial = profile.name?.trim() ? profile.name.trim().charAt(0).toUpperCase() : 'U'

  return (
    <div className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-6 sm:p-8 backdrop-blur-sm shadow-xl">
      {/* Top Banner & Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 pb-6 border-b border-zinc-800/80">
        <div className="flex items-center gap-4 sm:gap-5">
          {/* Avatar */}
          <div className="relative flex h-16 w-16 sm:h-20 sm:w-20 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500/20 to-emerald-950 border border-emerald-500/30 text-emerald-400 font-bold text-2xl sm:text-3xl shadow-inner">
            {initial}
            <div className="absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full bg-zinc-900 border border-emerald-500/40 text-emerald-400 shadow">
              <ShieldCheck className="h-3.5 w-3.5" />
            </div>
          </div>

          {/* User Names & Badges */}
          <div className="space-y-1">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-zinc-100">
                {profile.name || 'Lifter'}
              </h2>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                Active Lifter
              </span>
            </div>
            <p className="text-xs sm:text-sm text-zinc-400 flex items-center gap-1.5 break-all">
              <Mail className="h-3.5 w-3.5 text-zinc-500 shrink-0" />
              {profile.email}
            </p>
          </div>
        </div>

        {/* Edit Button */}
        <div>
          <button
            type="button"
            onClick={onEdit}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-zinc-700 bg-zinc-800/80 text-sm font-semibold text-zinc-100 hover:bg-zinc-700/80 hover:border-emerald-500/40 hover:text-emerald-300 transition shadow-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/30 cursor-pointer"
            aria-label="Edit Profile"
          >
            <Edit3 className="h-4 w-4" />
            <span>Edit Profile</span>
          </button>
        </div>
      </div>

      {/* Profile Details Grid */}
      <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* Display Name Card */}
        <div className="rounded-xl border border-zinc-800/80 bg-zinc-950/50 p-4 transition hover:border-zinc-700/80">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-1">
            <User className="h-3.5 w-3.5 text-emerald-400" />
            Display Name
          </div>
          <p className="text-sm font-semibold text-zinc-200">
            {profile.name || 'Not set'}
          </p>
          <p className="text-xs text-zinc-500 mt-1">
            Visible on greetings and workouts
          </p>
        </div>

        {/* Member Since Card */}
        <div className="rounded-xl border border-zinc-800/80 bg-zinc-950/50 p-4 transition hover:border-zinc-700/80">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-1">
            <Calendar className="h-3.5 w-3.5 text-emerald-400" />
            Member Since
          </div>
          <p className="text-sm font-semibold text-zinc-200">
            {memberSinceFormatted}
          </p>
          <p className="text-xs text-zinc-500 mt-1">
            Account registration date
          </p>
        </div>
      </div>
    </div>
  )
}
