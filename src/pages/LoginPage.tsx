import { Link } from 'react-router-dom'
import { LogIn, ArrowLeft } from 'lucide-react'

export const LoginPage = () => {
  return (
    <div className="max-w-md mx-auto py-12">
      <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-8 backdrop-blur-sm shadow-xl">
        <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 mb-6 mx-auto">
          <LogIn className="h-6 w-6" />
        </div>

        <h1 className="text-2xl font-bold text-center text-zinc-100 mb-2">
          Login / Authentication
        </h1>
        <p className="text-center text-xs text-zinc-400 mb-6">
          Placeholder route for <code className="text-emerald-400">/login</code>. Authentication logic will be integrated in subsequent milestones.
        </p>

        <div className="rounded-lg border border-dashed border-zinc-700/60 bg-zinc-950/40 p-4 text-center text-xs text-zinc-500 mb-6">
          Auth forms and Supabase Auth integration will be implemented in a future phase.
        </div>

        <Link
          to="/home"
          className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-zinc-800 py-2.5 px-4 text-sm font-medium text-zinc-200 hover:bg-zinc-700 transition"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Home
        </Link>
      </div>
    </div>
  )
}
