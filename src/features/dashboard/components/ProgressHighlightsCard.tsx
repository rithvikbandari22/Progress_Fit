import { Link } from 'react-router-dom'
import { Sparkles, TrendingUp, ChevronRight, ArrowUpRight } from 'lucide-react'
import type { ProgressHighlightItem } from '../types'

interface ProgressHighlightsCardProps {
  highlights: ProgressHighlightItem[]
}

function formatHighlightDate(dateStr: string): string {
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

export const ProgressHighlightsCard = ({ highlights }: ProgressHighlightsCardProps) => {
  return (
    <div className="rounded-xl border border-zinc-800/80 bg-zinc-900/40 p-5 backdrop-blur-sm space-y-4 shadow-sm flex flex-col justify-between">
      <div>
        <div className="flex items-center justify-between border-b border-zinc-800/60 pb-3">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              <Sparkles className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-zinc-100">Progress Highlights</h2>
              <p className="text-xs text-zinc-400">Recent performance improvements</p>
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

        {highlights.length === 0 ? (
          <div className="py-6 text-center space-y-2">
            <p className="text-xs text-zinc-400 max-w-xs mx-auto leading-relaxed">
              No recent exercise improvements detected yet. As you record workouts and apply progressive overload, your strength gains will be highlighted here.
            </p>
          </div>
        ) : (
          <div className="space-y-2.5 mt-3">
            {highlights.map((item) => (
              <div
                key={`${item.exerciseId}-${item.metricType}`}
                className="rounded-lg border border-zinc-800/60 bg-zinc-800/30 p-3 flex items-start justify-between gap-3 hover:border-zinc-700/60 transition"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-zinc-100">{item.exerciseName}</span>
                    <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                      <ArrowUpRight className="h-2.5 w-2.5" />
                      {item.title}
                    </span>
                  </div>
                  <p className="text-xs font-medium text-emerald-300/90 font-mono">
                    {item.detail}
                  </p>
                  <p className="text-[10px] text-zinc-500">
                    {formatHighlightDate(item.date)} &bull; {item.workoutName}
                  </p>
                </div>

                <Link
                  to="/progress"
                  className="p-1 rounded text-zinc-500 hover:text-emerald-400 transition"
                  title="View in Progress Analytics"
                >
                  <TrendingUp className="h-3.5 w-3.5" />
                </Link>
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
          <span>Explore Progress Analytics</span>
          <ChevronRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </div>
  )
}
