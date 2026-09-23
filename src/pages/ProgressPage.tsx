import { Link } from 'react-router-dom'
import { TrendingUp, ArrowLeft } from 'lucide-react'

export const ProgressPage = () => {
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
        <span className="text-sm text-zinc-300">Progress</span>
      </div>

      <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-8 backdrop-blur-sm">
        <div className="flex items-center gap-3 mb-4">
          <div className="p-2.5 rounded-lg bg-purple-500/10 text-purple-400 border border-purple-500/20">
            <TrendingUp className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-zinc-100">Progress &amp; Analytics</h1>
            <p className="text-xs text-zinc-400">Route: <code className="text-purple-400">/progress</code></p>
          </div>
        </div>

        <div className="rounded-lg border border-dashed border-zinc-800 bg-zinc-950/40 p-8 text-center">
          <p className="text-sm text-zinc-300 font-medium">Progressive Overload Analytics Placeholder</p>
          <p className="mt-1 text-xs text-zinc-500 max-w-md mx-auto">
            Progressive overload calculations, personal records (PRs), volume progressions, and charts will appear here.
          </p>
        </div>
      </div>
    </div>
  )
}
