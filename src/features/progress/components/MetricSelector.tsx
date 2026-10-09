import { METRIC_OPTIONS, type ProgressMetric } from '../types'
import { Dumbbell, Repeat, Layers, Zap } from 'lucide-react'

interface MetricSelectorProps {
  selectedMetric: ProgressMetric
  onSelectMetric: (metric: ProgressMetric) => void
}

const METRIC_ICONS = {
  weight: Dumbbell,
  reps: Repeat,
  volume: Layers,
  estimated1rm: Zap,
}

export const MetricSelector = ({
  selectedMetric,
  onSelectMetric,
}: MetricSelectorProps) => {
  return (
    <div className="flex flex-wrap gap-1.5 p-1 rounded-xl bg-zinc-900/60 border border-zinc-800/80 backdrop-blur-sm">
      {METRIC_OPTIONS.map((opt) => {
        const isSelected = selectedMetric === opt.value
        const Icon = METRIC_ICONS[opt.value]

        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => onSelectMetric(opt.value)}
            className={`flex-1 min-w-[120px] sm:min-w-0 flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold rounded-lg transition ${
              isSelected
                ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 shadow-sm shadow-emerald-950/40'
                : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/40 border border-transparent'
            }`}
            title={opt.description}
          >
            <Icon className="h-3.5 w-3.5 shrink-0" />
            <span>{opt.label}</span>
          </button>
        )
      })}
    </div>
  )
}
