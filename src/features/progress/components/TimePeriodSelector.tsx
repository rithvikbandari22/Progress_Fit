import { TIME_PERIOD_OPTIONS, type ProgressTimePeriod } from '../types'

interface TimePeriodSelectorProps {
  selectedPeriod: ProgressTimePeriod
  onSelectPeriod: (period: ProgressTimePeriod) => void
}

export const TimePeriodSelector = ({
  selectedPeriod,
  onSelectPeriod,
}: TimePeriodSelectorProps) => {
  return (
    <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
      {TIME_PERIOD_OPTIONS.map((opt) => {
        const isSelected = selectedPeriod === opt.value
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => onSelectPeriod(opt.value)}
            className={`whitespace-nowrap px-3 py-1.5 text-xs font-semibold rounded-lg border transition ${
              isSelected
                ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-400 shadow-sm shadow-emerald-950/40'
                : 'border-zinc-800 bg-zinc-900/40 text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/40 hover:border-zinc-700'
            }`}
          >
            {opt.label}
          </button>
        )
      })}
    </div>
  )
}
