import { useState } from 'react'
import { ChevronDown, ChevronUp, Calendar } from 'lucide-react'
import type { ExerciseSessionData } from '../types'
import { formatFullDate, calculateEstimated1RM } from '../progressService'

interface ExerciseHistoryListProps {
  sessions: ExerciseSessionData[]
}

export const ExerciseHistoryList = ({ sessions }: ExerciseHistoryListProps) => {
  // Store expanded session IDs (default newest session expanded)
  const [expandedSessionIds, setExpandedSessionIds] = useState<Set<string>>(() => {
    if (sessions.length > 0) {
      // Sessions are chronologically ascending, so newest is last
      return new Set([sessions[sessions.length - 1].workoutId])
    }
    return new Set()
  })

  // Show newest sessions first in history list
  const reversedSessions = [...sessions].reverse()

  const toggleExpand = (workoutId: string) => {
    setExpandedSessionIds((prev) => {
      const next = new Set(prev)
      if (next.has(workoutId)) {
        next.delete(workoutId)
      } else {
        next.add(workoutId)
      }
      return next
    })
  }

  if (sessions.length === 0) {
    return null
  }

  return (
    <div className="rounded-xl border border-zinc-800/80 bg-zinc-900/40 p-5 backdrop-blur-sm space-y-4">
      <div className="flex items-center justify-between border-b border-zinc-800/70 pb-3">
        <div>
          <h3 className="text-sm font-bold text-zinc-100">Workout Session History</h3>
          <p className="text-[11px] text-zinc-500">
            {sessions.length} completed {sessions.length === 1 ? 'session' : 'sessions'} (newest first)
          </p>
        </div>
      </div>

      <div className="space-y-2.5">
        {reversedSessions.map((session) => {
          const isExpanded = expandedSessionIds.has(session.workoutId)
          return (
            <div
              key={session.workoutId}
              className="rounded-lg border border-zinc-800/70 bg-zinc-800/25 overflow-hidden transition hover:border-zinc-700/80"
            >
              {/* Header row */}
              <button
                type="button"
                onClick={() => toggleExpand(session.workoutId)}
                className="w-full flex items-center justify-between p-3.5 text-left bg-zinc-800/30 hover:bg-zinc-800/50 transition"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 shrink-0">
                    <Calendar className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-zinc-100 truncate">
                        {session.workoutName}
                      </span>
                      <span className="text-[10px] font-medium text-zinc-400 bg-zinc-800 px-2 py-0.5 rounded-full border border-zinc-700/60">
                        {session.completedSets.length}{' '}
                        {session.completedSets.length === 1 ? 'set' : 'sets'}
                      </span>
                    </div>
                    <p className="text-[11px] text-zinc-500 mt-0.5">
                      {formatFullDate(session.workoutDate)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-4 shrink-0">
                  <div className="hidden sm:flex items-center gap-3 text-right">
                    <div>
                      <span className="text-xs font-mono font-bold text-zinc-200">
                        {session.bestWeight != null ? `${session.bestWeight} lbs` : '—'}
                      </span>
                      <p className="text-[10px] text-zinc-500">Best weight</p>
                    </div>
                    <div>
                      <span className="text-xs font-mono font-bold text-emerald-400">
                        {Math.round(session.totalVolume).toLocaleString()} lbs
                      </span>
                      <p className="text-[10px] text-zinc-500">Volume</p>
                    </div>
                  </div>

                  {isExpanded ? (
                    <ChevronUp className="h-4 w-4 text-zinc-400" />
                  ) : (
                    <ChevronDown className="h-4 w-4 text-zinc-400" />
                  )}
                </div>
              </button>

              {/* Expanded Sets Breakdown */}
              {isExpanded && (
                <div className="p-3.5 border-t border-zinc-800/60 space-y-2 bg-zinc-900/30">
                  {/* Table headers */}
                  <div className="grid grid-cols-5 text-[10px] font-semibold uppercase tracking-wider text-zinc-500 px-2 py-1">
                    <span>Set</span>
                    <span>Type</span>
                    <span className="text-center">Weight</span>
                    <span className="text-center">Reps</span>
                    <span className="text-right">Volume / 1RM</span>
                  </div>

                  {session.completedSets.map((s) => {
                    const setVol =
                      s.weight != null && s.weight > 0 && s.reps != null && s.reps > 0
                        ? s.weight * s.reps
                        : 0
                    const e1rm = calculateEstimated1RM(s.weight, s.reps)

                    return (
                      <div
                        key={s.id}
                        className="grid grid-cols-5 items-center text-xs font-mono rounded-md px-2 py-1.5 bg-zinc-800/30 border border-zinc-800/50"
                      >
                        <span className="text-zinc-400 font-semibold">#{s.set_number}</span>
                        <span className="text-[11px] capitalize text-zinc-400 font-sans">
                          {s.set_type}
                        </span>
                        <span className="text-center text-zinc-100 font-bold">
                          {s.weight != null ? `${s.weight} lbs` : '—'}
                        </span>
                        <span className="text-center text-zinc-100">
                          {s.reps != null ? `${s.reps} reps` : '—'}
                        </span>
                        <div className="text-right">
                          <span className="text-emerald-400 font-bold">
                            {setVol > 0 ? `${setVol} lbs` : '—'}
                          </span>
                          {e1rm != null && (
                            <span className="text-[10px] text-zinc-500 block font-sans">
                              e1RM: {e1rm}
                            </span>
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
