import { Trophy, Dumbbell, Repeat, Layers, Zap } from 'lucide-react'
import type { PersonalRecords } from '../types'
import { formatFullDate } from '../progressService'

interface PersonalRecordsCardProps {
  records: PersonalRecords
}

export const PersonalRecordsCard = ({ records }: PersonalRecordsCardProps) => {
  const { maxWeight, maxReps, maxSetVolume, maxEstimated1RM } = records

  const hasAnyPR = maxWeight || maxReps || maxSetVolume || maxEstimated1RM

  if (!hasAnyPR) {
    return null
  }

  return (
    <div className="rounded-xl border border-zinc-800/80 bg-zinc-900/40 p-5 backdrop-blur-sm space-y-4">
      <div className="flex items-center justify-between border-b border-zinc-800/70 pb-3">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-amber-500/10 text-amber-400 border border-amber-500/20">
            <Trophy className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-zinc-100">Personal Records (All-Time)</h3>
            <p className="text-[11px] text-zinc-500">Calculated strictly from completed sets</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {/* Max Weight */}
        <div className="rounded-lg border border-zinc-800/60 bg-zinc-800/20 p-3.5 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider">
              Max Weight
            </span>
            <Dumbbell className="h-4 w-4 text-emerald-400" />
          </div>
          <div className="mt-2.5">
            <div className="text-xl font-extrabold text-zinc-100 font-mono">
              {maxWeight ? `${maxWeight.value} lbs` : '—'}
            </div>
            {maxWeight?.reps != null && (
              <p className="text-xs text-emerald-400/90 font-medium mt-0.5">
                Achieved for {maxWeight.reps} {maxWeight.reps === 1 ? 'rep' : 'reps'}
              </p>
            )}
            <p className="text-[10px] text-zinc-500 mt-1 truncate">
              {maxWeight ? `${formatFullDate(maxWeight.date)} · ${maxWeight.workoutName}` : '—'}
            </p>
          </div>
        </div>

        {/* Max Reps */}
        <div className="rounded-lg border border-zinc-800/60 bg-zinc-800/20 p-3.5 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider">
              Max Reps
            </span>
            <Repeat className="h-4 w-4 text-blue-400" />
          </div>
          <div className="mt-2.5">
            <div className="text-xl font-extrabold text-zinc-100 font-mono">
              {maxReps ? `${maxReps.value} reps` : '—'}
            </div>
            {maxReps?.weight != null && (
              <p className="text-xs text-blue-400/90 font-medium mt-0.5">
                Completed at {maxReps.weight} lbs
              </p>
            )}
            <p className="text-[10px] text-zinc-500 mt-1 truncate">
              {maxReps ? `${formatFullDate(maxReps.date)} · ${maxReps.workoutName}` : '—'}
            </p>
          </div>
        </div>

        {/* Max Set Volume */}
        <div className="rounded-lg border border-zinc-800/60 bg-zinc-800/20 p-3.5 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider">
              Max Set Volume
            </span>
            <Layers className="h-4 w-4 text-purple-400" />
          </div>
          <div className="mt-2.5">
            <div className="text-xl font-extrabold text-zinc-100 font-mono">
              {maxSetVolume ? `${Math.round(maxSetVolume.value).toLocaleString()} lbs` : '—'}
            </div>
            {maxSetVolume?.weight != null && maxSetVolume?.reps != null && (
              <p className="text-xs text-purple-400/90 font-medium mt-0.5">
                {maxSetVolume.weight} lbs × {maxSetVolume.reps} reps
              </p>
            )}
            <p className="text-[10px] text-zinc-500 mt-1 truncate">
              {maxSetVolume ? `${formatFullDate(maxSetVolume.date)} · ${maxSetVolume.workoutName}` : '—'}
            </p>
          </div>
        </div>

        {/* Max Estimated 1RM */}
        <div className="rounded-lg border border-zinc-800/60 bg-zinc-800/20 p-3.5 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider">
              Estimated 1RM
            </span>
            <Zap className="h-4 w-4 text-amber-400" />
          </div>
          <div className="mt-2.5">
            <div className="text-xl font-extrabold text-amber-400 font-mono">
              {maxEstimated1RM ? `${maxEstimated1RM.value} lbs` : '—'}
            </div>
            {maxEstimated1RM?.weight != null && maxEstimated1RM?.reps != null && (
              <p className="text-xs text-zinc-400 font-medium mt-0.5">
                From {maxEstimated1RM.weight} lbs × {maxEstimated1RM.reps} reps
              </p>
            )}
            <p className="text-[10px] text-zinc-500 mt-1 truncate">
              {maxEstimated1RM ? `${formatFullDate(maxEstimated1RM.date)} · ${maxEstimated1RM.workoutName}` : '—'}
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
