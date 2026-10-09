import { Calendar, Dumbbell, Repeat, Layers, ArrowUpRight, ArrowDownRight, Minus } from 'lucide-react'
import type { SummaryStatistics } from '../types'
import { formatFullDate } from '../progressService'

interface SummaryStatsCardProps {
  stats: SummaryStatistics
}

export const SummaryStatsCard = ({ stats }: SummaryStatsCardProps) => {
  const { firstPerformance, latestPerformance, bestWeight, bestReps, bestVolume, weightChange } = stats

  const renderWeightChange = () => {
    if (weightChange === null) {
      return (
        <span className="text-zinc-500 font-mono text-sm">
          —
        </span>
      )
    }

    if (weightChange > 0) {
      return (
        <span className="inline-flex items-center gap-0.5 text-emerald-400 font-mono font-bold text-sm">
          <ArrowUpRight className="h-4 w-4" />
          +{weightChange} lbs
        </span>
      )
    }

    if (weightChange < 0) {
      return (
        <span className="inline-flex items-center gap-0.5 text-red-400 font-mono font-bold text-sm">
          <ArrowDownRight className="h-4 w-4" />
          {weightChange} lbs
        </span>
      )
    }

    return (
      <span className="inline-flex items-center gap-0.5 text-zinc-400 font-mono font-medium text-sm">
        <Minus className="h-3.5 w-3.5" />
        0 lbs
      </span>
    )
  }

  return (
    <div className="rounded-xl border border-zinc-800/80 bg-zinc-900/40 p-5 backdrop-blur-sm space-y-4">
      <div className="flex items-center justify-between border-b border-zinc-800/70 pb-3">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
          Period Summary Statistics
        </h3>
        <span className="text-[11px] text-zinc-500">
          Actual completed sets
        </span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {/* 1. First Performance */}
        <div className="rounded-lg border border-zinc-800/60 bg-zinc-800/20 p-3 flex flex-col justify-between">
          <div className="flex items-center gap-1.5 text-zinc-500 text-[11px] font-medium">
            <Calendar className="h-3.5 w-3.5 text-zinc-400" />
            <span>First Performance</span>
          </div>
          <div className="mt-2">
            <div className="text-sm font-bold text-zinc-100 font-mono">
              {firstPerformance?.bestWeight != null ? `${firstPerformance.bestWeight} lbs` : '—'}
              {firstPerformance?.bestReps != null && (
                <span className="text-zinc-500 text-xs font-normal ml-1">
                  × {firstPerformance.bestReps} reps
                </span>
              )}
            </div>
            <p className="text-[10px] text-zinc-500 truncate mt-0.5">
              {firstPerformance ? formatFullDate(firstPerformance.date) : 'No data'}
            </p>
          </div>
        </div>

        {/* 2. Latest Performance */}
        <div className="rounded-lg border border-zinc-800/60 bg-zinc-800/20 p-3 flex flex-col justify-between">
          <div className="flex items-center gap-1.5 text-zinc-500 text-[11px] font-medium">
            <Calendar className="h-3.5 w-3.5 text-emerald-400" />
            <span>Latest Performance</span>
          </div>
          <div className="mt-2">
            <div className="text-sm font-bold text-zinc-100 font-mono">
              {latestPerformance?.bestWeight != null ? `${latestPerformance.bestWeight} lbs` : '—'}
              {latestPerformance?.bestReps != null && (
                <span className="text-zinc-500 text-xs font-normal ml-1">
                  × {latestPerformance.bestReps} reps
                </span>
              )}
            </div>
            <p className="text-[10px] text-zinc-500 truncate mt-0.5">
              {latestPerformance ? formatFullDate(latestPerformance.date) : 'No data'}
            </p>
          </div>
        </div>

        {/* 3. Best Weight */}
        <div className="rounded-lg border border-zinc-800/60 bg-zinc-800/20 p-3 flex flex-col justify-between">
          <div className="flex items-center gap-1.5 text-zinc-500 text-[11px] font-medium">
            <Dumbbell className="h-3.5 w-3.5 text-blue-400" />
            <span>Best Weight</span>
          </div>
          <div className="mt-2">
            <span className="text-lg font-bold text-zinc-100 font-mono">
              {bestWeight != null ? `${bestWeight} lbs` : '—'}
            </span>
            <p className="text-[10px] text-zinc-500 mt-0.5">Peak load lifted</p>
          </div>
        </div>

        {/* 4. Best Reps */}
        <div className="rounded-lg border border-zinc-800/60 bg-zinc-800/20 p-3 flex flex-col justify-between">
          <div className="flex items-center gap-1.5 text-zinc-500 text-[11px] font-medium">
            <Repeat className="h-3.5 w-3.5 text-amber-400" />
            <span>Best Reps</span>
          </div>
          <div className="mt-2">
            <span className="text-lg font-bold text-zinc-100 font-mono">
              {bestReps != null ? `${bestReps} reps` : '—'}
            </span>
            <p className="text-[10px] text-zinc-500 mt-0.5">Maximum completed reps</p>
          </div>
        </div>

        {/* 5. Best Volume */}
        <div className="rounded-lg border border-zinc-800/60 bg-zinc-800/20 p-3 flex flex-col justify-between">
          <div className="flex items-center gap-1.5 text-zinc-500 text-[11px] font-medium">
            <Layers className="h-3.5 w-3.5 text-purple-400" />
            <span>Best Set Volume</span>
          </div>
          <div className="mt-2">
            <span className="text-lg font-bold text-zinc-100 font-mono">
              {bestVolume != null ? `${Math.round(bestVolume).toLocaleString()} lbs` : '—'}
            </span>
            <p className="text-[10px] text-zinc-500 mt-0.5">Single set (wt × reps)</p>
          </div>
        </div>

        {/* 6. Weight Change */}
        <div className="rounded-lg border border-zinc-800/60 bg-zinc-800/20 p-3 flex flex-col justify-between">
          <div className="flex items-center gap-1.5 text-zinc-500 text-[11px] font-medium">
            <span className="text-zinc-400 text-xs font-bold">Δ</span>
            <span>Weight Change</span>
          </div>
          <div className="mt-2">
            <div className="text-lg font-bold">{renderWeightChange()}</div>
            <p className="text-[10px] text-zinc-500 mt-0.5">Latest vs first session</p>
          </div>
        </div>
      </div>
    </div>
  )
}
