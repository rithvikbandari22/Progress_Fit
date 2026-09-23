import { Link } from 'react-router-dom'
import { User, ArrowLeft } from 'lucide-react'

export const ProfilePage = () => {
  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <Link
          to="/home"
          className="inline-flex items-center gap-1 text-sm text-zinc-400 hover:text-zinc-200 transition"
        >
          <ArrowLeft className="h-4 w-4" />
          Home
        </Link>
        <span className="text-zinc-600">/</span>
        <span className="text-sm text-zinc-300">Profile</span>
      </div>

      <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-8 backdrop-blur-sm">
        <div className="flex items-center gap-3 mb-4">
          <div className="p-2.5 rounded-lg bg-amber-500/10 text-amber-400 border border-amber-500/20">
            <User className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-zinc-100">User Profile</h1>
            <p className="text-xs text-zinc-400">Route: <code className="text-amber-400">/profile</code></p>
          </div>
        </div>

        <div className="rounded-lg border border-dashed border-zinc-800 bg-zinc-950/40 p-8 text-center">
          <p className="text-sm text-zinc-300 font-medium">Profile Module Placeholder</p>
          <p className="mt-1 text-xs text-zinc-500 max-w-md mx-auto">
            User preferences, bodyweight metrics, unit preferences (kg/lbs), and account management will be configured here.
          </p>
        </div>
      </div>
    </div>
  )
}
