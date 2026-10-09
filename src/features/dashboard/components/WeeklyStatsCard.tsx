import { Calendar, CheckCircle2, Layers, TrendingUp, Sparkles } from 'lucide-react'
import type { WeeklyStats } from '../types'

interface WeeklyStatsCardProps {
  stats: WeeklyStats
}

export const WeeklyStatsCard = ({ stats }: WeeklyStatsCardProps) => {
  return (
    <div className="rounded-xl border border-zinc-800/80 bg-zinc-900/40 p-5 backdrop-blur-sm space-y-4 shadow-sm">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 border-b border-zinc-800/60 pb-3">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
            <Calendar className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-base font-bold text-zinc-100">Weekly Summary</h2>
            <p className="text-xs text-zinc-400">
              {stats.weekStartDate} – {stats.weekEndDate}
            </p>
          </div>
        </div>
        <span className="text-[11px] font-medium text-zinc-500 bg-zinc-800/40 px-2.5 py-1 rounded-full self-start sm:self-auto border border-zinc-800">
          Calendar Week (Mon – Sun)
        </span>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {/* Completed Workouts */}
        <div className="rounded-lg border border-zinc-800/60 bg-zinc-800/30 p-3.5 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider">
              Workouts
            </span>
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          </div>
          <div className="mt-2">
            <div className="text-2xl font-extrabold text-zinc-100 font-mono">
              {stats.completedWorkouts}
            </div>
            <p className="text-[11px] text-zinc-500 mt-0.5">
              {stats.completedWorkouts === 1 ? 'completed session' : 'completed sessions'}
            </p>
          </div>
        </div>

        {/* Completed Sets */}
        <div className="rounded-lg border border-zinc-800/60 bg-zinc-800/30 p-3.5 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider">
              Total Sets
            </span>
            <Layers className="h-4 w-4 text-blue-400" />
          </div>
          <div className="mt-2">
            <div className="text-2xl font-extrabold text-zinc-100 font-mono">
              {stats.completedSets}
            </div>
            <p className="text-[11px] text-zinc-500 mt-0.5">completed sets</p>
          </div>
        </div>

        {/* Total Training Volume */}
        <div className="rounded-lg border border-zinc-800/60 bg-zinc-800/30 p-3.5 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider">
              Volume
            </span>
            <TrendingUp className="h-4 w-4 text-purple-400" />
          </div>
          <div className="mt-2">
            <div className="text-2xl font-extrabold text-zinc-100 font-mono">
              {stats.totalVolume > 0 ? `${stats.totalVolume.toLocaleString()}` : '0'}
            </div>
            <p className="text-[11px] text-zinc-500 mt-0.5">
              {stats.totalVolume > 0 ? 'lbs lifted' : 'lbs volume'}
            </p>
          </div>
        </div>

        {/* Exercises Improved */}
        <div className="rounded-lg border border-zinc-800/60 bg-zinc-800/30 p-3.5 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider">
              Improved
            </span>
            <Sparkles className="h-4 w-4 text-amber-400" />
          </div>
          <div className="mt-2">
            <div className="text-2xl font-extrabold text-amber-400 font-mono">
              {stats.improvedExercisesCount}
            </div>
            <p className="text-[11px] text-zinc-500 mt-0.5">
              {stats.improvedExercisesCount === 1 ? 'exercise progressed' : 'exercises progressed'}
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
