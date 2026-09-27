import { Search, X, RotateCcw, Filter } from 'lucide-react'
import { MUSCLE_GROUPS, EQUIPMENT_TYPES } from '../constants'
import type { ExerciseFilterType } from '../types'

interface ExerciseFiltersProps {
  searchQuery: string
  onSearchChange: (query: string) => void
  selectedMuscle: string
  onMuscleChange: (muscle: string) => void
  selectedEquipment: string
  onEquipmentChange: (equipment: string) => void
  selectedType: ExerciseFilterType
  onTypeChange: (type: ExerciseFilterType) => void
  onResetFilters: () => void
  hasActiveFilters: boolean
  totalCount: number
  filteredCount: number
}

export const ExerciseFilters = ({
  searchQuery,
  onSearchChange,
  selectedMuscle,
  onMuscleChange,
  selectedEquipment,
  onEquipmentChange,
  selectedType,
  onTypeChange,
  onResetFilters,
  hasActiveFilters,
  totalCount,
  filteredCount,
}: ExerciseFiltersProps) => {
  return (
    <div className="space-y-4 rounded-xl border border-zinc-800 bg-zinc-900/40 p-4 md:p-5 backdrop-blur-sm shadow-sm">
      {/* Search row & Type selector */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        {/* Search Input */}
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search exercises by name…"
            className="w-full rounded-lg border border-zinc-700/80 bg-zinc-800/60 pl-10 pr-9 py-2 text-sm text-zinc-100 placeholder-zinc-500 outline-none transition focus:border-emerald-500/50 focus:ring-2 focus:ring-emerald-500/20"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300 transition"
              aria-label="Clear search query"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Type Filter Buttons (All, Standard, Custom) */}
        <div className="flex items-center rounded-lg border border-zinc-700/70 bg-zinc-800/60 p-1 self-start sm:self-auto shrink-0">
          {(['all', 'standard', 'custom'] as const).map((type) => {
            const isActive = selectedType === type
            const label = type === 'all' ? 'All' : type === 'standard' ? 'Standard' : 'Custom'
            return (
              <button
                key={type}
                type="button"
                onClick={() => onTypeChange(type)}
                className={`px-3 py-1 text-xs font-semibold rounded-md transition ${
                  isActive
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                {label}
              </button>
            )
          })}
        </div>
      </div>

      {/* Dropdown Filters Row */}
      <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-zinc-800/80">
        <div className="flex items-center gap-2 text-xs font-semibold text-zinc-400 uppercase tracking-wider shrink-0">
          <Filter className="h-3.5 w-3.5 text-zinc-500" />
          <span>Filters:</span>
        </div>

        {/* Muscle Group Dropdown */}
        <select
          value={selectedMuscle}
          onChange={(e) => onMuscleChange(e.target.value)}
          className="rounded-lg border border-zinc-700/80 bg-zinc-800/60 px-3 py-1.5 text-xs font-medium text-zinc-200 outline-none transition hover:border-zinc-600 focus:border-emerald-500/50 focus:ring-2 focus:ring-emerald-500/20"
          aria-label="Filter by muscle group"
        >
          <option value="" className="bg-zinc-900 text-zinc-200">
            All Muscle Groups
          </option>
          {MUSCLE_GROUPS.map((group) => (
            <option key={group} value={group} className="bg-zinc-900 text-zinc-200">
              {group}
            </option>
          ))}
        </select>

        {/* Equipment Dropdown */}
        <select
          value={selectedEquipment}
          onChange={(e) => onEquipmentChange(e.target.value)}
          className="rounded-lg border border-zinc-700/80 bg-zinc-800/60 px-3 py-1.5 text-xs font-medium text-zinc-200 outline-none transition hover:border-zinc-600 focus:border-emerald-500/50 focus:ring-2 focus:ring-emerald-500/20"
          aria-label="Filter by equipment"
        >
          <option value="" className="bg-zinc-900 text-zinc-200">
            All Equipment
          </option>
          {EQUIPMENT_TYPES.map((eq) => (
            <option key={eq} value={eq} className="bg-zinc-900 text-zinc-200">
              {eq}
            </option>
          ))}
        </select>

        {/* Reset / Clear Button */}
        {hasActiveFilters && (
          <button
            type="button"
            onClick={onResetFilters}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/70 rounded-md border border-zinc-800 transition"
          >
            <RotateCcw className="h-3 w-3" />
            Clear Filters
          </button>
        )}

        {/* Count summary */}
        <div className="ml-auto text-xs text-zinc-500">
          Showing <span className="font-semibold text-zinc-300">{filteredCount}</span> of{' '}
          <span className="font-semibold text-zinc-300">{totalCount}</span> exercises
        </div>
      </div>
    </div>
  )
}
