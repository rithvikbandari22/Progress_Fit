import { Link } from 'react-router-dom'
import { Trophy, ChevronRight } from 'lucide-react'
import type { RecentPersonalRecordItem } from '../types'

interface RecentPRsCardProps {
  records: RecentPersonalRecordItem[]
}

function formatPRDate(dateStr: string): string {
  try {
    const d = new Date(dateStr)
    if (isNaN(d.getTime())) return dateStr
    return d.toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
    })
  } catch {
    return dateStr
  }
}

export const RecentPRsCard = ({ records }: RecentPRsCardProps) => {
  return (
    <div className="rounded-xl border border-zinc-800/80 bg-zinc-900/40 p-5 backdrop-blur-sm space-y-4 shadow-sm flex flex-col justify-between">
      <div>
        <div className="flex items-center justify-between border-b border-zinc-800/60 pb-3">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-amber-500/10 text-amber-400 border border-amber-500/20">
              <Trophy className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-zinc-100">Recent Personal Records</h2>
              <p className="text-xs text-zinc-400">All-time bests from completed sets</p>
            </div>
          </div>

          <Link
            to="/progress"
            className="inline-flex items-center gap-1 text-xs font-semibold text-zinc-400 hover:text-emerald-400 transition"
          >
            <span>View All</span>
            <ChevronRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {records.length === 0 ? (
          <div className="py-6 text-center space-y-2">
            <p className="text-xs text-zinc-400 max-w-xs mx-auto leading-relaxed">
              Personal records will be automatically detected and tracked as you log completed sets.
            </p>
          </div>
        ) : (
          <div className="space-y-2.5 mt-3">
            {records.map((pr) => (
              <div
                key={pr.id}
                className="rounded-lg border border-zinc-800/60 bg-zinc-800/30 p-3 flex items-center justify-between gap-3 hover:border-zinc-700/60 transition"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-zinc-100">{pr.exerciseName}</span>
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/20">
                      {pr.label}
                    </span>
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-sm font-extrabold text-zinc-100 font-mono">
                      {pr.value}
                    </span>
                    {pr.repsOrWeightSubtext && (
                      <span className="text-xs text-zinc-400 font-medium">
                        {pr.repsOrWeightSubtext}
                      </span>
                    )}
                  </div>
                  <p className="text-[10px] text-zinc-500">
                    {formatPRDate(pr.date)} &bull; {pr.workoutName}
                  </p>
                </div>

                <div className="p-2 rounded-lg bg-zinc-800/50 text-amber-400 shrink-0">
                  <Trophy className="h-4 w-4" />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="pt-2 border-t border-zinc-800/50">
        <Link
          to="/progress"
          className="inline-flex items-center justify-center w-full gap-1.5 py-1.5 text-xs font-semibold text-zinc-300 hover:text-emerald-400 rounded-lg hover:bg-zinc-800/40 transition"
        >
          <span>View All Records in Progress</span>
          <ChevronRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </div>
  )
}
