import { TrendingUp, TrendingDown, Target, Info } from 'lucide-react'
import type { ProgressStatus } from '../types'

interface ProgressStatusBadgeProps {
  status: ProgressStatus
  metricLabel?: string
}

export const ProgressStatusBadge = ({
  status,
  metricLabel = 'Performance',
}: ProgressStatusBadgeProps) => {
  switch (status) {
    case 'improving':
      return (
        <span
          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/25 shadow-sm shadow-emerald-950/40"
          title={`${metricLabel} is trending up compared to previous session`}
        >
          <TrendingUp className="h-3.5 w-3.5" />
          <span>Improving</span>
        </span>
      )

    case 'maintaining':
      return (
        <span
          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-blue-500/10 text-blue-400 border border-blue-500/25 shadow-sm shadow-blue-950/40"
          title={`${metricLabel} matches previous session`}
        >
          <Target className="h-3.5 w-3.5" />
          <span>Maintaining</span>
        </span>
      )

    case 'declining':
      return (
        <span
          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/25 shadow-sm shadow-amber-950/40"
          title={`${metricLabel} is lower than previous session`}
        >
          <TrendingDown className="h-3.5 w-3.5" />
          <span>Declining</span>
        </span>
      )

    case 'not_enough_data':
    default:
      return (
        <span
          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-zinc-800/60 text-zinc-400 border border-zinc-700/60"
          title="Requires at least 2 completed workout sessions to calculate trend"
        >
          <Info className="h-3.5 w-3.5 text-zinc-500" />
          <span>Not enough data</span>
        </span>
      )
  }
}
