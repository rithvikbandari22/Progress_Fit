import { Link } from 'react-router-dom'
import { Dumbbell, Play, Layers, ChevronRight, PlusCircle, Loader2 } from 'lucide-react'
import type { WorkoutTemplate } from '../../workouts/types'

interface TemplateQuickAccessProps {
  templates: WorkoutTemplate[]
  onStartTemplate: (template: WorkoutTemplate) => void
  startingTemplateId: string | null
}

export const TemplateQuickAccess = ({
  templates,
  onStartTemplate,
  startingTemplateId,
}: TemplateQuickAccessProps) => {
  // Display up to 3 templates for compact dashboard presentation
  const displayTemplates = templates.slice(0, 3)

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-bold text-zinc-100">Workout Templates</h2>
          <p className="text-xs text-zinc-400">Quickly launch your structured workouts</p>
        </div>

        <Link
          to="/workouts"
          className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-400 hover:text-emerald-300 transition"
        >
          <span>View All ({templates.length})</span>
          <ChevronRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {templates.length === 0 ? (
        <div className="rounded-xl border border-dashed border-zinc-800 bg-zinc-900/20 p-6 text-center space-y-3">
          <div className="h-10 w-10 rounded-lg bg-zinc-800/60 mx-auto flex items-center justify-center text-zinc-400">
            <Dumbbell className="h-5 w-5" />
          </div>
          <div className="space-y-1">
            <p className="text-sm font-semibold text-zinc-200">No workout templates created yet</p>
            <p className="text-xs text-zinc-400 max-w-sm mx-auto">
              Create reusable workout routines with planned exercises and rep targets to streamline your training.
            </p>
          </div>
          <Link
            to="/workouts"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white transition shadow-sm"
          >
            <PlusCircle className="h-3.5 w-3.5" />
            <span>Create Your First Template</span>
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {displayTemplates.map((template) => {
            const exercises = template.template_exercises || []
            const exerciseCount = exercises.length
            const targetSetsCount = exercises.reduce(
              (sum, te) => sum + (te.target_sets || 0),
              0
            )
            const isStarting = startingTemplateId === template.id

            return (
              <div
                key={template.id}
                className="rounded-xl border border-zinc-800/80 bg-zinc-900/40 p-4 backdrop-blur-sm flex flex-col justify-between hover:border-zinc-700/70 transition shadow-sm"
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-1.5">
                    <h3 className="text-sm font-bold text-zinc-100 line-clamp-1">
                      {template.name}
                    </h3>
                  </div>

                  {template.description && (
                    <p className="text-xs text-zinc-400 line-clamp-1 mb-3">
                      {template.description}
                    </p>
                  )}

                  <div className="flex items-center gap-3 text-xs text-zinc-400 mb-4 mt-2">
                    <span className="inline-flex items-center gap-1">
                      <Dumbbell className="h-3.5 w-3.5 text-emerald-400" />
                      <span>{exerciseCount} {exerciseCount === 1 ? 'exercise' : 'exercises'}</span>
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Layers className="h-3.5 w-3.5 text-blue-400" />
                      <span>{targetSetsCount} target {targetSetsCount === 1 ? 'set' : 'sets'}</span>
                    </span>
                  </div>
                </div>

                <div className="pt-3 border-t border-zinc-800/60 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onStartTemplate(template)}
                    disabled={isStarting || exerciseCount === 0}
                    className={`inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition shadow-sm w-full ${
                      exerciseCount === 0
                        ? 'border border-zinc-800 bg-zinc-800/30 text-zinc-500 cursor-not-allowed'
                        : 'bg-emerald-600 hover:bg-emerald-500 text-white'
                    }`}
                  >
                    {isStarting ? (
                      <Loader2 className="h-3 w-3 animate-spin" />
                    ) : (
                      <Play className="h-3 w-3 fill-current" />
                    )}
                    <span>{exerciseCount === 0 ? 'No Exercises' : 'Start Workout'}</span>
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
