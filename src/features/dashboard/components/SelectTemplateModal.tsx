import { useState } from 'react'
import { Link } from 'react-router-dom'
import { X, Dumbbell, Play, Layers, PlusCircle, Loader2 } from 'lucide-react'
import type { WorkoutTemplate } from '../../workouts/types'

interface SelectTemplateModalProps {
  isOpen: boolean
  onClose: () => void
  templates: WorkoutTemplate[]
  onSelectTemplate: (template: WorkoutTemplate) => void
  onStartEmptyWorkout: () => void
  startingTemplateId: string | null
}

export const SelectTemplateModal = ({
  isOpen,
  onClose,
  templates,
  onSelectTemplate,
  onStartEmptyWorkout,
  startingTemplateId,
}: SelectTemplateModalProps) => {
  const [search, setSearch] = useState('')

  if (!isOpen) return null

  const filtered = templates.filter((t) =>
    t.name.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="relative w-full max-w-lg rounded-2xl border border-zinc-800 bg-zinc-950 p-6 shadow-2xl space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-zinc-800/80 pb-3">
          <div>
            <h3 className="text-lg font-bold text-zinc-100">Start Workout</h3>
            <p className="text-xs text-zinc-400">Choose a workout routine to begin</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900 transition"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {templates.length === 0 ? (
          <div className="py-6 text-center space-y-3">
            <p className="text-xs text-zinc-400">
              You don&apos;t have any workout templates created yet.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  onClose()
                  onStartEmptyWorkout()
                }}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white transition shadow-sm"
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                <span>Start Empty Workout</span>
              </button>
              <Link
                to="/workouts"
                onClick={onClose}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg border border-zinc-800 bg-zinc-900 hover:bg-zinc-800 text-zinc-200 transition"
              >
                <PlusCircle className="h-3.5 w-3.5" />
                <span>Create Template</span>
              </Link>
            </div>
          </div>
        ) : (
          <>
            {/* Search filter if many templates */}
            {templates.length > 4 && (
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search templates..."
                className="w-full px-3 py-2 text-xs rounded-lg border border-zinc-800 bg-zinc-900/60 text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-emerald-500"
              />
            )}

            {/* Template List */}
            <div className="max-h-72 overflow-y-auto space-y-2 pr-1">
              {filtered.map((template) => {
                const exercises = template.template_exercises || []
                const isStarting = startingTemplateId === template.id

                return (
                  <div
                    key={template.id}
                    className="flex items-center justify-between p-3 rounded-xl border border-zinc-800/80 bg-zinc-900/40 hover:border-zinc-700 hover:bg-zinc-900/80 transition"
                  >
                    <div className="min-w-0 pr-2">
                      <h4 className="text-sm font-semibold text-zinc-100 truncate">
                        {template.name}
                      </h4>
                      <div className="flex items-center gap-2 text-xs text-zinc-400 mt-0.5">
                        <span className="flex items-center gap-1">
                          <Dumbbell className="h-3 w-3 text-emerald-400" />
                          <span>{exercises.length} {exercises.length === 1 ? 'exercise' : 'exercises'}</span>
                        </span>
                        <span className="flex items-center gap-1">
                          <Layers className="h-3 w-3 text-blue-400" />
                          <span>
                            {exercises.reduce((s, te) => s + (te.target_sets || 0), 0)} target sets
                          </span>
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onSelectTemplate(template)}
                      disabled={isStarting || exercises.length === 0}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg shrink-0 transition shadow-sm ${
                        exercises.length === 0
                          ? 'border border-zinc-800 bg-zinc-800/40 text-zinc-500 cursor-not-allowed'
                          : 'bg-emerald-600 hover:bg-emerald-500 text-white'
                      }`}
                    >
                      {isStarting ? (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      ) : (
                        <Play className="h-3 w-3 fill-current" />
                      )}
                      <span>Start</span>
                    </button>
                  </div>
                )
              })}
            </div>

            {/* Footer option for empty workout */}
            <div className="pt-2 border-t border-zinc-800/80 flex items-center justify-between">
              <span className="text-xs text-zinc-400">Want to log freely?</span>
              <button
                type="button"
                onClick={() => {
                  onClose()
                  onStartEmptyWorkout()
                }}
                className="text-xs font-semibold text-emerald-400 hover:text-emerald-300 transition"
              >
                Start an Empty Workout &rarr;
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
