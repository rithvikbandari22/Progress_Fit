import { Link } from 'react-router-dom'
import {
  Calendar,
  Clock,
  Dumbbell,
  Layers,
  TrendingUp,
  ChevronRight,
  Play,
} from 'lucide-react'
import type { WorkoutHistoryItem } from '../../workouts/types'

interface RecentWorkoutCardProps {
  workout: WorkoutHistoryItem | null
  onStartWorkoutClick: () => void
}

function formatDuration(totalSeconds: number | null): string {
  if (!totalSeconds || totalSeconds <= 0) return '—'
  const h = Math.floor(totalSeconds / 3600)
  const m = Math.floor((totalSeconds % 3600) / 60)
  if (h > 0) return `${h}h ${m}m`
  return `${m}m`
}

function formatWorkoutDate(dateString: string): string {
  try {
    const d = new Date(dateString)
    if (isNaN(d.getTime())) return dateString
    return d.toLocaleDateString(undefined, {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    })
  } catch {
    return dateString
  }
}

export const RecentWorkoutCard = ({
  workout,
  onStartWorkoutClick,
}: RecentWorkoutCardProps) => {
  if (!workout) {
    return (
      <div className="rounded-xl border border-zinc-800/80 bg-zinc-900/40 p-6 backdrop-blur-sm text-center space-y-4 shadow-sm flex flex-col items-center justify-center min-h-[220px]">
        <div className="h-12 w-12 rounded-xl bg-zinc-800/60 flex items-center justify-center text-zinc-400 border border-zinc-700/50">
          <Dumbbell className="h-6 w-6" />
        </div>
        <div className="space-y-1 max-w-sm">
          <h3 className="text-base font-bold text-zinc-100">No completed workouts yet</h3>
          <p className="text-xs text-zinc-400 leading-relaxed">
            Record your first workout session to track your sets, training volume, and strength progression.
          </p>
        </div>
        <button
          type="button"
          onClick={onStartWorkoutClick}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white transition shadow-sm"
        >
          <Play className="h-3.5 w-3.5 fill-current" />
          <span>Start Workout</span>
        </button>
      </div>
    )
  }

  // Preview up to 4 exercise names
  const previewExercises = workout.exerciseNames.slice(0, 4)
  const remainingCount = workout.exerciseNames.length - previewExercises.length

  return (
    <div className="rounded-xl border border-zinc-800/80 bg-zinc-900/40 p-5 backdrop-blur-sm space-y-4 shadow-sm">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-zinc-800/60 pb-3">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-base font-bold text-zinc-100">{workout.name}</h2>
            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold border border-emerald-500/30 bg-emerald-500/10 text-emerald-400">
              Latest Workout
            </span>
          </div>
          <div className="flex items-center gap-1.5 text-xs text-zinc-400 mt-1">
            <Calendar className="h-3.5 w-3.5 text-zinc-500 shrink-0" />
            <span>{formatWorkoutDate(workout.completed_at || workout.started_at)}</span>
          </div>
        </div>

        <Link
          to={`/history/${workout.id}`}
          className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-400 hover:text-emerald-300 transition self-start sm:self-auto"
        >
          <span>View Session Details</span>
          <ChevronRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <div className="rounded-lg bg-zinc-800/30 border border-zinc-800/50 p-2.5">
          <div className="flex items-center gap-1.5 text-[11px] text-zinc-400 font-medium uppercase tracking-wider">
            <Clock className="h-3.5 w-3.5 text-emerald-400" />
            <span>Duration</span>
          </div>
          <p className="text-sm font-bold text-zinc-100 font-mono mt-1">
            {formatDuration(workout.duration)}
          </p>
        </div>

        <div className="rounded-lg bg-zinc-800/30 border border-zinc-800/50 p-2.5">
          <div className="flex items-center gap-1.5 text-[11px] text-zinc-400 font-medium uppercase tracking-wider">
            <Dumbbell className="h-3.5 w-3.5 text-emerald-400" />
            <span>Exercises</span>
          </div>
          <p className="text-sm font-bold text-zinc-100 font-mono mt-1">
            {workout.exerciseCount}
          </p>
        </div>

        <div className="rounded-lg bg-zinc-800/30 border border-zinc-800/50 p-2.5">
          <div className="flex items-center gap-1.5 text-[11px] text-zinc-400 font-medium uppercase tracking-wider">
            <Layers className="h-3.5 w-3.5 text-emerald-400" />
            <span>Sets Done</span>
          </div>
          <p className="text-sm font-bold text-zinc-100 font-mono mt-1">
            {workout.completedSetsCount} / {workout.totalSetsCount}
          </p>
        </div>

        <div className="rounded-lg bg-zinc-800/30 border border-zinc-800/50 p-2.5">
          <div className="flex items-center gap-1.5 text-[11px] text-zinc-400 font-medium uppercase tracking-wider">
            <TrendingUp className="h-3.5 w-3.5 text-emerald-400" />
            <span>Volume</span>
          </div>
          <p className="text-sm font-bold text-zinc-100 font-mono mt-1">
            {workout.totalVolume > 0 ? `${workout.totalVolume.toLocaleString()} lbs` : '—'}
          </p>
        </div>
      </div>

      {/* Exercise Tags */}
      {workout.exerciseNames.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          {previewExercises.map((name, idx) => (
            <span
              key={`${name}-${idx}`}
              className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium bg-zinc-800/50 border border-zinc-700/40 text-zinc-300"
            >
              {name}
            </span>
          ))}
          {remainingCount > 0 && (
            <span className="text-[11px] text-zinc-500 font-medium pl-1">
              +{remainingCount} more
            </span>
          )}
        </div>
      )}
    </div>
  )
}
