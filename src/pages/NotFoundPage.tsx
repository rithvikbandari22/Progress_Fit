import { Link } from 'react-router-dom'
import { AlertCircle, ArrowLeft } from 'lucide-react'

export const NotFoundPage = () => {
  return (
    <div className="max-w-md mx-auto py-16 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-rose-500/10 text-rose-400 border border-rose-500/20 mx-auto mb-4">
        <AlertCircle className="h-8 w-8" />
      </div>
      <h1 className="text-2xl font-bold text-zinc-100 mb-2">Page Not Found</h1>
      <p className="text-sm text-zinc-400 mb-6">
        The requested URL does not match any configured route in ProgressFit.
      </p>
      <Link
        to="/home"
        className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-emerald-500 transition"
      >
        <ArrowLeft className="h-4 w-4" />
        Return to Home
      </Link>
    </div>
  )
}
