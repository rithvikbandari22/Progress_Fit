import { Link } from 'react-router-dom'
import {
  Calendar,
  Clock,
  Dumbbell,
  Layers,
  TrendingUp,
  ChevronRight,
  CheckCircle2,
  XCircle,
  Play,
} from 'lucide-react'
import type { WorkoutHistoryItem } from '../types'

interface WorkoutHistoryCardProps {
  workout: WorkoutHistoryItem
}

function formatDuration(totalSeconds: number | null): string {
  if (!totalSeconds || totalSeconds <= 0) return '0m'
  const h = Math.floor(totalSeconds / 3600)
  const m = Math.floor((totalSeconds % 3600) / 60)
  if (h > 0) return `${h}h ${m}m`
  return `${m}m`
}

function formatWorkoutDate(dateString: string): string {
  try {
    const d = new Date(dateString)
    return d.toLocaleDateString('en-US', {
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

export const WorkoutHistoryCard = ({ workout }: WorkoutHistoryCardProps) => {
  const isCompleted = workout.status === 'completed'
  const isAbandoned = workout.status === 'abandoned'
  const isInProgress = workout.status === 'in_progress'

  // Preview up to 3 exercise names
  const previewExercises = workout.exerciseNames.slice(0, 3)
  const remainingExercises = workout.exerciseNames.length - previewExercises.length

  return (
    <div className="flex flex-col justify-between rounded-xl border border-zinc-800/90 bg-zinc-900/40 p-5 backdrop-blur-sm transition duration-200 hover:border-zinc-700/80 hover:bg-zinc-900/60 shadow-sm group">
      <div className="space-y-3.5">
        {/* Header Row: Title & Status Badge */}
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
          <div>
            <Link
              to={`/history/${workout.id}`}
              className="text-base font-bold text-zinc-100 group-hover:text-emerald-400 transition inline-flex items-center gap-1.5"
            >
              <span>{workout.name}</span>
            </Link>
            <div className="flex items-center gap-2 text-xs text-zinc-400 mt-0.5">
              <Calendar className="h-3.5 w-3.5 text-zinc-500 shrink-0" />
              <span>{formatWorkoutDate(workout.started_at)}</span>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start shrink-0">
            {isCompleted && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold border border-emerald-500/30 bg-emerald-500/10 text-emerald-400">
                <CheckCircle2 className="h-3 w-3" />
                Completed
              </span>
            )}
            {isAbandoned && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold border border-red-500/30 bg-red-500/10 text-red-400">
                <XCircle className="h-3 w-3" />
                Abandoned
              </span>
            )}
            {isInProgress && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border border-amber-500/30 bg-amber-500/10 text-amber-400">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-500" />
                </span>
                In Progress
              </span>
            )}
          </div>
        </div>

        {/* Metrics Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 border-t border-zinc-800/60">
          {/* Duration */}
          <div className="bg-zinc-800/30 border border-zinc-800/50 rounded-lg p-2.5">
            <div className="flex items-center gap-1.5 text-[11px] text-zinc-500 font-medium uppercase tracking-wider">
              <Clock className="h-3 w-3 text-emerald-400" />
              <span>Duration</span>
            </div>
            <p className="text-sm font-bold text-zinc-100 font-mono mt-0.5">
              {formatDuration(workout.duration)}
            </p>
          </div>

          {/* Exercises */}
          <div className="bg-zinc-800/30 border border-zinc-800/50 rounded-lg p-2.5">
            <div className="flex items-center gap-1.5 text-[11px] text-zinc-500 font-medium uppercase tracking-wider">
              <Dumbbell className="h-3 w-3 text-emerald-400" />
              <span>Exercises</span>
            </div>
            <p className="text-sm font-bold text-zinc-100 font-mono mt-0.5">
              {workout.exerciseCount}
            </p>
          </div>

          {/* Sets Done */}
          <div className="bg-zinc-800/30 border border-zinc-800/50 rounded-lg p-2.5">
            <div className="flex items-center gap-1.5 text-[11px] text-zinc-500 font-medium uppercase tracking-wider">
              <Layers className="h-3 w-3 text-emerald-400" />
              <span>Sets Done</span>
            </div>
            <p className="text-sm font-bold text-zinc-100 font-mono mt-0.5">
              {workout.completedSetsCount}/{workout.totalSetsCount}
            </p>
          </div>

          {/* Volume */}
          <div className="bg-zinc-800/30 border border-zinc-800/50 rounded-lg p-2.5">
            <div className="flex items-center gap-1.5 text-[11px] text-zinc-500 font-medium uppercase tracking-wider">
              <TrendingUp className="h-3 w-3 text-emerald-400" />
              <span>Volume</span>
            </div>
            <p className="text-sm font-bold text-zinc-100 font-mono mt-0.5">
              {workout.totalVolume > 0 ? `${workout.totalVolume.toLocaleString()} lbs` : '—'}
            </p>
          </div>
        </div>

        {/* Exercises Preview Tags */}
        {workout.exerciseNames.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            {previewExercises.map((name, idx) => (
              <span
                key={`${name}-${idx}`}
                className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium bg-zinc-800/60 border border-zinc-700/50 text-zinc-300"
              >
                {name}
              </span>
            ))}
            {remainingExercises > 0 && (
              <span className="text-[11px] text-zinc-500 font-medium pl-1">
                +{remainingExercises} more
              </span>
            )}
          </div>
        )}
      </div>

      {/* Footer Actions */}
      <div className="pt-3 border-t border-zinc-800/70 mt-3 flex items-center justify-between gap-3">
        {isInProgress ? (
          <Link
            to={`/workouts/active/${workout.id}`}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg bg-emerald-600 text-white hover:bg-emerald-500 transition shadow-sm"
          >
            <Play className="h-3 w-3 fill-current" />
            Resume Workout
          </Link>
        ) : (
          <span className="text-xs text-zinc-500">
            {isAbandoned ? 'Abandoned session preserved' : 'Completed session'}
          </span>
        )}

        <Link
          to={`/history/${workout.id}`}
          className="inline-flex items-center gap-1 text-xs font-semibold text-zinc-300 hover:text-emerald-400 transition ml-auto"
        >
          <span>View Details</span>
          <ChevronRight className="h-3.5 w-3.5 group-hover:translate-x-0.5 transition" />
        </Link>
      </div>
    </div>
  )
}
